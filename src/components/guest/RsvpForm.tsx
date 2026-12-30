"use client";

import { useRef, useState } from "react";
import { fmtShortDate, fmtTime } from "@/lib/dates";
import { resizeImage } from "@/lib/client/upload";

export const guestKey = (slug: string) => `wis:${slug}:guest`;

const field = "w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3 text-base placeholder:text-white/40 focus:border-[var(--accent)] focus:outline-none";

export default function RsvpForm({
  slug,
  functions,
  couple,
  selfieOpen,
  retentionDays,
}: {
  slug: string;
  functions: { id: string; name: string; datetime: string }[];
  couple: string;
  selfieOpen: boolean;
  retentionDays: number;
}) {
  const [attending, setAttending] = useState<"yes" | "no" | "maybe">("yes");
  const [selfie, setSelfie] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ guestId: string; consent: boolean; matched: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const submission = useRef("");

  async function pick(f: File | undefined) {
    if (!f) return;
    const small = await resizeImage(f, 1280, 0.9);
    setSelfie(small);
    setPreview(URL.createObjectURL(small));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    fd.set("attending", attending);
    fd.delete("selfieInput");
    // Without consent the selfie never leaves the phone.
    if (selfie && consent) {
      fd.set("selfie", selfie, "selfie.jpg");
      fd.set("consent", "yes");
    }
    // The same id on every try, so a retry after a dropped connection doesn't add a second reply.
    submission.current ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    fd.set("submissionId", submission.current);
    fd.set("guestId", localStorage.getItem(guestKey(slug)) ?? "");
    const res = await fetch(`/api/weddings/${slug}/rsvp`, { method: "POST", body: fd }).catch(() => null);
    const json = (await res?.json().catch(() => null)) ?? {};
    setBusy(false);
    if (!res?.ok) return setError(json.error ?? "Something went wrong. Please try again.");
    localStorage.setItem(guestKey(slug), json.guestId);
    setDone(json);
  }

  if (done) {
    const link = `/w/${slug}/photos?g=${done.guestId}`;
    return (
      <div className="space-y-5 text-lg">
        <p>Thank you! {couple} have your reply.</p>
        {done.consent ? (
          <>
            <p className="opacity-85">
              Your selfie is saved for the photo finder. As the photographer uploads, every photo you&apos;re in will show up on
              your personal page.
              {done.matched > 0 && ` We already found ${done.matched}.`}
            </p>
            <a href={link} className="inline-block rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]">
              Open my photos page
            </a>
            <p className="text-sm opacity-70">Bookmark it, or keep this phone. The page remembers you.</p>
          </>
        ) : (
          <p className="opacity-85">
            {selfieOpen
              ? "You skipped the selfie, so you'll see the shared album but not a personal set. You can RSVP again with a selfie any time."
              : "You can see the wedding photos in the shared album."}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <input name="name" required placeholder="Your name" className={field} autoComplete="name" />
      <input name="phone" type="tel" placeholder="WhatsApp number (for your photos link)" className={field} autoComplete="tel" />

      <div>
        <p className="mb-2 text-sm opacity-80">Will you be there?</p>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["yes", "Yes!"],
              ["maybe", "Maybe"],
              ["no", "Can't make it"],
            ] as const
          ).map(([v, l]) => (
            <button
              type="button"
              key={v}
              onClick={() => setAttending(v)}
              className={`rounded-lg border px-2 py-3 text-sm ${attending === v ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border-white/25"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {attending !== "no" && (
        <>
          <label className="block">
            <span className="mb-2 block text-sm opacity-80">How many people, including you?</span>
            <input name="headcount" type="number" min={1} max={20} defaultValue={1} className={field} />
          </label>
          {functions.length > 1 && (
            <fieldset>
              <legend className="mb-2 text-sm opacity-80">Which functions?</legend>
              <div className="space-y-2">
                {functions.map((f) => (
                  <label key={f.id} className="flex items-center gap-3 rounded-lg border border-white/15 px-3 py-2">
                    <input type="checkbox" name="functionIds" value={f.id} defaultChecked className="h-5 w-5 accent-[var(--accent)]" />
                    <span>{f.name}</span>
                    <span className="ml-auto text-xs opacity-60">
                      {fmtShortDate(f.datetime)} · {fmtTime(f.datetime)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </>
      )}

      <textarea name="message" rows={2} placeholder={`A note for ${couple} (optional)`} className={field} />

      {selfieOpen && <section className="rounded-2xl border border-white/20 p-4">
        <p className="font-semibold">Get your wedding photos</p>
        <p className="mt-1 text-sm opacity-75">
          Add a selfie and we&apos;ll find every photo you&apos;re in. Only you see your personal set.
        </p>
        <div className="mt-4 flex items-center gap-4">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Your selfie" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-white/30 text-2xl">☺</div>
          )}
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-white/40 px-4 py-2 text-sm">
            {preview ? "Retake" : "Take a selfie"}
          </button>
          <input ref={fileRef} name="selfieInput" type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {selfie && (
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" />
            <span className="opacity-85">
              I agree that my selfie is used only to find my photos from this wedding. It&apos;s never shown to anyone, and I can
              delete it from my photos page at any time. It&apos;s deleted automatically {retentionDays} days after the wedding.
            </span>
          </label>
        )}
        {selfie && !consent && <p className="mt-2 text-xs opacity-60">Without this tick your selfie stays on your phone.</p>}
      </section>}

      {error && <p className="rounded-lg bg-red-500/20 p-3 text-sm">{error}</p>}
      <button disabled={busy} className="w-full rounded-full bg-[var(--accent)] py-4 text-lg font-semibold text-[var(--on-accent)] disabled:opacity-50">
        {busy ? "Sending…" : "Send RSVP"}
      </button>
    </form>
  );
}
