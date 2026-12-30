import "server-only";
import { createHash } from "crypto";
import { newId, slugify } from "./ids";
import { makePreviews } from "./media";
import { faceDataDeleteAt, faceDataExpired, lastEvent, retentionDays } from "./retention";
import { services } from "./services";
import { isThemeId } from "./themes";
import type { Attending, Guest, MatchState, Photo, PhotoSource, PhotoStatus, Wedding, WeddingFunction } from "./types";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

export class UserError extends Error {}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isLocalDateTime = (v: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v);

export async function getWedding(slug: string) {
  const { store } = await services();
  return store.getWedding(slug);
}

export async function listWeddings() {
  const { store } = await services();
  return store.listWeddings();
}

export async function createWedding(input: { partnerA: string; partnerB: string; date?: string; theme?: string }) {
  const a = str(input.partnerA, 40);
  const b = str(input.partnerB, 40);
  if (!a || !b) throw new UserError("Both names are needed");
  const { store } = await services();
  let slug = slugify(`${a}-weds-${b}`) || "wedding";
  if (await store.getWedding(slug)) slug = `${slug}-${newId(4)}`;
  const date = input.date && isLocalDateTime(input.date) ? input.date : "2027-01-24T19:00";
  const now = new Date().toISOString();
  const w: Wedding = {
    id: newId(12),
    slug,
    theme: isThemeId(input.theme) ? input.theme : "midnight-city",
    partnerA: { name: a },
    partnerB: { name: b },
    presenter: "Together with their families",
    teaser: "",
    closingLine: "",
    date,
    timeZone: "Asia/Kolkata",
    functions: [{ id: newId(6), name: "Wedding", datetime: date, place: "" }],
    venue: { name: "", address: "", mapUrl: "" },
    cast: [],
    storyPhotos: [],
    brand: { studioName: process.env.NEXT_PUBLIC_DEFAULT_STUDIO_NAME || "Your Studio" },
    photographerKey: newId(20),
    createdAt: now,
    updatedAt: now,
  };
  await store.saveWedding(w);
  return w;
}

/** Applies the editable fields from the couple dashboard; ids, keys and timestamps stay server-side. */
export async function updateWedding(slug: string, body: Record<string, unknown>) {
  const { store } = await services();
  const w = await store.getWedding(slug);
  if (!w) throw new UserError("Wedding not found");
  const pa = (body.partnerA ?? {}) as Record<string, unknown>;
  const pb = (body.partnerB ?? {}) as Record<string, unknown>;
  const venue = (body.venue ?? {}) as Record<string, unknown>;
  const brand = (body.brand ?? {}) as Record<string, unknown>;
  const fns = Array.isArray(body.functions) ? body.functions : w.functions;
  const cast = Array.isArray(body.cast) ? body.cast : w.cast;
  const story = Array.isArray(body.storyPhotos) ? body.storyPhotos : w.storyPhotos;
  const mapUrl = str(venue.mapUrl, 500);

  const next: Wedding = {
    ...w,
    theme: isThemeId(body.theme) ? body.theme : w.theme,
    partnerA: { name: str(pa.name, 40) || w.partnerA.name, family: str(pa.family, 60) },
    partnerB: { name: str(pb.name, 40) || w.partnerB.name, family: str(pb.family, 60) },
    presenter: str(body.presenter, 120),
    teaser: str(body.teaser, 140),
    closingLine: str(body.closingLine, 140),
    hashtag: str(body.hashtag, 40),
    date: isLocalDateTime(str(body.date)) ? str(body.date) : w.date,
    functions: fns.slice(0, 12).map((f: Record<string, unknown>): WeddingFunction => ({
      id: str(f.id, 20) || newId(6),
      name: str(f.name, 60),
      datetime: isLocalDateTime(str(f.datetime)) ? str(f.datetime) : w.date,
      place: str(f.place, 120),
      note: str(f.note, 140),
    })),
    venue: {
      name: str(venue.name, 120),
      address: str(venue.address, 240),
      mapUrl: /^https:\/\//.test(mapUrl) ? mapUrl : "",
    },
    cast: cast
      .slice(0, 16)
      .map((c: Record<string, unknown>) => ({ name: str(c.name, 60), role: str(c.role, 60) }))
      .filter((c) => c.name),
    storyPhotos: story.filter((k: unknown) => typeof k === "string" && k.startsWith(`weddings/${w.id}/story/`)).slice(0, 8),
    brand: { studioName: str(brand.studioName, 60) || w.brand.studioName, contact: str(brand.contact, 120) },
    updatedAt: new Date().toISOString(),
  };
  next.functions.sort((x, y) => x.datetime.localeCompare(y.datetime));
  // A wedding moved to a later date collects selfies again, so it needs a new cleanup.
  if (!faceDataExpired(next)) next.faceDataDeletedAt = undefined;
  await store.saveWedding(next);
  return next;
}

