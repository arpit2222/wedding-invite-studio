import { handle, notFound } from "@/lib/api";
import { isAdminRequest, safeEqual, unauthorized } from "@/lib/auth";
import { fileUrl, getWedding, photoArrived, readImage, uploadPhoto, UserError } from "@/lib/weddings";
import type { PhotoSource, Wedding } from "@/lib/types";

function mayUploadAsPhotographer(req: Request, w: Wedding, key: string) {
  return isAdminRequest(req) || (!!key && safeEqual(key, w.photographerKey));
}

/** GET ?sha256=…&source=… says whether that exact file already arrived, so an upload can resume. */
export async function GET(req: Request, ctx: RouteContext<"/api/weddings/[slug]/photos">) {
  const { slug } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    const q = new URL(req.url).searchParams;
    const source: PhotoSource = q.get("source") === "photographer" ? "photographer" : "guest";
    if (source === "photographer" && !mayUploadAsPhotographer(req, w, req.headers.get("x-photographer-key") ?? "")) return unauthorized();
    const sha256 = q.get("sha256") ?? "";
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new UserError("Bad checksum");
    return Response.json({ arrived: await photoArrived(w, source, sha256) });
  });
}

/**
 * One photo per request, so big batches show progress and a failure only costs one file.
 * source=guest is open (QR upload); source=photographer needs the photographer key or the
 * dashboard; source=story needs the dashboard.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/weddings/[slug]/photos">) {
  const { slug } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    const form = await req.formData();
    const source = String(form.get("source") ?? "guest") as PhotoSource;
    const key = String(form.get("key") ?? "");
    if (source === "photographer" && !mayUploadAsPhotographer(req, w, key)) return unauthorized();
    if (source === "story" && !isAdminRequest(req)) return unauthorized();
    if (!["guest", "photographer", "story"].includes(source)) throw new UserError("Unknown upload type");
    const file = await readImage(form.get("file") as File | null);
    if (!file) throw new UserError("No photo attached");
    const { photo, matched, matching, duplicate } = await uploadPhoto(w, file, source, String(form.get("uploaderName") ?? ""));
    return Response.json({ id: photo.id, key: photo.key, url: fileUrl(photo.key), matched, matching, duplicate }, { status: 201 });
  });
}
