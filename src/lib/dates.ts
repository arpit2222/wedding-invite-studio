/* ---------- dates: wedding times are stored as local "YYYY-MM-DDTHH:mm" ---------- */

function split(local: string) {
  const [d, t = "00:00"] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return { y, m, day, h, mi };
}

/** A Date whose UTC fields equal the local wall time, for formatting with timeZone UTC. */
function wall(local: string) {
  const { y, m, day, h, mi } = split(local);
  return new Date(Date.UTC(y, (m || 1) - 1, day || 1, h || 0, mi || 0));
}

const fmt = (local: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...o }).format(wall(local));

export const fmtLongDate = (l: string) => fmt(l, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtShortDate = (l: string) => fmt(l, { weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (l: string) => fmt(l, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
export const fmtWeekday = (l: string) => fmt(l, { weekday: "long" });
export const fmtMonth = (l: string) => fmt(l, { month: "long" });
export function dateParts(l: string) {
  const { y, m, day } = split(l);
  const p = (n: number) => String(n).padStart(2, "0");
  return { dd: p(day), mm: p(m), yyyy: String(y), yy: String(y).slice(2) };
}

/** Convert local wall time in an IANA zone to an absolute instant. */
export function zonedToUtc(local: string, timeZone: string): number {
  const guess = wall(local).getTime();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asIfUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return guess - (asIfUtc - guess);
}

