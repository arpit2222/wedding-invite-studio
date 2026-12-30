import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { fmtLongDate } from "@/lib/dates";
import { themeMeta } from "@/lib/themes";
import { getWedding } from "@/lib/weddings";

export const alt = "Wedding invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const w = await getWedding((await params).slug);
  if (!w) return new Response("Not found", { status: 404 });
  const [bg, accent, text] = themeMeta(w.theme).swatch;
  const light = w.theme === "cricket-final" ? "#ffffff" : text;
  const longest = Math.max(w.partnerA.name.length, w.partnerB.name.length);
  const name = { display: "flex", fontSize: longest > 22 ? 52 : longest > 12 ? 76 : 110, lineHeight: 1.1, color: accent } as const;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: bg,
          color: light,
          border: `14px solid ${accent}`,
          padding: 40,
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, opacity: 0.8 }}>You&apos;re invited to the wedding of</div>
        <div style={{ ...name, marginTop: 28 }}>{w.partnerA.name}</div>
        <div style={{ display: "flex", fontSize: 46 }}>&amp;</div>
        <div style={name}>{w.partnerB.name}</div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 30 }}>{fmtLongDate(w.date)}</div>
        {w.venue.name && <div style={{ display: "flex", fontSize: 28, marginTop: 10, opacity: 0.8 }}>{w.venue.name}</div>}
      </div>
    ),
    size,
  );
}
