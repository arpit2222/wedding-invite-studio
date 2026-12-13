"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { uploadMany } from "@/lib/client/upload";
import type { PhotoStatus, Wedding } from "@/lib/types";
import type { PhotoRow } from "./types";

const FILTERS = ["all", "pending", "approved", "hidden"] as const;

export default function PhotosPanel({ wedding: w, photos, faces }: { wedding: Wedding; photos: PhotoRow[]; faces: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const shown = useMemo(() => photos.filter((p) => filter === "all" || p.status === filter), [photos, filter]);

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list);
    setBusy(true);
    const r = await uploadMany(w.slug, files, { source: "photographer", uploaderName: w.brand.studioName }, {
      onProgress: (done, failed) => setProgress(`Uploading ${done + failed} of ${files.length}${failed ? ` (${failed} failed)` : ""}`),
    });
    setProgress(`Uploaded ${r.done} photo${r.done === 1 ? "" : "s"}, found ${r.matched} guest face match${r.matched === 1 ? "" : "es"}${r.failed ? `. ${r.failed} failed.` : "."}`);
    setBusy(false);
    router.refresh();
  }

  async function setStatus(ids: string[], status: PhotoStatus) {
    if (!ids.length) return;
    setBusy(true);
    await fetch(`/api/weddings/${w.slug}/photos/bulk`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, status }),
    });
    setSelected(new Set());
    setBusy(false);
    router.refresh();
  }

  async function remove(ids: string[]) {
    if (!ids.length || !confirm(`Delete ${ids.length} photo${ids.length === 1 ? "" : "s"} for good?`)) return;
    setBusy(true);
    for (const id of ids) await fetch(`/api/weddings/${w.slug}/photos/${id}`, { method: "DELETE" });
    setSelected(new Set());
    setBusy(false);
    router.refresh();
  }

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const pendingIds = photos.filter((p) => p.status === "pending").map((p) => p.id);
  const sel = [...selected];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h2 className="font-semibold">Photographer upload</h2>
            <p className="text-xs text-stone-500">
              Full-quality files. Each photo is matched to guests&apos; selfies as it lands. Face matching:{" "}
              <b>{faces === "mock" ? "demo mode (no AWS keys)" : "AWS Rekognition"}</b>.
            </p>
          </div>
          <label className={`ml-auto cursor-pointer rounded-lg bg-stone-900 px-5 py-2 text-sm font-medium text-white ${busy ? "pointer-events-none opacity-50" : ""}`}>
            Upload photos
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
          </label>
        </div>
        {progress && <p className="mt-3 text-sm text-stone-600">{progress}</p>}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-sm capitalize ${filter === f ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
          >
            {f} {f === "all" ? photos.length : photos.filter((p) => p.status === f).length}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          {pendingIds.length > 0 && sel.length === 0 && (
            <button disabled={busy} onClick={() => setStatus(pendingIds, "approved")} className="rounded-lg bg-green-700 px-3 py-1.5 text-sm text-white">
              Approve all {pendingIds.length} pending
            </button>
          )}
          {sel.length > 0 && (
            <>
              <button disabled={busy} onClick={() => setStatus(sel, "approved")} className="rounded-lg bg-green-700 px-3 py-1.5 text-sm text-white">
                Add {sel.length} to album
              </button>
              <button disabled={busy} onClick={() => setStatus(sel, "hidden")} className="rounded-lg bg-stone-200 px-3 py-1.5 text-sm">
                Hide
              </button>
              <button disabled={busy} onClick={() => remove(sel)} className="rounded-lg bg-red-50 px-3 py-1.5 text-sm text-red-700">
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      <p className="text-xs text-stone-500">
        Approved photos form the shared album every guest sees. Guests always get the photos they appear in, unless you hide a photo.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((p) => (
          <button
            key={p.id}
            onClick={() => toggle(p.id)}
            className={`group relative overflow-hidden rounded-xl bg-stone-200 text-left ring-2 ${selected.has(p.id) ? "ring-stone-900" : "ring-transparent"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption} loading="lazy" className={`aspect-[3/2] w-full object-cover ${p.status === "hidden" ? "opacity-40" : ""}`} />
            <div className="absolute top-2 left-2 flex gap-1">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${p.status === "approved" ? "bg-green-600 text-white" : p.status === "pending" ? "bg-amber-400 text-black" : "bg-stone-700 text-white"}`}
              >
                {p.status}
              </span>
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{p.source}</span>
            </div>
            <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">
              {p.matched} guest{p.matched === 1 ? "" : "s"}
            </span>
            {selected.has(p.id) && <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-xs text-white">✓</span>}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="py-10 text-center text-sm text-stone-500">No photos here yet.</p>}
    </div>
  );
}
