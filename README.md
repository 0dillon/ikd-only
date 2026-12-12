# Outside IKD

Spots, weekend events and small group linkups in Ikorodu. A mobile-first web app built with Next.js, Supabase, Leaflet and OpenStreetMap.

## Run it

```bash
npm install
npm run dev
```

With no environment variables the app runs in preview mode: sample listings held in memory, and a demo sign-in with member, host and admin roles. Every sample business and person is invented.

## Connect Supabase

1. Create a project, then run `supabase/migrations/001_init.sql` in the SQL editor (or `supabase db push`).
2. Optional, development projects only: run `supabase/seed.sql` for the sample content. It creates sample auth users. Regenerate it with `npm run seed:sql`.
3. Copy `.env.example` to `.env.local` and fill in the URL and anon key.
4. In Authentication, enable Google and Email, and add `<your-origin>/auth/callback` to the redirect URLs.
5. Make yourself an admin in the SQL editor:

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

## Google Places

Set `GOOGLE_PLACES_API_KEY`, then use Admin to search, import and refresh places. A spot refreshes at most once every seven days.

Check Google's Maps Platform terms before launch. They limit how long Places content other than place IDs may be stored, require attribution, and restrict showing it alongside non-Google maps.

## Before launch

- Replace the sample listings and stand-in photographs with real, checked ones.
- Women-only linkups rely on a self-declared profile setting. It is not identity verification.
- Decide who reviews safety reports, and how quickly.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
