"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { THEMES } from "@/lib/themes";

export default function NewWeddingForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const fd = new FormData(e.currentTarget);
        const res = await fetch("/api/weddings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(fd)),
        });
        const json = await res.json();
        setBusy(false);
        if (!res.ok) return setError(json.error ?? "Couldn't create it");
        router.push(`/dashboard/${json.wedding.slug}`);
      }}
    >
      <h2 className="font-semibold">New wedding</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <input name="partnerA" required placeholder="Groom's name" className="rounded-lg border border-stone-300 px-3 py-2" />
        <input name="partnerB" required placeholder="Bride's name" className="rounded-lg border border-stone-300 px-3 py-2" />
        <input name="date" type="datetime-local" className="rounded-lg border border-stone-300 px-3 py-2" />
        <select name="theme" className="rounded-lg border border-stone-300 px-3 py-2">
          {THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="mt-4 rounded-lg bg-stone-900 px-5 py-2 font-medium text-white disabled:opacity-50">
        {busy ? "Creating…" : "Create wedding"}
      </button>
    </form>
  );
}
