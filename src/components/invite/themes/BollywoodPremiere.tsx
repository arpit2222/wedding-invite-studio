"use client";

import { motion } from "motion/react";
import { themeMeta } from "@/lib/themes";
import {
  BrandFooter,
  PhotoPromise,
  Reveal,
  dateParts,
  fmtLongDate,
  fmtShortDate,
  fmtTime,
  pad2,
  seeded,
  useCountdown,
  type ThemeProps,
} from "../shared";

const GOLD = "#f5c66b";
const MAROON = "#3b0a0f";

function Sparkles({ count = 26, seed = 3 }: { count?: number; seed?: number }) {
  const r = seeded(seed);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="twinkle absolute text-[#fff1c1]"
          style={
            {
              top: `${r() * 100}%`,
              left: `${r() * 100}%`,
              fontSize: `${8 + r() * 14}px`,
              "--d": `${1.6 + r() * 2.4}s`,
              "--delay": `${-r() * 3}s`,
            } as React.CSSProperties
          }
        >
          ✦
        </span>
      ))}
    </div>
  );
}

function Bulbs({ n = 18 }: { n?: number }) {
  return (
    <div className="flex justify-between px-2" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="bulb h-2.5 w-2.5 rounded-full bg-[#ffe9a8] shadow-[0_0_10px_#ffd76a]" />
      ))}
    </div>
  );
}

function Curtains() {
  const panel = "absolute top-0 h-full w-1/2 bg-[repeating-linear-gradient(90deg,#7f1d1d_0_28px,#991b1b_28px_44px,#7f1d1d_44px_64px)] shadow-[inset_0_-40px_80px_rgba(0,0,0,0.6)]";
  return (
    <>
      <motion.div
        className={`${panel} left-0 z-20`}
        initial={{ x: 0 }}
        animate={{ x: "-102%" }}
        transition={{ delay: 0.6, duration: 1.8, ease: [0.65, 0, 0.35, 1] }}
      />
      <motion.div
        className={`${panel} right-0 z-20`}
        initial={{ x: 0 }}
        animate={{ x: "102%" }}
        transition={{ delay: 0.6, duration: 1.8, ease: [0.65, 0, 0.35, 1] }}
      />
    </>
  );
}

