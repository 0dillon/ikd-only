"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { INTERESTS } from "@/lib/constants";
import { eventBucket, type EventBucket } from "@/lib/time";
import type { EventView, LinkupView } from "@/lib/types";
import { useAuth } from "./auth";
import { LinkupCard } from "./cards";
import { EventCard } from "./event-card";
import { Empty, SectionHead } from "./ui";

export function OutsideView({ events, linkups, myInterests, initialTab }: {
  events: EventView[];
  linkups: LinkupView[];
  myInterests: string[];
  initialTab: "events" | "linkups";
}) {
  const { me, askSignIn } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [mineOnly, setMineOnly] = useState(false);
  const [interest, setInterest] = useState("");
  const [womenOnly, setWomenOnly] = useState(false);

  const switchTab = (next: "events" | "linkups") => {
    setTab(next);
    window.history.replaceState(null, "", next === "linkups" ? "/outside?tab=linkups" : "/outside");
  };

  const shown = linkups.filter(
    (l) =>
      (!mineOnly || l.interests.some((i) => myInterests.includes(i))) &&
      (!interest || l.interests.includes(interest)) &&
      (!womenOnly || l.women_only),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-4xl">Outside</h1>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="seg" role="tablist" aria-label="Events or linkups">
          <button type="button" role="tab" aria-selected={tab === "events"} onClick={() => switchTab("events")}>Weekend Events</button>
          <button type="button" role="tab" aria-selected={tab === "linkups"} onClick={() => switchTab("linkups")}>Group Linkups</button>
        </div>
        <Link href={`/submit?tab=${tab === "events" ? "event" : "linkup"}`} className="btn btn-primary">
          <Plus size={16} aria-hidden /> Create
        </Link>
      </div>

      {tab === "events" ? (
        events.length ? (
          (["Tonight", "This Weekend", "Upcoming"] as EventBucket[]).map((bucket) => {
            const group = events.filter((e) => eventBucket(e.starts_at) === bucket);
            return group.length ? (
              <section key={bucket}>
                <SectionHead title={bucket} />
                <div className="grid gap-4 sm:grid-cols-2">{group.map((e) => <EventCard key={e.id} event={e} />)}</div>
              </section>
            ) : null;
          })
        ) : (
          <Empty>No events listed yet. <Link className="underline" href="/submit?tab=event">Submit one.</Link></Empty>
        )
      ) : (
        <>
          <p className="text-sm text-muted">Small groups of 3 to 12, always at a public spot. Chat opens once the host approves you.</p>
          <div className="rail-scroll" role="group" aria-label="Filter linkups">
            <button
              type="button"
              className="chip"
              aria-pressed={mineOnly}
              onClick={() => (me ? setMineOnly((v) => !v) : askSignIn())}
            >
              Matches My Interests
            </button>
            <button type="button" className="chip" aria-pressed={womenOnly} onClick={() => setWomenOnly((v) => !v)}>Women-Only</button>
            {INTERESTS.map((i) => (
              <button type="button" key={i} className="chip" aria-pressed={interest === i} onClick={() => setInterest((v) => (v === i ? "" : i))}>{i}</button>
            ))}
          </div>
          {shown.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {shown.map((l) => <LinkupCard key={l.id} linkup={l} myInterests={myInterests} />)}
            </div>
          ) : (
            <Empty>No linkups match. <Link className="underline" href="/submit?tab=linkup">Host one.</Link></Empty>
          )}
        </>
      )}
    </div>
  );
}
