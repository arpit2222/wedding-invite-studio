import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import Loading from "@/components/Loading";
import { appOrigin } from "@/lib/origin";
import { themeMeta } from "@/lib/themes";
import { getWedding } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]/qr">;

export default function QrCardPage(props: Props) {
  return (
    <Suspense fallback={<Loading dark={false} />}>
      <Content {...props} />
    </Suspense>
  );
}

/** Printable table card: "Scan to share your photos". Print at A6 or A5. */
async function Content({ params }: Props) {
  const { slug } = await params;
  const w = await getWedding(slug);
  if (!w) notFound();
  const origin = await appOrigin();
  const svg = await QRCode.toString(`${origin}/w/${slug}/upload`, { type: "svg", margin: 1 });
  const photosSvg = await QRCode.toString(`${origin}/w/${slug}/photos`, { type: "svg", margin: 1 });
  const [bg, accent] = themeMeta(w.theme).swatch;
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-200 p-6 print:bg-white print:p-0">
      <div className="w-[105mm] rounded-xl p-8 text-center text-white shadow-xl print:shadow-none" style={{ background: bg }}>
        <p className="text-xs tracking-[0.3em] uppercase opacity-80">
          {w.partnerA.name} &amp; {w.partnerB.name}
        </p>
        <h1 className="font-display mt-3 text-4xl tracking-wide" style={{ color: accent }}>
          Clicked something lovely?
        </h1>
        <div className="mx-auto mt-5 w-44 rounded-lg bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-3 text-sm">Scan to share your photos with the couple</p>
        <div className="mx-auto mt-6 flex items-center justify-center gap-3">
          <div className="w-16 rounded bg-white p-1" dangerouslySetInnerHTML={{ __html: photosSvg }} />
          <p className="text-left text-xs opacity-85">
            Find the photos you&apos;re in
            <br />
            (RSVP with a selfie first)
          </p>
        </div>
        {w.hashtag && <p className="mt-6 text-sm tracking-widest opacity-80">{w.hashtag}</p>}
        <p className="mt-4 text-[10px] tracking-widest uppercase opacity-50">{w.brand.studioName}</p>
      </div>
    </main>
  );
}
