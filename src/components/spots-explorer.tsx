"use client";

import { List, Map as MapIcon, Search, Shuffle } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AREAS, PRICE_LABELS, VIBES } from "@/lib/constants";
import { GOOGLE_MAPS_KEY } from "@/lib/env";
import type { SpotView } from "@/lib/types";
import { SpotCard } from "./cards";
import { Sheet } from "./sheet";
import { CheckBadges, Empty, Price, Rating } from "./ui";

const loading = () => <div className="h-[26rem] animate-pulse rounded bg-panel" />;
const MapViewLeaflet = dynamic(() => import("./map-view"), { ssr: false, loading });
const MapViewGoogle = dynamic(() => import("./map-view-google"), { ssr: false, loading });
// Google content may only appear beside a Google map.
const MapView = GOOGLE_MAPS_KEY ? MapViewGoogle : MapViewLeaflet;

export interface Filters {
  q: string;
  area: string;
  price: number;
  vibes: string[];
  view: "list" | "map";
}

export function SpotsExplorer({ spots, initial, focusSearch }: { spots: SpotView[]; initial: Filters; focusSearch: boolean }) {
  const [filters, setFilters] = useState(initial);
  const [surprise, setSurprise] = useState<SpotView | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (focusSearch) search.current?.focus();
  }, [focusSearch]);

  // Keep filters in the address bar so a filtered view can be shared.
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.area) params.set("area", filters.area);
    if (filters.price) params.set("price", String(filters.price));
    filters.vibes.forEach((v) => params.append("vibe", v));
    if (filters.view === "map") params.set("view", "map");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/spots?${query}` : "/spots");
  }, [filters]);

  const needle = filters.q.trim().toLowerCase();
  const matches = spots.filter(
    (s) =>
      (!needle || `${s.name} ${s.area} ${s.vibes.join(" ")}`.toLowerCase().includes(needle)) &&
      (!filters.area || s.area === filters.area) &&
      (!filters.price || s.price_tier === filters.price) &&
      filters.vibes.every((v) => s.vibes.includes(v)),
  );

  const pick = () => {
    const others = matches.filter((s) => s.id !== surprise?.id);
    const pool = others.length ? others : matches;
    setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null);
  };

  return (
    <div className="space-y-3">
      <h1 className="text-4xl">Spots</h1>

      <label className="relative block">
        <span className="sr-only">Search spots</span>
        <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input ref={search} type="search" className="field !pl-10" placeholder="Search by name, area or vibe" value={filters.q} onChange={(e) => set({ q: e.target.value })} />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="seg" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={filters.view === "list"} onClick={() => set({ view: "list" })}>
            <List size={15} aria-hidden /> List
          </button>
          <button type="button" role="tab" aria-selected={filters.view === "map"} onClick={() => set({ view: "map" })}>
            <MapIcon size={15} aria-hidden /> Map
          </button>
        </div>
        <button type="button" className="btn" onClick={pick} disabled={!matches.length}>
          <Shuffle size={16} aria-hidden /> Surprise Me
        </button>
      </div>

      <div className="rail-scroll" role="group" aria-label="Area">
        {["", ...AREAS.filter((a) => a !== "Other IKD")].map((a) => (
          <button type="button" key={a || "all"} className="chip" aria-pressed={filters.area === a} onClick={() => set({ area: a })}>
            {a || "All IKD"}
          </button>
        ))}
      </div>
      <div className="rail-scroll" role="group" aria-label="Budget">
        {[0, 1, 2, 3].map((p) => (
          <button type="button" key={p} className="chip" aria-pressed={filters.price === p} onClick={() => set({ price: p })}>
            {p ? PRICE_LABELS[p] : "Any budget"}
          </button>
        ))}
      </div>
      <div className="rail-scroll" role="group" aria-label="Vibe">
        {VIBES.map((v) => {
          const on = filters.vibes.includes(v);
          return (
            <button type="button" key={v} className="chip" aria-pressed={on} onClick={() => set({ vibes: on ? filters.vibes.filter((x) => x !== v) : [...filters.vibes, v] })}>
              {v}
            </button>
          );
        })}
      </div>

      <p role="status" className="text-sm text-muted">{matches.length} {matches.length === 1 ? "spot" : "spots"}</p>

      {!matches.length ? (
        <Empty>
          Nothing matches those filters.{" "}
          <button type="button" className="underline" onClick={() => set({ q: "", area: "", price: 0, vibes: [] })}>Clear filters</button>
        </Empty>
      ) : filters.view === "map" ? (
        <MapView spots={matches} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {matches.map((s) => <SpotCard key={s.id} spot={s} />)}
        </div>
      )}

      <Sheet open={Boolean(surprise)} onClose={() => setSurprise(null)} title={surprise?.name ?? ""}>
        {surprise && (
          <div className="space-y-3">
            {surprise.photos[0] && <img src={surprise.photos[0]} alt="" className="aspect-[16/10] w-full rounded object-cover" />}
            <p className="flex flex-wrap gap-x-4 text-sm">
              <span>{surprise.area}</span>
              <Price tier={surprise.price_tier} />
              <Rating spot={surprise} />
            </p>
            <p>{surprise.editorial_verdict}</p>
            <CheckBadges checks={surprise.checks} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn" onClick={pick}>Try another</button>
              <Link href={`/spots/${surprise.slug}`} className="btn btn-primary">Explore Spot</Link>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
