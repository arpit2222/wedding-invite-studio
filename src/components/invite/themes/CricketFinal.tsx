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
  useCountdown,
  type ThemeProps,
} from "../shared";

const AMBER = "#ffb800";
const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

function Ball({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="18" fill="#b91c1c" />
      <circle cx="14" cy="13" r="5" fill="#fff" opacity=".18" />
      <path d="M8 6 Q20 20 8 34" stroke="#fde68a" strokeWidth="1.6" fill="none" strokeDasharray="2 2" />
      <path d="M11 5 Q23 20 11 35" stroke="#fde68a" strokeWidth="1.6" fill="none" strokeDasharray="2 2" />
    </svg>
  );
}

function Crest({ letter, colour }: { letter: string; colour: string }) {
  return (
    <svg viewBox="0 0 100 120" className="h-28 w-24 drop-shadow-xl sm:h-36 sm:w-32" aria-hidden>
      <path d="M50 4 L94 18 L90 70 Q86 98 50 116 Q14 98 10 70 L6 18 Z" fill={colour} stroke="#fff" strokeWidth="4" />
      <path d="M50 16 L82 26 L79 68 Q76 90 50 104 Q24 90 21 68 L18 26 Z" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
      <text x="50" y="78" textAnchor="middle" fontSize="54" fill="#fff" fontFamily="Teko, Oswald, sans-serif" fontWeight="600">
        {letter}
      </text>
    </svg>
  );
}

function Scoreboard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-md border-4 border-neutral-700 bg-[#0a0a0a] p-5 shadow-2xl ${className}`}>{children}</div>
  );
}

