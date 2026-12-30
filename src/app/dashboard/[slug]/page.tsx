import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import DashboardApp from "@/components/dashboard/DashboardApp";
import Loading from "@/components/Loading";
import { isAdmin } from "@/lib/auth";
import { appOrigin } from "@/lib/origin";
import { dashboardData, fileUrl, getWedding, photoUrls } from "@/lib/weddings";

type Props = PageProps<"/dashboard/[slug]">;

export default function WeddingDashboard(props: Props) {
  return (
    <Suspense fallback={<Loading dark={false} />}>
      <Content {...props} />
    </Suspense>
  );
}

const qr = (text: string) => QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" });

async function Content({ params }: Props) {
  if (!(await isAdmin())) redirect("/login");
  const { slug } = await params;
  const wedding = await getWedding(slug);
  if (!wedding) notFound();
  const data = await dashboardData(wedding);
  const origin = await appOrigin();
  const urls = {
    invite: `${origin}/w/${slug}`,
    upload: `${origin}/w/${slug}/upload`,
    photos: `${origin}/w/${slug}/photos`,
    photographer: `${origin}/w/${slug}/studio-upload?k=${wedding.photographerKey}`,
    qrCard: `${origin}/w/${slug}/qr`,
  };
  const [inviteQr, uploadQr] = await Promise.all([qr(urls.invite), qr(urls.upload)]);
  return (
    <DashboardApp
      wedding={wedding}
      guests={data.guests.map((g) => ({
        id: g.id,
        name: g.name,
        phone: g.phone,
        attending: g.attending,
        headcount: g.headcount,
        functionIds: g.functionIds,
        message: g.message ?? "",
        hasSelfie: !!g.selfieKey,
        selfieUrl: g.selfieKey ? fileUrl(g.selfieKey) : "",
        matched: data.perGuest[g.id] ?? 0,
        createdAt: g.createdAt,
      }))}
      photos={data.photos.map((p) => ({
        id: p.id,
        thumb: photoUrls(p).thumb,
        source: p.source,
        status: p.status,
        caption: p.caption ?? "",
        uploaderName: p.uploaderName ?? "",
        matched: data.perPhoto[p.id] ?? 0,
      }))}
      unmatched={data.unmatched}
      faceData={data.faceData}
      backends={data.backends}
      urls={urls}
      qrs={{ invite: inviteQr, upload: uploadQr }}
    />
  );
}
