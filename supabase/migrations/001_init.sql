-- Outside IKD: schema, triggers, row level security.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  social_handle text check (social_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  bio text check (char_length(bio) <= 280),
  interests text[] not null default '{}',
  show_up_score int not null default 100 check (show_up_score between 0 and 100),
  linkups_hosted int not null default 0,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Kept out of profiles so nobody can list who has declared this.
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  identifies_as_woman boolean not null default false
);

create table public.spots (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null check (char_length(name) between 2 and 80),
  area text not null check (area in ('Ikorodu Garage','Igbogbo','Agric','Ebute','Sabo','Owutu','Majidun','Ijede','Elepe','Other IKD')),
  address text not null,
  lat double precision not null,
  lng double precision not null,
  price_tier smallint not null check (price_tier between 1 and 3),
  vibes text[] not null default '{}',
  editorial_verdict text,
  photos text[] not null default '{}',
  hours_text text,
  google_place_id text unique,
  google_rating numeric(2,1),
  google_review_count int not null default 0,
  google_reviews jsonb not null default '[]',
  google_photos jsonb not null default '[]',
  google_synced_at timestamptz,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_spot_of_day boolean not null default false,
  spot_of_day_tagline text,
  spot_of_day_date date,
  submitter_note text check (char_length(submitter_note) <= 500),
  is_sample boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.spot_vibe_checks (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  pos_works boolean,
  steady_power_ac boolean,
  date_safe boolean,
  has_parking boolean,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  unique (spot_id, user_id)
);

create table public.spot_interactions (
  spot_id uuid not null references public.spots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  saved boolean not null default false,
  want_to_go boolean not null default false,
  visited boolean not null default false,
  visited_at timestamptz,
  primary key (spot_id, user_id)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 1000),
  spot_id uuid references public.spots(id) on delete set null,
  custom_location text,
  area text not null check (area in ('Ikorodu Garage','Igbogbo','Agric','Ebute','Sabo','Owutu','Majidun','Ijede','Elepe','Other IKD')),
  starts_at timestamptz not null,
  ends_at timestamptz check (ends_at is null or ends_at > starts_at),
  price_text text not null default 'Free',
  flyer_url text check (flyer_url ~* '^https?://'),
  external_rsvp_url text check (external_rsvp_url ~* '^https?://'),
  host_name text not null,
  tags text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_sample boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.linkups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 1 and 600),
  spot_id uuid not null references public.spots(id) on delete cascade,
  starts_at timestamptz not null,
  max_people smallint not null check (max_people between 3 and 12),
  interests text[] not null default '{}' check (cardinality(interests) <= 3),
  women_only boolean not null default false,
  host_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open','full','completed','cancelled')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.linkup_members (
  linkup_id uuid not null references public.linkups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  intro_note text check (char_length(intro_note) <= 200),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  no_show boolean not null default false,
  feedback text check (feedback in ('positive','no_show','issue')),
  created_at timestamptz not null default now(),
  primary key (linkup_id, user_id)
);

create table public.linkup_messages (
  id uuid primary key default gen_random_uuid(),
  linkup_id uuid not null references public.linkups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('spot','event','linkup','user')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.spots (status);
create index on public.events (status, starts_at);
create index on public.linkups (starts_at);
create index on public.linkup_members (user_id);
create index on public.linkup_messages (linkup_id, created_at);

-- ---------------------------------------------------------------- helpers
-- security definer so that policies can read other rows without recursing.

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

create function public.is_woman(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select identifies_as_woman from profile_private where user_id = uid), false)
$$;

create function public.is_linkup_host(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from linkups where id = lid and host_id = auth.uid())
$$;

create function public.is_linkup_member(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_linkup_host(lid) or exists (
    select 1 from linkup_members where linkup_id = lid and user_id = auth.uid() and status = 'approved')
$$;

-- ---------------------------------------------------------------- triggers

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Never derive the public name from the email address.
  insert into profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), nullif(new.raw_user_meta_data->>'name', ''), 'New neighbour'), 60),
    new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Submissions from members always start pending and can't set curated fields.
-- auth.uid() is null for the service role and the SQL editor.
create function public.protect_spot_insert() returns trigger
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
  new.google_rating := null;
  new.google_review_count := 0;
  new.google_reviews := '[]';
  new.google_photos := '[]';
  new.google_synced_at := null;
  new.photos := '{}';
  new.is_sample := false;
  return new;
end $$;
create trigger protect_spot_insert before insert on public.spots
  for each row execute function public.protect_spot_insert();

create function public.protect_event_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  new.status := 'pending';
  new.created_by := auth.uid();
  new.is_sample := false;
  return new;
end $$;
create trigger protect_event_insert before insert on public.events
  for each row execute function public.protect_event_insert();

