-- Google Maps Platform terms: of everything Google returns, only the place ID is kept.
-- Ratings, review counts, reviews, hours and photo references are fetched live instead.

alter table public.spots
  drop column if exists google_rating,
  drop column if exists google_review_count,
  drop column if exists google_reviews,
  drop column if exists google_photos,
  drop column if exists google_synced_at,
  -- True when we have no coordinates of our own: lat/lng then hold the area centre and
  -- the live Google location is used for the pin without being saved.
  add column if not exists coords_from_google boolean not null default false;

create or replace function public.protect_spot_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  new.status := 'pending';
  new.created_by := auth.uid();
  new.is_spot_of_day := false;
  new.spot_of_day_tagline := null;
  new.spot_of_day_date := null;
  new.editorial_verdict := null;
  new.google_place_id := null;
  new.coords_from_google := false;
  new.photos := '{}';
  new.is_sample := false;
  return new;
end $$;

-- Without this, row level security silently ignores an admin's delete.
drop policy if exists "admins delete linkups" on public.linkups;
create policy "admins delete linkups" on public.linkups for delete using (public.is_admin());

-- One listing per Google place.
create unique index if not exists spots_google_place_id_key on public.spots (google_place_id) where google_place_id is not null;