export default function BollywoodPremiere({ wedding: w, links, storyUrls }: ThemeProps) {
  const meta = themeMeta("bollywood-premiere");
  const teaser = w.teaser || meta.defaults.teaser;
  const closing = w.closingLine || meta.defaults.closingLine;
  const cd = useCountdown(w.date, w.timeZone);
  const dp = dateParts(w.date);
  const families = [w.partnerA.family, w.partnerB.family].filter(Boolean).join(" & ");

  return (
    <main className="min-h-screen overflow-x-hidden text-[#fff7e6]" style={{ background: MAROON }}>
      {/* 1. Curtain intro */}
      <section
        className="relative flex h-[100svh] flex-col items-center justify-center overflow-hidden px-6 text-center"
        style={{ background: `radial-gradient(ellipse at 50% 30%, #7a1a22 0%, ${MAROON} 55%, #1a0306 100%)` }}
      >
        <Curtains />
        <Sparkles />
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2, duration: 1 }}
          className="font-cinzel text-xs tracking-[0.35em] uppercase"
          style={{ color: GOLD }}
        >
          {w.presenter}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.4, duration: 1.2 }}
          className="mt-10"
        >
          <p className="font-cinzel text-sm tracking-[0.5em]" style={{ color: GOLD }}>
            Starring
          </p>
          <h1 className="font-cinzel gold-text mt-4 text-6xl leading-tight font-bold sm:text-8xl">{w.partnerA.name}</h1>
          <p className="font-playfair my-2 text-3xl italic" style={{ color: GOLD }}>
            &amp;
          </p>
          <h1 className="font-cinzel gold-text text-6xl leading-tight font-bold sm:text-8xl">{w.partnerB.name}</h1>
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ delay: 3.4, duration: 1 }}
          className="font-playfair mt-10 text-lg italic"
        >
          “{teaser}”
        </motion.p>
      </section>

      {/* 2. Poster */}
      <section className="flex min-h-[100svh] items-center justify-center px-5 py-16">
        <Reveal className="relative w-full max-w-md overflow-hidden p-8 text-center" y={60}>
          <div style={{ borderColor: GOLD }} className="pointer-events-none absolute inset-0 border-4 border-double" />
          <Sparkles count={14} seed={9} />
          <p className="font-cinzel text-[10px] tracking-[0.5em] uppercase" style={{ color: GOLD }}>
            {families ? `${families} Films` : "A family production"}
          </p>
          <p className="font-playfair mt-6 text-sm italic opacity-80">in a story of</p>
          <h2 className="font-cinzel gold-text mt-2 text-5xl font-bold">Shaadi</h2>
          <div className="mx-auto mt-8 h-px w-24" style={{ background: GOLD }} />
          <p className="font-cinzel mt-8 text-sm tracking-[0.3em]">Releasing</p>
          <p className="font-cinzel gold-text mt-2 text-4xl font-bold">
            {dp.dd} · {dp.mm} · {dp.yyyy}
          </p>
          <p className="mt-2 text-xs tracking-[0.3em] uppercase opacity-80">{fmtLongDate(w.date)}</p>
          {w.hashtag && <p className="mt-8 text-sm tracking-widest" style={{ color: GOLD }}>{w.hashtag}</p>}
        </Reveal>
      </section>

      {/* 3. Cast */}
      {w.cast.length > 0 && (
        <section className="px-6 py-20 text-center">
          <Reveal>
            <p className="font-cinzel text-sm tracking-[0.5em]" style={{ color: GOLD }}>
              With
            </p>
          </Reveal>
          <div className="mx-auto mt-10 max-w-md space-y-7">
            {w.cast.map((c, i) => (
              <Reveal key={i} delay={i * 0.06}>
                <p className="font-cinzel text-[11px] tracking-[0.35em] uppercase" style={{ color: GOLD }}>
                  {c.role}
                </p>
                <p className="font-playfair mt-1 text-2xl">{c.name}</p>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 4. Clapperboard date reveal */}
      <section className="flex min-h-[80svh] flex-col items-center justify-center px-6">
        <Reveal className="w-full max-w-sm">
          <div className="relative">
            <motion.div
              initial={{ rotate: -28 }}
              whileInView={{ rotate: [-28, -28, 0] }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.1, times: [0, 0.5, 1] }}
              style={{ transformOrigin: "0% 100%" }}
              className="h-10 bg-[repeating-linear-gradient(135deg,#111_0_22px,#f5f5f5_22px_44px)]"
            />
            <div className="bg-[#111] p-5 font-mono text-sm text-neutral-200">
              <div className="grid grid-cols-3 gap-2 border-b border-neutral-600 pb-3 text-[10px] tracking-widest text-neutral-400 uppercase">
                <span>Scene</span>
                <span>Take</span>
                <span>Roll</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-lg">
                <span>Shaadi</span>
                <span>1</span>
                <span>Forever</span>
              </div>
              <div className="mt-4 text-[10px] tracking-widest text-neutral-400 uppercase">Date</div>
              <div className="font-cinzel text-3xl" style={{ color: GOLD }}>
                {fmtShortDate(w.date)} {dp.yyyy}
              </div>
              <div className="mt-1 text-neutral-400">Action at {fmtTime(w.date)}</div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 5. Shows */}
      <section className="mx-auto max-w-xl px-5 py-20">
        <Reveal>
          <h3 className="font-cinzel gold-text text-center text-4xl font-bold">Show timings</h3>
        </Reveal>
        <div className="mt-10 space-y-4">
          {w.functions.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.07}>
              <div className="flex overflow-hidden rounded-md" style={{ background: "#fff7e6", color: MAROON }}>
                <div
                  className="font-cinzel flex w-16 shrink-0 items-center justify-center text-xs font-bold tracking-widest [writing-mode:vertical-rl]"
                  style={{ background: GOLD }}
                >
                  SHOW {pad2(i + 1)}
                </div>
                <div className="border-l-2 border-dashed p-4" style={{ borderColor: MAROON }}>
                  <p className="font-cinzel text-2xl font-bold">{f.name}</p>
                  <p className="text-sm">
                    {fmtShortDate(f.datetime)} · {fmtTime(f.datetime)}
                  </p>
                  {f.place && <p className="text-sm opacity-80">{f.place}</p>}
                  {f.note && <p className="font-playfair mt-1 text-xs italic">{f.note}</p>}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 6. Stills */}
      {storyUrls.length > 0 && (
        <section className="py-16">
          <Reveal>
            <h3 className="font-cinzel text-center text-sm tracking-[0.5em]" style={{ color: GOLD }}>
              Stills from the film
            </h3>
          </Reveal>
          <div className="mt-8 bg-black py-3">
            <div className="flex gap-3 px-3 pb-2" aria-hidden>
              {Array.from({ length: 30 }, (_, i) => (
                <span key={i} className="h-2 w-3 shrink-0 rounded-sm bg-neutral-700" />
              ))}
            </div>
            <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-3">
              {storyUrls.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="aspect-[4/5] w-52 shrink-0 snap-center object-cover sepia-[25%]" />
              ))}
            </div>
            <div className="flex gap-3 px-3 pt-2" aria-hidden>
              {Array.from({ length: 30 }, (_, i) => (
                <span key={i} className="h-2 w-3 shrink-0 rounded-sm bg-neutral-700" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Countdown */}
      <section className="px-5 py-20">
        <Reveal className="mx-auto max-w-md rounded-lg border-2 border-[#f5c66b] bg-black/40 py-4" y={30}>
          <Bulbs />
          <p className="font-cinzel mt-4 text-center text-sm tracking-[0.5em]" style={{ color: GOLD }}>
            Premiere in
          </p>
          <div className="mt-4 grid grid-cols-4 text-center">
            {(
              [
                ["Days", cd?.days],
                ["Hours", cd?.hours],
                ["Mins", cd?.minutes],
                ["Secs", cd?.seconds],
              ] as const
            ).map(([label, v]) => (
              <div key={label}>
                <div className="font-cinzel gold-text text-4xl font-bold">{label === "Days" && v !== undefined ? v : pad2(v)}</div>
                <div className="text-[10px] tracking-widest uppercase opacity-70">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Bulbs />
          </div>
        </Reveal>
      </section>

      {/* 8. Venue */}
      <section className="px-6 py-16 text-center">
        <Reveal>
          <p className="font-cinzel text-sm tracking-[0.5em]" style={{ color: GOLD }}>
            Now showing at
          </p>
          <h3 className="font-cinzel mt-4 text-3xl font-bold">{w.venue.name || "Venue to be announced"}</h3>
          {w.venue.address && <p className="font-playfair mt-2 italic opacity-85">{w.venue.address}</p>}
          {w.venue.mapUrl && (
            <a
              href={w.venue.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-cinzel mt-8 inline-block rounded-full border-2 px-8 py-3 text-sm tracking-widest"
              style={{ borderColor: GOLD, color: GOLD }}
            >
              Get directions
            </a>
          )}
        </Reveal>
      </section>

      {/* 9. RSVP */}
      <section className="relative overflow-hidden px-6 py-24 text-center">
        <Sparkles count={18} seed={21} />
        <Reveal>
          <h3 className="font-cinzel gold-text text-4xl font-bold">Your seat is reserved</h3>
          <a
            href={links.rsvp}
            className="font-cinzel mt-8 inline-block rounded-full px-10 py-4 text-lg font-bold tracking-widest shadow-[0_0_40px_rgba(245,198,107,0.45)]"
            style={{ background: GOLD, color: MAROON }}
          >
            Book your seat
          </a>
          <PhotoPromise links={links} className="mt-8" />
        </Reveal>
      </section>

      {/* 10. Credits */}
      <section className="flex min-h-[70svh] flex-col items-center justify-center px-6 text-center">
        <Reveal>
          <p className="font-playfair text-4xl italic" style={{ color: GOLD }}>
            {closing}
          </p>
          <div className="mt-12 space-y-3 text-xs tracking-[0.3em] uppercase opacity-75">
            <p>Directed by destiny</p>
            <p>Produced by {families ? `the ${families} families` : "two very happy families"}</p>
            <p>Music by the baraat band</p>
          </div>
        </Reveal>
      </section>
      <BrandFooter wedding={w} />
    </main>
  );
}
