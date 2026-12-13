"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { themeMeta } from "@/lib/themes";
import {
  BrandFooter,
  PhotoPromise,
  Reveal,
  dateParts,
  fmtLongDate,
  fmtMonth,
  fmtShortDate,
  fmtTime,
  fmtWeekday,
  initials,
  pad2,
  seeded,
  useCountdown,
  type ThemeProps,
} from "../shared";

const RED = "#e11d2e";

/** A generic flying-bat silhouette (no logo, no emblem). */
function BatShape({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.45} viewBox="0 0 100 45" fill="#050505" aria-hidden>
      <path d="M50 14 C46 8 44 6 42 10 C38 4 30 2 18 4 C24 8 26 12 22 16 C14 12 6 14 0 22 C10 20 18 24 22 30 C28 24 36 24 42 30 C44 26 47 24 50 26 C53 24 56 26 58 30 C64 24 72 24 78 30 C82 24 90 20 100 22 C94 14 86 12 78 16 C74 12 76 8 82 4 C70 2 62 4 58 10 C56 6 54 8 50 14 Z" />
    </svg>
  );
}

function Bats({ count = 12 }: { count?: number }) {
  const r = seeded(7);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const style = {
          top: `${8 + r() * 70}%`,
          left: 0,
          "--s": 0.5 + r() * 1.1,
          "--d": `${9 + r() * 10}s`,
          "--delay": `${-r() * 18}s`,
        } as React.CSSProperties;
        return (
          <div key={i} className="bat absolute" style={style}>
            <BatShape size={36 + r() * 30} />
          </div>
        );
      })}
    </div>
  );
}

function Skyline({ className, lit = true }: { className?: string; lit?: boolean }) {
  const r = seeded(42);
  const buildings: { x: number; w: number; h: number }[] = [];
  let x = 0;
  while (x < 400) {
    const w = 14 + r() * 26;
    buildings.push({ x, w, h: 40 + r() * 120 });
    x += w + 1;
  }
  return (
    <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      {buildings.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={180 - b.h} width={b.w} height={b.h} fill="#0b0b10" />
          {i % 5 === 2 && <rect x={b.x + b.w / 2 - 1} y={180 - b.h - 18} width={2} height={18} fill="#0b0b10" />}
          {lit &&
            Array.from({ length: Math.floor(b.h / 14) }, (_, row) =>
              Array.from({ length: Math.floor(b.w / 8) }, (_, col) =>
                r() > 0.72 ? (
                  <rect
                    key={`${row}-${col}`}
                    x={b.x + 3 + col * 8}
                    y={180 - b.h + 6 + row * 14}
                    width={3}
                    height={5}
                    fill={r() > 0.85 ? "#ff6b6b" : "#fbbf24"}
                    opacity={0.75}
                  />
                ) : null,
              ),
            )}
        </g>
      ))}
    </svg>
  );
}

