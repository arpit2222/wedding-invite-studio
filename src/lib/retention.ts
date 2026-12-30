import "server-only";
import { zonedToUtc } from "./dates";
import type { Wedding } from "./types";

const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 90;

/** Days after the last function that selfies and face data are kept. Set FACE_DATA_RETENTION_DAYS to change it. */
export function retentionDays(): number {
  const n = Number(process.env.FACE_DATA_RETENTION_DAYS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAYS;
}

export function lastEvent(w: Wedding): number {
  return Math.max(...[w.date, ...w.functions.map((f) => f.datetime)].map((d) => zonedToUtc(d, w.timeZone)));
}

export function faceDataDeleteAt(w: Wedding): number {
  return lastEvent(w) + retentionDays() * DAY;
}

/** Past this point no new face data is collected, and what exists is deleted. */
export function faceDataExpired(w: Wedding, now = Date.now()): boolean {
  return now >= faceDataDeleteAt(w);
}
