"use client";

import { Check, ExternalLink, MapPin } from "lucide-react";
import Link from "next/link";
import { toggleRsvp } from "@/app/actions";
import { formatWhen } from "@/lib/time";
import type { EventView } from "@/lib/types";
import { ActionError, useAction } from "./auth";

export function EventCard({ event, compact = false }: { event: EventView; compact?: boolean }) {
  const { run, pending, error } = useAction();
  return (
    <article id={event.id} className={`card flex min-w-0 scroll-mt-20 flex-col ${compact ? "w-[16rem] flex-none" : ""}`}>
      {event.flyer_url && (
        <img src={event.flyer_url} alt="" loading="lazy" className={`w-full bg-panel object-cover ${compact ? "aspect-[4/3]" : "aspect-[16/9]"}`} />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-sm text-accent-strong">{formatWhen(event.starts_at)}</p>
        <h3 className="text-xl">{event.title}</h3>
        <p className="flex flex-wrap items-center gap-x-1 text-sm">
          <MapPin size={14} aria-hidden className="flex-none" />
          {event.spot ? (
            <Link href={`/spots/${event.spot.slug}`} className="underline underline-offset-4">{event.spot.name}</Link>
          ) : (
            <span>{event.custom_location}</span>
          )}
          <span className="text-muted">in {event.area}</span>
        </p>
        {!compact && event.description && <p className="text-sm text-muted">{event.description}</p>}
        <p className="flex justify-between gap-3 text-sm">
          <strong className="font-semibold">{event.price_text}</strong>
          <span className="text-muted">{event.going} going</span>
        </p>
        {!compact && <p className="text-xs text-muted">By {event.host_name}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <button type="button" className="btn btn-sm flex-1" aria-pressed={event.isGoing} disabled={pending} onClick={() => run(() => toggleRsvp(event.id))}>
            {event.isGoing && <Check size={15} aria-hidden />} Going
          </button>
          {event.external_rsvp_url && (
            <a className="btn btn-sm flex-1" href={event.external_rsvp_url} target="_blank" rel="noopener noreferrer">
              Tickets <ExternalLink size={14} aria-hidden />
            </a>
          )}
        </div>
        <ActionError error={error} />
      </div>
    </article>
  );
}
