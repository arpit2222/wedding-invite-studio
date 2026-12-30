"use client";

import Link from "next/link";
import { useState } from "react";
import type { Wedding } from "@/lib/types";
import Editor from "./Editor";
import GuestsPanel from "./GuestsPanel";
import PhotosPanel from "./PhotosPanel";
import SharePanel from "./SharePanel";
import type { FaceDataInfo, GuestRow, PhotoRow, ShareUrls } from "./types";

const TABS = ["Invite", "Guests", "Photos", "Share"] as const;
type Tab = (typeof TABS)[number];

export default function DashboardApp(props: {
  wedding: Wedding;
  guests: GuestRow[];
  photos: PhotoRow[];
  unmatched: number;
  faceData: FaceDataInfo;
  backends: { store: string; files: string; faces: string };
  urls: ShareUrls;
  qrs: { invite: string; upload: string };
}) {
  const [tab, setTab] = useState<Tab>("Invite");
  const { wedding: w, guests, photos } = props;
  const pending = photos.filter((p) => p.status === "pending").length;

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/dashboard" className="text-sm text-stone-500 hover:text-stone-900">
            ← Weddings
          </Link>
          <h1 className="font-semibold">
            {w.partnerA.name} &amp; {w.partnerB.name}
          </h1>
          <nav className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 text-sm ${tab === t ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"}`}
              >
                {t}
                {t === "Guests" && guests.length > 0 && <span className="ml-1 opacity-60">{guests.length}</span>}
                {t === "Photos" && pending > 0 && (
                  <span className="ml-1 rounded-full bg-amber-400 px-1.5 text-xs text-black">{pending}</span>
                )}
              </button>
            ))}
          </nav>
          <a href={`/w/${w.slug}`} target="_blank" className="ml-auto text-sm text-stone-600 underline underline-offset-4">
            Open invite ↗
          </a>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Panels stay mounted so unsaved invite edits survive a tab switch. */}
        <div hidden={tab !== "Invite"}>
          <Editor wedding={w} />
        </div>
        <div hidden={tab !== "Guests"}>
          <GuestsPanel wedding={w} guests={guests} photosUrl={props.urls.photos} faceData={props.faceData} />
        </div>
        <div hidden={tab !== "Photos"}>
          <PhotosPanel wedding={w} photos={photos} faces={props.backends.faces} unmatched={props.unmatched} />
        </div>
        <div hidden={tab !== "Share"}>
          <SharePanel wedding={w} urls={props.urls} qrs={props.qrs} backends={props.backends} />
        </div>
      </div>
    </main>
  );
}
