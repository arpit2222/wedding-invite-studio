import { notFound } from "next/navigation";
import { Suspense } from "react";
import GuestShell from "@/components/guest/GuestShell";
import UploadForm from "@/components/guest/UploadForm";
import Loading from "@/components/Loading";
import { safeEqual } from "@/lib/auth";
import { getWedding } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]/studio-upload">;

export default function StudioUploadPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Props) {
  const { slug } = await params;
  const { k } = await searchParams;
  const w = await getWedding(slug);
  if (!w || typeof k !== "string" || !safeEqual(k, w.photographerKey)) notFound();
  return (
    <GuestShell wedding={w} title="Photographer upload">
      <UploadForm slug={w.slug} photographerKey={k} />
    </GuestShell>
  );
}
