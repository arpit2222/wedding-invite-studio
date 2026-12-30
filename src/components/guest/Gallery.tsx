"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { waLink } from "@/lib/client/upload";
import { guestKey } from "./RsvpForm";

interface Pic {
  id: string;
  /** Original, used for download */
  url: string;
  thumb: string;
  preview: string;
  caption: string;
}

/** Professional photos often take weeks, so say so instead of showing an empty page. */
function ComingSoon({ stage, hasSelfie, matching }: { stage: "before" | "waiting" | "ready"; hasSelfie: boolean; matching: boolean }) {
  const [title, body] =
    stage === "before"
      ? ["Photos will appear here after the wedding", "Keep this link. It stays the same."]
      : stage === "waiting"
        ? ["The photos are on their way", "The photographer's photos often take a few weeks. Keep this link and check back."]
        : matching
          ? ["No photos of you yet", "More may appear as the photographer uploads."]
          : ["The shared album is being chosen", "The couple is picking the photos for everyone. Check back soon."];
  return (
    <div className="mt-6 rounded-2xl border border-white/20 px-5 py-10 text-center">
      <p className="text-3xl">📸</p>
      <p className="mt-3 text-lg font-semibold">{title}</p>
      <p className="mt-1 text-sm opacity-75">{body}</p>
      {hasSelfie && stage !== "ready" && <p className="mt-3 text-sm opacity-75">Your selfie is saved, so we&apos;ll look for you in every photo.</p>}
    </div>
  );
}

export default function Gallery({
  slug,
  couple,
  album,
  stage,
}: {
  slug: string;
  couple: string;
  album: Pic[];
  stage: "before" | "waiting" | "ready";
}) {
  const params = useSearchParams();
  // The guest's token comes from the link (?g=…) or from this phone's earlier RSVP.
  const fromUrl = params.get("g");
  const stored = useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem(guestKey(slug)),
    () => null,
  );
  const guestId = fromUrl || stored;
  const [mine, setMine] = useState<{ name: string; hasSelfie: boolean; photos: Pic[] } | null>(null);
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState<Pic | null>(null);
  const [picked, setPicked] = useState<"mine" | "album" | null>(null);
  const tab = picked ?? (guestId && !missing ? "mine" : "album");
  const state = missing ? "missing" : guestId && !mine ? "loading" : "idle";

  useEffect(() => {
    if (fromUrl) localStorage.setItem(guestKey(slug), fromUrl);
  }, [fromUrl, slug]);

  const load = useCallback(async () => {
    if (!guestId) return;
    const res = await fetch(`/api/weddings/${slug}/guests/${guestId}/photos`);
    if (!res.ok) return setMissing(true);
    const json = await res.json();
    setMine({ name: json.guest.name, hasSelfie: json.guest.hasSelfie, photos: json.photos });
  }, [guestId, slug]);

  useEffect(() => {
    let live = true;
    if (guestId)
      fetch(`/api/weddings/${slug}/guests/${guestId}/photos`).then(async (res) => {
        if (!live) return;
        if (!res.ok) return setMissing(true);
        const json = await res.json();
        if (live) setMine({ name: json.guest.name, hasSelfie: json.guest.hasSelfie, photos: json.photos });
      });
    return () => {
      live = false;
    };
  }, [guestId, slug]);

  async function deleteSelfie() {
    if (!guestId || !confirm("Delete your selfie and clear your personal photo set?")) return;
    await fetch(`/api/weddings/${slug}/guests/${guestId}/selfie`, { method: "DELETE" });
    load();
  }

  const share = (p: Pic) => waLink(`A photo from ${couple}'s wedding 📸 ${window.location.origin}${p.url}`);
  const list = tab === "mine" ? (mine?.photos ?? []) : album;

  return (
    <div>
      <div className="flex gap-2">
        {guestId && state !== "missing" && (
          <button
            onClick={() => setPicked("mine")}
            className={`rounded-full px-4 py-2 text-sm ${tab === "mine" ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-white/25"}`}
          >
            Your photos {mine ? `(${mine.photos.length})` : ""}
          </button>
        )}
        <button
          onClick={() => setPicked("album")}
          className={`rounded-full px-4 py-2 text-sm ${tab === "album" ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-white/25"}`}
        >
          Shared album ({album.length})
        </button>
      </div>

      {tab === "mine" && mine && (
        <p className="mt-5 opacity-80">
          Hi {mine.name.split(" ")[0]}!{" "}
          {mine.photos.length
            ? `These are the photos you're in.${mine.hasSelfie ? " New ones appear as the photographer uploads." : ""}`
            : mine.hasSelfie
              ? "This is your personal page."
              : "You don't have a selfie saved, so there's no personal set. RSVP again with a selfie to get one."}
        </p>
      )}
      {!guestId && (
        <p className="mt-5 opacity-80">
          Want your own set?{" "}
          <a href={`/w/${slug}/rsvp`} className="underline underline-offset-4">
            RSVP with a selfie
          </a>{" "}
          and we&apos;ll find every photo you&apos;re in.
        </p>
      )}
      {state === "missing" && <p className="mt-5 text-sm opacity-70">We couldn&apos;t find your RSVP on this link. Showing the shared album.</p>}
      {state === "loading" && <p className="mt-5 text-sm opacity-60">Finding your photos…</p>}

      {list.length === 0 && state !== "loading" && (tab === "album" || mine?.hasSelfie) && (
        <ComingSoon stage={stage} hasSelfie={!!mine?.hasSelfie} matching={tab === "mine"} />
      )}

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {list.map((p) => (
          <button key={p.id} onClick={() => setOpen(p)} className="overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.thumb} alt={p.caption} loading="lazy" className="aspect-[3/2] w-full object-cover transition hover:scale-105" />
          </button>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4 text-sm">
        <a href={`/w/${slug}/upload`} className="rounded-full border border-white/30 px-4 py-2">
          Add your photos
        </a>
        {mine && (mine.hasSelfie || mine.photos.length > 0) && (
          <button onClick={deleteSelfie} className="opacity-60 underline underline-offset-4">
            {mine.hasSelfie ? "Delete my selfie" : "Clear my photo set"}
          </button>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4" onClick={() => setOpen(null)}>
          <button className="self-end px-3 py-1 text-white" aria-label="Close">
            ✕
          </button>
          <div className="flex flex-1 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.preview} alt={open.caption} className="max-h-[75vh] max-w-full rounded" />
          </div>
          <div className="flex justify-center gap-3 pb-4" onClick={(e) => e.stopPropagation()}>
            <a href={`${open.url}?download=1`} className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">
              Download
            </a>
            <a href={share(open)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] px-5 py-2 text-sm font-semibold text-white">
              Share on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
