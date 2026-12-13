/**
 * The typed data layer. Rules live here once and run on either store; the database
 * repeats them in triggers and row level security, which is the real boundary.
 */
import { cookies } from "next/headers";
import { cache } from "react";
import { AREAS, AREA_CENTRES, INTERESTS, VIBES, VIBE_CHECK_FIELDS, type Area, type VibeField } from "./constants";
import { HAS_SUPABASE } from "./env";
import { mockStore } from "./store/mock";
import { supabaseStore } from "./store/supabase";
import type { Store } from "./store/types";
import { supabaseServer } from "./supabase/server";
import { slugify } from "./seed-data";
import { fromLocalInput, hoursFrom, lagosKey } from "./time";
import type {
  EventRow, EventView, Feedback, Linkup, LinkupMember, LinkupView, Profile, ReportTarget,
  ReviewStatus, Spot, SpotInteraction, SpotView, VibeCheck, VibeSummary,
} from "./types";

export const DEMO_COOKIE = "ikd_demo_user";

/** A message that is safe to show to the person using the app. */
export class UserError extends Error {}

const fail = (message: string): never => {
  throw new UserError(message);
};

function text(value: unknown, label: string, min: number, max: number) {
  const s = typeof value === "string" ? value.trim() : "";
  if (s.length < min) fail(min === 1 ? `${label} is required.` : `${label} needs at least ${min} characters.`);
  if (s.length > max) fail(`${label} must be under ${max} characters.`);
  return s;
}
const optional = (value: unknown, label: string, max: number) => text(value ?? "", label, 0, max) || null;

function webUrl(value: unknown, label: string) {
  const s = optional(value, label, 500);
  if (s && !/^https?:\/\/[^\s]+$/i.test(s)) fail(`${label} must start with http:// or https://`);
  return s;
}

const pickArea = (v: unknown) => (AREAS.includes(v as Area) ? (v as Area) : fail("Choose an area."));

export function coordinatesFromLink(link: string): [number, number] | null {
  const patterns = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /^\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)\s*$/,
  ];
  for (const p of patterns) {
    const m = decodeURIComponent(link).match(p);
    if (!m) continue;
    const [lat, lng] = [Number(m[1]), Number(m[2])];
    if (lat > 6.4 && lat < 6.85 && lng > 3.3 && lng < 3.85) return [lat, lng];
  }
  return null;
}

const share = (checks: VibeCheck[], key: VibeField) => {
  const answered = checks.filter((c) => c[key] !== null);
  return answered.length ? Math.round((answered.filter((c) => c[key]).length / answered.length) * 100) : null;
};
const summarise = (checks: VibeCheck[]): VibeSummary => ({
  total: checks.length,
  pct: Object.fromEntries(VIBE_CHECK_FIELDS.map((f) => [f.key, share(checks, f.key)])) as VibeSummary["pct"],
});

export const isUpcoming = (l: Linkup, now = new Date()) =>
  (l.status === "open" || l.status === "full") && hoursFrom(l.starts_at, 3) > now;

