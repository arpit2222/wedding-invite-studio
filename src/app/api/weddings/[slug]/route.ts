import { handle, notFound } from "@/lib/api";
import { isAdminRequest, unauthorized } from "@/lib/auth";
import { getWedding, updateWedding } from "@/lib/weddings";

export async function GET(req: Request, ctx: RouteContext<"/api/weddings/[slug]">) {
  if (!isAdminRequest(req)) return unauthorized();
  const { slug } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    return w ? Response.json({ wedding: w }) : notFound();
  });
}

export async function PUT(req: Request, ctx: RouteContext<"/api/weddings/[slug]">) {
  if (!isAdminRequest(req)) return unauthorized();
  const { slug } = await ctx.params;
  return handle(async () => Response.json({ wedding: await updateWedding(slug, await req.json()) }));
}
