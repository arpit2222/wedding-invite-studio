import Link from "next/link";
import { THEMES } from "@/lib/themes";

const DEMO = "arjun-weds-myra";

const STEPS = [
  ["Pick a theme", "Couples fill one form. The invite plays like a movie trailer as guests scroll."],
  ["Guests RSVP with a selfie", "A separate consent tick. Without it, the selfie never leaves the phone."],
  ["Photographer uploads", "Bulk upload from a private link. Guests add theirs from a QR on the tables."],
  ["Everyone gets their photos", "Face matching sends each guest the photos they're in, plus the couple-approved album."],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0b0b0f] text-neutral-100">
      <section className="mx-auto max-w-5xl px-6 pt-20 pb-16">
        <p className="text-xs tracking-[0.4em] text-neutral-400 uppercase">White-label for photographers and venues</p>
        <h1 className="font-display mt-4 text-6xl leading-[0.9] tracking-wide sm:text-8xl">
          Invites that play like a trailer.
          <br />
          <span className="text-[#f5c66b]">Photos that find their guests.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-neutral-300">
          One link for the whole wedding: a themed invite, RSVP, guest photo uploads, and a personal gallery for every guest who
          shares a selfie.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/w/${DEMO}`} className="rounded-full bg-white px-6 py-3 font-semibold text-black">
            See the demo invite
          </Link>
          <Link href={`/w/${DEMO}/photos?g=demo-riya`} className="rounded-full border border-white/30 px-6 py-3">
            A guest&apos;s photo page
          </Link>
          <Link href="/dashboard" className="rounded-full border border-white/30 px-6 py-3">
            Studio dashboard
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-10">
        <h2 className="text-sm tracking-[0.3em] text-neutral-400 uppercase">Themes</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {THEMES.map((t) => (
            <Link
              key={t.id}
              href={`/w/${DEMO}?theme=${t.id}`}
              className="group overflow-hidden rounded-2xl ring-1 ring-white/10 transition hover:ring-white/40"
            >
              <div className="flex h-28">
                {t.swatch.map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </div>
              <div className="p-4">
                <p className="font-semibold">{t.label}</p>
                <p className="mt-1 text-sm text-neutral-400">{t.tagline}</p>
                <p className="mt-3 text-sm text-[#f5c66b] group-hover:underline">Preview →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <h2 className="text-sm tracking-[0.3em] text-neutral-400 uppercase">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-4">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="rounded-2xl bg-white/5 p-5">
              <span className="font-display text-4xl text-[#e11d2e]">0{i + 1}</span>
              <p className="mt-2 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-neutral-400">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mx-auto max-w-5xl px-6 py-10 text-xs text-neutral-500">
        Demo build. Sample wedding, guests and photos are illustrations.
      </footer>
    </main>
  );
}
