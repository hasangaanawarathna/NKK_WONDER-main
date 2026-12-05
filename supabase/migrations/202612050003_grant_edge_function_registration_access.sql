-- The public RSVP Edge Function uses the Supabase service role after it has
-- completed server-side validation and rate limiting. Grant only the data
-- access it needs; anonymous and authenticated browser roles remain denied.
grant select, insert on public.guest_registrations to service_role;
