import "server-only";
import path from "path";
import { LocalStore } from "./store/local";
import { SupabaseStore } from "./store/supabase";
import type { Store } from "./store/types";
import { LocalFiles } from "./files/local";
import { R2Files } from "./files/r2";
import type { FileStorage } from "./files/types";
import { MockFaceMatcher } from "./faces/mock";
import { RekognitionFaceMatcher } from "./faces/rekognition";
import type { FaceMatcher } from "./faces/types";
import { sweepFaceData } from "./cleanup";
import { seedDemo } from "./seed";

export interface Services {
  store: Store;
  files: FileStorage;
  faces: FaceMatcher;
}

const env = process.env;

function build(): Services {
  const dataDir = env.DATA_DIR || path.join(process.cwd(), ".data");

  const store: Store =
    env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? new SupabaseStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
      : new LocalStore(dataDir);

  const files: FileStorage =
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET
      ? new R2Files(env.R2_ACCOUNT_ID, env.R2_ACCESS_KEY_ID, env.R2_SECRET_ACCESS_KEY, env.R2_BUCKET)
      : new LocalFiles(path.join(dataDir, "files"));

  const faces: FaceMatcher =
    env.FACE_MATCHER === "rekognition"
      ? new RekognitionFaceMatcher(
          env.AWS_REGION || "ap-south-1",
          env.REKOGNITION_COLLECTION_PREFIX || "wis",
          Number(env.FACE_MATCH_THRESHOLD || 90),
        )
      : new MockFaceMatcher(store);

  return { store, files, faces };
}

const g = globalThis as unknown as { __wis?: Services; __wisSeed?: Promise<void> };

export async function services(): Promise<Services> {
  g.__wis ??= build();
  if (env.SEED_DEMO !== "false") {
    g.__wisSeed ??= seedDemo(g.__wis).catch((e) => {
      g.__wisSeed = undefined;
      throw e;
    });
    await g.__wisSeed;
  }
  void sweepFaceData(g.__wis);
  return g.__wis;
}
