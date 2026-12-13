import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import NewWeddingForm from "@/components/dashboard/NewWeddingForm";
import Loading from "@/components/Loading";
import { isAdmin } from "@/lib/auth";
import { themeMeta } from "@/lib/themes";
import { listWeddings } from "@/lib/weddings";
import { fmtLongDate } from "@/lib/dates";

export default function DashboardHome() {
  return (
    <Suspense fallback={<Loading dark={false} />}>
      <Weddings />
    </Suspense>
  );
}

async function Weddings() {
  if (!(await isAdmin())) redirect("/login");
  const weddings = await listWeddings();
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-semibold">
            Wedding Invite Studio
          </Link>
          <span className="text-sm text-stone-500">Studio dashboard</span>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-semibold">Weddings</h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {weddings.map((w) => {
            const t = themeMeta(w.theme);
            return (
              <Link
                key={w.id}
                href={`/dashboard/${w.slug}`}
                className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 transition hover:ring-stone-400"
              >
                <div className="flex gap-1">
                  {t.swatch.map((c) => (
                    <span key={c} className="h-3 w-6 rounded-full" style={{ background: c }} />
                  ))}
                </div>
                <p className="mt-3 text-lg font-semibold">
                  {w.partnerA.name} &amp; {w.partnerB.name}
                </p>
                <p className="text-sm text-stone-500">
                  {fmtLongDate(w.date)} · {t.label}
                </p>
              </Link>
            );
          })}
        </div>
        <NewWeddingForm />
      </div>
    </main>
  );
}
