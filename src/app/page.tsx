import { MapPin } from "lucide-react";
import Link from "next/link";
import { LinkupCard } from "@/components/cards";
import { EventCard } from "@/components/event-card";
import { ShareButton } from "@/components/share-button";
import { Empty, Price, Rating, SectionHead } from "@/components/ui";
import { HOME_VIBES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { withGoogle } from "@/lib/googlePlaces";
import { creditFor } from "@/lib/photos";
import { formatDay } from "@/lib/time";

export default async function Discover() {
  const db = await getDb();
  const [spots, events, linkups] = await Promise.all([db.spots(), db.events(), db.upcomingLinkups()]);
  const pick = spots.find((s) => s.is_spot_of_day) ?? spots[0];
  const [hero] = pick ? await withGoogle([pick]) : [];
  const open = linkups.filter((l) => l.status === "open").slice(0, 3);
  const credit = hero?.photos[0] ? creditFor(hero.photos[0]) : null;

  return (
    <div className="space-y-10">
      {hero ? (
        <section aria-labelledby="sotd">
          <div className="on-dark relative -mx-4 flex min-h-[29rem] flex-col justify-end overflow-hidden bg-ink text-raised sm:mx-0 sm:rounded lg:min-h-[31rem]">
            {hero.photos[0] && (
              <img src={hero.photos[0]} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink from-10% via-scrim via-55% to-clear" />
            <div className="relative space-y-3 p-5 sm:p-7">
              <p className="text-sm font-medium">Spot of the day, {formatDay(new Date())}</p>
              <p className="flex gap-2 text-sm">
                <span className="tag"><MapPin size={12} aria-hidden /> {hero.area}</span>
                <span className="tag"><Price tier={hero.price_tier} /></span>
              </p>
              <h1 id="sotd" className="text-[2.75rem] sm:text-6xl">{hero.name}</h1>
              <p className="max-w-[34ch] text-[1.05rem]">{(hero.is_spot_of_day && hero.spot_of_day_tagline) || hero.editorial_verdict}</p>
              <Rating spot={hero} className="text-sm" />
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href={`/spots/${hero.slug}`} className="btn btn-primary">Explore Spot</Link>
                <ShareButton image={`/api/og/spot/${hero.slug}`} filename={`${hero.slug}.png`} text={`${hero.name} is today's spot on Outside IKD`} />
              </div>
            </div>
          </div>
          {credit && (
            <p className="mt-1.5 text-xs text-muted">
              {HAS_SUPABASE ? "Photograph" : "Stand-in photograph"}: <a className="underline" href={credit.page}>{credit.author}</a>, {credit.licence}
            </p>
          )}
        </section>
      ) : (
        <Empty>No approved spots yet. <Link className="underline" href="/submit?tab=spot">Suggest the first one.</Link></Empty>
      )}

      <nav aria-label="Browse by vibe" className="rail-scroll">
        {HOME_VIBES.map((v) => (
          <Link key={v} href={`/spots?vibe=${encodeURIComponent(v)}`} className="chip">{v}</Link>
        ))}
      </nav>

      <section>
        <SectionHead title="Happening this weekend" href="/outside" action="All events" />
        {events.length ? (
          <div className="rail-scroll">
            {events.slice(0, 6).map((e) => <EventCard key={e.id} event={e} compact />)}
          </div>
        ) : (
          <Empty>Nothing listed yet. <Link className="underline" href="/submit?tab=event">Submit an event.</Link></Empty>
        )}
      </section>

      <section>
        <SectionHead title="Open linkups near you" href="/outside?tab=linkups" action="All linkups" />
        {open.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {open.map((l) => <LinkupCard key={l.id} linkup={l} myInterests={db.me?.interests} />)}
          </div>
        ) : (
          <Empty>No open linkups. <Link className="underline" href="/submit?tab=linkup">Host one.</Link></Empty>
        )}
      </section>
    </div>
  );
}
