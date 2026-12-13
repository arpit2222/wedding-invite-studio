import {
  CreateCollectionCommand,
  DeleteCollectionCommand,
  DeleteFacesCommand,
  IndexFacesCommand,
  ListFacesCommand,
  RekognitionClient,
  SearchFacesCommand,
} from "@aws-sdk/client-rekognition";
import sharp from "sharp";
import type { FaceMatcher, GuestHit, PhotoHit } from "./types";

const GUEST = "guest_";
const PHOTO = "photo_";
const MAX_BYTES = 5 * 1024 * 1024; // Rekognition limit for inline image bytes

/**
 * AWS Rekognition, meant for ap-south-1 (Mumbai) so faces stay in India.
 * One collection per wedding: `${prefix}-${weddingId}`. Selfie faces are
 * tagged guest_<id>, photo faces photo_<id>, and both live in the same collection,
 * so a SearchFaces from either side finds the other.
 */
export class RekognitionFaceMatcher implements FaceMatcher {
  readonly name = "rekognition" as const;
  private client: RekognitionClient;

  constructor(
    region: string,
    private prefix: string,
    private threshold: number,
  ) {
    this.client = new RekognitionClient({ region });
  }

  private collection(weddingId: string) {
    return `${this.prefix}-${weddingId}`;
  }

  private async ensure(weddingId: string) {
    try {
      await this.client.send(new CreateCollectionCommand({ CollectionId: this.collection(weddingId) }));
    } catch (e) {
      if ((e as { name?: string }).name !== "ResourceAlreadyExistsException") throw e;
    }
  }

  /** Rekognition takes JPEG/PNG under 5 MB. Convert and shrink; skip formats it can't read. */
  private async prepare(image: Buffer, contentType: string): Promise<Buffer | null> {
    if (contentType.includes("svg")) return null;
    if ((contentType === "image/jpeg" || contentType === "image/png") && image.length <= MAX_BYTES) return image;
    try {
      let out = await sharp(image).rotate().resize(2048, 2048, { fit: "inside" }).jpeg({ quality: 85 }).toBuffer();
      if (out.length > MAX_BYTES) {
        out = await sharp(out).resize(1280, 1280, { fit: "inside" }).jpeg({ quality: 75 }).toBuffer();
      }
      return out;
    } catch {
      return null;
    }
  }

  private async index(weddingId: string, externalId: string, bytes: Buffer, maxFaces: number) {
    await this.ensure(weddingId);
    const res = await this.client.send(
      new IndexFacesCommand({
        CollectionId: this.collection(weddingId),
        Image: { Bytes: bytes },
        ExternalImageId: externalId,
        MaxFaces: maxFaces,
        QualityFilter: "AUTO",
      }),
    );
    return (res.FaceRecords ?? []).map((r) => r.Face?.FaceId).filter((x): x is string => !!x);
  }

  private async search(weddingId: string, faceId: string) {
    const res = await this.client.send(
      new SearchFacesCommand({
        CollectionId: this.collection(weddingId),
        FaceId: faceId,
        FaceMatchThreshold: this.threshold,
        MaxFaces: 4096,
      }),
    );
    return (res.FaceMatches ?? []).map((m) => ({
      externalId: m.Face?.ExternalImageId ?? "",
      similarity: m.Similarity ?? 0,
    }));
  }

  async indexGuestSelfie(weddingId: string, guestId: string, image: Buffer, contentType: string) {
    const bytes = await this.prepare(image, contentType);
    if (!bytes) return [];
    const [faceId] = await this.index(weddingId, `${GUEST}${guestId}`, bytes, 1);
    if (!faceId) return [];
    const best = new Map<string, number>();
    for (const m of await this.search(weddingId, faceId)) {
      if (!m.externalId.startsWith(PHOTO)) continue;
      const id = m.externalId.slice(PHOTO.length);
      best.set(id, Math.max(best.get(id) ?? 0, m.similarity));
    }
    return [...best].map(([photoId, similarity]): PhotoHit => ({ photoId, similarity }));
  }

  async indexPhoto(weddingId: string, photoId: string, image: Buffer, contentType: string) {
    const bytes = await this.prepare(image, contentType);
    if (!bytes) return [];
    const faceIds = await this.index(weddingId, `${PHOTO}${photoId}`, bytes, 100);
    const best = new Map<string, number>();
    for (const faceId of faceIds) {
      for (const m of await this.search(weddingId, faceId)) {
        if (!m.externalId.startsWith(GUEST)) continue;
        const id = m.externalId.slice(GUEST.length);
        best.set(id, Math.max(best.get(id) ?? 0, m.similarity));
      }
    }
    return [...best].map(([guestId, similarity]): GuestHit => ({ guestId, similarity }));
  }

  private async deleteByExternalId(weddingId: string, externalId: string) {
    const ids: string[] = [];
    let token: string | undefined;
    try {
      do {
        const res = await this.client.send(
          new ListFacesCommand({ CollectionId: this.collection(weddingId), NextToken: token, MaxResults: 4096 }),
        );
        for (const f of res.Faces ?? []) if (f.ExternalImageId === externalId && f.FaceId) ids.push(f.FaceId);
        token = res.NextToken;
      } while (token);
    } catch (e) {
      if ((e as { name?: string }).name === "ResourceNotFoundException") return;
      throw e;
    }
    for (let i = 0; i < ids.length; i += 4096) {
      await this.client.send(
        new DeleteFacesCommand({ CollectionId: this.collection(weddingId), FaceIds: ids.slice(i, i + 4096) }),
      );
    }
  }

  removeGuest(weddingId: string, guestId: string) {
    return this.deleteByExternalId(weddingId, `${GUEST}${guestId}`);
  }
  removePhoto(weddingId: string, photoId: string) {
    return this.deleteByExternalId(weddingId, `${PHOTO}${photoId}`);
  }
  async deleteWedding(weddingId: string) {
    try {
      await this.client.send(new DeleteCollectionCommand({ CollectionId: this.collection(weddingId) }));
    } catch (e) {
      if ((e as { name?: string }).name !== "ResourceNotFoundException") throw e;
    }
  }
}
