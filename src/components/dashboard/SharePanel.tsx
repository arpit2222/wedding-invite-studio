"use client";

import { useState } from "react";
import { waLink } from "@/lib/client/upload";
import type { Wedding } from "@/lib/types";
import type { ShareUrls } from "./types";

function CopyRow({ title, url, hint }: { title: string; url: string; hint?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      <div className="mt-2 flex gap-2">
        <input readOnly value={url} className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs" />
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 text-xs"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export default function SharePanel({
  wedding: w,
  urls,
  qrs,
  backends,
}: {
  wedding: Wedding;
  urls: ShareUrls;
  qrs: { invite: string; upload: string };
  backends: { store: string; files: string; faces: string };
}) {
  const names = `${w.partnerA.name} & ${w.partnerB.name}`;
  const inviteText = `You're invited to ${names}'s wedding! Tap to see the invite and RSVP: ${urls.invite}`;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <h2 className="font-semibold">Links</h2>
        <CopyRow title="Invite" url={urls.invite} hint="Send this to guests." />
        <CopyRow title="Guest photo upload" url={urls.upload} hint="For the QR on tables and the stage." />
        <CopyRow title="Gallery" url={urls.photos} hint="Shared album. Guests who sent a selfie also see their own photos here." />
        <CopyRow title="Photographer upload" url={urls.photographer} hint="Private. Lets the photographer bulk-upload without this dashboard." />
        <a
          href={waLink(inviteText)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-lg bg-[#25D366] px-4 py-2 text-sm font-medium text-white"
        >
          Share invite on WhatsApp
        </a>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <h2 className="font-semibold">QR codes</h2>
        <div className="mt-4 grid grid-cols-2 gap-4">
          {(
            [
              ["Invite", qrs.invite],
              ["Upload photos", qrs.upload],
            ] as const
          ).map(([t, svg]) => (
            <figure key={t} className="text-center">
              <div className="rounded-xl bg-white p-2 ring-1 ring-stone-200" dangerouslySetInnerHTML={{ __html: svg }} />
              <figcaption className="mt-2 text-sm">{t}</figcaption>
            </figure>
          ))}
        </div>
        <a href={urls.qrCard} target="_blank" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
          Open printable table card ↗
        </a>
        <p className="mt-6 text-xs text-stone-500">
          Running on: data {backends.store}, files {backends.files}, face matching {backends.faces}.
        </p>
      </section>
    </div>
  );
}
