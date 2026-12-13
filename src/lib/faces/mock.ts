import { hashString } from "../ids";
import type { Store } from "../store/types";
import type { FaceMatcher, GuestHit, PhotoHit } from "./types";

/**
 * Stand-in for the demo so it runs with no AWS keys. It never looks at the
 * pixels: seeded photos list who is in them (`demoFaces`), and for anything
 * else a stable hash puts each guest in roughly a third of the photos.
 */
export class MockFaceMatcher implements FaceMatcher {
  readonly name = "mock" as const;
  constructor(private store: Store) {}

  private hit(guestId: string, photo: { id: string; demoFaces?: string[] }) {
    // Seeded guests keep the line-up drawn into the sample photos; anyone else
    // (a live RSVP during a demo) lands in roughly a third of all photos.
    if (photo.demoFaces && guestId.startsWith("demo-")) return photo.demoFaces.includes(guestId);
    return hashString(`${guestId}:${photo.id}`) % 3 === 0;
  }

  async indexGuestSelfie(weddingId: string, guestId: string): Promise<PhotoHit[]> {
    const photos = await this.store.listPhotos(weddingId);
    return photos
      .filter((p) => p.source !== "story" && this.hit(guestId, p))
      .map((p) => ({ photoId: p.id, similarity: 99 }));
  }

  async indexPhoto(weddingId: string, photoId: string): Promise<GuestHit[]> {
    const guests = await this.store.listGuests(weddingId);
    return guests
      .filter((g) => g.consent && g.selfieKey && this.hit(g.id, { id: photoId }))
      .map((g) => ({ guestId: g.id, similarity: 99 }));
  }

  async removeGuest() {}
  async removePhoto() {}
  async deleteWedding() {}
}
