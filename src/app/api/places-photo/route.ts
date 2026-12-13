import { getDb } from "@/lib/db";
import { googleContentEnabled, placePhotoUrl } from "@/lib/googlePlaces";

/** Redirects to a Google photo without exposing the API key. Only for listed spots. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const index = Number(params.get("i"));
  const spot = await (await getDb()).spot(params.get("spot") ?? "");
  if (!googleContentEnabled() || !spot?.google_place_id || ![0, 1, 2].includes(index)) return new Response(null, { status: 404 });
  try {
    const url = await placePhotoUrl(spot.google_place_id, index);
    if (!url) return new Response(null, { status: 404 });
    return new Response(null, { status: 302, headers: { location: url, "cache-control": "private, max-age=300" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
