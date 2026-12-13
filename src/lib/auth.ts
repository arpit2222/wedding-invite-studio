import "server-only";
import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "wis_admin";

/** When ADMIN_KEY is unset (local demo) the dashboard is open. Set it before sharing a deployed link. */
export function adminRequired() {
  return !!process.env.ADMIN_KEY;
}

export function adminToken(key: string) {
  return createHash("sha256").update(`wis:${key}`).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function tokenOk(token: string | undefined) {
  const key = process.env.ADMIN_KEY;
  if (!key) return true;
  return !!token && safeEqual(token, adminToken(key));
}

export async function isAdmin(): Promise<boolean> {
  return tokenOk((await cookies()).get(ADMIN_COOKIE)?.value);
}

export function isAdminRequest(req: Request): boolean {
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`));
  return tokenOk(m?.[1]);
}

export function unauthorized() {
  return Response.json({ error: "Sign in to the dashboard first" }, { status: 401 });
}
