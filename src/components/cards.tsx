import { CalendarDays, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { formatWhen } from "@/lib/time";
import type { LinkupView, SpotView } from "@/lib/types";
import { CheckBadges, Price, Rating } from "./ui";

export function SpotCard({ spot }: { spot: SpotView }) {
  return (
    <Link href={`/spots/${spot.slug}`} className="card card-link flex min-w-0 flex-col">
      {spot.photos[0] ? (
        <img src={spot.photos[0]} alt="" loading="lazy" className="aspect-[16/10] w-full bg-panel object-cover" />
      ) : (
        <div className="grid aspect-[16/10] place-items-center bg-panel font-display text-2xl text-muted">{spot.area}</div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-xl">{spot.name}</h3>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden /> {spot.area}</span>
          <Price tier={spot.price_tier} />
          <Rating spot={spot} />
        </p>
        <CheckBadges checks={spot.checks} />
        <p className="mt-auto flex gap-4 text-xs text-muted">
          {spot.openLinkups > 0 && <span>{spot.openLinkups} open {spot.openLinkups === 1 ? "linkup" : "linkups"}</span>}
          {spot.wantCount > 0 && <span>{spot.wantCount} want to go</span>}
        </p>
      </div>
    </Link>
  );
}

export function LinkupCard({ linkup, myInterests = [] }: { linkup: LinkupView; myInterests?: string[] }) {
  return (
    <article className="card flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm text-accent-strong">
            <CalendarDays size={14} aria-hidden /> {formatWhen(linkup.starts_at)}
          </p>
          <h3 className="mt-1 text-xl">{linkup.title}</h3>
        </div>
        <p className="flex flex-none items-center gap-1 text-sm font-semibold tabular-nums" title="Spots filled">
          <Users size={15} aria-hidden /> {linkup.filled}/{linkup.max_people}
        </p>
      </div>
      <p className="text-sm">
        <Link href={`/spots/${linkup.spot.slug}`} className="inline-flex items-center gap-1 underline underline-offset-4">
          <MapPin size={14} aria-hidden /> {linkup.spot.name}, {linkup.spot.area}
        </Link>
      </p>
      <p className="text-sm text-muted">
        Hosted by {linkup.host.display_name}
        {linkup.host.social_handle ? ` (@${linkup.host.social_handle})` : ""}, show-up score {linkup.host.show_up_score}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {linkup.women_only && <li className="tag border-accent-strong text-accent-strong">Women-Only</li>}
        {linkup.interests.map((i) => (
          <li key={i} className={`tag ${myInterests.includes(i) ? "bg-accent-soft" : ""}`}>{i}</li>
        ))}
      </ul>
      <Link href={`/linkups/${linkup.id}`} className="btn mt-auto">
        {linkup.status === "full" ? "View (full)" : "View / Join"}
      </Link>
    </article>
  );
}