create function public.check_linkup_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  new.status := 'open';
  new.is_sample := false;
  if not exists (select 1 from spots where id = new.spot_id and status = 'approved') then
    raise exception 'Linkups can only be held at an approved public spot';
  end if;
  if new.starts_at <= now() then raise exception 'Pick a time in the future'; end if;
  if new.women_only and not public.is_woman(new.host_id) then
    raise exception 'Only women can host a women-only linkup';
  end if;
  return new;
end $$;
create trigger check_linkup_insert before insert on public.linkups
  for each row execute function public.check_linkup_insert();

create function public.add_host_as_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into linkup_members (linkup_id, user_id, status) values (new.id, new.host_id, 'approved');
  return new;
end $$;
create trigger add_host_as_member after insert on public.linkups
  for each row execute function public.add_host_as_member();

create function public.check_member_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare l linkups;
begin
  select * into l from linkups where id = new.linkup_id;
  if auth.uid() is null or new.user_id = l.host_id then return new; end if;
  new.status := 'pending';
  new.no_show := false;
  new.feedback := null;
  if l.status <> 'open' or l.starts_at <= now() then raise exception 'This linkup is not taking requests'; end if;
  if l.women_only and not public.is_woman(new.user_id) then raise exception 'This linkup is for women only'; end if;
  return new;
end $$;
create trigger check_member_insert before insert on public.linkup_members
  for each row execute function public.check_member_insert();

create function public.check_member_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare l linkups; taken int;
begin
  if auth.uid() is null then return new; end if;
  select * into l from linkups where id = new.linkup_id for update;
  if new.linkup_id <> old.linkup_id or new.user_id <> old.user_id or new.intro_note is distinct from old.intro_note then
    raise exception 'Not allowed';
  end if;
  if new.user_id = auth.uid() then
    -- your own row: feedback only
    if new.status <> old.status or new.no_show <> old.no_show then raise exception 'Not allowed'; end if;
    if old.feedback is not null or old.status <> 'approved' or now() < l.starts_at + interval '3 hours' then
      raise exception 'Feedback is not open';
    end if;
  elsif l.host_id = auth.uid() then
    if new.feedback is distinct from old.feedback then raise exception 'Not allowed'; end if;
    if old.no_show and not new.no_show then raise exception 'Not allowed'; end if;
    if new.no_show and (old.status <> 'approved' or now() < l.starts_at + interval '3 hours') then
      raise exception 'No-shows can be recorded after the hangout';
    end if;
    if new.status <> old.status then
      if new.status = 'pending' or old.status <> 'pending' then raise exception 'Not allowed'; end if;
      if new.status = 'approved' then
        select count(*) into taken from linkup_members where linkup_id = l.id and status = 'approved';
        if taken >= l.max_people then raise exception 'This linkup is full'; end if;
      end if;
    end if;
  elsif not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
create trigger check_member_update before update on public.linkup_members
  for each row execute function public.check_member_update();

create function public.after_member_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare lid uuid := coalesce(new.linkup_id, old.linkup_id); l linkups; taken int;
begin
  select * into l from linkups where id = lid;
  if not found then return null; end if;
  select count(*) into taken from linkup_members where linkup_id = lid and status = 'approved';
  if l.status in ('open','full') then
    update linkups set status = case when taken >= l.max_people then 'full' else 'open' end where id = lid;
  end if;
  if tg_op = 'UPDATE' then
    if new.no_show and not old.no_show then
      update profiles set show_up_score = greatest(0, show_up_score - 15) where id = new.user_id;
    end if;
    if new.feedback is not null and old.feedback is null then
      if new.feedback = 'positive' then
        update profiles set show_up_score = least(100, show_up_score + 1) where id = new.user_id;
      end if;
      if new.user_id = l.host_id and taken > 1 and new.feedback <> 'no_show' then
        update profiles set linkups_hosted = linkups_hosted + 1 where id = new.user_id;
      end if;
      if new.feedback = 'issue' then
        insert into reports (reporter_id, target_type, target_id, reason)
        values (new.user_id, 'linkup', lid, 'Flagged in post-hangout feedback');
      end if;
    end if;
  end if;
  return null;
end $$;
create trigger after_member_change after insert or update or delete on public.linkup_members
  for each row execute function public.after_member_change();

-- ---------------------------------------------------------------- public aggregates
-- Counts only. None of these reveal who.

