import type { Metadata } from "next";
import { fmtLongDate } from "@/lib/dates";
import { appOrigin } from "@/lib/origin";
import { getWedding } from "@/lib/weddings";

/** Link preview for WhatsApp and others; the picture is opengraph-image.tsx next to this file. */
export async function generateMetadata({ params }: LayoutProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await getWedding(slug);
  if (!w) return {};
  const title = `${w.partnerA.name} & ${w.partnerB.name}'s wedding`;
  const description = [fmtLongDate(w.date), w.venue.name].filter(Boolean).join(" · ");
  return {
    metadataBase: new URL(await appOrigin()),
    title,
    description,
    openGraph: { title, description, type: "website", siteName: w.brand.studioName },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function WeddingLayout({ children }: LayoutProps<"/w/[slug]">) {
  return children;
}
