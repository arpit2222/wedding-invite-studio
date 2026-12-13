import type { ThemeId } from "./types";

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  tagline: string;
  swatch: [string, string, string];
  /** Used when the couple leaves the teaser or closing line empty */
  defaults: { teaser: string; closingLine: string };
}

export const THEMES: ThemeMeta[] = [
  {
    id: "midnight-city",
    label: "Midnight City",
    tagline: "Dark skyline, searchlights, a signal in the clouds",
    swatch: ["#07070a", "#e11d2e", "#f5f5f5"],
    defaults: { teaser: "The city never saw this coming", closingLine: "See you after dark." },
  },
  {
    id: "bollywood-premiere",
    label: "Bollywood Premiere",
    tagline: "Movie poster, the family as the cast, a trailer-style reveal",
    swatch: ["#3b0a0f", "#f5c66b", "#fff7e6"],
    defaults: { teaser: "A love story years in the making", closingLine: "Housefull hai. Aap zaroor aana." },
  },
  {
    id: "cricket-final",
    label: "Cricket Final",
    tagline: "Team Groom vs Team Bride, functions as innings",
    swatch: ["#0b5d1e", "#ffb800", "#0a0a0a"],
    defaults: { teaser: "Toss won by love. Elected to marry first.", closingLine: "Bring your loudest cheer." },
  },
];

export function isThemeId(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v);
}

export function themeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
