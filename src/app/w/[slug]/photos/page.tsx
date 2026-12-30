import { notFound } from "next/navigation";
import { Suspense } from "react";
import Gallery from "@/components/guest/Gallery";
import GuestShell from "@/components/guest/GuestShell";
import Loading from "@/components/Loading";
import { commonAlbum, getWedding, photoUrls } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]/photos">;

export default function PhotosPage(props: Props) {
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
  const { album, stage } = await commonAlbum(w);
  return (
    <GuestShell wedding={w} title="Wedding photos">
      <Gallery
        slug={w.slug}
        couple={`${w.partnerA.name} & ${w.partnerB.name}`}
        stage={stage}
        album={album.map((p) => ({ id: p.id, ...photoUrls(p), caption: p.caption ?? "" }))}
      />
    </GuestShell>
  );
}
