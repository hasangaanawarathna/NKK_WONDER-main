-- Guest-facing reference codes and aggregate statistics. This migration keeps
-- RSVP records private: public clients receive only the total registration count.

create sequence if not exists public.guest_registration_code_seq
  as bigint
  start with 1
  increment by 1
  no minvalue
  no maxvalue
  cache 1;

alter table public.guest_registrations
  add column if not exists guest_code text;

-- Backfill in registration order. nextval() is deliberately never reset, so a
-- code is never reused even if an RSVP is later deleted.
do $$
declare registration_row record;
begin
  for registration_row in
    select id
    from public.guest_registrations
    where guest_code is null
    order by created_at asc, id asc
  loop
    update public.guest_registrations
      set guest_code = 'NKK-2027-' || lpad(nextval('public.guest_registration_code_seq')::text, 4, '0')
      where id = registration_row.id;
  end loop;
end;
$$;

alter table public.guest_registrations
  alter column guest_code set not null;

alter table public.guest_registrations
  drop constraint if exists guest_registrations_guest_code_key;
alter table public.guest_registrations
  add constraint guest_registrations_guest_code_key unique (guest_code);

create index if not exists guest_registrations_guest_code_idx
  on public.guest_registrations(guest_code);

-- A Guest ID is a permanent registration reference, not editable guest data.
create or replace function public.prevent_guest_code_change()
returns trigger language plpgsql security invoker set search_path = public
as $$
begin
  if new.guest_code is distinct from old.guest_code then
    raise exception 'Guest ID cannot be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists guest_registrations_prevent_guest_code_change on public.guest_registrations;
create trigger guest_registrations_prevent_guest_code_change
before update of guest_code on public.guest_registrations
for each row execute function public.prevent_guest_code_change();

-- The Edge Function calls this procedure with the service role only. An advisory
-- transaction lock makes same-token retries return the original record and code
-- without a race. Sequence values are allocated only on the new insert path.
create or replace function public.create_guest_registration(
  p_guest_name text,
  p_attendance_status text,
  p_food_allergies text[],
  p_other_allergies text,
  p_comments text,
  p_language text,
  p_submission_token uuid
)
returns table(id uuid, guest_code text, duplicate boolean)
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  generated_code text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_submission_token::text, 0));

  return query
    select registration.id, registration.guest_code, true
    from public.guest_registrations registration
    where registration.submission_token = p_submission_token;
  if found then return; end if;

  generated_code := 'NKK-2027-' || lpad(nextval('public.guest_registration_code_seq')::text, 4, '0');
  return query
    insert into public.guest_registrations (
      guest_name, attendance_status, food_allergies, other_allergies,
      comments, language, submission_token, guest_code
    )
    values (
      p_guest_name, p_attendance_status, p_food_allergies, p_other_allergies,
      p_comments, p_language, p_submission_token, generated_code
    )
    returning guest_registrations.id, guest_registrations.guest_code, false;
end;
$$;

-- This is the only public RSVP aggregate. It intentionally returns no guest
-- attributes and does not require SELECT access to guest_registrations.
create or replace function public.public_registration_count()
returns integer language sql stable security definer set search_path = public
as $$
  select count(*)::integer from public.guest_registrations;
$$;

-- Dashboard totals are calculated in the database over every RSVP, rather than
-- over a paginated browser result. The current authenticated user must be in the
-- event_admins allow-list.
create or replace function public.admin_registration_statistics()
returns table(
  total_registered integer,
  total_attending integer,
  total_not_attending integer,
  guests_with_allergies integer,
  guests_with_comments integer
)
language plpgsql stable security definer set search_path = public, pg_temp
as $$
begin
  if not public.is_event_admin() then
    raise exception 'Administrator access is required.' using errcode = '42501';
  end if;

  return query
    select
      count(*)::integer,
      count(*) filter (where attendance_status = 'attending')::integer,
      count(*) filter (where attendance_status = 'not_attending')::integer,
      count(*) filter (
        where attendance_status = 'attending'
          and coalesce(array_length(array_remove(food_allergies, 'none'), 1), 0) > 0
      )::integer,
      count(*) filter (where comments is not null and btrim(comments) <> '')::integer
    from public.guest_registrations;
end;
$$;

revoke all on sequence public.guest_registration_code_seq from public, anon, authenticated;
revoke execute on function public.create_guest_registration(text, text, text[], text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.public_registration_count() from public;
revoke execute on function public.admin_registration_statistics() from public, anon;
grant execute on function public.create_guest_registration(text, text, text[], text, text, text, uuid) to service_role;
grant execute on function public.public_registration_count() to anon, authenticated;
grant execute on function public.admin_registration_statistics() to authenticated;

-- Realtime is optional in the browser (it falls back to polling), but publishing
-- the protected table lets administrator sessions refresh promptly under RLS.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'guest_registrations'
    ) then
    alter publication supabase_realtime add table public.guest_registrations;
  end if;
end;
$$;

comment on column public.guest_registrations.guest_code is
  'Permanent guest-facing RSVP reference. It is not an authentication credential.';
