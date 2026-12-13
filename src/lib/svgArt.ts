/**
 * Original placeholder artwork for the seeded demo wedding: flat illustrated
 * "photos" where each guest wears a signature colour, so face-matched results
 * look believable without shipping real people's photos.
 */
import { hashString } from "./ids";

export interface Figure {
  outfit: string;
  skin?: string;
  kind?: "groom" | "bride" | "guest";
}

const SKINS = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#a0522d", "#d2a679"];

export const SCENES = {
  haldi: { from: "#ffd23f", to: "#ff9f1c", deco: "marigold" },
  mehendi: { from: "#95d5b2", to: "#2d6a4f", deco: "leaves" },
  sangeet: { from: "#7b2cbf", to: "#240046", deco: "lights" },
  pheras: { from: "#f48c06", to: "#9d0208", deco: "fire" },
  reception: { from: "#3a506b", to: "#0b132b", deco: "lights" },
} as const;
export type SceneName = keyof typeof SCENES;

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function person(x: number, y: number, scale: number, f: Figure, rand: () => number) {
  const skin = f.skin ?? SKINS[Math.floor(rand() * SKINS.length)];
  const hair = rand() > 0.5 ? "#1b1b1b" : "#3b2416";
  const long = f.kind === "bride" || (f.kind !== "groom" && rand() > 0.5);
  const body =
    f.kind === "bride"
      ? `<path d="M-46 40 Q0 20 46 40 L80 230 Q0 250 -80 230 Z" fill="${f.outfit}"/><path d="M-50 40 Q0 10 50 40 L56 70 Q0 50 -56 70Z" fill="#f5c66b" opacity=".8"/>`
      : `<path d="M-44 40 Q0 22 44 40 L54 230 L-54 230 Z" fill="${f.outfit}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${long ? `<path d="M-34 -30 Q0 -70 34 -30 L40 40 L-40 40 Z" fill="${hair}"/>` : ""}
    ${body}
    <rect x="-9" y="14" width="18" height="24" fill="${skin}"/>
    <circle cx="0" cy="-8" r="32" fill="${skin}"/>
    <path d="M-33 -14 Q-30 -48 0 -46 Q30 -48 33 -14 Q20 -32 0 -30 Q-20 -32 -33 -14Z" fill="${hair}"/>
    ${f.kind === "groom" ? `<path d="M-30 -30 Q0 -62 30 -30 L26 -20 L-26 -20Z" fill="#b91c1c"/>` : ""}
    <circle cx="-11" cy="-6" r="3" fill="#1b1b1b"/><circle cx="11" cy="-6" r="3" fill="#1b1b1b"/>
    <path d="M-10 8 Q0 15 10 8" stroke="#5a2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`;
}

function deco(kind: string, w: number, rand: () => number) {
  const out: string[] = [];
  if (kind === "marigold" || kind === "leaves") {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i <= 24; i++) {
        const x = (i / 24) * w;
        const y = 40 + row * 34 + Math.sin((i / 24) * Math.PI) * 60;
        out.push(
          `<circle cx="${x}" cy="${y}" r="13" fill="${kind === "marigold" ? (i % 2 ? "#ff7b00" : "#ffb703") : i % 2 ? "#1b4332" : "#52b788"}"/>`,
        );
      }
    }
  }
  if (kind === "lights") {
    for (let i = 0; i < 70; i++) {
      out.push(
        `<circle cx="${rand() * w}" cy="${rand() * 420}" r="${2 + rand() * 5}" fill="#ffe8a3" opacity="${0.3 + rand() * 0.6}"/>`,
      );
    }
  }
  if (kind === "fire") {
    out.push(`<g transform="translate(${w / 2} 650)">
      <rect x="-70" y="20" width="140" height="40" fill="#7c2d12"/>
      <path d="M-50 20 Q-40 -60 0 -110 Q40 -60 50 20Z" fill="#fb923c"/>
      <path d="M-26 20 Q-20 -30 0 -70 Q20 -30 26 20Z" fill="#fde047"/>
    </g>`);
  }
  return out.join("");
}

export function sceneSvg(scene: SceneName, figures: Figure[], seedKey: string, caption?: string) {
  const W = 1200;
  const H = 800;
  const s = SCENES[scene];
  const rand = rng(hashString(seedKey));
  const n = figures.length;
  const people = figures
    .map((f, i) => {
      const x = n === 1 ? W / 2 : 170 + (i * (W - 340)) / Math.max(1, n - 1) + (rand() - 0.5) * 40;
      const scale = 1.05 + rand() * 0.25;
      return person(x, 470 - (scale - 1) * 80, scale, f, rand);
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.from}"/><stop offset="1" stop-color="${s.to}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${deco(s.deco, W, rand)}
  <rect y="700" width="${W}" height="100" fill="#000" opacity=".25"/>
  ${people}
  ${caption ? `<text x="40" y="770" font-family="Georgia, serif" font-size="30" fill="#fff" opacity=".85">${caption}</text>` : ""}
</svg>`;
}

export function selfieSvg(f: Figure, seedKey: string) {
  const rand = rng(hashString(seedKey));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#e7e5e4"/>
  <circle cx="300" cy="260" r="220" fill="${f.outfit}" opacity=".15"/>
  ${person(300, 260, 2.2, f, rand)}
</svg>`;
}

export function storySvg(variant: number) {
  const skies = [
    ["#fb7185", "#f59e0b"],
    ["#1e3a8a", "#0f172a"],
    ["#fde68a", "#f97316"],
  ][variant % 3];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skies[0]}"/><stop offset="1" stop-color="${skies[1]}"/></linearGradient></defs>
  <rect width="800" height="1000" fill="url(#s)"/>
  <circle cx="${variant === 1 ? 600 : 400}" cy="${variant === 1 ? 220 : 520}" r="${variant === 1 ? 70 : 160}" fill="#fff7ed" opacity=".85"/>
  <path d="M0 760 Q200 690 400 740 T800 720 L800 1000 L0 1000Z" fill="#111" opacity=".85"/>
  <g fill="#111">
    <circle cx="350" cy="600" r="34"/><path d="M318 640 Q350 625 382 640 L392 770 L308 770Z"/>
    <circle cx="450" cy="610" r="30"/><path d="M418 645 Q450 630 482 645 L510 770 L390 770Z"/>
    <path d="M378 680 Q400 700 422 680" stroke="#111" stroke-width="12" fill="none"/>
  </g>
</svg>`;
}
