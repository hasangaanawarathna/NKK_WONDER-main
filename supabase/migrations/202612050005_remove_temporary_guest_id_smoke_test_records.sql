-- Cleanup for the two temporary production smoke-test RSVP records created
-- immediately after 202612050004. This deliberately does not reset or alter
-- public.guest_registration_code_seq, so the issued Guest IDs remain retired.
delete from public.guest_registrations
where (guest_code, guest_name) in (
  ('NKK-2027-0003', 'Temporary Guest ID Test Alpha'),
  ('NKK-2027-0004', 'Temporary Guest ID Test Bravo')
);
