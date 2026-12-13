import { handle, notFound } from "@/lib/api";
import { getWedding, removeSelfie } from "@/lib/weddings";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/weddings/[slug]/guests/[guestId]/selfie">) {
  const { slug, guestId } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    return (await removeSelfie(w, guestId)) ? Response.json({ ok: true }) : notFound();
  });
}
