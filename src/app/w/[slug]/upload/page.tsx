import { notFound } from "next/navigation";
import { Suspense } from "react";
import GuestShell from "@/components/guest/GuestShell";
import UploadForm from "@/components/guest/UploadForm";
import Loading from "@/components/Loading";
import { getWedding } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]/upload">;

export default function UploadPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { slug } = await params;
  const w = await getWedding(slug);
  if (!w) notFound();
  return (
    <GuestShell wedding={w} title="Share your photos">
      <UploadForm slug={w.slug} />
    </GuestShell>
  );
}
