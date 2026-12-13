"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PREVIEW_MESSAGE } from "@/components/invite/Invite";
import { resizeImage, uploadPhoto } from "@/lib/client/upload";
import { THEMES, themeMeta } from "@/lib/themes";
import type { Wedding, WeddingFunction } from "@/lib/types";

const fileUrl = (key: string) => `/api/files/${key}`;
const input = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-stone-900 focus:outline-none";
const label = "mb-1 block text-xs font-medium text-stone-500";

function Field({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={label}>{title}</span>
      {children}
    </label>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

const tempId = () => Math.random().toString(36).slice(2, 8);

export default function Editor({ wedding }: { wedding: Wedding }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Wedding>(wedding);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(wedding);
  const meta = themeMeta(draft.theme);

  const push = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: PREVIEW_MESSAGE, wedding: draft, storyUrls: draft.storyPhotos.map(fileUrl) },
      window.location.origin,
    );
  }, [draft]);

  useEffect(push, [push]);
  useEffect(() => {
    const onReady = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === `${PREVIEW_MESSAGE}-ready`) push();
    };
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, [push]);

  const set = <K extends keyof Wedding>(k: K, v: Wedding[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setFn = (i: number, patch: Partial<WeddingFunction>) =>
    set(
      "functions",
      draft.functions.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );

  async function save() {
    setSaving("saving");
    const res = await fetch(`/api/weddings/${wedding.slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!res.ok) return setSaving("error");
    const json = await res.json();
    setDraft(json.wedding);
    setSaving("saved");
    router.refresh();
  }

  async function addStory(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const keys: string[] = [];
    for (const f of Array.from(files).slice(0, 8 - draft.storyPhotos.length)) {
      try {
        const r = await uploadPhoto(wedding.slug, await resizeImage(f, 1600), { source: "story" });
        keys.push(r.key);
      } catch {
        /* skip a failed file */
      }
    }
    setDraft((d) => ({ ...d, storyPhotos: [...d.storyPhotos, ...keys] }));
    setUploading(false);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <div className="space-y-5">
        <Card title="Theme" hint="Same invite, different look. Switch any time.">
          <div className="grid gap-3 sm:grid-cols-3">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => set("theme", t.id)}
                className={`rounded-xl p-3 text-left ring-2 transition ${draft.theme === t.id ? "ring-stone-900" : "ring-stone-200 hover:ring-stone-400"}`}
              >
                <div className="flex h-14 overflow-hidden rounded-lg">
                  {t.swatch.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <p className="mt-2 text-sm font-semibold">{t.label}</p>
                <p className="text-xs text-stone-500">{t.tagline}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card title="The couple">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Groom's name">
              <input className={input} value={draft.partnerA.name} onChange={(e) => set("partnerA", { ...draft.partnerA, name: e.target.value })} />
            </Field>
            <Field title="Groom's family name">
              <input className={input} value={draft.partnerA.family ?? ""} onChange={(e) => set("partnerA", { ...draft.partnerA, family: e.target.value })} />
            </Field>
            <Field title="Bride's name">
              <input className={input} value={draft.partnerB.name} onChange={(e) => set("partnerB", { ...draft.partnerB, name: e.target.value })} />
            </Field>
            <Field title="Bride's family name">
              <input className={input} value={draft.partnerB.family ?? ""} onChange={(e) => set("partnerB", { ...draft.partnerB, family: e.target.value })} />
            </Field>
          </div>
        </Card>

        <Card title="Story lines" hint="Leave a line empty to use the theme's default.">
          <Field title="Opening credit">
            <input className={input} value={draft.presenter} onChange={(e) => set("presenter", e.target.value)} placeholder="The Sharma & Kapoor families present" />
          </Field>
          <Field title="Teaser line">
            <input className={input} value={draft.teaser} onChange={(e) => set("teaser", e.target.value)} placeholder={meta.defaults.teaser} />
          </Field>
          <Field title="Closing line">
            <input className={input} value={draft.closingLine} onChange={(e) => set("closingLine", e.target.value)} placeholder={meta.defaults.closingLine} />
          </Field>
          <Field title="Hashtag">
            <input className={input} value={draft.hashtag ?? ""} onChange={(e) => set("hashtag", e.target.value)} placeholder="#ArjunMeetsMyra" />
          </Field>
        </Card>

        <Card title="Date and functions" hint="Times are India time. The countdown runs to the main date.">
          <Field title="Main ceremony">
            <input type="datetime-local" className={input} value={draft.date} onChange={(e) => set("date", e.target.value)} />
          </Field>
          {draft.functions.map((f, i) => (
            <div key={f.id} className="grid gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <input className={input} value={f.name} onChange={(e) => setFn(i, { name: e.target.value })} placeholder="Haldi" />
              <input type="datetime-local" className={input} value={f.datetime} onChange={(e) => setFn(i, { datetime: e.target.value })} />
              <input className={input} value={f.place} onChange={(e) => setFn(i, { place: e.target.value })} placeholder="Poolside lawn" />
              <button
                type="button"
                onClick={() => set("functions", draft.functions.filter((_, j) => j !== i))}
                className="rounded-lg px-3 text-sm text-stone-500 hover:bg-stone-200"
                aria-label="Remove function"
              >
                ✕
              </button>
              <input className={`${input} sm:col-span-3`} value={f.note ?? ""} onChange={(e) => setFn(i, { note: e.target.value })} placeholder="Note for guests (dress code, timing)" />
            </div>
          ))}
          <button
            type="button"
            onClick={() => set("functions", [...draft.functions, { id: tempId(), name: "", datetime: draft.date, place: "" }])}
            className="text-sm font-medium text-stone-700 underline underline-offset-4"
          >
            + Add function
          </button>
        </Card>

        <Card title="Venue">
          <Field title="Venue name">
            <input className={input} value={draft.venue.name} onChange={(e) => set("venue", { ...draft.venue, name: e.target.value })} />
          </Field>
          <Field title="Address">
            <input className={input} value={draft.venue.address} onChange={(e) => set("venue", { ...draft.venue, address: e.target.value })} />
          </Field>
          <Field title="Google Maps link (for the Directions button)">
            <input className={input} value={draft.venue.mapUrl} onChange={(e) => set("venue", { ...draft.venue, mapUrl: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
          </Field>
        </Card>

        <Card title="Family cast" hint="Shown as the 'With' credits in Bollywood Premiere.">
          {draft.cast.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input className={input} value={c.role} placeholder="Role, e.g. Groom's parents" onChange={(e) => set("cast", draft.cast.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
              <input className={input} value={c.name} placeholder="Name" onChange={(e) => set("cast", draft.cast.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <button type="button" onClick={() => set("cast", draft.cast.filter((_, j) => j !== i))} className="rounded-lg px-3 text-sm text-stone-500 hover:bg-stone-100" aria-label="Remove">
                ✕
              </button>
            </div>
          ))}
          <button type="button" onClick={() => set("cast", [...draft.cast, { name: "", role: "" }])} className="text-sm font-medium text-stone-700 underline underline-offset-4">
            + Add family member
          </button>
        </Card>

        <Card title="Story photos" hint="Up to 8. Pre-wedding shoot or old photos of the two of you.">
          <div className="flex flex-wrap gap-3">
            {draft.storyPhotos.map((k) => (
              <div key={k} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fileUrl(k)} alt="" className="h-28 w-24 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => set("storyPhotos", draft.storyPhotos.filter((x) => x !== k))}
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-stone-900 text-xs text-white"
                  aria-label="Remove photo"
                >
                  ✕
                </button>
              </div>
            ))}
            {draft.storyPhotos.length < 8 && (
              <label className="flex h-28 w-24 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-stone-300 text-center text-xs text-stone-500 hover:border-stone-500">
                {uploading ? "Uploading…" : "+ Add photos"}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addStory(e.target.files)} />
              </label>
            )}
          </div>
        </Card>

        <Card title="White label" hint="Your studio or venue name on the invite and the photo gallery.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Studio or venue name">
              <input className={input} value={draft.brand.studioName} onChange={(e) => set("brand", { ...draft.brand, studioName: e.target.value })} />
            </Field>
            <Field title="Contact shown in the footer (optional)">
              <input className={input} value={draft.brand.contact ?? ""} onChange={(e) => set("brand", { ...draft.brand, contact: e.target.value })} placeholder="@yourstudio" />
            </Field>
          </div>
        </Card>
      </div>

      {/* Live preview */}
      <aside className={`${showPreview ? "fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4" : "hidden"} lg:sticky lg:top-20 lg:block lg:h-[calc(100vh-6rem)] lg:bg-transparent lg:p-0`}>
        <div className="mx-auto flex h-full max-h-[860px] w-[390px] max-w-full flex-col rounded-[2.5rem] bg-stone-900 p-3 shadow-2xl">
          <iframe ref={frame} src={`/w/${wedding.slug}?preview=1`} title="Live preview" className="h-full w-full flex-1 rounded-[2rem] bg-black" onLoad={push} />
        </div>
        {showPreview && (
          <button onClick={() => setShowPreview(false)} className="absolute top-4 right-4 rounded-full bg-white px-4 py-2 text-sm lg:hidden">
            Close
          </button>
        )}
      </aside>

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 backdrop-blur lg:left-auto lg:w-auto lg:rounded-tl-2xl lg:border-l">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => setShowPreview(true)} className="rounded-lg border border-stone-300 px-4 py-2 text-sm lg:hidden">
            Preview
          </button>
          <span className="text-sm text-stone-500">
            {saving === "saving" ? "Saving…" : saving === "error" ? "Couldn't save. Try again." : dirty ? "Unsaved changes" : saving === "saved" ? "Saved" : "Up to date"}
          </span>
          <button onClick={save} disabled={!dirty || saving === "saving"} className="ml-auto rounded-lg bg-stone-900 px-6 py-2 text-sm font-medium text-white disabled:opacity-40">
            Save invite
          </button>
        </div>
      </div>
      <div className="h-16" />
    </div>
  );
}
