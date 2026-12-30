import "server-only";
import { faceDataExpired } from "./retention";
import type { Services } from "./services";

const EVERY = 6 * 60 * 60 * 1000;
const RETRY = 10 * 60 * 1000;

const g = globalThis as unknown as { __wisSweep?: { next: number; run: Promise<boolean> } };

/**
 * Deletes selfies and face data for weddings past their retention period. Which photos
 * each guest is in stays, so personal galleries keep working. Runs at most every 6 hours,
 * sooner after a failure. Resolves to false if a wedding could not be cleaned.
 */
export function sweepFaceData(s: Services): Promise<boolean> {
  if (g.__wisSweep && Date.now() < g.__wisSweep.next) return g.__wisSweep.run;
  const state = { next: Date.now() + EVERY, run: sweep(s) };
  g.__wisSweep = state;
  state.run.then((ok) => {
    if (!ok) state.next = Date.now() + RETRY;
  });
  return state.run;
}

async function sweep({ store, files, faces }: Services): Promise<boolean> {
  let ok = true;
  try {
    for (const w of await store.listWeddings()) {
      if (w.faceDataDeletedAt || !faceDataExpired(w)) continue;
      try {
        await faces.deleteWedding(w.id);
        for (const guest of await store.listGuests(w.id)) {
          if (!guest.selfieKey) continue;
          await files.remove(guest.selfieKey);
          await store.saveGuest({ ...guest, selfieKey: undefined, matchState: undefined });
        }
        // Marked last, so anything that fails above is tried again.
        const latest = await store.getWedding(w.slug);
        if (latest) await store.saveWedding({ ...latest, faceDataDeletedAt: new Date().toISOString() });
      } catch (e) {
        ok = false;
        console.error(`Face data cleanup failed for wedding ${w.id}`, e);
      }
    }
  } catch (e) {
    ok = false;
    console.error("Face data cleanup failed", e);
  }
  return ok;
}
