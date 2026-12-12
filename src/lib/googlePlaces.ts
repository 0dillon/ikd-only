/**
 * Google Places API (New). Server only: the key is read from the environment and must
 * never reach the browser. Field masks keep each call to what the app shows.
 */
import { AREA_CENTRES, IKD_CENTRE, type Area } from "./constants";
import type { GooglePhoto, GoogleReview } from "./types";

const BASE = "https://places.googleapis.com/v1";
const SEARCH_FIELDS = "places.id,places.displayName,places.formattedAddress";
const DETAIL_FIELDS =
  "id,displayName,formattedAddress,location,rating,userRatingCount,regularOpeningHours,reviews,photos,priceLevel";

export const REFRESH_AFTER_DAYS = 7;

export const hasPlacesKey = () => Boolean(process.env.GOOGLE_PLACES_API_KEY);

export const isStale = (syncedAt: string | null) =>
  !syncedAt || Date.now() - new Date(syncedAt).getTime() > REFRESH_AFTER_DAYS * 86_400_000;

async function call<T>(path: string, fieldMask: string, body?: object): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY ?? "",
      "X-Goog-FieldMask": fieldMask,
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google Places returned ${response.status}`);
  return response.json() as Promise<T>;
}

export async function searchPlaces(query: string) {
  const data = await call<{ places?: { id: string; displayName?: { text: string }; formattedAddress?: string }[] }>(
    "/places:searchText",
    SEARCH_FIELDS,
    {
      textQuery: `${query}, Ikorodu, Lagos`,
      maxResultCount: 10,
      locationBias: { circle: { center: { latitude: IKD_CENTRE[0], longitude: IKD_CENTRE[1] }, radius: 15000 } },
    },
  );
  return (data.places ?? []).map((p) => ({ placeId: p.id, name: p.displayName?.text ?? "Unnamed", address: p.formattedAddress ?? "" }));
}

interface Details {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  reviews?: { rating?: number; text?: { text: string }; relativePublishTimeDescription?: string; authorAttribution?: { displayName?: string } }[];
  photos?: { name: string; authorAttributions?: { displayName?: string }[] }[];
  priceLevel?: string;
}

const PRICE: Record<string, 1 | 2 | 3> = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 3,
};

export async function placeDetails(placeId: string) {
  const d = await call<Details>(`/places/${encodeURIComponent(placeId)}`, DETAIL_FIELDS);
  const reviews: GoogleReview[] = (d.reviews ?? []).map((r) => ({
    author: r.authorAttribution?.displayName ?? "Google user",
    rating: r.rating ?? 0,
    text: r.text?.text ?? "",
    relativeTime: r.relativePublishTimeDescription ?? "",
  }));
  const photos: GooglePhoto[] = (d.photos ?? []).slice(0, 3).map((p) => ({
    name: p.name,
    author: p.authorAttributions?.[0]?.displayName ?? "Google user",
  }));
  return {
    name: d.displayName?.text ?? "Unnamed",
    address: d.formattedAddress ?? "",
    lat: d.location?.latitude ?? null,
    lng: d.location?.longitude ?? null,
    price: d.priceLevel ? (PRICE[d.priceLevel] ?? 2) : 2,
    /** Only these columns are written when refreshing, so curated text is never overwritten. */
    google: {
      google_place_id: d.id,
      google_rating: d.rating ?? null,
      google_review_count: d.userRatingCount ?? 0,
      google_reviews: reviews,
      google_photos: photos,
      google_synced_at: new Date().toISOString(),
    },
    hours: d.regularOpeningHours?.weekdayDescriptions?.join("; ") ?? null,
  };
}

export function nearestArea(lat: number, lng: number): Area {
  const distance = ([a, b]: [number, number]) => (a - lat) ** 2 + (b - lng) ** 2;
  const areas = (Object.keys(AREA_CENTRES) as Area[]).filter((a) => a !== "Other IKD");
  const best = areas.reduce((x, y) => (distance(AREA_CENTRES[y]) < distance(AREA_CENTRES[x]) ? y : x));
  return distance(AREA_CENTRES[best]) < 0.03 ** 2 ? best : "Other IKD";
}

export async function photoUrl(name: string) {
  const data = await call<{ photoUri: string }>(`/${name}/media?maxWidthPx=1200&skipHttpRedirect=true`, "*");
  return data.photoUri;
}