export interface UploadedFile {
  body: Buffer;
  type: string;
}

export async function readImage(file: File | null): Promise<UploadedFile | null> {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new UserError("That photo is over 25 MB");
  const type = file.type || "image/jpeg";
  if (!IMAGE_TYPES.has(type)) throw new UserError("Only JPEG, PNG, WebP or HEIC photos are accepted");
  return { body: Buffer.from(await file.arrayBuffer()), type };
}

export async function submitRsvp(
  w: Wedding,
  input: {
    name: string;
    phone: string;
    attending: string;
    headcount: number;
    functionIds: string[];
    message?: string;
    consent: boolean;
    /** This phone's earlier reply, if any */
    guestId?: string;
    submissionId?: string;
  },
  selfie: UploadedFile | null,
) {
  const name = str(input.name, 80);
  if (!name) throw new UserError("Please add your name");
  const { store, files } = await services();
  const now = new Date().toISOString();
  const attending: Attending = input.attending === "no" || input.attending === "maybe" ? input.attending : "yes";
  const submissionId = str(input.submissionId, 64) || undefined;
  const before = await earlierReply(w, name, input.guestId, submissionId);
  const guest: Guest = {
    ...before,
    id: before?.id ?? newId(16),
    weddingId: w.id,
    name,
    phone: str(input.phone, 20).replace(/[^\d+]/g, ""),
    attending,
    headcount: Math.min(20, Math.max(0, Math.round(Number(input.headcount) || 1))),
    functionIds: input.functionIds.filter((id) => w.functions.some((f) => f.id === id)),
    message: str(input.message, 500),
    consent: before?.consent ?? false,
    submissionId,
    createdAt: before?.createdAt ?? now,
  };

  // The selfie is only stored, and only searched, when the guest ticked consent.
  if (!selfie || !input.consent || faceDataExpired(w)) {
    await store.saveGuest(guest);
    return { guest, matched: 0 };
  }
  if (before?.selfieKey) await store.removeMatches(w.id, { guestId: guest.id });
  guest.selfieKey = `weddings/${w.id}/selfies/${guest.id}.${EXT[selfie.type] ?? "jpg"}`;
  guest.consent = true;
  guest.consentAt = now;
  guest.matchState = "pending";
  await files.put(guest.selfieKey, selfie.body, selfie.type);
  await store.saveGuest(guest);
  if (before?.selfieKey && before.selfieKey !== guest.selfieKey) await files.remove(before.selfieKey);
  const { matched } = await matchGuest(w, guest, selfie, !!before?.selfieKey);
  return { guest, matched };
}

/** A repeat of the same submission, or the same person replying again from the same phone. */
async function earlierReply(w: Wedding, name: string, guestId?: string, submissionId?: string) {
  const { store } = await services();
  if (submissionId) {
    const same = (await store.listGuests(w.id)).find((g) => g.submissionId === submissionId);
    if (same) return same;
  }
  const g = guestId ? await store.getGuest(w.id, guestId) : null;
  // One phone often replies for the whole family, so a different name is a new guest.
  return g && g.name.toLowerCase() === name.toLowerCase() ? g : null;
}

type MatchResult = { matched: number; matching: MatchState };

async function matchGuest(w: Wedding, guest: Guest, selfie: UploadedFile, again: boolean): Promise<MatchResult> {
  const { store, faces } = await services();
  let result: MatchResult;
  try {
    // Clears the previous selfie's face, or what a half-finished attempt left behind.
    if (again) await faces.removeGuest(w.id, guest.id);
    const hits = await faces.indexGuestSelfie(w.id, guest.id, selfie.body, selfie.type);
    await store.addMatches(hits.map((h) => ({ weddingId: w.id, photoId: h.photoId, guestId: guest.id, similarity: h.similarity })));
    result = { matched: hits.length, matching: "done" };
  } catch (e) {
    console.error(`Face matching failed for guest ${guest.id}`, e);
    result = { matched: 0, matching: "failed" };
  }
  const latest = await store.getGuest(w.id, guest.id);
  if (latest) await store.saveGuest({ ...latest, matchState: result.matching });
  return result;
}

