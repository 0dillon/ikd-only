/**
 * Google Places API (New). Server only.
 *
 * Google's terms allow keeping a place ID, not the content behind it. Everything here is
 * fetched when a page needs it, held in memory for a few minutes at most, and never
 * written to the database. Set GOOGLE_CACHE_SECONDS=0 to turn the memory cache off.
 */
import { AREA_CENTRES, type Area } from "./constants";
import { GOOGLE_MAPS_KEY } from "./env";
import type { GooglePlace, Spot } from "./types";

const BASE = "https://places.googleapis.com/v1";
const SUMMARY_FIELDS = "id,rating,userRatingCount,location,googleMapsUri,attributions";
const DETAIL_FIELDS = `${SUMMARY_FIELDS},regularOpeningHours,reviews,photos`;
const SEARCH_FIELDS = ["id", "displayName", "formattedAddress", "rating", "userRatingCount", "googleMapsUri", "attributions"]
  .map((f) => `places.${f}`)
  .join(",");

export const hasPlacesKey = () => Boolean(process.env.GOOGLE_PLACES_API_KEY);
/** Google content is only shown when it can sit beside a Google map. */
export const googleContentEnabled = () => hasPlacesKey() && Boolean(GOOGLE_MAPS_KEY);

const ttl = () => Math.min(Number(process.env.GOOGLE_CACHE_SECONDS ?? 300) || 0, 3600) * 1000;
const memory = new Map<string, { expires: number; value: Promise<unknown> }>();

/** Shares one request between callers and forgets the answer once it expires. */
function remember<T>(key: string, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  for (const [k, entry] of memory) if (entry.expires <= now) memory.delete(k);
  const hit = memory.get(key);
  if (hit) return hit.value as Promise<T>;
  const value = load();
  if (ttl() > 0) {
    memory.set(key, { expires: now + ttl(), value });
    value.catch(() => memory.delete(key));
  }
  return value;
}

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
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Google Places returned ${response.status}`);
  return response.json() as Promise<T>;
}

interface Author { displayName?: string; uri?: string; photoUri?: string }
interface Details {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  attributions?: { provider?: string; providerUri?: string }[];
  location?: { latitude: number; longitude: number };
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  reviews?: {
    rating?: number;
    text?: { text: string };
    relativePublishTimeDescription?: string;
    googleMapsUri?: string;
    authorAttribution?: Author;
  }[];
  photos?: { name: string; authorAttributions?: Author[] }[];
}

const attributions = (list: Details["attributions"]) =>
  (list ?? []).flatMap((a) => (a.provider ? [{ provider: a.provider, uri: a.providerUri ?? null }] : []));

function toPlace(d: Details): GooglePlace {
  return {
    rating: d.rating ?? null,
    reviewCount: d.userRatingCount ?? 0,
    mapsUri: d.googleMapsUri ?? null,
    attributions: attributions(d.attributions),
    location: d.location ? { lat: d.location.latitude, lng: d.location.longitude } : null,
    hours: d.regularOpeningHours?.weekdayDescriptions ?? [],
    // Kept in Google's order (most relevant first) and unedited.
    reviews: (d.reviews ?? []).map((r) => ({
      author: r.authorAttribution?.displayName ?? "Google user",
      authorUrl: r.authorAttribution?.uri ?? null,
      authorPhoto: r.authorAttribution?.photoUri ?? null,
      rating: r.rating ?? 0,
      text: r.text?.text ?? "",
      relativeTime: r.relativePublishTimeDescription ?? "",
      url: r.googleMapsUri ?? null,
    })),
    photos: (d.photos ?? []).slice(0, 3).map((p) => ({
      author: p.authorAttributions?.[0]?.displayName ?? "Google user",
      authorUrl: p.authorAttributions?.[0]?.uri ?? null,
    })),
  };
}

const details = (placeId: string, fields: string) =>
  remember(`${fields}:${placeId}`, () => call<Details>(`/places/${encodeURIComponent(placeId)}`, fields));

/**
 * Attaches live Google content to linked spots for this response only.
 * "summary" is enough for cards and pins; "full" adds reviews, hours and photos.
 * A spot whose lookup fails is returned as it is.
 */
export async function withGoogle<T extends Spot>(spots: T[], level: "summary" | "full" = "summary"): Promise<T[]> {
  if (!googleContentEnabled()) return spots;
  const out = [...spots];
  let next = 0;
  const worker = async () => {
    while (next < out.length) {
      const i = next++;
      const spot = out[i];
      if (!spot.google_place_id) continue;
      try {
        const google = toPlace(await details(spot.google_place_id, level === "full" ? DETAIL_FIELDS : SUMMARY_FIELDS));
        const pin = spot.coords_from_google && google.location;
        out[i] = { ...spot, google, ...(pin ? { lat: pin.lat, lng: pin.lng } : {}) };
      } catch (error) {
        console.error(error);
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}

export async function searchPlaces(area: Area, query: string) {
  const [latitude, longitude] = AREA_CENTRES[area];
  const data = await call<{ places?: (Details & { id: string; displayName?: { text: string }; formattedAddress?: string })[] }>(
    "/places:searchText",
    SEARCH_FIELDS,
    {
      textQuery: `${query} in ${area}, Ikorodu, Lagos`,
      pageSize: 20,
      locationBias: { circle: { center: { latitude, longitude }, radius: 3000 } },
    },
  );
  return (data.places ?? []).map((p) => ({
    placeId: p.id,
    name: p.displayName?.text ?? "Unnamed",
    address: p.formattedAddress ?? "",
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? 0,
    mapsUri: p.googleMapsUri ?? null,
    attributions: attributions(p.attributions),
  }));
}

/** A short-lived link to one of a place's photos. */
export async function placePhotoUrl(placeId: string, index: number) {
  const name = (await details(placeId, DETAIL_FIELDS)).photos?.[index]?.name;
  if (!name) return null;
  return remember(`photo:${name}`, async () =>
    (await call<{ photoUri: string }>(`/${name}/media?maxWidthPx=1200&skipHttpRedirect=true`, "*")).photoUri,
  );
}
