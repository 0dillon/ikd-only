import { AREAS, type Area } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { HAS_SUPABASE } from "@/lib/env";
import { hasPlacesKey, searchPlaces } from "@/lib/googlePlaces";

const reply = (body: object, status = 200) => Response.json(body, { status });

/** Finds places to import. Results are shown to the admin and not saved. */
export async function POST(request: Request) {
  const db = await getDb();
  if (!db.me?.is_admin) return reply({ error: "Admins only." }, 403);
  // A JSON content type can't be sent cross-site without a preflight.
  if (!request.headers.get("content-type")?.includes("application/json")) return reply({ error: "Send JSON." }, 415);
  // Anyone can use the demo admin, so a deployed preview must not spend the Google quota.
  if (!HAS_SUPABASE && process.env.NODE_ENV === "production")
    return reply({ error: "Connect Supabase to use Places search on a deployed build." }, 403);
  if (!hasPlacesKey()) return reply({ error: "Add GOOGLE_PLACES_API_KEY to the environment first." }, 400);

  const body = (await request.json().catch(() => ({}))) as { area?: string; query?: string };
  const query = String(body.query ?? "").trim().slice(0, 100);
  if (!AREAS.includes(body.area as Area) || !query) return reply({ error: "Choose an area and type what to look for." }, 400);

  try {
    const [found, spots] = await Promise.all([searchPlaces(body.area as Area, query), db.store.list("spots")]);
    const listed = new Set(spots.map((s) => s.google_place_id));
    return reply({ results: found.map((p) => ({ ...p, imported: listed.has(p.placeId) })) });
  } catch (error) {
    console.error(error);
    return reply({ error: "Google Places couldn't complete that. Check the key and its billing." }, 502);
  }
}
