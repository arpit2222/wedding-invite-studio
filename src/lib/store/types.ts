import type { FaceMatch, Guest, Photo, Wedding } from "../types";

/** Database layer. The local JSON adapter runs the demo; the Supabase adapter is for deploys. */
export interface Store {
  readonly name: "local" | "supabase";
  listWeddings(): Promise<Wedding[]>;
  getWedding(slug: string): Promise<Wedding | null>;
  saveWedding(w: Wedding): Promise<void>;
  deleteWedding(id: string): Promise<void>;

  listGuests(weddingId: string): Promise<Guest[]>;
  getGuest(weddingId: string, guestId: string): Promise<Guest | null>;
  saveGuest(g: Guest): Promise<void>;

  listPhotos(weddingId: string): Promise<Photo[]>;
  getPhoto(weddingId: string, photoId: string): Promise<Photo | null>;
  savePhoto(p: Photo): Promise<void>;
  deletePhoto(weddingId: string, photoId: string): Promise<void>;

  listMatches(weddingId: string): Promise<FaceMatch[]>;
  addMatches(matches: FaceMatch[]): Promise<void>;
  removeMatches(weddingId: string, by: { guestId?: string; photoId?: string }): Promise<void>;
}
