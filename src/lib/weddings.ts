import "server-only";
import { newId, slugify } from "./ids";
import { services } from "./services";
import { isThemeId } from "./themes";
import type { Attending, Guest, Photo, PhotoSource, PhotoStatus, Wedding, WeddingFunction } from "./types";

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
  },
  selfie: UploadedFile | null,
) {
  const name = str(input.name, 80);
  if (!name) throw new UserError("Please add your name");
  const { store, files, faces } = await services();
  const now = new Date().toISOString();
  const attending: Attending = input.attending === "no" || input.attending === "maybe" ? input.attending : "yes";
  const guest: Guest = {
    id: newId(16),
    weddingId: w.id,
    name,
    phone: str(input.phone, 20).replace(/[^\d+]/g, ""),
    attending,
    headcount: Math.min(20, Math.max(0, Math.round(Number(input.headcount) || 1))),
    functionIds: input.functionIds.filter((id) => w.functions.some((f) => f.id === id)),
    message: str(input.message, 500),
    consent: !!(input.consent && selfie),
    createdAt: now,
  };

  let matched = 0;
  // The selfie is only stored, and only searched, when the guest ticked consent.
  if (selfie && input.consent) {
    guest.selfieKey = `weddings/${w.id}/selfies/${guest.id}.${EXT[selfie.type] ?? "jpg"}`;
    guest.consentAt = now;
    await files.put(guest.selfieKey, selfie.body, selfie.type);
    await store.saveGuest(guest);
    const hits = await faces.indexGuestSelfie(w.id, guest.id, selfie.body, selfie.type);
    await store.addMatches(hits.map((h) => ({ weddingId: w.id, photoId: h.photoId, guestId: guest.id, similarity: h.similarity })));
    matched = hits.length;
  } else {
    await store.saveGuest(guest);
  }
  return { guest, matched };
}

export async function uploadPhoto(w: Wedding, file: UploadedFile, source: PhotoSource, uploaderName?: string) {
  const { store, files, faces } = await services();
  const id = newId(14);
  const folder = source === "story" ? "story" : "photos";
  const photo: Photo = {
    id,
    weddingId: w.id,
    key: `weddings/${w.id}/${folder}/${id}.${EXT[file.type] ?? "jpg"}`,
    contentType: file.type,
    source,
    // Nothing reaches the shared album until the couple approves it.
    status: "pending",
    uploaderName: str(uploaderName, 60) || undefined,
    createdAt: new Date().toISOString(),
  };
  await files.put(photo.key, file.body, file.type);
  if (source === "story") return { photo, matched: 0 };
  await store.savePhoto(photo);
  const hits = await faces.indexPhoto(w.id, id, file.body, file.type);
  await store.addMatches(hits.map((h) => ({ weddingId: w.id, photoId: id, guestId: h.guestId, similarity: h.similarity })));
  return { photo, matched: hits.length };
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
  await files.remove(p.key);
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

export async function commonAlbum(w: Wedding) {
  const { store } = await services();
  return (await store.listPhotos(w.id)).filter((p) => p.status === "approved").sort(byDate);
}

/** Guest withdraws consent: selfie file, face data and matches all go. */
export async function removeSelfie(w: Wedding, guestId: string) {
  const { store, files, faces } = await services();
  const g = await store.getGuest(w.id, guestId);
  if (!g) return false;
  await faces.removeGuest(w.id, guestId);
  await store.removeMatches(w.id, { guestId });
  if (g.selfieKey) await files.remove(g.selfieKey);
  await store.saveGuest({ ...g, selfieKey: undefined, consent: false, consentAt: undefined });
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
    backends: { store: store.name, files: files.name, faces: faces.name },
  };
}

function byDate(a: Photo, b: Photo) {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

export function fileUrl(key: string) {
  return `/api/files/${key}`;
}
