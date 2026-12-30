"use client";

/** Shrink big phone photos before upload (keeps guest uploads fast on mobile data). */
export async function resizeImage(file: File, maxDim = 2560, quality = 0.88): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 4 * 1024 * 1024 && file.type === "image/jpeg") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    return blob ?? file;
  } catch {
    return file; // e.g. HEIC on browsers that can't decode it: send the original
  }
}

export interface UploadResult {
  id: string;
  key: string;
  url: string;
  matched: number;
  matching: "pending" | "done" | "failed" | "skipped";
  duplicate: boolean;
}

/** An answer the server will give again, so trying once more is pointless. */
class Rejected extends Error {}

export async function uploadPhoto(slug: string, file: Blob, fields: Record<string, string>): Promise<UploadResult> {
  const fd = new FormData();
  fd.append("file", file, file instanceof File ? file.name : "photo.jpg");
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  const res = await fetch(`/api/weddings/${slug}/photos`, { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (res.ok) return json;
  const message = json.error || "Upload failed";
  throw res.status >= 400 && res.status < 500 && res.status !== 429 ? new Rejected(message) : new Error(message);
}

/** Asks whether this exact file already arrived in an earlier, interrupted upload. */
async function alreadyThere(slug: string, blob: Blob, fields: Record<string, string>): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return false; // no https: the server still refuses duplicates
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  const res = await fetch(`/api/weddings/${slug}/photos?source=${fields.source ?? "guest"}&sha256=${sha256}`, {
    headers: fields.key ? { "x-photographer-key": fields.key } : undefined,
  });
  return res.ok && (await res.json()).arrived === true;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const RETRY_AFTER = [1000, 4000];

async function online() {
  if (navigator.onLine === false) await new Promise<void>((r) => window.addEventListener("online", () => r(), { once: true }));
}

export interface FailedUpload {
  file: File;
  reason: string;
}

export interface BatchResult {
  sent: number;
  /** Already uploaded earlier, so not sent again */
  skipped: number;
  matched: number;
  /** Sent, but face matching has to be tried again from the dashboard */
  unmatched: number;
  failed: FailedUpload[];
}

/**
 * Uploads one at a time so a big batch shows steady progress. Waits while offline, retries
 * dropped requests, and skips photos that already arrived.
 */
export async function uploadMany(
  slug: string,
  files: File[],
  fields: Record<string, string>,
  opts: { resize?: number; onProgress?: (finished: number, failed: number) => void } = {},
): Promise<BatchResult> {
  const out: BatchResult = { sent: 0, skipped: 0, matched: 0, unmatched: 0, failed: [] };
  for (const [i, file] of files.entries()) {
    for (let attempt = 0; ; attempt++) {
      try {
        await online();
        const blob = opts.resize ? await resizeImage(file, opts.resize) : file;
        if (await alreadyThere(slug, blob, fields)) {
          out.skipped++;
          break;
        }
        const r = await uploadPhoto(slug, blob, fields);
        if (r.duplicate) out.skipped++;
        else out.sent++;
        out.matched += r.matched;
        if (r.matching === "failed") out.unmatched++;
        break;
      } catch (e) {
        if (e instanceof Rejected || attempt >= RETRY_AFTER.length) {
          out.failed.push({ file, reason: e instanceof Rejected ? e.message : "The connection dropped" });
          break;
        }
        await wait(RETRY_AFTER[attempt]);
      }
    }
    opts.onProgress?.(i + 1, out.failed.length);
  }
  return out;
}

/** wa.me link; Indian 10-digit numbers get the 91 prefix. No number opens the contact picker. */
export function waLink(text: string, phone?: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
