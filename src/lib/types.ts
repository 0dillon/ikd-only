import type { Area, VibeField } from "./constants";

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  social_handle: string | null;
  bio: string | null;
  interests: string[];
  show_up_score: number;
  linkups_hosted: number;
  is_admin: boolean;
  created_at: string;
}

export interface ProfilePrivate {
  user_id: string;
  identifies_as_woman: boolean;
}

export interface GoogleReview {
  author: string;
  authorUrl: string | null;
  authorPhoto: string | null;
  rating: number;
  text: string;
  relativeTime: string;
  /** The review on Google Maps. */
  url: string | null;
}

export interface GooglePhoto {
  author: string;
  authorUrl: string | null;
}

/** Live Google Places content. It is attached for one response and never saved. */
export interface GooglePlace {
  rating: number | null;
  reviewCount: number;
  mapsUri: string | null;
  attributions: { provider: string; uri: string | null }[];
  location: { lat: number; lng: number } | null;
  hours: string[];
  reviews: GoogleReview[];
  photos: GooglePhoto[];
}

export interface Spot {
  id: string;
  slug: string;
  name: string;
  area: Area;
  address: string;
  lat: number;
  lng: number;
  price_tier: 1 | 2 | 3;
  vibes: string[];
  editorial_verdict: string | null;
  photos: string[];
  hours_text: string | null;
  google_place_id: string | null;
  coords_from_google: boolean;
  /** Invented figures that exist only in preview mode. Not database columns. */
  sample_rating?: number;
  sample_rating_count?: number;
  google?: GooglePlace | null;
  status: ReviewStatus;
  is_spot_of_day: boolean;
  spot_of_day_tagline: string | null;
  spot_of_day_date: string | null;
  submitter_note: string | null;
  is_sample: boolean;
  created_by: string | null;
  created_at: string;
}

export type VibeCheck = {
  id: string;
  spot_id: string;
  user_id: string;
  note: string | null;
  created_at: string;
} & Record<VibeField, boolean | null>;

export interface SpotInteraction {
  spot_id: string;
  user_id: string;
  saved: boolean;
  want_to_go: boolean;
  visited: boolean;
  visited_at: string | null;
}

export interface EventRow {
  id: string;
  title: string;
  description: string | null;
  spot_id: string | null;
  custom_location: string | null;
  area: Area;
  starts_at: string;
  ends_at: string | null;
  price_text: string;
  flyer_url: string | null;
  external_rsvp_url: string | null;
  host_name: string;
  tags: string[];
  status: ReviewStatus;
  is_sample: boolean;
  created_by: string | null;
  created_at: string;
}

export interface EventRsvp {
  event_id: string;
  user_id: string;
  created_at: string;
}

export type LinkupStatus = "open" | "full" | "completed" | "cancelled";

export interface Linkup {
  id: string;
  title: string;
  description: string;
  spot_id: string;
  starts_at: string;
  max_people: number;
  interests: string[];
  women_only: boolean;
  host_id: string;
  status: LinkupStatus;
  is_sample: boolean;
  created_at: string;
}

export type MemberStatus = "pending" | "approved" | "declined";
export type Feedback = "positive" | "no_show" | "issue";

export interface LinkupMember {
  linkup_id: string;
  user_id: string;
  intro_note: string | null;
  status: MemberStatus;
  no_show: boolean;
  feedback?: Feedback | null;
  created_at: string;
}

export interface LinkupMessage {
  id: string;
  linkup_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export type ReportTarget = "spot" | "event" | "linkup" | "user";

export interface Report {
  id: string;
  reporter_id: string | null;
  target_type: ReportTarget;
  target_id: string;
  reason: string;
  resolved: boolean;
  created_at: string;
}

export interface Tables {
  profiles: Profile;
  profile_private: ProfilePrivate;
  spots: Spot;
  spot_vibe_checks: VibeCheck;
  spot_interactions: SpotInteraction;
  events: EventRow;
  event_rsvps: EventRsvp;
  linkups: Linkup;
  linkup_members: LinkupMember;
  linkup_messages: LinkupMessage;
  reports: Report;
}

export interface VibeSummary {
  total: number;
  /** Share of "yes" answers, 0 to 100, or null when nobody has answered. */
  pct: Record<VibeField, number | null>;
}

export interface SpotView extends Spot {
  checks: VibeSummary;
  wantCount: number;
  openLinkups: number;
}

export interface EventView extends EventRow {
  spot: Pick<Spot, "name" | "slug"> | null;
  going: number;
  isGoing: boolean;
}

export interface LinkupView extends Linkup {
  spot: Spot;
  host: Profile;
  filled: number;
}

export type Result = { ok: true; id?: string } | { ok: false; error: string };
