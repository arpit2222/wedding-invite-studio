"use client";

import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import type { Wedding } from "@/lib/types";

export interface InviteLinks {
  rsvp: string;
  photos: string;
  upload: string;
}

export interface ThemeProps {
  wedding: Wedding;
  links: InviteLinks;
  storyUrls: string[];
}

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

export function useCountdown(local: string, timeZone: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return null;
  const diff = Math.max(0, zonedToUtc(local, timeZone) - now);
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: diff === 0,
  };
}

export const pad2 = (n: number | undefined) => (n === undefined ? "--" : String(n).padStart(2, "0"));

/* ---------- motion helpers ---------- */

export function Reveal({
  children,
  delay = 0,
  y = 40,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Deterministic pseudo-random numbers so server and client render the same decorations. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function initials(w: Wedding) {
  return `${w.partnerA.name.charAt(0)}${w.partnerB.name.charAt(0)}`.toUpperCase();
}

export function BrandFooter({ wedding, className }: { wedding: Wedding; className?: string }) {
  return (
    <footer className={`py-8 text-center text-xs tracking-widest uppercase opacity-60 ${className ?? ""}`}>
      Invite by {wedding.brand.studioName}
      {wedding.brand.contact ? ` · ${wedding.brand.contact}` : ""}
    </footer>
  );
}

export function PhotoPromise({ links, className }: { links: InviteLinks; className?: string }) {
  return (
    <p className={`mx-auto max-w-sm text-sm leading-relaxed opacity-80 ${className ?? ""}`}>
      Add a selfie to your RSVP and you&apos;ll get every wedding photo you&apos;re in, delivered to your phone. Already
      sent one?{" "}
      <a href={links.photos} className="underline underline-offset-4">
        See your photos
      </a>
      .
    </p>
  );
}
