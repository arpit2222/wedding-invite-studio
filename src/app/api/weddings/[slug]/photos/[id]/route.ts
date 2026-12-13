import { handle, notFound } from "@/lib/api";
import { isAdminRequest, unauthorized } from "@/lib/auth";
import { deletePhoto, getWedding, setPhotoStatus, UserError } from "@/lib/weddings";

/** PATCH /photos/<id> {status}; use id "bulk" with {ids, status} for many. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/weddings/[slug]/photos/[id]">) {
  if (!isAdminRequest(req)) return unauthorized();
  const { slug, id } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    const body = await req.json();
    if (!["approved", "pending", "hidden"].includes(body.status)) throw new UserError("Bad status");
    const ids: string[] = id === "bulk" && Array.isArray(body.ids) ? body.ids.map(String) : [id];
    await setPhotoStatus(w, ids, body.status);
    return Response.json({ ok: true });
  });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/weddings/[slug]/photos/[id]">) {
  if (!isAdminRequest(req)) return unauthorized();
  const { slug, id } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    await deletePhoto(w, id);
    return Response.json({ ok: true });
  });
}
