import { handle, notFound } from "@/lib/api";
import { fileUrl, getWedding, guestPhotos } from "@/lib/weddings";

/** The guest id is an unguessable token, so knowing it is what lets a guest see their photos. */
export async function GET(_req: Request, ctx: RouteContext<"/api/weddings/[slug]/guests/[guestId]/photos">) {
  const { slug, guestId } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    const res = await guestPhotos(w, guestId);
    if (!res) return notFound();
    return Response.json({
      guest: { name: res.guest.name, hasSelfie: !!res.guest.selfieKey },
      photos: res.photos.map((p) => ({ id: p.id, url: fileUrl(p.key), caption: p.caption ?? "" })),
    });
  });
}
