import type { Metadata } from "next";
import { OutsideView } from "@/components/outside-view";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Outside" };

export default async function OutsidePage({ searchParams }: PageProps<"/outside">) {
  const { tab } = await searchParams;
  const db = await getDb();
  const [events, linkups] = await Promise.all([db.events(), db.upcomingLinkups()]);
  return (
    <OutsideView
      key={tab === "linkups" ? "linkups" : "events"}
      events={events}
      linkups={linkups}
      myInterests={db.me?.interests ?? []}
      initialTab={tab === "linkups" ? "linkups" : "events"}
    />
  );
}
