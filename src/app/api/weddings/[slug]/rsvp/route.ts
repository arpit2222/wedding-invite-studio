import { handle, notFound } from "@/lib/api";
import { getWedding, readImage, submitRsvp } from "@/lib/weddings";

export async function POST(req: Request, ctx: RouteContext<"/api/weddings/[slug]/rsvp">) {
  const { slug } = await ctx.params;
  return handle(async () => {
    const w = await getWedding(slug);
    if (!w) return notFound();
    const form = await req.formData();
    const selfie = await readImage(form.get("selfie") as File | null);
    const { guest, matched } = await submitRsvp(
      w,
      {
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        attending: String(form.get("attending") ?? "yes"),
        headcount: Number(form.get("headcount") ?? 1),
        functionIds: form.getAll("functionIds").map(String),
        message: String(form.get("message") ?? ""),
        consent: form.get("consent") === "yes",
        guestId: String(form.get("guestId") ?? ""),
        submissionId: String(form.get("submissionId") ?? ""),
      },
      selfie,
    );
    return Response.json({ guestId: guest.id, consent: guest.consent && !!guest.selfieKey, matched }, { status: 201 });
  });
}
