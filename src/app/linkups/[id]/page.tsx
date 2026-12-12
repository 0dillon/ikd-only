import { CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkupPanel } from "@/components/linkup-panel";
import { ReportButton } from "@/components/report-button";
import { Avatar, Handle, SectionHead } from "@/components/ui";
import { getDb } from "@/lib/db";
import { formatWhen } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/linkups/[id]">): Promise<Metadata> {
  const detail = await (await getDb()).linkupDetail((await params).id);
  return { title: detail?.linkup.title ?? "Linkup not found", robots: { index: false } };
}

export default async function LinkupPage({ params }: PageProps<"/linkups/[id]">) {
  const db = await getDb();
  const detail = await db.linkupDetail((await params).id);
  if (!detail) notFound();
  const { linkup, attendees } = detail;
  const { host, spot } = linkup;
  const left = Math.max(0, linkup.max_people - linkup.filled);

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[2.2rem] sm:text-5xl">{linkup.title}</h1>
          <ReportButton type="linkup" id={linkup.id} />
        </div>
        <p className="flex items-center gap-1.5 font-medium text-accent-strong">
          <CalendarDays size={16} aria-hidden /> {formatWhen(linkup.starts_at)}
        </p>
        <p className="text-sm">{left === 0 ? "Full" : `${left} of ${linkup.max_people} places left`}</p>
        <ul className="flex flex-wrap gap-1.5">
          {linkup.women_only && <li className="tag border-accent-strong text-accent-strong">Women-Only</li>}
          {linkup.interests.map((i) => <li key={i} className="tag">{i}</li>)}
        </ul>
        <p>{linkup.description}</p>
      </header>

      <Link href={`/spots/${spot.slug}`} className="card card-link flex gap-3 p-3">
        {spot.photos[0] && <img src={spot.photos[0]} alt="" className="size-20 flex-none rounded object-cover" />}
        <span className="min-w-0">
          <span className="block text-xs text-good">Vetted public venue</span>
          <span className="block font-display text-xl font-semibold">{spot.name}</span>
          <span className="flex items-center gap-1 text-sm text-muted"><MapPin size={13} aria-hidden /> {spot.address}</span>
        </span>
      </Link>

      <section>
        <SectionHead title="Your host" />
        <div className="flex gap-3">
          <Avatar name={host.display_name} url={host.avatar_url} size={52} />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">{host.display_name}</p>
            <p><Handle handle={host.social_handle} /></p>
            <p>{host.bio}</p>
            <p className="mt-1 text-muted">Linkups hosted: {host.linkups_hosted}. Show-up score: {host.show_up_score}.</p>
          </div>
        </div>
        {db.me?.id !== host.id && <div className="mt-2"><ReportButton type="user" id={host.id} label="Report host" /></div>}
      </section>

      <section>
        <SectionHead title={`Going (${linkup.filled})`} />
        {attendees.length ? (
          <ul className="flex flex-wrap gap-4">
            {attendees.map((a) => {
              const shared = a.interests.filter((i) => linkup.interests.includes(i));
              return (
                <li key={a.id} className="flex items-center gap-2 text-sm">
                  <Avatar name={a.display_name} url={a.avatar_url} size={34} />
                  <span>
                    <span className="block">{a.display_name}</span>
                    <span className="block text-xs text-muted">{shared.join(", ")}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">{db.me ? "Names are only shown to people who can join this linkup." : "Sign in to see who is going."}</p>
        )}
      </section>

      <LinkupPanel detail={detail} />
    </article>
  );
}
