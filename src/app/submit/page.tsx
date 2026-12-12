import type { Metadata } from "next";
import { SubmitForms, type SubmitTab } from "@/components/submit-forms";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Submit or host" };

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const params = await searchParams;
  const db = await getDb();
  const spots = (await db.spots())
    .map(({ id, slug, name, area }) => ({ id, slug, name, area }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const tab: SubmitTab = params.tab === "event" || params.tab === "spot" ? params.tab : "linkup";
  const initialSpot = spots.find((s) => s.slug === params.spot);

  return (
    <div className="mx-auto max-w-xl">
      <SubmitForms key={`${tab}-${initialSpot?.id}`} spots={spots} initialTab={tab} initialSpot={initialSpot} isWoman={await db.isWoman()} />
    </div>
  );
}
