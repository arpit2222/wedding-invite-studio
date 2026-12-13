import { isAdminRequest } from "@/lib/auth";
import { services } from "@/lib/services";

export async function GET(req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const { key: parts } = await ctx.params;
  const key = parts.join("/");
  // Selfies are only for face matching; never serve them publicly.
  if (key.includes("/selfies/") && !isAdminRequest(req)) return new Response("Not found", { status: 404 });
  const { files } = await services();
  let file;
  try {
    file = await files.get(key);
  } catch {
    file = null;
  }
  if (!file) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": file.contentType,
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  };
  // SVGs only come from the seed, but sandbox them anyway.
  if (file.contentType.includes("svg")) headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'";
  if (new URL(req.url).searchParams.has("download")) {
    headers["Content-Disposition"] = `attachment; filename="${key.split("/").pop()}"`;
  }
  return new Response(new Uint8Array(file.body), { headers });
}
