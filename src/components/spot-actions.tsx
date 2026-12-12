"use client";

import { Bookmark, Check, Heart, Navigation } from "lucide-react";
import { useState } from "react";
import { addVibeCheck, setInteraction } from "@/app/actions";
import { VIBE_CHECK_FIELDS, type VibeField } from "@/lib/constants";
import type { SpotInteraction } from "@/lib/types";
import { ActionError, useAction } from "./auth";
import { Sheet } from "./sheet";

export function SaveButton({ spotId, saved }: { spotId: string; saved: boolean }) {
  const { run, pending, error } = useAction();
  return (
    <>
      <button type="button" className="btn" aria-pressed={saved} disabled={pending} onClick={() => run(() => setInteraction(spotId, "saved", !saved))}>
        <Bookmark size={16} aria-hidden className={saved ? "fill-current" : ""} /> {saved ? "Saved" : "Save"}
      </button>
      <ActionError error={error} />
    </>
  );
}

export function WantButton({ spotId, want, count }: { spotId: string; want: boolean; count: number }) {
  const { run, pending, error } = useAction();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm">{count === 1 ? "1 local wants to visit this spot" : `${count} locals want to visit this spot`}</p>
      <button type="button" className="btn" aria-pressed={want} disabled={pending} onClick={() => run(() => setInteraction(spotId, "want_to_go", !want))}>
        <Heart size={16} aria-hidden className={want ? "fill-current" : ""} /> {want ? "On your list" : "Mark Want to Go"}
      </button>
      <ActionError error={error} />
    </div>
  );
}

export function VisitBar({ spotId, lat, lng, mine }: { spotId: string; lat: number; lng: number; mine?: SpotInteraction }) {
  const { run, pending, error } = useAction();
  const [drawer, setDrawer] = useState(false);
  const visited = Boolean(mine?.visited);

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-2">
        <a className="btn" href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noopener noreferrer">
          <Navigation size={16} aria-hidden /> Directions
        </a>
        <button
          type="button"
          className="btn"
          aria-pressed={visited}
          disabled={pending}
          onClick={() => run(() => setInteraction(spotId, "visited", !visited), () => !visited && setDrawer(true))}
        >
          {visited && <Check size={16} aria-hidden />} Been Here
        </button>
      </div>
      <ActionError error={error} />
      <VibeSheet spotId={spotId} open={drawer} onClose={() => setDrawer(false)} intro="Added to your IKD Passport. A quick check helps the next person." />
    </div>
  );
}

export function AddVibeCheck({ spotId }: { spotId: string }) {
  const { run } = useAction();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => run(async () => ({ ok: true }), () => setOpen(true))}>Add Vibe Check</button>
      <VibeSheet spotId={spotId} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function VibeSheet({ spotId, open, onClose, intro }: { spotId: string; open: boolean; onClose: () => void; intro?: string }) {
  const { run, pending, error } = useAction();
  const [answers, setAnswers] = useState<Partial<Record<VibeField, boolean | null>>>({});
  const [note, setNote] = useState("");

  return (
    <Sheet open={open} onClose={onClose} title="Vibe Check">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addVibeCheck(spotId, { ...answers, note }), onClose);
        }}
      >
        {intro && <p className="text-sm text-muted">{intro}</p>}
        {VIBE_CHECK_FIELDS.map((f) => (
          <fieldset key={f.key} className="flex items-center justify-between gap-3">
            <legend className="sr-only">{f.question}</legend>
            <span aria-hidden className="text-sm">{f.question}</span>
            <span className="flex flex-none gap-1.5">
              {[true, false].map((value) => (
                <button
                  type="button"
                  key={String(value)}
                  className="chip"
                  aria-pressed={answers[f.key] === value}
                  onClick={() => setAnswers((a) => ({ ...a, [f.key]: a[f.key] === value ? null : value }))}
                >
                  {value ? "Yes" : "No"}
                </button>
              ))}
            </span>
          </fieldset>
        ))}
        <label className="block">
          <span className="label">Local tip (optional)</span>
          <textarea className="field" rows={2} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <ActionError error={error} />
        <button className="btn btn-primary w-full" disabled={pending}>Send Vibe Check</button>
      </form>
    </Sheet>
  );
}
