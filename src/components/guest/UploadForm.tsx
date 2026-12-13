"use client";

import { useState } from "react";
import { uploadMany } from "@/lib/client/upload";

/** Guest QR upload, and (with photographerKey) the photographer's bulk upload. */
export default function UploadForm({ slug, photographerKey }: { slug: string; photographerKey?: string }) {
  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const pro = !!photographerKey;

  async function send() {
    if (!files.length) return;
    setBusy(true);
    const fields: Record<string, string> = pro
      ? { source: "photographer", key: photographerKey!, uploaderName: name }
      : { source: "guest", uploaderName: name };
    const r = await uploadMany(slug, files, fields, {
      resize: pro ? undefined : 2560,
      onProgress: (d, f) => setStatus(`Sending ${d + f} of ${files.length}…`),
    });
    setBusy(false);
    setFiles([]);
    setStatus(
      r.failed
        ? `${r.done} sent, ${r.failed} didn't go through. Try those again.`
        : `Thank you! ${r.done} photo${r.done === 1 ? "" : "s"} sent.${pro ? "" : " The couple will add them to the album."}`,
    );
  }

  return (
    <div className="space-y-5">
      <p className="opacity-80">
        {pro
          ? "Upload full-quality photos. Each one is matched to guests' selfies, and the couple approves what goes in the shared album."
          : "Share the photos you took. Guests in them will find them on their photos page."}
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={pro ? "Studio name" : "Your name (optional)"}
        className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3 placeholder:text-white/40"
      />
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/30 px-4 py-12 text-center">
        <span className="text-4xl">📷</span>
        <span className="mt-3 font-semibold">{files.length ? `${files.length} photo${files.length === 1 ? "" : "s"} chosen` : "Choose photos"}</span>
        <span className="text-sm opacity-60">You can pick many at once</span>
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
      </label>
      <button
        onClick={send}
        disabled={busy || !files.length}
        className="w-full rounded-full bg-[var(--accent)] py-4 text-lg font-semibold text-[var(--on-accent)] disabled:opacity-40"
      >
        {busy ? "Sending…" : "Send photos"}
      </button>
      {status && <p className="text-center">{status}</p>}
    </div>
  );
}
