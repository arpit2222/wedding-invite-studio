import type { Services } from "./services";
import type { Guest, Photo, Wedding } from "./types";
import { sceneSvg, selfieSvg, storySvg, type Figure, type SceneName } from "./svgArt";

export const DEMO_SLUG = "arjun-weds-myra";
export const DEMO_GUEST_ID = "demo-riya";

const GROOM: Figure = { outfit: "#f5e6c8", skin: "#c68642", kind: "groom" };
const BRIDE: Figure = { outfit: "#b91c1c", skin: "#e0ac69", kind: "bride" };

const GUESTS = [
  { id: "demo-riya", name: "Riya Mehta", outfit: "#0ea5a4" },
  { id: "demo-kabir", name: "Kabir Malhotra", outfit: "#2563eb" },
  { id: "demo-neha", name: "Neha Gupta", outfit: "#db2777" },
  { id: "demo-vikram", name: "Vikram Rao", outfit: "#65a30d" },
  { id: "demo-aanya", name: "Aanya Kapoor", outfit: "#9333ea" },
  { id: "demo-rohan", name: "Rohan Verma", outfit: "#ea580c" },
];

// scene, guests in it, couple in it?, status, source, caption
const SHOTS: [SceneName, string[], boolean, Photo["status"], Photo["source"], string][] = [
  ["haldi", ["demo-riya", "demo-neha"], true, "approved", "photographer", "Haldi · 23 Jan"],
  ["haldi", ["demo-kabir", "demo-rohan", "demo-vikram"], false, "approved", "photographer", "Haldi · 23 Jan"],
  ["haldi", ["demo-riya", "demo-aanya"], false, "approved", "guest", "Haldi · 23 Jan"],
  ["mehendi", ["demo-neha", "demo-aanya", "demo-riya"], false, "approved", "photographer", "Mehendi · 23 Jan"],
  ["mehendi", [], true, "approved", "photographer", "Mehendi · 23 Jan"],
  ["mehendi", ["demo-vikram"], false, "pending", "guest", "Mehendi · 23 Jan"],
  ["sangeet", ["demo-kabir", "demo-riya", "demo-rohan", "demo-neha"], false, "approved", "photographer", "Sangeet · 23 Jan"],
  ["sangeet", ["demo-aanya", "demo-kabir"], true, "approved", "photographer", "Sangeet · 23 Jan"],
  ["sangeet", ["demo-riya"], false, "pending", "guest", "Sangeet · 23 Jan"],
  ["pheras", [], true, "approved", "photographer", "Pheras · 24 Jan"],
  ["pheras", ["demo-vikram", "demo-neha"], true, "approved", "photographer", "Pheras · 24 Jan"],
  ["pheras", ["demo-riya", "demo-kabir"], false, "approved", "photographer", "Pheras · 24 Jan"],
  ["reception", ["demo-rohan", "demo-aanya", "demo-vikram"], true, "approved", "photographer", "Reception · 25 Jan"],
  ["reception", ["demo-riya", "demo-neha", "demo-kabir"], true, "approved", "photographer", "Reception · 25 Jan"],
  ["reception", ["demo-rohan"], false, "hidden", "guest", "Reception · 25 Jan"],
];

const svg = (s: string) => Buffer.from(s, "utf8");
const SVG = "image/svg+xml";

export async function seedDemo({ store, files }: Pick<Services, "store" | "files">) {
  if (await store.getWedding(DEMO_SLUG)) return;
  const now = new Date().toISOString();
  const id = "demowed01";

  const storyKeys: string[] = [];
  for (let i = 0; i < 3; i++) {
    const key = `weddings/${id}/story/story-${i + 1}.svg`;
    await files.put(key, svg(storySvg(i)), SVG);
    storyKeys.push(key);
  }

  const wedding: Wedding = {
    id,
    slug: DEMO_SLUG,
    theme: "midnight-city",
    partnerA: { name: "Arjun", family: "Sharma" },
    partnerB: { name: "Myra", family: "Kapoor" },
    presenter: "The Sharma & Kapoor families present",
    teaser: "",
    closingLine: "",
    hashtag: "#ArjunMeetsMyra",
    date: "2027-01-24T19:00",
    timeZone: "Asia/Kolkata",
    functions: [
      { id: "haldi", name: "Haldi", datetime: "2027-01-23T10:30", place: "Poolside Lawn", note: "Wear yellow" },
      { id: "mehendi", name: "Mehendi", datetime: "2027-01-23T16:00", place: "Garden Courtyard" },
      { id: "sangeet", name: "Sangeet", datetime: "2027-01-23T20:00", place: "Grand Ballroom", note: "Dance floor opens at 9" },
      { id: "pheras", name: "Wedding & Pheras", datetime: "2027-01-24T19:00", place: "Main Lawn" },
      { id: "reception", name: "Reception", datetime: "2027-01-25T20:00", place: "Grand Ballroom" },
    ],
    venue: {
      name: "Aravalli Grand Lawns (sample venue)",
      address: "Sohna Road, Gurugram, Haryana",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Sohna+Road+Gurugram",
    },
    cast: [
      { name: "Mr. & Mrs. Sharma", role: "Groom's parents" },
      { name: "Mr. & Mrs. Kapoor", role: "Bride's parents" },
      { name: "Dadi ji", role: "Head of mithai security" },
      { name: "Kabir", role: "Best man" },
      { name: "Aanya", role: "Sangeet choreographer" },
    ],
    storyPhotos: storyKeys,
    brand: { studioName: "Lens & Lights Studio (sample)", contact: "" },
    photographerKey: "demo-photographer-key",
    createdAt: now,
    updatedAt: now,
  };
  await store.saveWedding(wedding);

  for (const g of GUESTS) {
    const selfieKey = `weddings/${id}/selfies/${g.id}.svg`;
    await files.put(selfieKey, svg(selfieSvg({ outfit: g.outfit }, g.id)), SVG);
    const guest: Guest = {
      id: g.id,
      weddingId: id,
      name: g.name,
      phone: "",
      attending: "yes",
      headcount: g.id === "demo-vikram" ? 3 : 1,
      functionIds: wedding.functions.map((f) => f.id),
      selfieKey,
      consent: true,
      consentAt: now,
      createdAt: now,
    };
    await store.saveGuest(guest);
  }

  const colour = Object.fromEntries(GUESTS.map((g) => [g.id, g.outfit]));
  let n = 0;
  for (const [scene, who, couple, status, source, caption] of SHOTS) {
    n++;
    const photoId = `demophoto${String(n).padStart(2, "0")}`;
    const figures: Figure[] = who.map((gid) => ({ outfit: colour[gid] }));
    if (couple) figures.splice(Math.floor(figures.length / 2), 0, GROOM, BRIDE);
    const key = `weddings/${id}/photos/${photoId}.svg`;
    await files.put(key, svg(sceneSvg(scene, figures, photoId, caption)), SVG);
    await store.savePhoto({
      id: photoId,
      weddingId: id,
      key,
      contentType: SVG,
      source,
      status,
      uploaderName: source === "guest" ? "Guest upload" : "Lens & Lights Studio",
      caption,
      demoFaces: who,
      createdAt: now,
    });
    await store.addMatches(who.map((guestId) => ({ weddingId: id, photoId, guestId, similarity: 99 })));
  }
}
