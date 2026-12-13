"use client";

import { motion } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";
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

export { fmtLongDate, fmtShortDate, fmtTime, fmtWeekday, fmtMonth, dateParts, zonedToUtc } from "@/lib/dates";
import { zonedToUtc } from "@/lib/dates";

/** A one-second clock. The server snapshot is null, so the countdown fills in after hydration. */
function subscribeClock(cb: () => void) {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
}
const clockSecond = () => Math.floor(Date.now() / 1000) * 1000;

export function useCountdown(local: string, timeZone: string) {
  const now = useSyncExternalStore(subscribeClock, clockSecond, () => null);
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
