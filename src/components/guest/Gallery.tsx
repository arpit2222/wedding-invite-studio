"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { waLink } from "@/lib/client/upload";
import { guestKey } from "./RsvpForm";

interface Pic {
  id: string;
  url: string;
  caption: string;
}

export default function Gallery({ slug, couple, album }: { slug: string; couple: string; album: Pic[] }) {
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
    if (!guestId || !confirm("Delete your selfie? Your personal photo set will be cleared.")) return;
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
          {mine.hasSelfie
            ? mine.photos.length
              ? "These are the photos you're in. New ones appear as the photographer uploads."
              : "No photos with you yet. They'll appear here as the photographer uploads."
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

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {list.map((p) => (
          <button key={p.id} onClick={() => setOpen(p)} className="overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption} loading="lazy" className="aspect-[3/2] w-full object-cover transition hover:scale-105" />
          </button>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4 text-sm">
        <a href={`/w/${slug}/upload`} className="rounded-full border border-white/30 px-4 py-2">
          Add your photos
        </a>
        {mine?.hasSelfie && (
          <button onClick={deleteSelfie} className="opacity-60 underline underline-offset-4">
            Delete my selfie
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
            <img src={open.url} alt={open.caption} className="max-h-[75vh] max-w-full rounded" />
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