export default function MidnightCity({ wedding: w, links, storyUrls }: ThemeProps) {
  const meta = themeMeta("midnight-city");
  const teaser = w.teaser || meta.defaults.teaser;
  const closing = w.closingLine || meta.defaults.closingLine;
  const cd = useCountdown(w.date, w.timeZone);
  const dp = dateParts(w.date);
  const introRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: introRef, offset: ["start start", "end start"] });
  const leftX = useTransform(scrollYProgress, [0, 1], ["0%", "-40%"]);
  const rightX = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#07070a] text-neutral-100">
      {/* 1. Intro */}
      <section
        ref={introRef}
        className="relative flex h-[100svh] flex-col items-center justify-center overflow-hidden"
        style={{ background: `radial-gradient(ellipse at 50% 55%, #5c0a12 0%, #1a0306 45%, #050505 80%)` }}
      >
        <Bats />
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 0.4, duration: 1.2 }}
          className="absolute top-10 px-6 text-center text-[11px] tracking-[0.4em] uppercase"
        >
          {w.presenter}
        </motion.p>
        <motion.h1
          style={{ x: leftX, color: RED, textShadow: `0 0 30px ${RED}88` }}
          initial={{ opacity: 0, x: "-60%" }}
          animate={{ opacity: 1, x: "0%" }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="font-display self-start pl-4 text-[26vw] leading-[0.8] uppercase sm:text-[18vw]"
        >
          {w.partnerA.name}
        </motion.h1>
        <motion.span
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9, duration: 0.8 }}
          className="font-display my-2 text-5xl text-neutral-300"
        >
          &amp;
        </motion.span>
        <motion.h1
          style={{ x: rightX, color: RED, textShadow: `0 0 30px ${RED}88` }}
          initial={{ opacity: 0, x: "60%" }}
          animate={{ opacity: 1, x: "0%" }}
          transition={{ duration: 1.2, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="font-display self-end pr-4 text-[26vw] leading-[0.8] uppercase sm:text-[18vw]"
        >
          {w.partnerB.name}
        </motion.h1>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7, y: [0, 8, 0] }}
          transition={{ delay: 2, duration: 2, repeat: Infinity }}
          className="absolute bottom-8 text-xs tracking-[0.3em] uppercase"
        >
          Scroll ↓
        </motion.div>
      </section>

      {/* 2. Teaser */}
      <section className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <Reveal>
          <p className="font-playfair text-2xl text-neutral-300 italic sm:text-3xl">{teaser}…</p>
        </Reveal>
        <Reveal delay={0.5}>
          <p className="font-display mt-10 text-2xl tracking-[0.25em] text-neutral-400">It&apos;s official</p>
        </Reveal>
        <Reveal delay={0.8}>
          <h2 className="font-display mt-2 text-6xl leading-none sm:text-8xl" style={{ color: RED }}>
            We are getting married
          </h2>
        </Reveal>
        <div className="absolute inset-x-0 bottom-0">
          <svg viewBox="0 0 400 90" className="relative z-10 mx-auto w-full max-w-xl" aria-hidden>
            <rect x="120" y="70" width="160" height="20" fill="#0b0b10" />
            {/* two figures on a rooftop, holding hands */}
            <g fill="#000">
              <circle cx="188" cy="34" r="6" />
              <path d="M181 42 Q188 38 195 42 L197 70 L179 70 Z" />
              <circle cx="212" cy="36" r="5.5" />
              <path d="M205 43 Q212 39 219 43 L226 70 L200 70 Z" />
              <path d="M195 52 Q200 56 206 52" stroke="#000" strokeWidth="3" fill="none" />
            </g>
          </svg>
          <Skyline className="absolute bottom-0 h-40 w-full opacity-70" lit={false} />
        </div>
      </section>

      {/* 3. The signal */}
      <section className="relative flex h-[100svh] items-start justify-center overflow-hidden bg-gradient-to-b from-[#07070a] via-[#10131c] to-[#1b1f2b]">
        <div className="absolute inset-x-0 bottom-0 flex justify-around">
          {[8, 11, 7.5].map((d, i) => (
            <div
              key={i}
              className="searchlight h-[85svh] w-40"
              style={
                {
                  "--d": `${d}s`,
                  background: "linear-gradient(to top, rgba(255,245,200,0.35), rgba(255,245,200,0) 85%)",
                  clipPath: "polygon(46% 100%, 54% 100%, 100% 0, 0 0)",
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.3 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          className="relative z-10 mt-[14svh] flex h-48 w-48 items-center justify-center rounded-full sm:h-64 sm:w-64"
          style={{
            background: "radial-gradient(circle, rgba(255,240,190,0.95) 0%, rgba(255,230,150,0.55) 55%, rgba(255,230,150,0) 72%)",
          }}
        >
          <span className="font-display text-7xl tracking-widest text-black/85 sm:text-8xl">{initials(w)}</span>
        </motion.div>
        <Reveal className="absolute bottom-48 z-10 px-6 text-center">
          <p className="text-sm tracking-[0.3em] text-neutral-300 uppercase">When the sky lights up, you&apos;ll know</p>
        </Reveal>
        <Skyline className="absolute bottom-0 h-44 w-full" />
      </section>

      {/* 4. Date reveal */}
      <section className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
        <Reveal>
          <p className="text-xs tracking-[0.5em] text-neutral-400 uppercase">Save the night</p>
        </Reveal>
        <Reveal delay={0.2}>
          <div className="font-display flicker mt-6 text-[38vw] leading-none sm:text-[16rem]" style={{ color: RED }}>
            {dp.dd}
          </div>
        </Reveal>
        <Reveal delay={0.4}>
          <p className="font-display text-5xl tracking-[0.2em] uppercase">
            {fmtMonth(w.date)} {dp.yyyy}
          </p>
          <p className="mt-3 text-sm tracking-[0.3em] text-neutral-400 uppercase">
            {fmtWeekday(w.date)} · {fmtTime(w.date)} onwards
          </p>
        </Reveal>
      </section>

      {/* 5. Functions */}
      <section className="mx-auto max-w-xl px-6 py-24">
        <Reveal>
          <h3 className="font-display text-5xl tracking-wider">The plan</h3>
          <p className="mt-2 text-sm text-neutral-400">Every operation, every location.</p>
        </Reveal>
        <div className="mt-10 space-y-5">
          {w.functions.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.08}>
              <div className="border-l-4 bg-white/[0.03] p-5" style={{ borderColor: RED }}>
                <p className="text-[10px] tracking-[0.4em] uppercase" style={{ color: RED }}>
                  File {pad2(i + 1)}
                </p>
                <p className="font-display mt-1 text-4xl tracking-wide">{f.name}</p>
                <p className="mt-1 text-sm text-neutral-300">
                  {fmtShortDate(f.datetime)} · {fmtTime(f.datetime)}
                  {f.place ? ` · ${f.place}` : ""}
                </p>
                {f.note && <p className="mt-2 text-xs text-neutral-400 italic">{f.note}</p>}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 6. Story */}
      {storyUrls.length > 0 && (
        <section className="py-20">
          <Reveal className="px-6">
            <h3 className="font-display mx-auto max-w-xl text-5xl tracking-wider">The evidence</h3>
          </Reveal>
          <div className="no-scrollbar mt-8 flex snap-x gap-5 overflow-x-auto px-6 pb-6">
            {storyUrls.map((src, i) => (
              <motion.figure
                key={src}
                initial={{ opacity: 0, rotate: 0, y: 30 }}
                whileInView={{ opacity: 1, rotate: i % 2 ? 3 : -3, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="w-56 shrink-0 snap-center bg-neutral-100 p-2 pb-8 shadow-2xl shadow-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-[4/5] w-full object-cover grayscale-[30%]" />
              </motion.figure>
            ))}
          </div>
        </section>
      )}

      {/* 7. Countdown */}
      <section className="flex flex-col items-center px-6 py-24 text-center">
        <Reveal>
          <p className="text-xs tracking-[0.5em] text-neutral-400 uppercase">Countdown to the big night</p>
        </Reveal>
        <Reveal delay={0.2} className="mt-8 grid grid-cols-4 gap-2 sm:gap-4">
          {(
            [
              ["Days", cd?.days],
              ["Hrs", cd?.hours],
              ["Min", cd?.minutes],
              ["Sec", cd?.seconds],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="w-[20vw] max-w-28 border border-white/10 bg-black py-4">
              <div className="font-display text-5xl sm:text-6xl" style={{ color: RED }}>
                {label === "Days" && v !== undefined ? v : pad2(v)}
              </div>
              <div className="text-[10px] tracking-[0.3em] text-neutral-400 uppercase">{label}</div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* 8. Venue */}
      <section className="mx-auto max-w-xl px-6 py-20 text-center">
        <Reveal>
          <p className="text-xs tracking-[0.5em] text-neutral-400 uppercase">The location</p>
          <h3 className="font-display mt-4 text-5xl tracking-wide">{w.venue.name || "Venue to be revealed"}</h3>
          {w.venue.address && <p className="mt-3 text-neutral-300">{w.venue.address}</p>}
          {w.venue.mapUrl && (
            <a
              href={w.venue.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-block border px-8 py-3 text-sm tracking-[0.3em] uppercase transition hover:bg-white hover:text-black"
              style={{ borderColor: RED }}
            >
              Directions
            </a>
          )}
          <p className="mt-6 text-xs text-neutral-500">{fmtLongDate(w.date)}</p>
        </Reveal>
      </section>

      {/* 9. RSVP */}
      <section className="px-6 py-24 text-center" style={{ background: `linear-gradient(180deg, transparent, #2a0509)` }}>
        <Reveal>
          <h3 className="font-display text-5xl tracking-wide">Answer the signal</h3>
          <a
            href={links.rsvp}
            className="font-display mt-8 inline-block px-12 py-4 text-3xl tracking-widest text-white shadow-[0_0_40px_rgba(225,29,46,0.6)]"
            style={{ background: RED }}
          >
            RSVP
          </a>
          <PhotoPromise links={links} className="mt-8 text-neutral-300" />
        </Reveal>
      </section>

      {/* 10. Closing */}
      <section className="relative flex min-h-[70svh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <Bats count={5} />
        <Reveal>
          <p className="font-display text-6xl sm:text-8xl" style={{ color: RED }}>
            {closing}
          </p>
          {w.hashtag && <p className="mt-6 tracking-widest text-neutral-400">{w.hashtag}</p>}
        </Reveal>
      </section>
      <BrandFooter wedding={w} className="text-neutral-400" />
    </main>
  );
}
