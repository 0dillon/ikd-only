"use client";

import { useState } from "react";
import { formatDay } from "@/lib/time";
import type { GooglePlace } from "@/lib/types";
import { GoogleMark, ThirdParty } from "./google-attribution";
import { Avatar, Empty } from "./ui";

const External = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a className="underline underline-offset-2" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

export function Reviews({ google, notes }: {
  google: GooglePlace | null;
  notes: { id: string; author: string; note: string; created_at: string }[];
}) {
  const hasGoogle = Boolean(google?.reviews.length);
  const [tab, setTab] = useState<"local" | "google">(notes.length || !hasGoogle ? "local" : "google");

  return (
    <div className="space-y-3">
      {google && (
        <div className="seg" role="tablist" aria-label="Reviews">
          <button type="button" role="tab" aria-selected={tab === "local"} onClick={() => setTab("local")}>Local notes</button>
          <button type="button" role="tab" aria-selected={tab === "google"} onClick={() => setTab("google")}>Google reviews</button>
        </div>
      )}

      {tab === "google" && google ? (
        <div className="space-y-2 rounded border border-line bg-raised p-3">
          <p className="text-sm">
            Reviews &amp; ratings via <GoogleMark />
            <ThirdParty list={google.attributions} />
          </p>
          <p className="text-xs text-muted">Ordered by relevance. Google does not verify reviews, but checks for and removes fake content it finds.</p>
          {hasGoogle ? (
            <ul className="divide-y divide-line">
              {google.reviews.map((r, i) => (
                <li key={i} className="flex gap-3 py-3">
                  <Avatar name={r.author} url={r.authorPhoto} size={32} />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{r.authorUrl ? <External href={r.authorUrl}>{r.author}</External> : r.author}</p>
                    <p className="text-xs text-muted">{r.rating} out of 5, {r.relativeTime}</p>
                    <p className="mt-1 break-words">{r.text}</p>
                    {r.url && <p className="mt-1 text-xs"><External href={r.url}>See this review on Google Maps</External></p>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Google has no written reviews for this spot.</Empty>
          )}
          {google.mapsUri && <p className="text-sm"><External href={google.mapsUri}>View this place on Google Maps</External></p>}
        </div>
      ) : notes.length ? (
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
      )}
    </div>
  );
}
