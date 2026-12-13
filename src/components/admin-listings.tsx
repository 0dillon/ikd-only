"use client";

import { useState } from "react";
import { clearSampleData } from "@/app/actions";
import type { EventRow, Linkup, Spot } from "@/lib/types";
import { ActionError, useAction } from "./auth";
import { Sheet } from "./sheet";
import { SectionHead } from "./ui";

export function SampleTag() {
  return <span className="rounded border border-line px-1.5 py-0.5 align-middle font-sans text-xs font-medium text-muted">Sample</span>;
}

interface Data { spots: Spot[]; events: EventRow[]; linkups: Linkup[] }

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Everything listed, so real and placeholder entries can be told apart. */
export function Listings({ spots, events, linkups }: Data) {
  const groups = [
    { title: "Spots", rows: spots.map((s) => ({ id: s.id, name: s.name, meta: `${s.area}, ${s.status}`, sample: s.is_sample })) },
    { title: "Events", rows: events.map((e) => ({ id: e.id, name: e.title, meta: `${e.area}, ${e.status}`, sample: e.is_sample })) },
    { title: "Linkups", rows: linkups.map((l) => ({ id: l.id, name: l.title, meta: l.status, sample: l.is_sample })) },
  ];
  return (
    <section>
      <SectionHead title="All listings" />
      {groups.map((g) => (
        <details key={g.title} className="border-b border-line py-2">
          <summary className="font-medium">
            {g.title}: {g.rows.length} total, {g.rows.filter((r) => r.sample).length} sample
          </summary>
          <ul className="mt-2 space-y-1.5 text-sm">
            {g.rows.map((r) => (
              <li key={r.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-words">{r.name} <span className="text-muted">({r.meta})</span></span>
                {r.sample && <SampleTag />}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

export function ClearSampleData({ spots, events, linkups }: Data) {
  const { run, pending, error } = useAction();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const sampleSpots = new Set(spots.filter((s) => s.is_sample).map((s) => s.id));
  const total = sampleSpots.size + events.filter((e) => e.is_sample).length + linkups.filter((l) => l.is_sample).length;
  // These are not samples themselves but are tied to a sample spot.
  const realLinkups = linkups.filter((l) => !l.is_sample && sampleSpots.has(l.spot_id)).length;
  const realEvents = events.filter((e) => !e.is_sample && e.spot_id && sampleSpots.has(e.spot_id)).length;

  return (
    <section className="space-y-3">
      <SectionHead title="Clear sample data" />
      {total === 0 ? (
        <p className="text-sm">No sample listings left.</p>
      ) : (
        <>
          <p className="text-sm text-muted">Removes the invented spots, events and linkups before you go live.</p>
          <button type="button" className="btn" onClick={() => { setTyped(""); setOpen(true); }}>Clear sample data</button>
        </>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Delete all sample data?">
        <form
          className="space-y-3 text-sm"
          onSubmit={(e) => { e.preventDefault(); run(() => clearSampleData(typed), () => setOpen(false)); }}
        >
          <p>
            This permanently deletes {count(sampleSpots.size, "spot")}, {count(events.filter((e) => e.is_sample).length, "event")} and{" "}
            {count(linkups.filter((l) => l.is_sample).length, "linkup")} marked as sample, with their Vibe Checks, saves, RSVPs,
            requests and chat. It cannot be undone.
          </p>
          {realLinkups > 0 && <p className="text-bad">{count(realLinkups, "real linkup")} held at a sample spot will be deleted too.</p>}
          {realEvents > 0 && <p>{count(realEvents, "real event")} at a sample spot will stay, without the spot link.</p>}
          <label className="block">
            <span className="label">Type DELETE to confirm</span>
            <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </label>
          <ActionError error={error} />
          <button className="btn btn-primary" disabled={pending || typed !== "DELETE"}>Delete sample data</button>
        </form>
      </Sheet>
    </section>
  );
}
