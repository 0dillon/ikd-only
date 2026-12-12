import { getDb } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { hasPlacesKey, isStale, nearestArea, placeDetails, searchPlaces } from "@/lib/googlePlaces";
import { slugify } from "@/lib/seed-data";

const reply = (body: object, status = 200) => Response.json(body, { status });

export async function POST(request: Request) {
  const db = await getDb();
  if (!db.me?.is_admin) return reply({ error: "Admins only." }, 403);
  // A JSON content type can't be sent cross-site without a preflight.
  if (!request.headers.get("content-type")?.includes("application/json")) return reply({ error: "Send JSON." }, 415);
  // Anyone can use the demo admin, so a deployed preview must not spend the Google quota.
  if (!HAS_SUPABASE && process.env.NODE_ENV === "production")
    return reply({ error: "Connect Supabase to use Places sync on a deployed build." }, 403);
  if (!hasPlacesKey()) return reply({ error: "Add GOOGLE_PLACES_API_KEY to the environment first." }, 400);

  const body = (await request.json().catch(() => ({}))) as { action?: string; spotId?: string; query?: string; placeId?: string };

  try {
    if (body.action === "search") {
      const results = await searchPlaces(String(body.query ?? "").slice(0, 100));
      return reply({ results, message: `${results.length} places found.` });
    }

    if (body.action === "import") {
      const placeId = String(body.placeId ?? "");
      if ((await db.store.list("spots", { google_place_id: placeId })).length) return reply({ message: "That place is already listed." });
      const place = await placeDetails(placeId);
      if (place.lat === null || place.lng === null) return reply({ error: "Google has no location for that place." }, 422);
      const id = crypto.randomUUID();
      // Imports wait in the approval queue until someone adds a verdict and vibes.
      await db.store.insert("spots", {
        id, slug: `${slugify(place.name) || "spot"}-${id.slice(0, 4)}`, name: place.name.slice(0, 80),
        area: nearestArea(place.lat, place.lng), address: place.address || "Ikorodu", lat: place.lat, lng: place.lng,
        price_tier: place.price, vibes: [], photos: [], hours_text: place.hours, editorial_verdict: null,
        status: "pending", is_spot_of_day: false, spot_of_day_tagline: null, spot_of_day_date: null,
        submitter_note: "Imported from Google Places", is_sample: false, created_by: db.me.id, ...place.google,
      });
      return reply({ message: `${place.name} added to the approval queue.` });
    }

    if (body.action === "sync") {
      const spots = (await db.store.list("spots", body.spotId ? { id: body.spotId } : {})).filter((s) => s.google_place_id);
      const due = spots.filter((s) => isStale(s.google_synced_at));
      let failed = 0;
      for (const spot of due) {
        try {
          const place = await placeDetails(spot.google_place_id!);
          await db.store.update("spots", { id: spot.id }, {
            ...place.google, google_place_id: spot.google_place_id, hours_text: spot.hours_text ?? place.hours,
          });
        } catch (error) {
          console.error(error);
          failed++;
        }
      }
      return reply({ message: `Refreshed ${due.length - failed}, skipped ${spots.length - due.length} synced this week, failed ${failed}.` });
    }

    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error(error);
    return reply({ error: "Google Places couldn't complete that. Check the key and its billing." }, 502);
  }
}