function makeDb(store: Store, me: Profile | null) {
  const requireMe = () => me ?? fail("Sign in to do that.");
  const requireAdmin = () => (me?.is_admin ? me : fail("Admins only."));

  const profilesById = async (ids: string[]) => {
    const list = ids.length ? await store.list("profiles", { id: [...new Set(ids)] }) : [];
    return new Map(list.map((p) => [p.id, p]));
  };

  async function viewSpots(spots: Spot[]): Promise<SpotView[]> {
    const ids = spots.map((s) => s.id);
    if (!ids.length) return [];
    const [checks, want, linkups] = await Promise.all([
      store.list("spot_vibe_checks", { spot_id: ids }),
      store.counts("want"),
      store.list("linkups", { spot_id: ids }),
    ]);
    return spots.map((s) => ({
      ...s,
      checks: summarise(checks.filter((c) => c.spot_id === s.id)),
      wantCount: want.get(s.id) ?? 0,
      openLinkups: linkups.filter((l) => l.spot_id === s.id && l.status === "open" && new Date(l.starts_at) > new Date()).length,
    }));
  }

  const canSee = (row: { status: ReviewStatus; created_by: string | null }) =>
    row.status === "approved" || Boolean(me && (me.is_admin || row.created_by === me.id));

  async function viewLinkups(linkups: Linkup[]): Promise<LinkupView[]> {
    if (!linkups.length) return [];
    const [spots, hosts, filled] = await Promise.all([
      store.list("spots", { id: [...new Set(linkups.map((l) => l.spot_id))] }),
      profilesById(linkups.map((l) => l.host_id)),
      store.counts("filled"),
    ]);
    return linkups
      .flatMap((l) => {
        const spot = spots.find((s) => s.id === l.spot_id);
        const host = hosts.get(l.host_id);
        return spot && host ? [{ ...l, spot, host, filled: filled.get(l.id) ?? 0 }] : [];
      })
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }

  async function viewEvents(events: EventRow[]): Promise<EventView[]> {
    if (!events.length) return [];
    const spotIds = events.flatMap((e) => (e.spot_id ? [e.spot_id] : []));
    const [spots, going, mine] = await Promise.all([
      spotIds.length ? store.list("spots", { id: spotIds }) : Promise.resolve([] as Spot[]),
      store.counts("going"),
      me ? store.list("event_rsvps", { user_id: me.id }) : Promise.resolve([]),
    ]);
    return events
      .map((e) => {
        const spot = spots.find((s) => s.id === e.spot_id);
        return {
          ...e,
          spot: spot ? { name: spot.name, slug: spot.slug } : null,
          going: going.get(e.id) ?? 0,
          isGoing: mine.some((r) => r.event_id === e.id),
        };
      })
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }

  const getLinkup = async (id: string) =>
    (await store.list("linkups", { id }))[0] ?? fail("That linkup no longer exists.");
  const myMembership = async (linkupId: string) =>
    me ? ((await store.list("linkup_members", { linkup_id: linkupId, user_id: me.id }))[0] ?? null) : null;

  async function chatAccess(linkupId: string) {
    const linkup = await getLinkup(linkupId);
    const mine = await myMembership(linkupId);
    const allowed = Boolean(me && (linkup.host_id === me.id || mine?.status === "approved"));
    const open = linkup.status !== "cancelled" && new Date() <= hoursFrom(linkup.starts_at, 48);
    return { linkup, allowed, open };
  }

  async function approvedSpot(id: unknown) {
    const spot = (await store.list("spots", { id: String(id) }))[0];
    return spot?.status === "approved" ? spot : fail("Pick a spot from the approved list.");
  }

  async function uniqueSlug(name: string, reserved: string[] = []) {
    const base = slugify(name) || "spot";
    const taken = new Set([...(await store.list("spots")).map((s) => s.slug), ...reserved]);
    let slug = base;
    // Pending rows from other people are invisible here, so add a short suffix for them.
    if (taken.has(slug) || HAS_SUPABASE) slug = `${base}-${crypto.randomUUID().slice(0, 4)}`;
    return slug;
  }


  return {
    me,
    store,

    async isWoman() {
      return me ? Boolean((await store.list("profile_private", { user_id: me.id }))[0]?.identifies_as_woman) : false;
    },

    // ---------- spots
    async spots() {
      const list = await viewSpots(await store.list("spots", { status: "approved" }));
      return list.sort((a, b) => (b.sample_rating ?? 0) - (a.sample_rating ?? 0) || a.name.localeCompare(b.name));
    },
    async spot(slug: string) {
      const found = (await store.list("spots", { slug }))[0];
      return found && canSee(found) ? (await viewSpots([found]))[0] : null;
    },
    async vibeNotes(spotId: string) {
      const checks = await store.list("spot_vibe_checks", { spot_id: spotId });
      const people = await profilesById(checks.map((c) => c.user_id));
      return checks
        .map((c) => ({ ...c, author: people.get(c.user_id)?.display_name ?? "A neighbour" }))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async interactions(): Promise<SpotInteraction[]> {
      return me ? store.list("spot_interactions", { user_id: me.id }) : [];
    },
    async setInteraction(spotId: string, field: "saved" | "want_to_go" | "visited", value: boolean) {
      const user = requireMe();
      await approvedSpot(spotId);
      await store.upsert(
        "spot_interactions",
        {
          spot_id: spotId, user_id: user.id, [field]: Boolean(value),
          ...(field === "visited" ? { visited_at: value ? new Date().toISOString() : null } : {}),
        },
        ["spot_id", "user_id"],
      );
    },
    async addVibeCheck(spotId: string, input: Partial<Record<VibeField, boolean | null>> & { note?: string }) {
      const user = requireMe();
      await approvedSpot(spotId);
      const answers = Object.fromEntries(
        VIBE_CHECK_FIELDS.map((f) => [f.key, typeof input[f.key] === "boolean" ? input[f.key] : null]),
      ) as Record<VibeField, boolean | null>;
      const note = optional(input.note, "Your tip", 280);
      if (!note && Object.values(answers).every((v) => v === null)) fail("Answer at least one question.");
      const key = { spot_id: spotId, user_id: user.id };
      const existing = (await store.list("spot_vibe_checks", key))[0];
      if (existing) await store.update("spot_vibe_checks", key, { ...answers, note });
      else await store.insert("spot_vibe_checks", { id: crypto.randomUUID(), ...key, ...answers, note });
    },
    async submitSpot(input: Record<string, unknown>) {
      const user = requireMe();
      const name = text(input.name, "Spot name", 2, 80);
      const area = pickArea(input.area);
      const location = text(input.location, "Google Maps link or address", 4, 500);
      const isLink = /^https?:\/\//i.test(location);
      const [lat, lng] = coordinatesFromLink(location) ?? AREA_CENTRES[area];
      const price = Number(input.price_tier);
      if (![1, 2, 3].includes(price)) fail("Choose a budget.");
      const why = text(input.why, "Why it is cool", 4, 400);
      const vibes = (Array.isArray(input.vibes) ? input.vibes : []).filter((v) => VIBES.includes(v as never)) as string[];
      await store.insert("spots", {
        id: crypto.randomUUID(), slug: await uniqueSlug(name), name, area,
        address: isLink ? `${area}, Ikorodu` : location, lat, lng, price_tier: price as 1 | 2 | 3, vibes,
        submitter_note: (isLink ? `${why}\n${location}` : why).slice(0, 500),
        editorial_verdict: null, photos: [], hours_text: null, google_place_id: null, coords_from_google: false, status: "pending",
        is_spot_of_day: false, spot_of_day_tagline: null, spot_of_day_date: null, is_sample: false, created_by: user.id,
      });
    },

    // ---------- events
    async events() {
      const now = new Date();
      const rows = (await store.list("events", { status: "approved" }))
        .filter((e) => (e.ends_at ? new Date(e.ends_at) : hoursFrom(e.starts_at, 4)) > now);
      return viewEvents(rows);
    },
    async toggleRsvp(eventId: string) {
      const user = requireMe();
      const key = { event_id: eventId, user_id: user.id };
      if ((await store.list("event_rsvps", key)).length) await store.remove("event_rsvps", key);
      else {
        const event = (await store.list("events", { id: eventId }))[0];
        if (event?.status !== "approved") fail("That event is not available.");
        await store.insert("event_rsvps", key);
      }
    },
    async submitEvent(input: Record<string, unknown>) {
      const user = requireMe();
      const starts = fromLocalInput(String(input.starts_at ?? "")) ?? fail("Choose a date and time.");
      if (hoursFrom(starts, 1) < new Date()) fail("That start time has passed.");
      const spot = input.spot_id ? await approvedSpot(input.spot_id) : null;
      const custom = spot ? null : text(input.custom_location, "Location", 3, 160);
      let flyer = String(input.flyer_url ?? "").trim() || null;
      // Sample mode has no file storage, so a downscaled upload is kept inline.
      const inline = !HAS_SUPABASE && flyer?.startsWith("data:image/jpeg;base64,") && flyer.length < 700_000;
      if (flyer && !inline) flyer = webUrl(flyer, "Flyer link");
      await store.insert("events", {
        id: crypto.randomUUID(),
        title: text(input.title, "Title", 3, 100),
        description: optional(input.description, "Description", 1000),
        spot_id: spot?.id ?? null,
        custom_location: custom,
        area: spot?.area ?? pickArea(input.area),
        starts_at: starts, ends_at: null,
        price_text: optional(input.price_text, "Price", 30) ?? "Free",
        flyer_url: flyer,
        external_rsvp_url: webUrl(input.external_rsvp_url, "Ticket link"),
        host_name: text(input.host_name, "Host name", 2, 60),
        tags: [], status: "pending", is_sample: false, created_by: user.id,
      });
    },

    // ---------- linkups
    async upcomingLinkups() {
      return viewLinkups((await store.list("linkups")).filter((l) => isUpcoming(l)));
    },
    async linkupsAt(spotId: string) {
      return viewLinkups((await store.list("linkups", { spot_id: spotId })).filter((l) => isUpcoming(l)));
    },
    async linkupDetail(id: string) {
      const raw = (await store.list("linkups", { id }))[0];
      if (!raw) return null;
      const [linkup] = await viewLinkups([raw]);
      if (!linkup) return null;
      const isHost = me?.id === linkup.host_id;
      const mine = await myMembership(id);
      const allowed = isHost || mine?.status === "approved";
      const [attendeeIds, members, messages, feedback] = await Promise.all([
        store.attendees(id),
        isHost ? store.list("linkup_members", { linkup_id: id }) : Promise.resolve([] as LinkupMember[]),
        allowed ? store.list("linkup_messages", { linkup_id: id }) : Promise.resolve([]),
        me && allowed ? store.myFeedback(id) : Promise.resolve(null),
      ]);
      const people = await profilesById([
        ...attendeeIds, ...members.map((m) => m.user_id), ...messages.map((m) => m.user_id),
      ]);
      const withProfile = (m: LinkupMember) => ({ ...m, profile: people.get(m.user_id)! });
      return {
        linkup,
        isHost,
        membership: mine?.status ?? null,
        attendees: attendeeIds.flatMap((uid) => people.get(uid) ?? []),
        pending: members.filter((m) => m.status === "pending").map(withProfile),
        noShows: members.filter((m) => m.no_show).map((m) => m.user_id),
        messages: messages
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map((m) => ({ ...m, author: people.get(m.user_id)?.display_name ?? "Member" })),
        feedback,
        isWoman: await this.isWoman(),
        chatOpen: linkup.status !== "cancelled" && new Date() <= hoursFrom(linkup.starts_at, 48),
        feedbackDue: allowed && linkup.status !== "cancelled" && new Date() >= hoursFrom(linkup.starts_at, 3),
        started: new Date(linkup.starts_at) <= new Date(),
      };
    },
    async messages(id: string) {
      const { allowed } = await chatAccess(id);
      if (!allowed) return [];
      const messages = await store.list("linkup_messages", { linkup_id: id });
      const people = await profilesById(messages.map((m) => m.user_id));
      return messages
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((m) => ({ ...m, author: people.get(m.user_id)?.display_name ?? "Member" }));
    },
    async createLinkup(input: Record<string, unknown>) {
      const user = requireMe();
      const spot = await approvedSpot(input.spot_id);
      const starts = fromLocalInput(String(input.starts_at ?? "")) ?? fail("Choose a date and time.");
      if (new Date(starts) <= new Date()) fail("Pick a time in the future.");
      const max = Number(input.max_people);
      if (!Number.isInteger(max) || max < 3 || max > 12) fail("Group size must be from 3 to 12.");
      const interests = (Array.isArray(input.interests) ? input.interests : [])
        .filter((i) => INTERESTS.includes(i as never)) as string[];
      if (interests.length < 1 || interests.length > 3) fail("Pick one to three interests.");
      const womenOnly = Boolean(input.women_only);
      if (womenOnly && !(await this.isWoman())) fail("Only women can host a women-only linkup. Update your profile first.");
      const id = crypto.randomUUID();
      await store.insert("linkups", {
        id, title: text(input.title, "Title", 3, 80), description: text(input.description, "Description", 10, 600),
        spot_id: spot.id, starts_at: starts, max_people: max, interests, women_only: womenOnly,
        host_id: user.id, status: "open", is_sample: false,
      });
      return id;
    },
    async requestJoin(linkupId: string, intro: string) {
      const user = requireMe();
      const linkup = await getLinkup(linkupId);
      if (linkup.status !== "open" || new Date(linkup.starts_at) <= new Date()) fail("This linkup is not taking requests.");
      if (linkup.women_only && !(await this.isWoman())) fail("This linkup is for women only.");
      if (await myMembership(linkupId)) fail("You have already asked to join.");
      await store.insert("linkup_members", {
        linkup_id: linkupId, user_id: user.id, intro_note: text(intro, "Intro", 4, 200), status: "pending",
      });
    },
    async decide(linkupId: string, userId: string, status: "approved" | "declined") {
      const user = requireMe();
      const linkup = await getLinkup(linkupId);
      if (linkup.host_id !== user.id) fail("Only the host can do that.");
      const key = { linkup_id: linkupId, user_id: userId };
      const request = (await store.list("linkup_members", key))[0];
      if (request?.status !== "pending") fail("That request has already been answered.");
      if (status !== "approved" && status !== "declined") fail("Unknown answer.");
      if (status === "approved" && ((await store.counts("filled")).get(linkupId) ?? 0) >= linkup.max_people)
        fail("This linkup is full.");
      await store.update("linkup_members", key, { status });
    },
    async leave(linkupId: string) {
      const user = requireMe();
      const linkup = await getLinkup(linkupId);
      if (linkup.host_id === user.id) fail("Hosts cancel a linkup instead of leaving it.");
      if ((await myMembership(linkupId))?.status === "declined") fail("The host has already answered this request.");
      await store.remove("linkup_members", { linkup_id: linkupId, user_id: user.id });
    },
    async cancelLinkup(linkupId: string) {
      const user = requireMe();
      const linkup = await getLinkup(linkupId);
      if (linkup.host_id !== user.id && !user.is_admin) fail("Only the host can cancel.");
      await store.update("linkups", { id: linkupId }, { status: "cancelled" });
    },
    async sendMessage(linkupId: string, body: string) {
      const user = requireMe();
      const { allowed, open } = await chatAccess(linkupId);
      if (!allowed) fail("Only the host and approved members can post.");
      if (!open) fail("This chat has closed.");
      await store.insert("linkup_messages", {
        id: crypto.randomUUID(), linkup_id: linkupId, user_id: user.id, body: text(body, "Message", 1, 1000),
      });
    },
    async giveFeedback(linkupId: string, verdict: Feedback) {
      const user = requireMe();
      const { allowed, linkup } = await chatAccess(linkupId);
      if (!allowed || linkup.status === "cancelled" || new Date() < hoursFrom(linkup.starts_at, 3))
        fail("Feedback opens three hours after the hangout starts.");
      if (!["positive", "no_show", "issue"].includes(verdict)) fail("Unknown answer.");
      if (await store.myFeedback(linkupId)) fail("You have already answered.");
      await store.update("linkup_members", { linkup_id: linkupId, user_id: user.id }, { feedback: verdict });
    },
    async markNoShow(linkupId: string, userId: string) {
      const user = requireMe();
      const linkup = await getLinkup(linkupId);
      if (linkup.host_id !== user.id || userId === user.id) fail("Only the host can record a no-show.");
      if (new Date() < hoursFrom(linkup.starts_at, 3)) fail("No-shows can be recorded after the hangout.");
      await store.update("linkup_members", { linkup_id: linkupId, user_id: userId, status: "approved" }, { no_show: true });
    },

    // ---------- profile and safety
    async myLinkups() {
      if (!me) return [];
      const mine = (await store.list("linkup_members", { user_id: me.id })).filter((m) => m.status !== "declined");
      const linkups = mine.length ? await store.list("linkups", { id: mine.map((m) => m.linkup_id) }) : [];
      const views = await viewLinkups(linkups);
      return views.map((l) => ({
        ...l,
        group: !isUpcoming(l) ? ("Past" as const)
          : mine.find((m) => m.linkup_id === l.id)?.status === "pending" ? ("Pending" as const)
          : ("Upcoming" as const),
      }));
    },
    async updateProfile(input: Record<string, unknown>) {
      const user = requireMe();
      const handle = optional(String(input.social_handle ?? "").replace(/^@/, ""), "Handle", 30);
      if (handle && !/^[A-Za-z0-9._]+$/.test(handle)) fail("A handle can use letters, numbers, dots and underscores.");
      await store.update("profiles", { id: user.id }, {
        display_name: text(input.display_name, "Display name", 1, 60),
        social_handle: handle,
        bio: optional(input.bio, "Bio", 280),
        interests: (Array.isArray(input.interests) ? input.interests : []).filter((i) => INTERESTS.includes(i as never)) as string[],
      });
      await store.upsert("profile_private", { user_id: user.id, identifies_as_woman: Boolean(input.identifies_as_woman) }, ["user_id"]);
    },
    async report(type: ReportTarget, targetId: string, reason: string) {
      const user = requireMe();
      if (!["spot", "event", "linkup", "user"].includes(type)) fail("Unknown report type.");
      await store.insert("reports", {
        id: crypto.randomUUID(), reporter_id: user.id, target_type: type, target_id: targetId,
        reason: text(reason, "Reason", 3, 500),
      });
    },

    // ---------- admin
    async adminQueues() {
      requireAdmin();
      const [spots, events, reports] = await Promise.all([
        store.list("spots"), store.list("events"), store.list("reports", { resolved: false }),
      ]);
      const linkups = await store.list("linkups");
      return { spots: spots.sort((a, b) => a.name.localeCompare(b.name)), events, linkups, reports };
    },

    /** Adds vetted places as approved spots. Of Google's data only the place ID is kept. */
    async importSpots(areaInput: unknown, items: unknown) {
      const user = requireMe();
      requireAdmin();
      const area = pickArea(areaInput);
      if (!Array.isArray(items) || !items.length || items.length > 20) fail("Pick between 1 and 20 places.");
      const existing = new Set((await store.list("spots")).map((s) => s.google_place_id));
      const [lat, lng] = AREA_CENTRES[area];
      const rows: Partial<Spot>[] = [];
      for (const item of items as Record<string, unknown>[]) {
        const placeId = text(item.placeId, "Google place ID", 1, 200);
        const name = text(item.name, "Listing name", 2, 80);
        if (existing.has(placeId)) fail(`${name} is already listed.`);
        existing.add(placeId);
        const price = Number(item.price_tier);
        if (![1, 2, 3].includes(price)) fail(`Choose a budget for ${name}.`);
        rows.push({
          id: crypto.randomUUID(), slug: await uniqueSlug(name, rows.map((r) => r.slug!)), name, area,
          address: optional(item.address, "Address", 200) ?? `${area}, Ikorodu`, lat, lng, coords_from_google: true,
          price_tier: price as 1 | 2 | 3,
          vibes: (Array.isArray(item.vibes) ? item.vibes : []).filter((v) => VIBES.includes(v as never)) as string[],
          editorial_verdict: text(item.editorial_verdict, `A verdict for ${name}`, 4, 300),
          google_place_id: placeId, photos: [], hours_text: null, submitter_note: null, status: "approved",
          is_spot_of_day: false, spot_of_day_tagline: null, spot_of_day_date: null, is_sample: false, created_by: user.id,
        });
      }
      await store.insert("spots", rows);
      return rows.length;
    },

    /** Removes placeholder listings. Real linkups held at a placeholder spot go with it. */
    async clearSampleData(confirmation: unknown) {
      requireAdmin();
      if (confirmation !== "DELETE") fail("Type DELETE to confirm.");
      await store.remove("linkups", { is_sample: true });
      await store.remove("events", { is_sample: true });
      await store.remove("spots", { is_sample: true });
    },
    async review(kind: "spots" | "events", id: string, status: "approved" | "rejected") {
      requireAdmin();
      if (!["spots", "events"].includes(kind) || !["approved", "rejected"].includes(status)) fail("Unknown action.");
      await store.update(kind, { id }, { status });
    },
    async setSpotOfDay(spotId: string, tagline: string) {
      requireAdmin();
      await approvedSpot(spotId);
      const line = text(tagline, "Tagline", 3, 120);
      await store.update("spots", { is_spot_of_day: true }, { is_spot_of_day: false });
      await store.update("spots", { id: spotId }, { is_spot_of_day: true, spot_of_day_tagline: line, spot_of_day_date: lagosKey() });
    },
    async editSpot(id: string, input: Record<string, unknown>) {
      requireAdmin();
      const lat = Number(input.lat);
      const lng = Number(input.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) fail("Latitude and longitude must be numbers.");
      const photos = String(input.photos ?? "").split(/\s+/).filter(Boolean).map((p) => webUrl(p, "Photo link")!);
      const [spot] = await store.list("spots", { id });
      if (!spot) fail("That spot no longer exists.");
      const placeId = optional(input.google_place_id, "Google place ID", 200);
      // Coordinates the admin typed are ours to keep, so the live Google pin is no longer needed.
      const moved = lat !== Number(spot.lat) || lng !== Number(spot.lng);
      await store.update("spots", { id }, {
        name: text(input.name, "Name", 2, 80), coords_from_google: spot.coords_from_google && !moved && placeId !== null,
        address: text(input.address, "Address", 3, 200), lat, lng, photos,
        editorial_verdict: optional(input.editorial_verdict, "Verdict", 300),
        hours_text: optional(input.hours_text, "Hours", 80),
        google_place_id: placeId,
      });
    },
    async resolveReport(id: string) {
      requireAdmin();
      await store.update("reports", { id }, { resolved: true });
    },
    requireAdmin,
  };
}

export type Db = ReturnType<typeof makeDb>;

export const getDb = cache(async (): Promise<Db> => {
  let userId: string | null = null;
  let store: Store;
  if (HAS_SUPABASE) {
    const client = await supabaseServer();
    userId = (await client.auth.getUser()).data.user?.id ?? null;
    store = supabaseStore(client);
  } else {
    userId = (await cookies()).get(DEMO_COOKIE)?.value ?? null;
    store = mockStore(userId);
  }
  const me = userId ? ((await store.list("profiles", { id: userId }))[0] ?? null) : null;
  return makeDb(store, me);
});
