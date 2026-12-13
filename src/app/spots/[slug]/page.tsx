import { Clock, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkupCard } from "@/components/cards";
import { GoogleMark, ThirdParty } from "@/components/google-attribution";
import { EventCard } from "@/components/event-card";
import { ReportButton } from "@/components/report-button";
import { Reviews } from "@/components/reviews";
import { ShareButton } from "@/components/share-button";
import { AddVibeCheck, SaveButton, VisitBar, WantButton } from "@/components/spot-actions";
import { Empty, Price, Rating, SectionHead } from "@/components/ui";
import { VIBE_CHECK_FIELDS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { withGoogle } from "@/lib/googlePlaces";
import { creditFor } from "@/lib/photos";

export async function generateMetadata({ params }: PageProps<"/spots/[slug]">): Promise<Metadata> {
  const spot = await (await getDb()).spot((await params).slug);
  if (!spot) return { title: "Spot not found" };
  const description = spot.editorial_verdict ?? `A spot in ${spot.area}, Ikorodu.`;
  return {
    title: spot.name,
    description,
    openGraph: { title: spot.name, description, images: [`/api/og/spot/${spot.slug}`] },
  };
}

export default async function SpotPage({ params }: PageProps<"/spots/[slug]">) {
  const db = await getDb();
  const listed = await db.spot((await params).slug);
  if (!listed) notFound();
  const [spot] = await withGoogle([listed], "full");
  const google = spot.google ?? null;
  // A linked spot is found by its place ID, so directions work without stored coordinates.
  const directions = spot.google_place_id
    ? `destination=${encodeURIComponent(`${spot.name}, Ikorodu`)}&destination_place_id=${encodeURIComponent(spot.google_place_id)}`
    : `destination=${spot.lat},${spot.lng}`;

  const [notes, interactions, linkups, events] = await Promise.all([
    db.vibeNotes(spot.id), db.interactions(), db.linkupsAt(spot.id), db.events(),
  ]);
  const mine = interactions.find((i) => i.spot_id === spot.id);
  const here = events.filter((e) => e.spot_id === spot.id);
  const photos = spot.photos.length
    ? spot.photos.map((src) => ({ src, fromGoogle: false, credit: creditFor(src) }))
    : (google?.photos ?? []).map((p, i) => ({
        src: `/api/places-photo?spot=${spot.slug}&i=${i}`,
        fromGoogle: true,
        credit: { author: p.author, page: p.authorUrl, licence: "" },
      }));

  return (
    <article className="space-y-8">
      <div>
        {photos.length > 0 && (
          <div className="rail-scroll -mx-4 !snap-mandatory !gap-1 !p-0 sm:mx-0">
            {photos.map(({ src, fromGoogle, credit }, i) => (
              <figure key={src} className="relative w-[88%] flex-none sm:w-[80%] sm:first:w-full">
                <img src={src} alt={`${spot.name}, photo ${i + 1} of ${photos.length}`} className="aspect-[4/3] w-full bg-panel object-cover sm:aspect-[16/9] sm:rounded" />
                {credit && (
                  <figcaption className="mt-1 px-4 text-xs text-muted sm:px-0">
                    {spot.is_sample && !HAS_SUPABASE ? "Stand-in photograph: " : "Photo: "}
                    {credit.page ? <a className="underline" href={credit.page} target="_blank" rel="noopener noreferrer">{credit.author}</a> : credit.author}
                    {fromGoogle ? <>, via <GoogleMark /></> : `, ${credit.licence}`}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}

        {spot.status !== "approved" && <p className="mt-3 rounded bg-accent-soft px-3 py-2 text-sm">Waiting for admin approval. Only you can see this.</p>}

        <header className="mt-4 space-y-3">
          <h1 className="text-[2.6rem] sm:text-5xl">{spot.name}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{spot.area}</span>
            <Price tier={spot.price_tier} />
            <Rating spot={spot} />
          </p>
          <p className="text-sm text-muted">{spot.address}</p>
          {spot.hours_text ? (
            <p className="flex items-center gap-1.5 text-sm"><Clock size={15} aria-hidden /> {spot.hours_text}</p>
          ) : google?.hours.length ? (
            <details className="text-sm">
              <summary className="flex items-center gap-1.5"><Clock size={15} aria-hidden /> Opening hours</summary>
              <ul className="mt-1">{google.hours.map((h) => <li key={h}>{h}</li>)}</ul>
              <p className="mt-1">Hours via <GoogleMark /><ThirdParty list={google.attributions} /></p>
            </details>
          ) : null}
          <ul className="flex flex-wrap gap-1.5">
            {spot.vibes.map((v) => (
              <li key={v}><Link href={`/spots?vibe=${encodeURIComponent(v)}`} className="chip">{v}</Link></li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <SaveButton spotId={spot.id} saved={Boolean(mine?.saved)} />
            <ShareButton image={`/api/og/spot/${spot.slug}`} filename={`${spot.slug}.png`} text={`${spot.name} on Outside IKD`} />
          </div>
          {spot.status === "approved" && <VisitBar spotId={spot.id} directions={directions} mine={mine} />}
        </header>
      </div>

      {spot.editorial_verdict && (
        <section className="border-y-2 border-ink py-5">
          <h2 className="text-xl text-accent-strong">The Real Verdict</h2>
          <p className="mt-2 font-display text-[1.45rem] leading-snug">{spot.editorial_verdict}</p>
        </section>
      )}

      <section>
        <SectionHead title="Local Vibe Checks" />
        {spot.checks.total ? (
          <dl className="space-y-3">
            {VIBE_CHECK_FIELDS.map((f) => {
              const pct = spot.checks.pct[f.key];
              return (
                <div key={f.key}>
                  <div className="flex justify-between gap-3 text-sm">
                    <dt>{f.label}</dt>
                    <dd className="tabular-nums">{pct === null ? "No answers yet" : `${pct}% yes`}</dd>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-panel" aria-hidden>
                    <div className="h-full rounded-full bg-ink" style={{ width: `${pct ?? 0}%` }} />
                  </div>
                </div>
              );
            })}
          </dl>
        ) : (
          <Empty>Nobody has checked this place yet.</Empty>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">{spot.checks.total} {spot.checks.total === 1 ? "check" : "checks"} from locals</p>
          {spot.status === "approved" && <AddVibeCheck spotId={spot.id} />}
        </div>
      </section>

      {spot.status === "approved" && (
        <section className="space-y-6">
          <div>
            <SectionHead title="Open linkups here" />
            {linkups.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {linkups.map((l) => <LinkupCard key={l.id} linkup={l} myInterests={db.me?.interests} />)}
              </div>
            ) : (
              <Empty>No one is hosting here yet.</Empty>
            )}
            <Link href={`/submit?tab=linkup&spot=${spot.slug}`} className="btn btn-primary mt-3 w-full">
              <Plus size={16} aria-hidden /> Host a Linkup Here
            </Link>
          </div>
          {here.length > 0 && (
            <div>
              <SectionHead title="Upcoming events here" />
              <div className="grid gap-3 md:grid-cols-2">{here.map((e) => <EventCard key={e.id} event={e} />)}</div>
            </div>
          )}
          <WantButton spotId={spot.id} want={Boolean(mine?.want_to_go)} count={spot.wantCount} />
        </section>
      )}

      <section>
        <SectionHead title="Reviews" />
        <Reviews google={google} notes={notes.flatMap((n) => (n.note ? [{ id: n.id, author: n.author, note: n.note, created_at: n.created_at }] : []))} />
      </section>

      <ReportButton type="spot" id={spot.id} label="Report this spot" />
    </article>
  );
}
