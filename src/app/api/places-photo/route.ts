import { getDb } from "@/lib/db";
import { hasPlacesKey, photoUrl } from "@/lib/googlePlaces";

/** Fetches a Google photo without exposing the API key. Only photos already on a listed spot. */
export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!hasPlacesKey() || !/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return new Response(null, { status: 404 });
  const spots = await (await getDb()).spots();
  if (!spots.some((s) => s.google_photos.some((p) => p.name === name))) return new Response(null, { status: 404 });
  try {
    return new Response(null, {
      status: 302,
      headers: { location: await photoUrl(name), "cache-control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
