-- Count only failed administrator password checks. The fixed window begins with
-- the first failure and is never extended by later or blocked requests.
create or replace function public.check_admin_login_rate_limit(p_identifier text)
returns boolean
language sql
security definer
set search_path = pg_catalog, public
as $$
  select not exists (
    select 1
    from public.admin_login_rate_limits
    where identifier = p_identifier
      and window_started_at > statement_timestamp() - interval '5 minutes'
      and attempts >= 20
  );
$$;

create or replace function public.record_admin_login_failure(p_identifier text)
returns void
language sql
security definer
set search_path = pg_catalog, public
as $$
  insert into public.admin_login_rate_limits(identifier, window_started_at, attempts)
  values (p_identifier, statement_timestamp(), 1)
  on conflict (identifier) do update
  set window_started_at = case
        when public.admin_login_rate_limits.window_started_at <= statement_timestamp() - interval '5 minutes'
          then statement_timestamp()
        else public.admin_login_rate_limits.window_started_at
      end,
      attempts = case
        when public.admin_login_rate_limits.window_started_at <= statement_timestamp() - interval '5 minutes'
          then 1
        else least(public.admin_login_rate_limits.attempts + 1, 21)
      end;
$$;

create or replace function public.reset_admin_login_rate_limit(p_identifier text)
returns void
language sql
security definer
set search_path = pg_catalog, public
as $$
  delete from public.admin_login_rate_limits where identifier = p_identifier;
$$;

revoke all on function public.check_admin_login_rate_limit(text) from public, anon, authenticated;
revoke all on function public.record_admin_login_failure(text) from public, anon, authenticated;
revoke all on function public.reset_admin_login_rate_limit(text) from public, anon, authenticated;
grant execute on function public.check_admin_login_rate_limit(text) to service_role;
grant execute on function public.record_admin_login_failure(text) to service_role;
grant execute on function public.reset_admin_login_rate_limit(text) to service_role;

create index if not exists admin_login_rate_limits_window_started_at_idx
  on public.admin_login_rate_limits(window_started_at);
create index if not exists registration_rate_limits_window_started_at_idx
  on public.registration_rate_limits(window_started_at);

create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.cleanup_temporary_records()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  delete from public.visitor_presence
  where last_seen < statement_timestamp() - interval '24 hours';

  delete from public.admin_login_rate_limits
  where window_started_at < statement_timestamp() - interval '1 hour'
    and window_started_at + interval '5 minutes' < statement_timestamp();

  delete from public.registration_rate_limits
  where window_started_at < statement_timestamp() - interval '24 hours'
    and window_started_at + interval '10 minutes' < statement_timestamp();
end;
$$;

revoke all on function public.cleanup_temporary_records() from public, anon, authenticated, service_role;
grant execute on function public.cleanup_temporary_records() to postgres;

do $$
declare
  existing_job record;
begin
  for existing_job in
    select jobid from cron.job where jobname = 'nkk-temporary-record-cleanup'
  loop
    perform cron.unschedule(existing_job.jobid);
  end loop;

  perform cron.schedule(
    'nkk-temporary-record-cleanup',
    '0 * * * *',
    'select public.cleanup_temporary_records()'
  );
end;
$$;
