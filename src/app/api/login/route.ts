import { ADMIN_COOKIE, adminToken, safeEqual } from "@/lib/auth";

export async function POST(req: Request) {
  const expected = process.env.ADMIN_KEY;
  const { key } = await req.json().catch(() => ({ key: "" }));
  if (!expected || typeof key !== "string" || !safeEqual(key, expected)) {
    return Response.json({ error: "That key didn't match" }, { status: 401 });
  }
  const res = Response.json({ ok: true });
  res.headers.append(
    "Set-Cookie",
    `${ADMIN_COOKIE}=${adminToken(expected)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return res;
}
