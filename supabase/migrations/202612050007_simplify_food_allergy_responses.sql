-- Keep all historical allergy values intact while allowing new guests to provide
-- a private free-text dietary requirement without selecting a predefined allergy.
-- NOT VALID deliberately avoids rewriting or rejecting any existing RSVP record.
alter table public.guest_registrations
  drop constraint if exists guest_registrations_attendance_allergies;

alter table public.guest_registrations
  add constraint guest_registrations_attendance_allergies check (
    (attendance_status = 'not_attending' and cardinality(food_allergies) = 0 and other_allergies is null)
    or
    (attendance_status = 'attending'
      and (cardinality(food_allergies) > 0 or other_allergies is not null)
      and (
        not ('none' = any(food_allergies))
        or (cardinality(food_allergies) = 1 and other_allergies is null)
      ))
  ) not valid;

-- Include privately supplied requirements in the protected administrator totals.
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
          and (
            coalesce(array_length(array_remove(food_allergies, 'none'), 1), 0) > 0
            or (other_allergies is not null and btrim(other_allergies) <> '')
          )
      )::integer,
      count(*) filter (where comments is not null and btrim(comments) <> '')::integer
    from public.guest_registrations;
end;
$$;

comment on column public.guest_registrations.other_allergies is
  'Private free-text food allergies or dietary requirements. Protected by the existing event administrator RLS policy.';
