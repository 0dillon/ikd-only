"use client";

import { useState } from "react";
import { formatDay } from "@/lib/time";
import type { GoogleReview } from "@/lib/types";
import { Empty } from "./ui";

export function Reviews({ google, notes }: {
  google: GoogleReview[];
  notes: { id: string; author: string; note: string; created_at: string }[];
}) {
  const [tab, setTab] = useState<"local" | "google">(notes.length || !google.length ? "local" : "google");
  return (
    <div className="space-y-3">
      <div className="seg" role="tablist" aria-label="Reviews">
        <button type="button" role="tab" aria-selected={tab === "local"} onClick={() => setTab("local")}>Local notes</button>
        <button type="button" role="tab" aria-selected={tab === "google"} onClick={() => setTab("google")}>Google reviews</button>
      </div>
      {tab === "local" ? (
        notes.length ? (
          <ul className="divide-y divide-line">
            {notes.map((n) => (
              <li key={n.id} className="py-3">
                <p>{n.note}</p>
                <p className="mt-1 text-xs text-muted">{n.author}, {formatDay(n.created_at)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No local notes yet. Add a Vibe Check with a tip.</Empty>
        )
      ) : google.length ? (
        <>
          <p className="text-xs text-muted">Reviews from Google Maps</p>
          <ul className="divide-y divide-line">
            {google.map((r, i) => (
              <li key={i} className="py-3">
                <p className="text-sm font-semibold">{r.author}, {r.rating} out of 5</p>
                <p className="mt-1 text-sm">{r.text}</p>
                <p className="mt-1 text-xs text-muted">{r.relativeTime}, via Google</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty>No Google reviews pulled for this spot yet.</Empty>
      )}
    </div>
  );
}
