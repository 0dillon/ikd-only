"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelLinkup, editSpot, resolveReport, reviewSubmission, setSpotOfDay } from "@/app/actions";
import type { EventRow, Report, Spot } from "@/lib/types";
import { formatWhen } from "@/lib/time";
import { ActionError, useAction } from "./auth";
import { Empty, SectionHead } from "./ui";

function SpotOfDay({ spots }: { spots: Spot[] }) {
  const { run, pending, error } = useAction();
  const current = spots.find((s) => s.is_spot_of_day);
  const [id, setId] = useState(current?.id ?? spots[0]?.id ?? "");
  const [tagline, setTagline] = useState(current?.spot_of_day_tagline ?? "");
  const [done, setDone] = useState(false);

  return (
    <section>
      <SectionHead title="Spot of the Day" />
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setDone(false); run(() => setSpotOfDay(id, tagline), () => setDone(true)); }}>
        <label className="block">
          <span className="label">Spot</span>
          <select className="field" value={id} onChange={(e) => setId(e.target.value)}>
            {spots.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.area})</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">One-line tagline</span>
          <input className="field" required minLength={3} maxLength={120} value={tagline} onChange={(e) => setTagline(e.target.value)} />
        </label>
        <ActionError error={error} />
        {done && <p role="status" className="text-sm text-good">Spot of the Day updated.</p>}
        <button className="btn btn-primary" disabled={pending}>Set as Spot of the Day</button>
      </form>
    </section>
  );
}

function Queue({ spots, events }: { spots: Spot[]; events: EventRow[] }) {
  const { run, pending, error } = useAction();
  const waiting = [
    ...spots.filter((s) => s.status === "pending").map((s) => ({ kind: "spots" as const, id: s.id, title: s.name, meta: `Spot in ${s.area}`, note: s.submitter_note, image: null as string | null })),
    ...events.map((e) => ({ kind: "events" as const, id: e.id, title: e.title, meta: `Event, ${formatWhen(e.starts_at)}, ${e.area}, ${e.price_text}, by ${e.host_name}`, note: [e.description, e.custom_location, e.external_rsvp_url].filter(Boolean).join("\n"), image: e.flyer_url })),
  ];

  return (
    <section>
      <SectionHead title={`Waiting for approval (${waiting.length})`} />
      <ActionError error={error} />
      {!waiting.length ? (
        <Empty>Nothing waiting.</Empty>
      ) : (
        <ul className="space-y-3">
          {waiting.map((item) => (
            <li key={item.id} className="card space-y-2 p-3">
              <p className="font-display text-lg font-semibold">{item.title}</p>
              <p className="text-sm text-muted">{item.meta}</p>
              {item.image && <img src={item.image} alt="" className="max-h-48 rounded" />}
              {item.note && <p className="whitespace-pre-line break-all text-sm">{item.note}</p>}
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={() => run(() => reviewSubmission(item.kind, item.id, "approved"))}>Approve</button>
                <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => reviewSubmission(item.kind, item.id, "rejected"))}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SpotEditor({ spots }: { spots: Spot[] }) {
  const { run, pending, error } = useAction();
  const [id, setId] = useState(spots[0]?.id ?? "");
  const [done, setDone] = useState(false);
  const spot = spots.find((s) => s.id === id);
  if (!spot) return null;
  const input = (name: string, label: string, value: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" name={name} defaultValue={value} />
    </label>
  );

  return (
    <section>
      <SectionHead title="Edit a spot" />
      <label className="block">
        <span className="label">Spot</span>
        <select className="field" value={id} onChange={(e) => { setId(e.target.value); setDone(false); }}>
          {spots.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.status})</option>)}
        </select>
      </label>
      <form
        key={spot.id}
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setDone(false);
          const values = Object.fromEntries(new FormData(e.currentTarget));
          run(() => editSpot(spot.id, values), () => setDone(true));
        }}
      >
        {input("editorial_verdict", "The Real Verdict", spot.editorial_verdict ?? "")}
        {input("address", "Address", spot.address)}
        {input("hours_text", "Hours", spot.hours_text ?? "")}
        <div className="grid grid-cols-2 gap-3">
          {input("lat", "Latitude", String(spot.lat))}
          {input("lng", "Longitude", String(spot.lng))}
        </div>
        <label className="block">
          <span className="label">Photo links, one per line</span>
          <textarea className="field" name="photos" rows={3} defaultValue={spot.photos.join("\n")} />
        </label>
        {input("google_place_id", "Google place ID", spot.google_place_id ?? "")}
        <ActionError error={error} />
        {done && <p role="status" className="text-sm text-good">Saved.</p>}
        <button className="btn" disabled={pending}>Save spot</button>
      </form>
    </section>
  );
}

interface Found { placeId: string; name: string; address: string }

function PlacesSync({ spots }: { spots: Spot[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const linked = spots.filter((s) => s.google_place_id);

  async function call(body: object) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/sync-places", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (data.results) setFound(data.results);
      setMessage(data.message ?? data.error ?? null);
      router.refresh();
    } catch {
      setMessage("The request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <SectionHead title="Google Places sync" />
      <p className="text-sm text-muted">{linked.length} spots have a place ID. Each one refreshes at most once a week.</p>
      <button type="button" className="btn" disabled={busy || !linked.length} onClick={() => call({ action: "sync" })}>Refresh linked spots</button>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); call({ action: "search", query }); }}>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search Google Places in Ikorodu</span>
          <input className="field" required placeholder="Search places, e.g. lounge in Agric" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button className="btn" disabled={busy}>Search</button>
      </form>
      <p role="status" className="text-sm">{message}</p>
      <ul className="space-y-2">
        {found.map((p) => (
          <li key={p.placeId} className="flex items-center justify-between gap-3 border-b border-line pb-2 text-sm">
            <span className="min-w-0">
              <span className="block font-medium">{p.name}</span>
              <span className="block text-muted">{p.address}</span>
            </span>
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => call({ action: "import", placeId: p.placeId })}>Import</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Reports({ reports }: { reports: Report[] }) {
  const { run, pending, error } = useAction();
  return (
    <section>
      <SectionHead title={`Safety reports (${reports.length})`} />
      <ActionError error={error} />
      {!reports.length ? (
        <Empty>No open reports.</Empty>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="card space-y-2 p-3 text-sm">
              <p className="font-semibold">Reported {r.target_type}</p>
              <p className="break-words">{r.reason}</p>
              <p className="break-all text-xs text-muted">{formatWhen(r.created_at)}, id {r.target_id}</p>
              <div className="flex flex-wrap gap-2">
                {r.target_type === "linkup" && (
                  <>
                    <a className="btn btn-sm" href={`/linkups/${r.target_id}`}>Open</a>
                    <button type="button" className="btn btn-sm" disabled={pending} onClick={() => confirm("Cancel this linkup?") && run(() => cancelLinkup(r.target_id))}>Cancel linkup</button>
                  </>
                )}
                <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => resolveReport(r.id))}>Resolve</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AdminPanel({ spots, events, reports }: { spots: Spot[]; events: EventRow[]; reports: Report[] }) {
  const approved = spots.filter((s) => s.status === "approved");
  return (
    <div className="space-y-10">
      <h1 className="text-4xl">Admin</h1>
      <Queue spots={spots} events={events} />
      <Reports reports={reports} />
      <SpotOfDay spots={approved} />
      <SpotEditor spots={spots} />
      <PlacesSync spots={spots} />
    </div>
  );
}