create function public.spot_want_counts() returns table (id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select spot_id, count(*) from spot_interactions where want_to_go group by spot_id
$$;

create function public.event_going_counts() returns table (id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select event_id, count(*) from event_rsvps group by event_id
$$;

create function public.linkup_filled_counts() returns table (id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select linkup_id, count(*) from linkup_members where status = 'approved' group by linkup_id
$$;

-- Attendee ids, for signed-in people only. Women-only lists stay among women.
create function public.linkup_attendees(lid uuid) returns table (user_id uuid)
language sql stable security definer set search_path = public as $$
  select m.user_id from linkup_members m join linkups l on l.id = m.linkup_id
  where m.linkup_id = lid and m.status = 'approved' and auth.uid() is not null
    and (not l.women_only or public.is_woman(auth.uid()) or public.is_linkup_member(lid))
$$;

create function public.my_feedback(lid uuid) returns text
language sql stable security definer set search_path = public as $$
  select feedback from linkup_members where linkup_id = lid and user_id = auth.uid()
$$;

revoke execute on function public.linkup_attendees(uuid), public.my_feedback(uuid) from public, anon;
grant execute on function public.linkup_attendees(uuid), public.my_feedback(uuid) to authenticated, service_role;

-- Only triggers and definer functions may call this, or anyone could probe anyone.
revoke execute on function public.is_woman(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- column grants

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, avatar_url, social_handle, bio, interests) on public.profiles to authenticated;

revoke update on public.linkups from anon, authenticated;
grant update (status) on public.linkups to authenticated;

-- feedback is write-only for members, so hosts can't read who said what.
revoke select, insert, update on public.linkup_members from anon, authenticated;
grant select (linkup_id, user_id, intro_note, status, no_show, created_at) on public.linkup_members to authenticated;
grant insert (linkup_id, user_id, intro_note, status) on public.linkup_members to authenticated;
grant update (status, no_show, feedback) on public.linkup_members to authenticated;

-- ---------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.spots enable row level security;
alter table public.spot_vibe_checks enable row level security;
alter table public.spot_interactions enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.linkups enable row level security;
alter table public.linkup_members enable row level security;
alter table public.linkup_messages enable row level security;
alter table public.reports enable row level security;

create policy "profiles are public" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "own private row" on public.profile_private for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "approved spots are public" on public.spots for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());
create policy "members suggest spots" on public.spots for insert to authenticated with check (created_by = auth.uid());
create policy "admins edit spots" on public.spots for update using (public.is_admin()) with check (public.is_admin());
create policy "admins delete spots" on public.spots for delete using (public.is_admin());

create policy "vibe checks are public" on public.spot_vibe_checks for select using (true);
create policy "add own vibe check" on public.spot_vibe_checks for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.spots s where s.id = spot_id and s.status = 'approved'));
create policy "edit own vibe check" on public.spot_vibe_checks for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own vibe check" on public.spot_vibe_checks for delete using (user_id = auth.uid() or public.is_admin());

create policy "own interactions" on public.spot_interactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "approved events are public" on public.events for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());
create policy "members submit events" on public.events for insert to authenticated with check (created_by = auth.uid());
create policy "admins edit events" on public.events for update using (public.is_admin()) with check (public.is_admin());
create policy "admins delete events" on public.events for delete using (public.is_admin());

create policy "own rsvps" on public.event_rsvps for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "linkups are public" on public.linkups for select using (true);
create policy "members host linkups" on public.linkups for insert to authenticated with check (host_id = auth.uid());
create policy "host or admin closes linkups" on public.linkups for update
  using (host_id = auth.uid() or public.is_admin())
  with check (public.is_admin() or status in ('cancelled','completed'));

create policy "see own row, host queue, fellow members" on public.linkup_members for select using (
  user_id = auth.uid() or public.is_linkup_host(linkup_id) or public.is_admin()
  or (status = 'approved' and public.is_linkup_member(linkup_id)));
create policy "request to join" on public.linkup_members for insert to authenticated with check (user_id = auth.uid());
create policy "host decides, member gives feedback" on public.linkup_members for update
  using (user_id = auth.uid() or public.is_linkup_host(linkup_id))
  with check (user_id = auth.uid() or public.is_linkup_host(linkup_id));
create policy "leave a linkup" on public.linkup_members for delete
  -- A declined row stays, so the same person can't keep asking.
  using (user_id = auth.uid() and status <> 'declined' and not public.is_linkup_host(linkup_id));

-- Group chat: host and approved members only. There are no direct messages.
create policy "members read chat" on public.linkup_messages for select using (public.is_linkup_member(linkup_id));
create policy "members post chat" on public.linkup_messages for insert to authenticated with check (
  user_id = auth.uid() and public.is_linkup_member(linkup_id)
  and exists (select 1 from public.linkups l where l.id = linkup_id
              and l.status <> 'cancelled' and now() <= l.starts_at + interval '48 hours'));

create policy "members file reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "admins read reports" on public.reports for select using (public.is_admin());
create policy "admins resolve reports" on public.reports for update using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- realtime and storage

alter publication supabase_realtime add table public.linkup_messages;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "media is public" on storage.objects for select using (bucket_id = 'media');
create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
