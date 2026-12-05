-- Private graduation-project RSVP data. Existing visitor and feedback records are
-- intentionally preserved; public feedback RPCs are disabled below.
create extension if not exists pgcrypto;

create table if not exists public.event_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.guest_registrations (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(btrim(guest_name)) between 1 and 100),
  attendance_status text not null check (attendance_status in ('attending', 'not_attending')),
  food_allergies text[] not null default '{}',
  other_allergies text,
  comments text,
  language text not null check (language in ('ja', 'en')),
  submission_token uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guest_registrations_comments_length check (comments is null or char_length(comments) <= 500),
  constraint guest_registrations_other_length check (other_allergies is null or char_length(other_allergies) between 1 and 500),
  constraint guest_registrations_known_allergies check (
    food_allergies <@ array['none', 'peanuts', 'treeNuts', 'milk', 'eggs', 'wheat', 'shrimp', 'crab', 'buckwheat', 'soybeans', 'fish', 'other']::text[]
  ),
  constraint guest_registrations_attendance_allergies check (
    (attendance_status = 'not_attending' and cardinality(food_allergies) = 0 and other_allergies is null)
    or
    (attendance_status = 'attending' and cardinality(food_allergies) > 0
      and (not ('none' = any(food_allergies)) or cardinality(food_allergies) = 1)
      and (not ('other' = any(food_allergies)) or other_allergies is not null))
  )
);

create table if not exists public.registration_rate_limits (
  identifier text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 1 check (attempts >= 0)
);

create or replace function public.set_registration_updated_at()
returns trigger language plpgsql security invoker set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists guest_registrations_set_updated_at on public.guest_registrations;
create trigger guest_registrations_set_updated_at
before update on public.guest_registrations
for each row execute function public.set_registration_updated_at();

-- This function deliberately has no user-supplied UUID parameter, so it cannot be
-- used to probe another account's administrator membership.
create or replace function public.is_event_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.event_admins where user_id = auth.uid()) $$;

-- The Edge Function uses this atomically under the service role. It limits a hashed
-- network/browser fingerprint to three attempts per ten-minute window.
create or replace function public.consume_registration_rate_limit(p_identifier text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare current_limit public.registration_rate_limits%rowtype;
begin
  select * into current_limit from public.registration_rate_limits where registration_rate_limits.identifier = p_identifier for update;
  if not found then
    insert into public.registration_rate_limits(identifier, window_started_at, attempts) values (p_identifier, now(), 1);
    return true;
  end if;
  if current_limit.window_started_at < now() - interval '10 minutes' then
    update public.registration_rate_limits set window_started_at = now(), attempts = 1 where registration_rate_limits.identifier = p_identifier;
    return true;
  end if;
  if current_limit.attempts >= 3 then return false; end if;
  update public.registration_rate_limits set attempts = attempts + 1 where registration_rate_limits.identifier = p_identifier;
  return true;
end;
$$;

alter table public.event_admins enable row level security;
alter table public.guest_registrations enable row level security;
alter table public.registration_rate_limits enable row level security;

revoke all on public.event_admins from anon, authenticated;
revoke all on public.guest_registrations from anon;
revoke all on public.registration_rate_limits from anon, authenticated;
grant select, update, delete on public.guest_registrations to authenticated;

drop policy if exists "Event administrators manage registrations" on public.guest_registrations;
create policy "Event administrators manage registrations" on public.guest_registrations
  for all to authenticated
  using (public.is_event_admin())
  with check (public.is_event_admin());

revoke execute on function public.is_event_admin() from public;
grant execute on function public.is_event_admin() to authenticated;
revoke execute on function public.consume_registration_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_registration_rate_limit(text) to service_role;

create index if not exists guest_registrations_created_at_idx on public.guest_registrations(created_at desc);
create index if not exists guest_registrations_attendance_idx on public.guest_registrations(attendance_status);
create index if not exists guest_registrations_allergies_gin_idx on public.guest_registrations using gin(food_allergies);

-- Replace public comments with private RSVP. The old table and its records remain;
-- these revoked RPC grants merely prevent continuing public publication.
revoke execute on function public.list_public_feedback() from anon, authenticated;
revoke execute on function public.submit_public_feedback(uuid, text, text) from anon, authenticated;

comment on table public.guest_registrations is 'Private event RSVP records. Delete or anonymize after the event according to the organizer retention policy.';
