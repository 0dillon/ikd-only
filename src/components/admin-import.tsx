"use client";

import { useState } from "react";
import { importSpots } from "@/app/actions";
import { AREAS, VIBES, type Area } from "@/lib/constants";
import type { GooglePlace } from "@/lib/types";
import { ActionError, useAction } from "./auth";
import { GoogleMark, ThirdParty } from "./google-attribution";
import { SectionHead } from "./ui";

interface Found {
  placeId: string;
  name: string;
  address: string;
  rating: number | null;
  reviewCount: number;
  mapsUri: string | null;
  attributions: GooglePlace["attributions"];
  imported: boolean;
}
interface Draft { name: string; address: string; price_tier: string; vibes: string[]; editorial_verdict: string }

const QUERIES = ["lounge", "restaurant", "grill", "cafe", "resort"];
const PICKABLE = AREAS.filter((a) => a !== "Other IKD");
const EMPTY: Draft = { name: "", address: "", price_tier: "", vibes: [], editorial_verdict: "" };

export function BulkImport({ placesKey, mapsKey }: { placesKey: boolean; mapsKey: boolean }) {
  const { run, pending, error } = useAction();
  const [area, setArea] = useState<Area>(PICKABLE[0]);
  const [query, setQuery] = useState(QUERIES[0]);
  // The area the current results came from, which may differ from the picker.
  const [searched, setSearched] = useState<Area>(area);
  const [found, setFound] = useState<Found[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const picked = Object.keys(drafts);

  async function search() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/places-search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ area, query }),
      });
      const data = await response.json();
      if (!data.results) return setMessage(data.error ?? "The search failed.");
      setFound(data.results);
      setSearched(area);
      setDrafts({});
    } catch {
      setMessage("The request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const edit = (id: string, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  const toggle = (id: string) =>
    setDrafts(({ [id]: current, ...rest }) => (current ? rest : { ...rest, [id]: EMPTY }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const items = picked.map((placeId) => ({ placeId, ...drafts[placeId] }));
    run(() => importSpots(searched, items), () => {
      setMessage(`${items.length === 1 ? "1 spot" : `${items.length} spots`} imported and live.`);
      setFound((list) => list?.map((p) => (picked.includes(p.placeId) ? { ...p, imported: true } : p)) ?? null);
      setDrafts({});
    });
  }

  return (
    <section className="space-y-3">
      <SectionHead title="Import real spots" />
      {!placesKey && <p className="text-sm text-muted">Add GOOGLE_PLACES_API_KEY to the environment to search.</p>}
      {!mapsKey && (
        <p className="text-sm text-muted">
          Without NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, imported spots show no Google ratings or photos and sit at their area centre on the map.
        </p>
      )}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); search(); }}>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Area</span>
            <select className="field" value={area} onChange={(e) => setArea(e.target.value as Area)}>
              {PICKABLE.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label className="block min-w-0">
            <span className="label">Looking for</span>
            <input className="field" required maxLength={100} list="import-queries" value={query} onChange={(e) => setQuery(e.target.value)} />
            <datalist id="import-queries">{QUERIES.map((q) => <option key={q} value={q} />)}</datalist>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUERIES.map((q) => (
            <button key={q} type="button" className="chip" aria-pressed={query === q} onClick={() => setQuery(q)}>{q}</button>
          ))}
        </div>
        <button className="btn" disabled={busy || !placesKey}>{busy ? "Searching" : "Search"}</button>
      </form>
      <p role="status" className="text-sm">{message}</p>

      {found && !found.length && <p className="text-sm">No matches. Try another word or area.</p>}
      {found && found.length > 0 && (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm">
            Results in {searched} from <GoogleMark />
            <ThirdParty list={found.flatMap((p) => p.attributions).filter((a, i, all) => all.findIndex((b) => b.provider === a.provider) === i)} />
            , ordered by relevance.
          </p>
          <p className="text-xs text-muted">Type each listing name yourself. Google&apos;s terms don&apos;t allow saving the names or addresses it returns.</p>
          <ul className="space-y-2">
            {found.map((p) => {
              const draft = drafts[p.placeId];
              return (
                <li key={p.placeId} className="card space-y-3 p-3 text-sm">
                  <label className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 size-5 flex-none" checked={Boolean(draft)} disabled={p.imported} onChange={() => toggle(p.placeId)} />
                    <span className="min-w-0">
                      <span className="block font-medium">{p.name}</span>
                      <span className="block text-muted">{p.address}</span>
                      {p.rating !== null && <span className="block">{p.rating.toFixed(1)} from {p.reviewCount} reviews</span>}
                      {p.imported && <span className="block font-medium">Already imported</span>}
                    </span>
                  </label>
                  {p.mapsUri && <a className="underline" href={p.mapsUri} target="_blank" rel="noopener noreferrer">View on Google Maps</a>}
                  {draft && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="label">Listing name, as you know it</span>
                        <input className="field" required minLength={2} maxLength={80} value={draft.name} onChange={(e) => edit(p.placeId, { name: e.target.value })} />
                      </label>
                      <label className="block">
                        <span className="label">Address or landmark (optional)</span>
                        <input className="field" maxLength={200} value={draft.address} onChange={(e) => edit(p.placeId, { address: e.target.value })} />
                      </label>
                      <label className="block">
                        <span className="label">Budget</span>
                        <select className="field" required value={draft.price_tier} onChange={(e) => edit(p.placeId, { price_tier: e.target.value })}>
                          <option value="">Choose</option>
                          <option value="1">₦</option>
                          <option value="2">₦₦</option>
                          <option value="3">₦₦₦</option>
                        </select>
                      </label>
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Vibes">
                        {VIBES.map((v) => (
                          <button
                            key={v}
                            type="button"
                            className="chip"
                            aria-pressed={draft.vibes.includes(v)}
                            onClick={() => edit(p.placeId, { vibes: draft.vibes.includes(v) ? draft.vibes.filter((x) => x !== v) : [...draft.vibes, v] })}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      <label className="block">
                        <span className="label">The Real Verdict, one line</span>
                        <input className="field" required minLength={4} maxLength={300} value={draft.editorial_verdict} onChange={(e) => edit(p.placeId, { editorial_verdict: e.target.value })} />
                      </label>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <ActionError error={error} />
          <button className="btn btn-primary" disabled={pending || !picked.length}>
            Import {picked.length === 1 ? "1 spot" : `${picked.length} spots`}
          </button>
        </form>
      )}
    </section>
  );
}