async function matchPhoto(w: Wedding, photoId: string, file: UploadedFile, again: boolean): Promise<MatchResult> {
  const { store, faces } = await services();
  let result: MatchResult;
  if (faceDataExpired(w)) {
    result = { matched: 0, matching: "skipped" };
  } else {
    try {
      // A half-finished attempt may have left faces behind.
      if (again) await faces.removePhoto(w.id, photoId);
      const hits = await faces.indexPhoto(w.id, photoId, file.body, file.type);
      await store.addMatches(hits.map((h) => ({ weddingId: w.id, photoId, guestId: h.guestId, similarity: h.similarity })));
      result = { matched: hits.length, matching: "done" };
    } catch (e) {
      console.error(`Face matching failed for photo ${photoId}`, e);
      result = { matched: 0, matching: "failed" };
    }
  }
  // Read again: the couple may have approved or hidden it meanwhile.
  const latest = await store.getPhoto(w.id, photoId);
  if (latest) await store.savePhoto({ ...latest, matchState: result.matching });
  return result;
}

const unmatched = (x: { matchState?: MatchState }) => x.matchState === "failed" || x.matchState === "pending";

/** The id comes from the file's content, so sending the same photo twice can't add it twice. */
function photoIdFor(w: Wedding, source: PhotoSource, sha256: string) {
  return createHash("sha256").update(`${w.id}:${source}:${sha256}`).digest("hex").slice(0, 24);
}

/** Lets an interrupted bulk upload skip files that already arrived. */
export async function photoArrived(w: Wedding, source: PhotoSource, sha256: string) {
  const { store } = await services();
  const p = await store.getPhoto(w.id, photoIdFor(w, source, sha256));
  return !!p && !unmatched(p);
}

export async function uploadPhoto(w: Wedding, file: UploadedFile, source: PhotoSource, uploaderName?: string) {
  const { store, files } = await services();
  const id = photoIdFor(w, source, createHash("sha256").update(file.body).digest("hex"));
  const folder = source === "story" ? "story" : "photos";
  const base = `weddings/${w.id}/${folder}/${id}`;
  const existing = source === "story" ? null : await store.getPhoto(w.id, id);
  if (existing) {
    if (!unmatched(existing)) return { photo: existing, matched: 0, matching: existing.matchState ?? "done", duplicate: true };
    return { photo: existing, duplicate: true, ...(await matchPhoto(w, id, file, true)) };
  }

  const previews = await makePreviews(file.body);
  if (!previews) throw new UserError("That photo couldn't be read. If it's HEIC, save it as JPEG and try again");
  const photo: Photo = {
    id,
    weddingId: w.id,
    key: `${base}.${EXT[file.type] ?? "jpg"}`,
    contentType: file.type,
    source,
    // Nothing reaches the shared album until the couple approves it.
    status: "pending",
    uploaderName: str(uploaderName, 60) || undefined,
    matchState: "pending",
    createdAt: new Date().toISOString(),
  };
  await files.put(photo.key, file.body, file.type);
  if (source === "story") return { photo, matched: 0, matching: "skipped" as MatchState, duplicate: false };
  photo.thumbKey = `${base}-thumb.jpg`;
  photo.previewKey = `${base}-preview.jpg`;
  await files.put(photo.thumbKey, previews.thumb, "image/jpeg");
  await files.put(photo.previewKey, previews.preview, "image/jpeg");
  await store.savePhoto(photo);
  return { photo, duplicate: false, ...(await matchPhoto(w, id, file, false)) };
}

