"use client";

import { useEffect, useState } from "react";
import { uploadMany, type FailedUpload } from "@/lib/client/upload";

const photos = (n: number) => `${n} photo${n === 1 ? "" : "s"}`;

/** Guest QR upload, and (with photographerKey) the photographer's bulk upload. */
export default function UploadForm({ slug, photographerKey }: { slug: string; photographerKey?: string }) {
  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [failed, setFailed] = useState<FailedUpload[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const pro = !!photographerKey;

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function send(batch: File[]) {
    if (!batch.length) return;
    setBusy(true);
    setFailed([]);
    setStatus(`Sending 1 of ${batch.length}…`);
    const fields: Record<string, string> = pro
      ? { source: "photographer", key: photographerKey!, uploaderName: name }
      : { source: "guest", uploaderName: name };
    const r = await uploadMany(slug, batch, fields, {
      resize: pro ? undefined : 2560,
      onProgress: (n) => setStatus(`Sending ${Math.min(n + 1, batch.length)} of ${batch.length}…`),
    });
    setBusy(false);
    setFiles([]);
    setFailed(r.failed);
    setStatus(
      [
        r.sent > 0 && `Thank you! ${photos(r.sent)} sent.`,
        r.skipped > 0 && `${photos(r.skipped)} had already arrived.`,
        r.failed.length > 0 && `${photos(r.failed.length)} didn't go through.`,
        !pro && r.sent > 0 && "The couple will add them to the album.",
      ]
        .filter(Boolean)
        .join(" "),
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
      <label
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/30 px-4 py-12 text-center ${busy ? "pointer-events-none opacity-50" : ""}`}
      >
        <span className="text-4xl">📷</span>
        <span className="mt-3 font-semibold">{files.length ? `${photos(files.length)} chosen` : "Choose photos"}</span>
        <span className="text-sm opacity-60">You can pick many at once</span>
        <input type="file" accept="image/*" multiple disabled={busy} className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
      </label>
      <button
        onClick={() => send(files)}
        disabled={busy || !files.length}
        className="w-full rounded-full bg-[var(--accent)] py-4 text-lg font-semibold text-[var(--on-accent)] disabled:opacity-40"
      >
        {busy ? "Sending…" : "Send photos"}
      </button>
      {status && <p className="text-center">{status}</p>}
      {failed.length > 0 && (
        <div className="space-y-3 rounded-lg bg-red-500/20 p-4 text-sm">
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {failed.map((f, i) => (
              <li key={i}>
                {f.file.name}: {f.reason}.
              </li>
            ))}
          </ul>
          <button onClick={() => send(failed.map((f) => f.file))} className="rounded-full border border-white/40 px-4 py-2 font-semibold">
            Try {failed.length === 1 ? "it" : `these ${failed.length}`} again
          </button>
        </div>
      )}
      {pro && (
        <p className="text-center text-sm opacity-60">
          Keep this page open while it sends. If it stops, choose the same photos again and it carries on where it left off.
        </p>
      )}
    </div>
  );
}
