-- Private workflow data for the administrator dashboard. This migration only
-- adds metadata to existing RSVP records; it does not remove or expose data.
alter table public.guest_registrations
  add column if not exists review_status text not null default 'new'
    check (review_status in ('new', 'under_review', 'completed')),
  add column if not exists internal_notes text,
  add column if not exists is_comment_read boolean not null default false,
  add column if not exists allergy_reviewed_at timestamptz;

alter table public.guest_registrations
  drop constraint if exists guest_registrations_internal_notes_length;
alter table public.guest_registrations
  add constraint guest_registrations_internal_notes_length
    check (internal_notes is null or char_length(internal_notes) <= 2000);

create index if not exists guest_registrations_review_status_idx
  on public.guest_registrations(review_status);
create index if not exists guest_registrations_unread_comments_idx
  on public.guest_registrations(created_at desc)
  where comments is not null and is_comment_read = false;

-- Login rate limits are separate from public RSVP limits and can be called only
-- by the server-side Edge Function with the service role.
create table if not exists public.admin_login_rate_limits (
  identifier text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 1 check (attempts >= 0)
);
alter table public.admin_login_rate_limits enable row level security;
revoke all on public.admin_login_rate_limits from anon, authenticated;

create or replace function public.consume_admin_login_rate_limit(p_identifier text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare current_limit public.admin_login_rate_limits%rowtype;
begin
  select * into current_limit from public.admin_login_rate_limits
    where identifier = p_identifier for update;
  if not found then
    insert into public.admin_login_rate_limits(identifier, window_started_at, attempts)
      values (p_identifier, now(), 1);
    return true;
  end if;
  if current_limit.window_started_at < now() - interval '15 minutes' then
    update public.admin_login_rate_limits
      set window_started_at = now(), attempts = 1 where identifier = p_identifier;
    return true;
  end if;
  if current_limit.attempts >= 5 then return false; end if;
  update public.admin_login_rate_limits
    set attempts = attempts + 1 where identifier = p_identifier;
  return true;
end;
$$;

revoke execute on function public.consume_admin_login_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_admin_login_rate_limit(text) to service_role;

comment on column public.guest_registrations.internal_notes is
  'Private administrator-only follow-up notes. Protected by the existing event administrator RLS policy.';