/** Works through failed matches a few at a time; the dashboard calls it until nothing is left or nothing improves. */
export async function retryMatching(w: Wedding, batch = 5) {
  const { store, files } = await services();
  const [guests, photos] = await Promise.all([store.listGuests(w.id), store.listPhotos(w.id)]);
  const todoGuests = guests.filter((g) => g.selfieKey && unmatched(g));
  const todoPhotos = photos.filter(unmatched);
  let fixed = 0;
  let tried = 0;
  for (const g of todoGuests.slice(0, batch)) {
    tried++;
    const f = await files.get(g.selfieKey!);
    if (!f) continue;
    if ((await matchGuest(w, g, { body: f.body, type: f.contentType }, true)).matching === "done") fixed++;
  }
  for (const p of todoPhotos.slice(0, batch - tried)) {
    const f = await files.get(p.key);
    if (f && (await matchPhoto(w, p.id, { body: f.body, type: f.contentType }, true)).matching !== "failed") fixed++;
  }
  return { fixed, remaining: todoGuests.length + todoPhotos.length - fixed };
}

export async function setPhotoStatus(w: Wedding, photoIds: string[], status: PhotoStatus) {
  const { store } = await services();
  for (const id of photoIds) {
    const p = await store.getPhoto(w.id, id);
    if (p) await store.savePhoto({ ...p, status });
  }
}

export async function deletePhoto(w: Wedding, photoId: string) {
  const { store, files, faces } = await services();
  const p = await store.getPhoto(w.id, photoId);
  if (!p) return;
  await faces.removePhoto(w.id, photoId);
  await store.deletePhoto(w.id, photoId);
  await Promise.all([p.key, p.thumbKey, p.previewKey].map((k) => k && files.remove(k)));
}

export async function guestPhotos(w: Wedding, guestId: string) {
  const { store } = await services();
  const guest = await store.getGuest(w.id, guestId);
  if (!guest) return null;
  const [matches, photos] = await Promise.all([store.listMatches(w.id), store.listPhotos(w.id)]);
  const mine = new Set(matches.filter((m) => m.guestId === guestId).map((m) => m.photoId));
  return {
    guest,
    photos: photos.filter((p) => mine.has(p.id) && p.status !== "hidden").sort(byDate),
  };
}

export type AlbumStage = "before" | "waiting" | "ready";

/** The shared album, and whether guests are still waiting for the photographer's photos. */
export async function commonAlbum(w: Wedding): Promise<{ album: Photo[]; stage: AlbumStage }> {
  const { store } = await services();
  const photos = await store.listPhotos(w.id);
  const stage = photos.some((p) => p.source === "photographer") ? "ready" : Date.now() < lastEvent(w) ? "before" : "waiting";
  return { album: photos.filter((p) => p.status === "approved").sort(byDate), stage };
}

/** Guest withdraws consent: selfie file, face data and matches all go. */
export async function removeSelfie(w: Wedding, guestId: string) {
  const { store, files, faces } = await services();
  const g = await store.getGuest(w.id, guestId);
  if (!g) return false;
  await faces.removeGuest(w.id, guestId);
  await store.removeMatches(w.id, { guestId });
  if (g.selfieKey) await files.remove(g.selfieKey);
  await store.saveGuest({ ...g, selfieKey: undefined, consent: false, consentAt: undefined, matchState: undefined });
  return true;
}

export async function dashboardData(w: Wedding) {
  const { store, faces, files } = await services();
  const [guests, photos, matches] = await Promise.all([
    store.listGuests(w.id),
    store.listPhotos(w.id),
    store.listMatches(w.id),
  ]);
  const perGuest: Record<string, number> = {};
  const perPhoto: Record<string, number> = {};
  for (const m of matches) {
    perGuest[m.guestId] = (perGuest[m.guestId] ?? 0) + 1;
    perPhoto[m.photoId] = (perPhoto[m.photoId] ?? 0) + 1;
  }
  return {
    guests: guests.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    photos: photos.sort(byDate),
    perGuest,
    perPhoto,
    unmatched: guests.filter((g) => g.selfieKey && unmatched(g)).length + photos.filter(unmatched).length,
    faceData: {
      days: retentionDays(),
      deleteOn: new Date(faceDataDeleteAt(w)).toISOString(),
      deleted: !!w.faceDataDeletedAt,
    },
    backends: { store: store.name, files: files.name, faces: faces.name },
  };
}

function byDate(a: Photo, b: Photo) {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

export function fileUrl(key: string) {
  return `/api/files/${key}`;
}

/** Links for one photo: small for grids, screen-size for viewing, original for download. */
export function photoUrls(p: Photo) {
  return { url: fileUrl(p.key), thumb: fileUrl(p.thumbKey ?? p.key), preview: fileUrl(p.previewKey ?? p.key) };
}
