import type { Metadata } from "next";
import { SpotsExplorer } from "@/components/spots-explorer";
import { AREAS, VIBES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { withGoogle } from "@/lib/googlePlaces";

export const metadata: Metadata = { title: "Spots" };

const all = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

export default async function SpotsPage({ searchParams }: PageProps<"/spots">) {
  const params = await searchParams;
  const db = await getDb();
  const area = all(params.area)[0] ?? "";
  const price = Number(all(params.price)[0] ?? 0);
  const rating = (s: { google?: { rating: number | null } | null; sample_rating?: number }) => s.google?.rating ?? s.sample_rating ?? 0;
  const spots = (await withGoogle(await db.spots())).sort((a, b) => rating(b) - rating(a));

  return (
    <SpotsExplorer
      spots={spots}
      focusSearch={params.focus === "search"}
      initial={{
        q: all(params.q)[0] ?? "",
        area: (AREAS as readonly string[]).includes(area) ? area : "",
        price: [1, 2, 3].includes(price) ? price : 0,
        vibes: all(params.vibe).filter((v) => (VIBES as readonly string[]).includes(v)),
        view: params.view === "map" ? "map" : "list",
      }}
    />
  );
}
