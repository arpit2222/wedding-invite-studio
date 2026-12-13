import { promises as fs } from "fs";
import path from "path";
import type { FaceMatch, Guest, Photo, Wedding } from "../types";
import type { Store } from "./types";

interface Db {
  weddings: Wedding[];
  guests: Guest[];
  photos: Photo[];
  matches: FaceMatch[];
}

const empty = (): Db => ({ weddings: [], guests: [], photos: [], matches: [] });

/** JSON-file store for local demos. Not for serverless deploys (read-only disk). */
export class LocalStore implements Store {
  readonly name = "local" as const;
  private db: Db | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private file: string;

  constructor(dataDir: string) {
    this.file = path.join(dataDir, "db.json");
  }

  private async load(): Promise<Db> {
    if (this.db) return this.db;
    try {
      this.db = { ...empty(), ...JSON.parse(await fs.readFile(this.file, "utf8")) };
    } catch {
      this.db = empty();
    }
    return this.db!;
  }

  /** Serialise writes so bulk uploads can't clobber each other. */
  private mutate(fn: (db: Db) => void): Promise<void> {
    const run = this.queue.then(async () => {
      const db = await this.load();
      fn(db);
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(db, null, 2));
      await fs.rename(tmp, this.file);
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async listWeddings() {
    return [...(await this.load()).weddings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async getWedding(slug: string) {
    return (await this.load()).weddings.find((w) => w.slug === slug) ?? null;
  }
  saveWedding(w: Wedding) {
    return this.mutate((db) => upsert(db.weddings, w, (x) => x.id === w.id));
  }
  deleteWedding(id: string) {
    return this.mutate((db) => {
      db.weddings = db.weddings.filter((w) => w.id !== id);
      db.guests = db.guests.filter((g) => g.weddingId !== id);
      db.photos = db.photos.filter((p) => p.weddingId !== id);
      db.matches = db.matches.filter((m) => m.weddingId !== id);
    });
  }

  async listGuests(weddingId: string) {
    return (await this.load()).guests.filter((g) => g.weddingId === weddingId);
  }
  async getGuest(weddingId: string, guestId: string) {
    return (await this.load()).guests.find((g) => g.weddingId === weddingId && g.id === guestId) ?? null;
  }
  saveGuest(g: Guest) {
    return this.mutate((db) => upsert(db.guests, g, (x) => x.id === g.id));
  }

  async listPhotos(weddingId: string) {
    return (await this.load()).photos.filter((p) => p.weddingId === weddingId);
  }
  async getPhoto(weddingId: string, photoId: string) {
    return (await this.load()).photos.find((p) => p.weddingId === weddingId && p.id === photoId) ?? null;
  }
  savePhoto(p: Photo) {
    return this.mutate((db) => upsert(db.photos, p, (x) => x.id === p.id));
  }
  deletePhoto(weddingId: string, photoId: string) {
    return this.mutate((db) => {
      db.photos = db.photos.filter((p) => !(p.weddingId === weddingId && p.id === photoId));
      db.matches = db.matches.filter((m) => !(m.weddingId === weddingId && m.photoId === photoId));
    });
  }

  async listMatches(weddingId: string) {
    return (await this.load()).matches.filter((m) => m.weddingId === weddingId);
  }
  addMatches(matches: FaceMatch[]) {
    if (!matches.length) return Promise.resolve();
    return this.mutate((db) => {
      for (const m of matches) {
        upsert(db.matches, m, (x) => x.photoId === m.photoId && x.guestId === m.guestId);
      }
    });
  }
  removeMatches(weddingId: string, by: { guestId?: string; photoId?: string }) {
    return this.mutate((db) => {
      db.matches = db.matches.filter(
        (m) =>
          !(
            m.weddingId === weddingId &&
            (by.guestId === undefined || m.guestId === by.guestId) &&
            (by.photoId === undefined || m.photoId === by.photoId)
          ),
      );
    });
  }
}

function upsert<T>(list: T[], item: T, same: (x: T) => boolean) {
  const i = list.findIndex(same);
  if (i >= 0) list[i] = item;
  else list.push(item);
}
