import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPanel } from "@/components/admin-panel";
import { getDb } from "@/lib/db";
import { GOOGLE_MAPS_KEY } from "@/lib/env";
import { hasPlacesKey } from "@/lib/googlePlaces";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  const db = await getDb();
  // Anyone else gets a plain 404.
  if (!db.me?.is_admin) notFound();
  return <AdminPanel {...await db.adminQueues()} placesKey={hasPlacesKey()} mapsKey={Boolean(GOOGLE_MAPS_KEY)} />;
}
