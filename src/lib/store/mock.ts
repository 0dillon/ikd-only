// In-memory sample store for previewing without Supabase. It resets when the server
// restarts, and repeats the side effects that triggers perform in the real database.
import { CHECKS, EVENTS, LINKUPS, PEOPLE, SPOTS, SPOT_OF_DAY, slugify, uid } from "../seed-data";
import { STAND_INS } from "../photos";
import { lagosAt, lagosKey } from "../time";
import type { LinkupMember, Tables } from "../types";
import type { Store, TableName, Where } from "./types";

type Data = { [K in TableName]: Tables[K][] };

function seed(): Data {
  const now = new Date().toISOString();
  const data: Data = {
    profiles: PEOPLE.map((p) => ({
      id: uid(0, p.n), display_name: p.name, avatar_url: null, social_handle: p.handle, bio: p.bio,
      interests: [...p.interests], show_up_score: p.score, linkups_hosted: p.hosted, is_admin: p.admin, created_at: now,
    })),
    profile_private: PEOPLE.map((p) => ({ user_id: uid(0, p.n), identifies_as_woman: p.woman })),
    spots: SPOTS.map(([name, area, address, lat, lng, price, vibes, photos, hours, verdict, rating, reviews], i) => ({
      id: uid(1, i + 1), slug: slugify(name), name, area, address, lat, lng,
      price_tier: price, vibes, editorial_verdict: verdict, photos: photos.map((k) => STAND_INS[k].url), hours_text: hours,
      // Curated real Ikorodu spots; ratings shown as editorial preview until Google Places API is linked.
      google_place_id: null, coords_from_google: false, sample_rating: rating, sample_rating_count: reviews,
      status: "approved" as const, is_spot_of_day: i === SPOT_OF_DAY.index,
      spot_of_day_tagline: i === SPOT_OF_DAY.index ? SPOT_OF_DAY.tagline : null,
      spot_of_day_date: i === SPOT_OF_DAY.index ? lagosKey() : null,
      submitter_note: null, is_sample: false, created_by: null, created_at: now,
    })),
    spot_vibe_checks: CHECKS.map(([spot, n, pos, power, date, parking, note], i) => ({
      id: uid(4, i + 1), spot_id: uid(1, spot + 1), user_id: uid(0, n), pos_works: pos, steady_power_ac: power,
      date_safe: date, has_parking: parking, note, created_at: now,
    })),
    spot_interactions: [
      [1, 4, true], [1, 5, true], [1, 2, true], [2, 5, true], [3, 4, true], [7, 4, true], [12, 2, true],
    ].map(([spot, n]) => ({
      spot_id: uid(1, Number(spot)), user_id: uid(0, Number(n)), saved: false, want_to_go: true, visited: false, visited_at: null,
    })),
    events: EVENTS.map((e, i) => ({
      id: uid(2, i + 1), title: e.title, description: e.text, spot_id: uid(1, e.spot + 1), custom_location: null,
      area: SPOTS[e.spot][1], starts_at: lagosAt(e.day, e.hour), ends_at: lagosAt(e.day, e.hour + e.length),
      price_text: e.price, flyer_url: STAND_INS[e.photo].url, external_rsvp_url: null, host_name: e.host,
      tags: e.tags, status: "approved" as const, is_sample: true, created_by: null, created_at: now,
    })),
    event_rsvps: [[1, 4], [1, 5], [2, 1], [2, 2], [2, 4], [4, 5]].map(([e, n]) => ({
      event_id: uid(2, e), user_id: uid(0, n), created_at: now,
    })),
    linkups: LINKUPS.map((l, i) => ({
      id: uid(3, i + 1), title: l.title, description: l.text, spot_id: uid(1, l.spot + 1), starts_at: lagosAt(l.day, l.hour),
      max_people: l.max, interests: l.interests, women_only: l.womenOnly, host_id: uid(0, l.host),
      status: "open" as const, is_sample: true, created_at: now,
    })),
    linkup_members: LINKUPS.flatMap((l, i) =>
      [l.host, ...l.members].map((n) => ({
        linkup_id: uid(3, i + 1), user_id: uid(0, n), intro_note: null, status: "approved" as const,
        no_show: false, feedback: null, created_at: now,
      })),
    ),
    linkup_messages: [
      { id: uid(5, 1), linkup_id: uid(3, 1), user_id: uid(0, 4), body: "I'll grab the long table by the window.", created_at: now },
    ],
    reports: [],
  };
  return data;
}

const globalStore = globalThis as unknown as { ikdData?: Data };
const db = () => (globalStore.ikdData ??= seed());

const matches = (row: object, where: Where) =>
  Object.entries(where).every(([k, v]) => {
    const value = (row as Record<string, unknown>)[k];
    return Array.isArray(v) ? v.includes(value as string) : value === v;
  });

const rows = <T extends TableName>(t: T) => db()[t] as unknown as Tables[T][];

function syncFull(linkupId: string) {
  const l = db().linkups.find((x) => x.id === linkupId);
  if (!l || (l.status !== "open" && l.status !== "full")) return;
  const taken = db().linkup_members.filter((m) => m.linkup_id === linkupId && m.status === "approved").length;
  l.status = taken >= l.max_people ? "full" : "open";
}

