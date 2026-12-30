"use client";

import { waLink } from "@/lib/client/upload";
import type { Wedding } from "@/lib/types";
import type { FaceDataInfo, GuestRow } from "./types";

function csv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
}

export default function GuestsPanel({ wedding: w, guests, photosUrl, faceData }: { wedding: Wedding; guests: GuestRow[]; photosUrl: string; faceData: FaceDataInfo }) {
  const coming = guests.filter((g) => g.attending === "yes");
  const heads = coming.reduce((n, g) => n + g.headcount, 0);
  const selfies = guests.filter((g) => g.hasSelfie).length;
  const fnName = (id: string) => w.functions.find((f) => f.id === id)?.name ?? "";

  function download() {
    const data = csv([
      ["Name", "Phone", "Attending", "Headcount", "Functions", "Selfie", "Photos found", "Message", "Replied at"],
      ...guests.map((g) => [
        g.name,
        g.phone,
        g.attending,
        g.headcount,
        g.functionIds.map(fnName).join("; "),
        g.hasSelfie ? "yes" : "no",
        g.matched,
        g.message,
        g.createdAt,
      ]),
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    a.download = `${w.slug}-rsvps.csv`;
    a.click();
  }

  const stats: [string, number][] = [
    ["Replies", guests.length],
    ["Coming", coming.length],
    ["Total heads", heads],
    ["Selfies for photos", selfies],
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
            <p className="text-3xl font-semibold">{v}</p>
            <p className="text-xs text-stone-500">{k}</p>
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <h2 className="font-semibold">RSVPs</h2>
          <button onClick={download} disabled={!guests.length} className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm disabled:opacity-40">
            Download CSV
          </button>
        </div>
        {guests.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">No replies yet. Share the invite from the Share tab.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs text-stone-500">
                <tr>
                  <th className="px-4 py-2">Guest</th>
                  <th className="px-4 py-2">Coming</th>
                  <th className="px-4 py-2">Functions</th>
                  <th className="px-4 py-2">Photos found</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.id} className="border-t border-stone-100 align-top">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {g.selfieUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={g.selfieUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-200 text-xs">{g.name.charAt(0)}</span>
                        )}
                        <div>
                          <p className="font-medium">{g.name}</p>
                          <p className="text-xs text-stone-500">{g.phone || "No number"}</p>
                          {g.message && <p className="mt-1 max-w-xs text-xs text-stone-600 italic">“{g.message}”</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${g.attending === "yes" ? "bg-green-100 text-green-800" : g.attending === "no" ? "bg-stone-200 text-stone-600" : "bg-amber-100 text-amber-800"}`}
                      >
                        {g.attending === "yes" ? `Yes · ${g.headcount}` : g.attending === "no" ? "No" : "Maybe"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{g.functionIds.map(fnName).join(", ") || "—"}</td>
                    <td className="px-4 py-3">{g.hasSelfie ? g.matched : <span className="text-xs text-stone-400">No selfie</span>}</td>
                    <td className="px-4 py-3 text-right">
                      {g.hasSelfie && (
                        <a
                          href={waLink(
                            `Hi ${g.name.split(" ")[0]}! Your photos from ${w.partnerA.name} & ${w.partnerB.name}'s wedding are ready: ${photosUrl}?g=${g.id}`,
                            g.phone,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white"
                        >
                          Send photos on WhatsApp
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-stone-500">
        {faceData.deleted
          ? "Selfies and face data for this wedding have been deleted. Guests keep the photos already found for them."
          : `Selfies and face data are deleted automatically ${faceData.days} days after the last function, on ${new Date(faceData.deleteOn).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: w.timeZone })}.`}
      </p>
      <p className="text-xs text-stone-500">
        The WhatsApp button opens a ready message on your phone. Nothing is sent until you press send in WhatsApp.
      </p>
    </div>
  );
}
