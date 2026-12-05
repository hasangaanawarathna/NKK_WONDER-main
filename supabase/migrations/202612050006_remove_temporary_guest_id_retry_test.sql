-- Cleanup for the single temporary idempotency smoke-test RSVP. The sequence
-- is intentionally left untouched so NKK-2027-0005 is never issued again.
delete from public.guest_registrations
where guest_code = 'NKK-2027-0005'
  and guest_name = 'Temporary Guest ID Retry Test';
