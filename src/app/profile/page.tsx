import type { Metadata } from "next";
import { SignIn } from "@/components/auth";
import { ProfileView } from "@/components/profile-view";
import { getDb } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { withGoogle } from "@/lib/googlePlaces";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const db = await getDb();
  if (!db.me)
    return (
      <div className="mx-auto max-w-sm space-y-4">
        <h1 className="text-4xl">Your IKD Passport</h1>
        <p>Sign in to save spots, stamp your passport and join linkups.</p>
        <SignIn demo={!HAS_SUPABASE} />
      </div>
    );

  const [spots, interactions, linkups] = await Promise.all([db.spots(), db.interactions(), db.myLinkups()]);
  const where = (field: "saved" | "visited") => spots.filter((s) => interactions.some((i) => i.spot_id === s.id && i[field]));
  // Only the cards on this page are looked up.
  const [saved, visited] = await Promise.all([withGoogle(where("saved")), withGoogle(where("visited"))]);

  return (
    <ProfileView me={db.me} isWoman={await db.isWoman()} linkups={linkups} saved={saved} visited={visited} total={spots.length} />
  );
}
