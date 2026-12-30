import { notFound } from "next/navigation";
import { Suspense } from "react";
import GuestShell from "@/components/guest/GuestShell";
import RsvpForm from "@/components/guest/RsvpForm";
import Loading from "@/components/Loading";
import { faceDataExpired, retentionDays } from "@/lib/retention";
import { getWedding } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]/rsvp">;

export default function RsvpPage(props: Props) {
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
    <GuestShell wedding={w} title="RSVP">
      <RsvpForm selfieOpen={!faceDataExpired(w)} retentionDays={retentionDays()} slug={w.slug} functions={w.functions.map(({ id, name, datetime }) => ({ id, name, datetime }))} couple={`${w.partnerA.name} & ${w.partnerB.name}`} />
    </GuestShell>
  );
}
