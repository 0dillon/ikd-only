import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPanel } from "@/components/admin-panel";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  const db = await getDb();
  // Anyone else gets a plain 404.
  if (!db.me?.is_admin) notFound();
  return <AdminPanel {...await db.adminQueues()} />;
}
