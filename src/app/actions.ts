"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { DEMO_COOKIE, UserError, getDb, type Db } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { PEOPLE, uid } from "@/lib/seed-data";
import { supabaseServer } from "@/lib/supabase/server";
import type { Feedback, ReportTarget, Result } from "@/lib/types";
import type { VibeField } from "@/lib/constants";

// Every action re-derives who is asking from the session. Ids from the browser are
// only ever used as targets.
async function run(fn: (db: Db) => Promise<unknown>): Promise<Result> {
  try {
    const id = await fn(await getDb());
    revalidatePath("/", "layout");
    return { ok: true, id: typeof id === "string" ? id : undefined };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

export async function demoSignIn(n: number) {
  if (HAS_SUPABASE || !PEOPLE.some((p) => p.n === n)) return;
  (await cookies()).set(DEMO_COOKIE, uid(0, n), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  revalidatePath("/", "layout");
}

export async function signOut() {
  if (HAS_SUPABASE) await (await supabaseServer()).auth.signOut();
  else (await cookies()).delete(DEMO_COOKIE);
  revalidatePath("/", "layout");
}

export const setInteraction = async (spotId: string, field: "saved" | "want_to_go" | "visited", value: boolean) =>
  run((db) => db.setInteraction(spotId, field, value));
export const addVibeCheck = async (spotId: string, input: Partial<Record<VibeField, boolean | null>> & { note?: string }) =>
  run((db) => db.addVibeCheck(spotId, input));
export const toggleRsvp = async (eventId: string) => run((db) => db.toggleRsvp(eventId));
export const submitSpot = async (input: Record<string, unknown>) => run((db) => db.submitSpot(input));
export const submitEvent = async (input: Record<string, unknown>) => run((db) => db.submitEvent(input));
export const createLinkup = async (input: Record<string, unknown>) => run((db) => db.createLinkup(input));
export const requestJoin = async (id: string, intro: string) => run((db) => db.requestJoin(id, intro));
export const decideRequest = async (id: string, userId: string, status: "approved" | "declined") =>
  run((db) => db.decide(id, userId, status));
export const leaveLinkup = async (id: string) => run((db) => db.leave(id));
export const cancelLinkup = async (id: string) => run((db) => db.cancelLinkup(id));
export const sendMessage = async (id: string, body: string) => run((db) => db.sendMessage(id, body));
export const fetchMessages = async (id: string) => (await getDb()).messages(id);
export const giveFeedback = async (id: string, verdict: Feedback) => run((db) => db.giveFeedback(id, verdict));
export const markNoShow = async (id: string, userId: string) => run((db) => db.markNoShow(id, userId));
export const updateProfile = async (input: Record<string, unknown>) => run((db) => db.updateProfile(input));
export const fileReport = async (type: ReportTarget, id: string, reason: string) => run((db) => db.report(type, id, reason));
export const reviewSubmission = async (kind: "spots" | "events", id: string, status: "approved" | "rejected") =>
  run((db) => db.review(kind, id, status));
export const setSpotOfDay = async (spotId: string, tagline: string) => run((db) => db.setSpotOfDay(spotId, tagline));
export const editSpot = async (id: string, input: Record<string, unknown>) => run((db) => db.editSpot(id, input));
export const importSpots = async (area: string, items: Record<string, unknown>[]) => run((db) => db.importSpots(area, items));
export const clearSampleData = async (confirmation: string) => run((db) => db.clearSampleData(confirmation));
export const resolveReport = async (id: string) => run((db) => db.resolveReport(id));
