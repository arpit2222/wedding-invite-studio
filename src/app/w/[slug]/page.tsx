import { notFound } from "next/navigation";
import { Suspense } from "react";
import Invite from "@/components/invite/Invite";
import Loading from "@/components/Loading";
import { isThemeId } from "@/lib/themes";
import { fileUrl, getWedding } from "@/lib/weddings";

type Props = PageProps<"/w/[slug]">;

export default function InvitePage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <InviteContent {...props} />
    </Suspense>
  );
}

async function InviteContent({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const wedding = await getWedding(slug);
  if (!wedding) notFound();
  // ?theme=… lets the landing page show the same wedding in every theme.
  const theme = isThemeId(sp.theme) ? sp.theme : wedding.theme;
  return (
    <Invite
      wedding={{ ...wedding, theme, photographerKey: "" }}
      storyUrls={wedding.storyPhotos.map(fileUrl)}
      links={{ rsvp: `/w/${slug}/rsvp`, photos: `/w/${slug}/photos`, upload: `/w/${slug}/upload` }}
      preview={sp.preview === "1"}
    />
  );
}