export default function CricketFinal({ wedding: w, links, storyUrls }: ThemeProps) {
  const meta = themeMeta("cricket-final");
  const teaser = w.teaser || meta.defaults.teaser;
  const closing = w.closingLine || meta.defaults.closingLine;
  const cd = useCountdown(w.date, w.timeZone);
  const dp = dateParts(w.date);
  const A = w.partnerA.name;
  const B = w.partnerB.name;

  return (
    <main className="font-oswald min-h-screen overflow-x-hidden bg-[#06240d] text-white">
      {/* 1. Floodlit intro */}
      <section className="pitch relative flex h-[100svh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/30 to-black/70" />
        {[12, 88].map((left, i) => (
          <motion.div
            key={left}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 + i * 0.35, duration: 0.2 }}
            className="floodlight absolute top-6 h-40 w-40 -translate-x-1/2 rounded-full"
            style={{ left: `${left}%`, background: "radial-gradient(circle, rgba(255,255,230,0.95), rgba(255,255,200,0.15) 45%, transparent 70%)" }}
          />
        ))}
        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.1em" }}
          animate={{ opacity: 1, letterSpacing: "0.45em" }}
          transition={{ delay: 1, duration: 1.2 }}
          className="relative text-xs uppercase"
          style={{ color: AMBER }}
        >
          {w.presenter}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, scale: 1.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.3, duration: 0.8 }}
          className="font-teko relative mt-3 text-7xl leading-none font-semibold tracking-wide uppercase sm:text-8xl"
        >
          The Grand Final
        </motion.h1>
        <div className="relative mt-8 flex items-center gap-4 sm:gap-10">
          <motion.div initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.8, type: "spring" }}>
            <Crest letter={A.charAt(0).toUpperCase()} colour="#1d4ed8" />
            <p className="font-teko mt-1 text-2xl tracking-wide uppercase">Team {A}</p>
          </motion.div>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 2.3, type: "spring" }}
            className="font-teko text-5xl"
            style={{ color: AMBER }}
          >
            VS
          </motion.span>
          <motion.div initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.8, type: "spring" }}>
            <Crest letter={B.charAt(0).toUpperCase()} colour="#be123c" />
            <p className="font-teko mt-1 text-2xl tracking-wide uppercase">Team {B}</p>
          </motion.div>
        </div>
        <div className="absolute bottom-10">
          <Ball className="bounce-ball" size={34} />
        </div>
      </section>

      {/* 2. Toss */}
      <section className="flex min-h-[80svh] flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ rotateY: 0 }}
          whileInView={{ rotateY: 1080 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
          className="font-teko flex h-24 w-24 items-center justify-center rounded-full border-4 border-yellow-200 text-4xl text-black"
          style={{ background: `radial-gradient(circle at 35% 30%, #fff3b0, ${AMBER})` }}
        >
          ₹
        </motion.div>
        <Reveal delay={1.2}>
          <p className="font-teko mt-8 text-4xl leading-tight tracking-wide uppercase sm:text-5xl">{teaser}</p>
          <p className="mt-4 text-sm tracking-[0.3em] text-green-200 uppercase">It&apos;s official. We are getting married.</p>
        </Reveal>
      </section>

      {/* 3. Match day scoreboard */}
      <section className="flex min-h-[80svh] items-center justify-center px-5">
        <Reveal className="w-full max-w-md">
          <Scoreboard>
            <p className="text-center text-xs tracking-[0.4em] text-neutral-400 uppercase">Match day</p>
            <p className="font-teko mt-2 text-center text-7xl leading-none font-semibold" style={{ color: AMBER }}>
              {dp.dd} · {dp.mm} · {dp.yy}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-neutral-700 pt-4 text-sm">
              <div>
                <p className="text-[10px] tracking-widest text-neutral-400 uppercase">Play starts</p>
                <p className="font-teko text-3xl" style={{ color: AMBER }}>
                  {fmtTime(w.date)}
                </p>
              </div>
              <div>
                <p className="text-[10px] tracking-widest text-neutral-400 uppercase">Ground</p>
                <p className="font-teko text-2xl leading-tight">{w.venue.name || "TBA"}</p>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-neutral-400">{fmtLongDate(w.date)}</p>
          </Scoreboard>
        </Reveal>
      </section>

      {/* 4. Innings */}
      <section className="mx-auto max-w-xl px-5 py-20">
        <Reveal className="flex items-center gap-3">
          <Ball className="spin" size={30} />
          <h3 className="font-teko text-5xl tracking-wide uppercase">Fixtures</h3>
        </Reveal>
        <div className="mt-8 overflow-hidden rounded-md border border-white/15">
          {w.functions.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.06} y={20}>
              <div className={`flex items-center gap-4 p-4 ${i % 2 ? "bg-white/5" : "bg-black/30"}`}>
                <div className="font-teko w-16 shrink-0 text-center text-xl leading-none uppercase" style={{ color: AMBER }}>
                  {ORDINALS[i] ?? `${i + 1}th`}
                  <br />
                  <span className="text-xs tracking-widest text-neutral-300">innings</span>
                </div>
                <div className="min-w-0">
                  <p className="font-teko text-3xl leading-none uppercase">{f.name}</p>
                  <p className="mt-1 text-sm text-green-100">
                    {fmtShortDate(f.datetime)} · {fmtTime(f.datetime)}
                    {f.place ? ` · ${f.place}` : ""}
                  </p>
                  {f.note && <p className="text-xs text-neutral-300 italic">{f.note}</p>}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. Highlights */}
      {storyUrls.length > 0 && (
        <section className="py-16">
          <Reveal className="px-5">
            <h3 className="font-teko mx-auto max-w-xl text-5xl tracking-wide uppercase">Highlights</h3>
          </Reveal>
          <div className="no-scrollbar mt-6 flex snap-x gap-4 overflow-x-auto px-5">
            {storyUrls.map((src) => (
              <figure key={src} className="relative w-60 shrink-0 snap-center overflow-hidden rounded-md border-4 border-neutral-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-[4/5] w-full object-cover" />
                <span className="font-teko absolute top-2 left-2 rounded bg-red-600 px-2 text-lg tracking-widest">REPLAY</span>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 6. Countdown */}
      <section className="px-5 py-20">
        <Reveal className="mx-auto max-w-md">
          <Scoreboard>
            <p className="text-center text-xs tracking-[0.4em] text-neutral-400 uppercase">Match starts in</p>
            <div className="mt-3 grid grid-cols-4 text-center">
              {(
                [
                  ["Days", cd?.days],
                  ["Hrs", cd?.hours],
                  ["Min", cd?.minutes],
                  ["Sec", cd?.seconds],
                ] as const
              ).map(([label, v]) => (
                <div key={label}>
                  <div className="font-teko text-6xl leading-none" style={{ color: AMBER }}>
                    {label === "Days" && v !== undefined ? v : pad2(v)}
                  </div>
                  <div className="text-[10px] tracking-widest text-neutral-400 uppercase">{label}</div>
                </div>
              ))}
            </div>
          </Scoreboard>
        </Reveal>
      </section>

      {/* 7. Stadium */}
      <section className="px-6 py-16 text-center">
        <Reveal>
          <p className="text-xs tracking-[0.4em] text-green-200 uppercase">The stadium</p>
          <h3 className="font-teko mt-3 text-5xl leading-none uppercase">{w.venue.name || "Venue to be announced"}</h3>
          {w.venue.address && <p className="mt-3 text-green-100">{w.venue.address}</p>}
          {w.venue.mapUrl && (
            <a
              href={w.venue.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-teko mt-8 inline-block rounded border-2 px-8 py-2 text-2xl tracking-widest uppercase"
              style={{ borderColor: AMBER, color: AMBER }}
            >
              Route to the ground
            </a>
          )}
        </Reveal>
      </section>

      {/* 8. RSVP */}
      <section className="pitch relative px-6 py-24 text-center">
        <div className="absolute inset-0 bg-black/55" />
        <Reveal className="relative">
          <h3 className="font-teko text-5xl uppercase">Your seat in the stands is waiting</h3>
          <a
            href={links.rsvp}
            className="font-teko mt-8 inline-block rounded px-10 py-3 text-3xl tracking-widest text-black uppercase shadow-[0_0_40px_rgba(255,184,0,0.5)]"
            style={{ background: AMBER }}
          >
            Join the squad
          </a>
          <PhotoPromise links={links} className="mt-8 text-green-50" />
        </Reveal>
      </section>

      {/* 9. Closing */}
      <section className="flex min-h-[60svh] flex-col items-center justify-center px-6 text-center">
        <Reveal>
          <p className="font-teko text-6xl leading-none uppercase" style={{ color: AMBER }}>
            {closing}
          </p>
          <p className="mt-6 text-sm tracking-[0.3em] text-green-200 uppercase">Umpire&apos;s decision: forever</p>
          {w.hashtag && <p className="mt-4 tracking-widest text-neutral-300">{w.hashtag}</p>}
        </Reveal>
      </section>
      <BrandFooter wedding={w} className="text-green-100" />
    </main>
  );
}