function memberEffects(before: LinkupMember, after: LinkupMember) {
  const profile = db().profiles.find((p) => p.id === after.user_id);
  const linkup = db().linkups.find((l) => l.id === after.linkup_id);
  if (profile && after.no_show && !before.no_show) profile.show_up_score = Math.max(0, profile.show_up_score - 15);
  if (profile && linkup && after.feedback && !before.feedback) {
    if (after.feedback === "positive") profile.show_up_score = Math.min(100, profile.show_up_score + 1);
    const taken = db().linkup_members.filter((m) => m.linkup_id === linkup.id && m.status === "approved").length;
    if (after.user_id === linkup.host_id && taken > 1 && after.feedback !== "no_show") profile.linkups_hosted += 1;
    if (after.feedback === "issue")
      db().reports.push({
        id: crypto.randomUUID(), reporter_id: after.user_id, target_type: "linkup", target_id: linkup.id,
        reason: "Flagged in post-hangout feedback", resolved: false, created_at: new Date().toISOString(),
      });
  }
  syncFull(after.linkup_id);
}

/** What the database's foreign keys do when a row is deleted. */
function cascade(table: TableName, gone: { id: string }) {
  const data = db();
  const drop = <T,>(list: T[], match: (row: T) => boolean) => {
    for (let i = list.length - 1; i >= 0; i--) if (match(list[i])) list.splice(i, 1);
  };
  if (table === "spots") {
    for (const l of data.linkups.filter((x) => x.spot_id === gone.id)) cascade("linkups", l);
    drop(data.linkups, (l) => l.spot_id === gone.id);
    drop(data.spot_vibe_checks, (c) => c.spot_id === gone.id);
    drop(data.spot_interactions, (i) => i.spot_id === gone.id);
    data.events.forEach((e) => { if (e.spot_id === gone.id) e.spot_id = null; });
  }
  if (table === "linkups") {
    drop(data.linkup_members, (m) => m.linkup_id === gone.id);
    drop(data.linkup_messages, (m) => m.linkup_id === gone.id);
  }
  if (table === "events") drop(data.event_rsvps, (r) => r.event_id === gone.id);
}

const DEFAULTS: Partial<Record<TableName, object>> = {
  spot_interactions: { saved: false, want_to_go: false, visited: false, visited_at: null },
  linkup_members: { intro_note: null, status: "pending", no_show: false, feedback: null },
  reports: { resolved: false },
};

export function mockStore(userId: string | null): Store {
  const add = <T extends TableName>(table: T, row: Partial<Tables[T]>) => {
    const full = { created_at: new Date().toISOString(), ...DEFAULTS[table], ...row } as unknown as Tables[T];
    rows(table).push(full);
    if (table === "linkups") {
      const l = full as Tables["linkups"];
      add("linkup_members", { linkup_id: l.id, user_id: l.host_id, status: "approved" });
    }
    if (table === "linkup_members") syncFull((full as LinkupMember).linkup_id);
  };
  const change = <T extends TableName>(table: T, where: Where, patch: Partial<Tables[T]>) => {
    for (const row of rows(table).filter((r) => matches(r as object, where))) {
      const before = { ...(row as object) };
      Object.assign(row as object, patch);
      if (table === "linkup_members") memberEffects(before as LinkupMember, row as LinkupMember);
    }
  };

  return {
    async list(table, where = {}) {
      return structuredClone(rows(table).filter((r) => matches(r as object, where)));
    },
    async insert(table, row) {
      for (const one of Array.isArray(row) ? row : [row]) add(table, one);
    },
    async update(table, where, patch) {
      change(table, where, patch);
    },
    async upsert(table, row, keys) {
      const where = Object.fromEntries(keys.map((k) => [k, (row as Record<string, string>)[k]]));
      if (rows(table).some((r) => matches(r as object, where))) change(table, where, row);
      else add(table, row);
    },
    async remove(table, where) {
      const list = db()[table] as unknown[];
      for (let i = list.length - 1; i >= 0; i--) {
        if (!matches(list[i] as object, where)) continue;
        const [gone] = list.splice(i, 1);
        if (table === "linkup_members") syncFull((gone as LinkupMember).linkup_id);
        cascade(table, gone as { id: string });
      }
    },
    async counts(kind) {
      const keys =
        kind === "want" ? db().spot_interactions.filter((i) => i.want_to_go).map((i) => i.spot_id)
        : kind === "going" ? db().event_rsvps.map((r) => r.event_id)
        : db().linkup_members.filter((m) => m.status === "approved").map((m) => m.linkup_id);
      const out = new Map<string, number>();
      keys.forEach((k) => out.set(k, (out.get(k) ?? 0) + 1));
      return out;
    },
    async attendees(linkupId) {
      const l = db().linkups.find((x) => x.id === linkupId);
      if (!l || !userId) return [];
      const ids = db().linkup_members.filter((m) => m.linkup_id === linkupId && m.status === "approved").map((m) => m.user_id);
      const eligible = db().profile_private.some((p) => p.user_id === userId && p.identifies_as_woman) || ids.includes(userId);
      return !l.women_only || eligible ? ids : [];
    },
    async myFeedback(linkupId) {
      return db().linkup_members.find((m) => m.linkup_id === linkupId && m.user_id === userId)?.feedback ?? null;
    },
  };
}
