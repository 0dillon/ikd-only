export const AREAS = [
  "Ikorodu Garage", "Igbogbo", "Agric", "Ebute", "Sabo",
  "Owutu", "Majidun", "Ijede", "Elepe", "Other IKD",
] as const;
export type Area = (typeof AREAS)[number];

/** Approximate centre of each micro-area, used when a suggestion has no coordinates. */
export const AREA_CENTRES: Record<Area, [number, number]> = {
  "Ikorodu Garage": [6.6194, 3.5105],
  Igbogbo: [6.5815, 3.5235],
  Agric: [6.6285, 3.4795],
  Ebute: [6.6035, 3.4865],
  Sabo: [6.6245, 3.5045],
  Owutu: [6.6415, 3.4815],
  Majidun: [6.6215, 3.4495],
  Ijede: [6.5705, 3.5975],
  Elepe: [6.5985, 3.5465],
  "Other IKD": [6.6194, 3.5105],
};
export const IKD_CENTRE: [number, number] = [6.6194, 3.5105];

export const VIBES = [
  "Date Night", "Affordable Eats", "Late-Night Grills", "Work & Wi-Fi",
  "Group Hangout", "Lounge", "Waterfront", "Hidden Gem",
] as const;

export const HOME_VIBES = [
  "Date Night", "Affordable Eats", "Late-Night Grills", "Work & Wi-Fi", "Waterfront", "Hidden Gem",
] as const;

export const INTERESTS = [
  "Tech & Builders", "Foodies", "Board Games", "Football", "Anime & Gaming",
  "Run Club", "Music & Lounges", "Photography", "Movies", "Books & Chill",
] as const;

export const PRICE_LABELS = ["", "₦", "₦₦", "₦₦₦"] as const;

export const VIBE_CHECK_FIELDS = [
  { key: "pos_works", label: "POS / Transfer Works", badge: "POS Works", question: "Did POS or transfer work?" },
  { key: "steady_power_ac", label: "Steady Light & AC", badge: "Steady AC", question: "Was light and AC steady?" },
  { key: "date_safe", label: "Date-Safe", badge: "Date-Safe", question: "Would you bring a date?" },
  { key: "has_parking", label: "Parking Available", badge: "Parking", question: "Was there parking?" },
] as const;
export type VibeField = (typeof VIBE_CHECK_FIELDS)[number]["key"];

export function rankTitle(visited: number, total: number) {
  const share = total ? visited / total : 0;
  if (share >= 0.75) return "Ikorodu Legend";
  if (share >= 0.45) return "Igbogbo Insider";
  if (share >= 0.2) return "Agric Regular";
  return "IKD Newcomer";
}

/** The maps stay inside this box around Ikorodu. */
export const IKD_BOUNDS = { south: 6.5, west: 3.38, north: 6.72, east: 3.66 };
export const IKD_MIN_ZOOM = 12;
