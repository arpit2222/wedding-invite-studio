import { handle, notFound } from "@/lib/api";
import { isAdminRequest, unauthorized } from "@/lib/auth";
import { getWedding, retryMatching } from "@/lib/weddings";

/** Tries face matching again for a few photos and selfies where it failed. */
export async function POST(req: Request, ctx: RouteContext<"/api/weddings/[slug]/rematch">) {
  if (!isAdminRequest(req)) return unauthorized();
  const { slug } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    return w ? Response.json(await retryMatching(w)) : notFound();
  });
}
