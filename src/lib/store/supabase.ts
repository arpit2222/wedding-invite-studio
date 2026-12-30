import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FaceMatch, Guest, Photo, Wedding } from "../types";
import type { Store } from "./types";

/**
 * Supabase adapter. Rows keep the full record in a `data` jsonb column so the
 * schema stays small (see supabase/schema.sql). Uses the service-role key on
 * the server only; RLS is on with no public policies.
 */
export class SupabaseStore implements Store {
  readonly name = "supabase" as const;
  private sb: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.sb = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }

  private async rows<T>(table: string, filter: Record<string, string>): Promise<T[]> {
    const rows = await allPages<{ data: T }>((from, to) => {
      let q = this.sb.from(table).select("data");
      for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
      return q.order("id").range(from, to);
    });
    return rows.map((r) => r.data);
  }

  async listWeddings() {
    const { data, error } = await this.sb.from("weddings").select("data").order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r: { data: Wedding }) => r.data);
  }
  async getWedding(slug: string) {
    return (await this.rows<Wedding>("weddings", { slug }))[0] ?? null;
  }
  async saveWedding(w: Wedding) {
    const { error } = await this.sb
      .from("weddings")
      .upsert({ id: w.id, slug: w.slug, data: w, created_at: w.createdAt, updated_at: w.updatedAt });
    if (error) throw error;
  }
  async deleteWedding(id: string) {
    const { error } = await this.sb.from("weddings").delete().eq("id", id);
    if (error) throw error;
  }

  listGuests(weddingId: string) {
    return this.rows<Guest>("guests", { wedding_id: weddingId });
  }
  async getGuest(weddingId: string, guestId: string) {
    return (await this.rows<Guest>("guests", { wedding_id: weddingId, id: guestId }))[0] ?? null;
  }
  async saveGuest(g: Guest) {
    const { error } = await this.sb
      .from("guests")
      .upsert({ id: g.id, wedding_id: g.weddingId, data: g, created_at: g.createdAt });
    if (error) throw error;
  }

  listPhotos(weddingId: string) {
    return this.rows<Photo>("photos", { wedding_id: weddingId });
  }
  async getPhoto(weddingId: string, photoId: string) {
    return (await this.rows<Photo>("photos", { wedding_id: weddingId, id: photoId }))[0] ?? null;
  }
  async savePhoto(p: Photo) {
    const { error } = await this.sb
      .from("photos")
      .upsert({ id: p.id, wedding_id: p.weddingId, data: p, created_at: p.createdAt });
    if (error) throw error;
  }
  async deletePhoto(weddingId: string, photoId: string) {
    const { error } = await this.sb.from("photos").delete().eq("wedding_id", weddingId).eq("id", photoId);
    if (error) throw error;
  }

  async listMatches(weddingId: string) {
    const rows = await allPages<{ wedding_id: string; photo_id: string; guest_id: string; similarity: number }>((from, to) =>
      this.sb
        .from("face_matches")
        .select("wedding_id, photo_id, guest_id, similarity")
        .eq("wedding_id", weddingId)
        .order("photo_id")
        .order("guest_id")
        .range(from, to),
    );
    return rows.map((r) => ({ weddingId: r.wedding_id, photoId: r.photo_id, guestId: r.guest_id, similarity: r.similarity }));
  }
  async addMatches(matches: FaceMatch[]) {
    if (!matches.length) return;
    const { error } = await this.sb.from("face_matches").upsert(
      matches.map((m) => ({
        wedding_id: m.weddingId,
        photo_id: m.photoId,
        guest_id: m.guestId,
        similarity: m.similarity,
      })),
    );
    if (error) throw error;
  }
  async removeMatches(weddingId: string, by: { guestId?: string; photoId?: string }) {
    let q = this.sb.from("face_matches").delete().eq("wedding_id", weddingId);
    if (by.guestId) q = q.eq("guest_id", by.guestId);
    if (by.photoId) q = q.eq("photo_id", by.photoId);
    const { error } = await q;
    if (error) throw error;
  }
}

const PAGE = 1000;

/** Supabase caps the rows in one response, so read long lists in pages until one comes back empty. */
async function allPages<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const { data, error } = await page(out.length, out.length + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (!rows.length) return out;
  }
}
