# Outside IKD

Spots, weekend events and small group linkups in Ikorodu. A mobile-first web app built with Next.js and Supabase, with Google Maps or, in preview mode, Leaflet and OpenStreetMap.

## Run it

```bash
npm install
npm run dev
```

With no environment variables the app runs in preview mode: sample listings held in memory, and a demo sign-in with member, host and admin roles. Every sample business and person is invented.

## Connect Supabase

1. Create a project, then run `supabase/migrations/001_init.sql` and `002_google_compliance.sql`, in that order, in the SQL editor (or `supabase db push`).
2. Optional, development projects only: run `supabase/seed.sql` for the sample content. It creates sample auth users. Regenerate it with `npm run seed:sql`.
3. Copy `.env.example` to `.env.local` and fill in the URL and anon key.
4. In Authentication, enable Google and Email, and add `<your-origin>/auth/callback` to the redirect URLs.
5. Make yourself an admin in the SQL editor:

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

## Google Maps and Places

Create two keys in one Google Cloud project with billing on:

| Variable | API to enable | Used | Restrict to |
| --- | --- | --- | --- |
| `GOOGLE_PLACES_API_KEY` | Places API (New) | on the server | that API (and server IPs if you have fixed ones) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps JavaScript API | in the browser | that API and your site's referrers |

How the app treats Google content:

- Only the place ID is saved. Ratings, review counts, reviews, opening hours and photos are fetched when a page is viewed and are never written to the database.
- Responses stay in server memory for `GOOGLE_CACHE_SECONDS` (default 300). Google's policy page names the place ID, and coordinates for up to 30 days, as what may be cached, and does not mention this kind of short cache. Read the Service Specific Terms, and set it to `0` if you want none.
- Google content is shown with Google Maps attribution and review author credit, and only when the map is Google's. Without the Maps key the app uses OpenStreetMap and shows no Google content.
- An imported spot has no coordinates of its own. Its pin uses Google's live location until you type your own in Admin.
- Each list, map or spot view asks Google about the linked spots on it (once per cache period), so watch your quota and billing.

## Import real spots

In Admin, under "Import real spots", choose an area, search, tick the places you have vetted, then give each a name, budget, vibes and a one line verdict. Type the names yourself: the terms don't allow saving the names Google returns. Imported spots go live at once. Add your own photo links under "Edit a spot" for card and share images.

## Before launch

- Import real spots, then use "Clear sample data" in Admin. It does not remove the sample sign-in accounts that `seed.sql` creates.
- Women-only linkups rely on a self-declared profile setting. It is not identity verification.
- Decide who reviews safety reports, and how quickly.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
