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
}

export async function uploadPhoto(
  slug: string,
  file: Blob,
  fields: Record<string, string>,
): Promise<UploadResult> {
  const fd = new FormData();
  fd.append("file", file, file instanceof File ? file.name : "photo.jpg");
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  const res = await fetch(`/api/weddings/${slug}/photos`, { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json;
}

/** Uploads one at a time so a big batch shows steady progress. */
export async function uploadMany(
  slug: string,
  files: File[],
  fields: Record<string, string>,
  opts: { resize?: number; onProgress?: (done: number, failed: number) => void } = {},
) {
  let done = 0;
  let failed = 0;
  let matched = 0;
  for (const f of files) {
    try {
      const blob = opts.resize ? await resizeImage(f, opts.resize) : f;
      const r = await uploadPhoto(slug, blob, fields);
      matched += r.matched;
      done++;
    } catch {
      failed++;
    }
    opts.onProgress?.(done, failed);
  }
  return { done, failed, matched };
}

/** wa.me link; Indian 10-digit numbers get the 91 prefix. No number opens the contact picker. */
export function waLink(text: string, phone?: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
