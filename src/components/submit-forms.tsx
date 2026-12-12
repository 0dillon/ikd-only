"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createLinkup, submitEvent, submitSpot } from "@/app/actions";
import { AREAS, INTERESTS, PRICE_LABELS, VIBES } from "@/lib/constants";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ActionError, useAction, useAuth } from "./auth";

export type SpotOption = { id: string; slug: string; name: string; area: string };
export type SubmitTab = "linkup" | "event" | "spot";

const TABS: [SubmitTab, string][] = [["linkup", "Host a Linkup"], ["event", "Submit an Event"], ["spot", "Suggest a Spot"]];

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Choices({ legend, name, options, max }: { legend: string; name: string; options: readonly string[]; max?: number }) {
  const [on, setOn] = useState<string[]>([]);
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            className="chip"
            aria-pressed={on.includes(o)}
            onClick={() => setOn((list) => (list.includes(o) ? list.filter((x) => x !== o) : max && list.length >= max ? list : [...list, o]))}
          >
            {o}
          </button>
        ))}
      </div>
      {on.map((o) => <input key={o} type="hidden" name={name} value={o} />)}
    </fieldset>
  );
}

/** Type to search the approved public spots. Free text is never accepted as a venue. */
function SpotPicker({ spots, initial, optional }: { spots: SpotOption[]; initial?: SpotOption; optional?: boolean }) {
  const [picked, setPicked] = useState(initial);
  const [query, setQuery] = useState(initial?.name ?? "");
  const [open, setOpen] = useState(false);
  const found = spots.filter((s) => picked || `${s.name} ${s.area}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Field label={optional ? "Spot (optional)" : "Spot"} hint={optional ? undefined : "Approved public spots only. No homes or private addresses."}>
        <input
          className="field"
          role="combobox"
          aria-expanded={open}
          aria-controls="spot-options"
          autoComplete="off"
          placeholder="Search approved spots"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setPicked(undefined); setOpen(true); }}
        />
      </Field>
      {open && (
        <ul id="spot-options" role="listbox" className="mt-1 max-h-56 overflow-y-auto rounded border border-ink bg-raised">
          {found.length === 0 && <li className="px-3 py-2 text-sm text-muted">No approved spot matches.</li>}
          {found.map((s) => (
            <li key={s.id} role="option" aria-selected={picked?.id === s.id}>
              <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-sm hover:bg-panel" onClick={() => { setPicked(s); setQuery(s.name); setOpen(false); }}>
                <span>{s.name}</span>
                <span className="text-muted">{s.area}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input type="hidden" name="spot_id" value={picked?.id ?? ""} />
    </div>
  );
}

/** Shrinks a flyer in the browser before it is stored. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("image"))), "image/jpeg", 0.75));
}

function Flyer() {
  const { me, demo, askSignIn } = useAuth();
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function upload(file?: File) {
    if (!file) return;
    if (!me) return askSignIn();
    setStatus("Uploading flyer");
    try {
      const blob = await shrink(file);
      if (demo) {
        const reader = new FileReader();
        reader.onload = () => setUrl(String(reader.result));
        reader.readAsDataURL(blob);
      } else {
        const bucket = supabaseBrowser().storage.from("media");
        const path = `${me.id}/${crypto.randomUUID()}.jpg`;
        const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        setUrl(bucket.getPublicUrl(path).data.publicUrl);
      }
      setStatus("Flyer ready");
    } catch {
      setStatus("That image couldn't be uploaded. Try a JPG or PNG.");
    }
  }

  return (
    <div className="space-y-2">
      <Field label="Flyer (upload or link)">
        <input type="file" className="field" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0])} />
      </Field>
      <input className="field" type="text" aria-label="Flyer link" placeholder="https://" value={url.startsWith("data:") ? "" : url} onChange={(e) => setUrl(e.target.value)} />
      <input type="hidden" name="flyer_url" value={url} />
      <p role="status" className="text-xs text-muted">{status}</p>
    </div>
  );
}

export function SubmitForms({ spots, initialTab, initialSpot, isWoman }: {
  spots: SpotOption[];
  initialTab: SubmitTab;
  initialSpot?: SpotOption;
  isWoman: boolean;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [tab, setTab] = useState(initialTab);
  const [sent, setSent] = useState<string | null>(null);

  const data = (form: HTMLFormElement, lists: string[] = []) => {
    const fd = new FormData(form);
    const out: Record<string, unknown> = Object.fromEntries(fd);
    lists.forEach((name) => (out[name] = fd.getAll(name)));
    return out;
  };

  const queued = (message: string) => () => { setSent(message); window.scrollTo({ top: 0 }); };

  return (
    <div className="space-y-4">
      <h1 className="text-4xl">Submit or host</h1>
      <div className="seg w-full" role="tablist" aria-label="What to submit">
        {TABS.map(([key, label]) => (
          <button type="button" key={key} role="tab" className="flex-1 !px-2 text-center !leading-tight" aria-selected={tab === key} onClick={() => { setTab(key); setSent(null); }}>
            {label}
          </button>
        ))}
      </div>

      {sent ? (
        <div role="status" className="space-y-3 rounded border border-ink p-5">
          <p>{sent}</p>
          <button type="button" className="btn" onClick={() => setSent(null)}>Submit another</button>
        </div>
      ) : tab === "linkup" ? (
        <form
          key="linkup"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const input = data(e.currentTarget, ["interests"]);
            run(() => createLinkup(input), ({ id }) => router.push(`/linkups/${id}`));
          }}
        >
          <SpotPicker spots={spots} initial={initialSpot} />
          <Field label="Title"><input className="field" name="title" required minLength={3} maxLength={80} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date and time"><input className="field" type="datetime-local" name="starts_at" required /></Field>
            <Field label="Group size, including you">
              <select className="field" name="max_people" defaultValue="6">
                {Array.from({ length: 10 }, (_, i) => i + 3).map((n) => <option key={n} value={n}>{n} people</option>)}
              </select>
            </Field>
          </div>
          <Choices legend="Interests (pick 1 to 3)" name="interests" options={INTERESTS} max={3} />
          <Field label="What's the plan?"><textarea className="field" name="description" rows={3} required minLength={10} maxLength={600} /></Field>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="women_only" className="mt-1 size-5 accent-accent-strong" disabled={!isWoman} />
            <span>
              <span className="block text-sm font-medium">Women-Only</span>
              <span className="block text-xs text-muted">{isWoman ? "Only people who say they are women can ask to join." : "Available to hosts who have said on their profile that they are a woman."}</span>
            </span>
          </label>
          <ActionError error={error} />
          <button className="btn btn-primary w-full" disabled={pending}>Open the linkup</button>
        </form>
      ) : tab === "event" ? (
        <form
          key="event"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const input = data(e.currentTarget);
            run(() => submitEvent(input), queued("Event sent. It goes live once an admin approves it."));
          }}
        >
          <Field label="Title"><input className="field" name="title" required minLength={3} maxLength={100} /></Field>
          <Field label="About the event"><textarea className="field" name="description" rows={3} maxLength={1000} /></Field>
          <Flyer />
          <Field label="Date and time"><input className="field" type="datetime-local" name="starts_at" required /></Field>
          <SpotPicker spots={spots} initial={initialSpot} optional />
          <Field label="Custom location" hint="Fill this in if the event is not at a listed spot."><input className="field" name="custom_location" maxLength={160} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Area" hint="Ignored when you pick a spot.">
              <select className="field" name="area">{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
            </Field>
            <Field label="Price"><input className="field" name="price_text" maxLength={30} placeholder="Free" /></Field>
          </div>
          <Field label="Ticket or RSVP link"><input className="field" type="url" name="external_rsvp_url" placeholder="https://" /></Field>
          <Field label="Host name"><input className="field" name="host_name" required minLength={2} maxLength={60} /></Field>
          <ActionError error={error} />
          <button className="btn btn-primary w-full" disabled={pending}>Send for approval</button>
        </form>
      ) : (
        <form
          key="spot"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const input = data(e.currentTarget, ["vibes"]);
            run(() => submitSpot(input), queued("Spot sent. It goes live once an admin approves it."));
          }}
        >
          <Field label="Spot name"><input className="field" name="name" required minLength={2} maxLength={80} /></Field>
          <Field label="Area"><select className="field" name="area">{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Google Maps link or address" hint="A full Maps link places the pin exactly."><input className="field" name="location" required minLength={4} maxLength={500} /></Field>
          <Field label="Budget">
            <select className="field" name="price_tier" defaultValue="2">
              {[1, 2, 3].map((p) => <option key={p} value={p}>{PRICE_LABELS[p]}</option>)}
            </select>
          </Field>
          <Choices legend="Vibes" name="vibes" options={VIBES} />
          <Field label="Why is it cool?"><textarea className="field" name="why" rows={3} required minLength={4} maxLength={400} /></Field>
          <ActionError error={error} />
          <button className="btn btn-primary w-full" disabled={pending}>Send for approval</button>
        </form>
      )}
    </div>
  );
}
