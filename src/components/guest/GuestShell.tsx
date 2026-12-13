import Link from "next/link";
import type { ReactNode } from "react";
import { themeMeta } from "@/lib/themes";
import type { Wedding } from "@/lib/types";

const FONT: Record<string, string> = {
  "midnight-city": "font-display tracking-wide",
  "bollywood-premiere": "font-cinzel font-bold",
  "cricket-final": "font-teko tracking-wide uppercase",
};

/** Themed frame for guest pages, so RSVP, upload and gallery feel like part of the invite. */
export default function GuestShell({ wedding: w, title, children }: { wedding: Wedding; title: string; children: ReactNode }) {
  const [bg, accent, text] = themeMeta(w.theme).swatch;
  const light = w.theme === "cricket-final" ? "#ffffff" : text;
  const onAccent = w.theme === "midnight-city" ? "#ffffff" : w.theme === "bollywood-premiere" ? bg : "#000000";
  return (
    <main className="min-h-screen" style={{ background: bg, color: light, ["--accent" as string]: accent, ["--on-accent" as string]: onAccent }}>
      <div className="mx-auto max-w-2xl px-5 py-10">
        <Link href={`/w/${w.slug}`} className="text-xs tracking-[0.3em] uppercase opacity-70">
          ← {w.partnerA.name} &amp; {w.partnerB.name}
        </Link>
        <h1 className={`mt-4 text-5xl leading-none ${FONT[w.theme]}`} style={{ color: accent }}>
          {title}
        </h1>
        <div className="mt-8">{children}</div>
        <footer className="mt-16 text-center text-xs tracking-widest uppercase opacity-50">
          {w.brand.studioName}
        </footer>
      </div>
    </main>
  );
}
