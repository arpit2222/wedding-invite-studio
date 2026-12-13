export interface StoredFile {
  body: Buffer;
  contentType: string;
}

/** Object storage. Local disk for the demo, Cloudflare R2 (S3 API) for deploys. */
export interface FileStorage {
  readonly name: "local" | "r2";
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
  remove(key: string): Promise<void>;
}

/** Keys look like weddings/<id>/photos/<photoId>.jpg; reject anything that could escape. */
export function safeKey(key: string): string {
  if (!/^[a-z0-9][a-z0-9/_.-]*$/i.test(key) || key.includes("..")) throw new Error("Bad file key");
  return key;
}
