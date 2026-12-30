import "server-only";
import sharp from "sharp";

// Bulk uploads arrive one after another; one libvips thread each keeps memory low on small servers.
sharp.concurrency(1);
sharp.cache(false);

/** Makes the small grid thumbnail and the full-screen preview. Returns null when the image can't be read. */
export async function makePreviews(image: Buffer): Promise<{ thumb: Buffer; preview: Buffer } | null> {
  try {
    const preview = await sharp(image, { failOn: "error" })
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    const thumb = await sharp(preview)
      .resize(480, 480, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 72, mozjpeg: true })
      .toBuffer();
    return { thumb, preview };
  } catch {
    return null;
  }
}
