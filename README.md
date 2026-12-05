# NKK Wonder Hotel — Graduation Project Guest Experience

Mobile-first React/Vite guest guide for the Hotel Management Course Graduation Project. It preserves the supplied branding and SVG floor plans while providing private RSVP registration, bilingual Japanese/English content, QR access, directions, and a protected administrator workspace.

## Included experience

- Japanese-first language switcher saved in localStorage, with English support.
- Event information, a JST-safe countdown, and a calendar invitation for Monday, 15 February 2027 at 12:45 PM JST.
- Scannable invitation QR code using the permanent production URL, with PNG/SVG download, native sharing, and copy-link actions.
- Private RSVP form with an explicit attendance choice, three touch-friendly allergy cards, conditional Other-allergy detail, idempotent submissions, and no public guest list.
- A compact Google Maps venue action using the confirmed school-building query, without invented route information or coordinates.
- Interactive floor plans with floor tabs, room highlighting, zoom, fullscreen, touch panning, direct links, and an always-visible, enlargable source floor-plan image.
- Administrator login at /admin with the fixed username admin, server-side username-to-email mapping, persistent Supabase Auth sessions, device-local logout, review workflows, notifications, and responsive guest management.
- Sanitized CSV and Excel-compatible XLS exports, a kitchen allergy report, and print styles.

## Local development

~~~bash
npm install
copy .env.example .env.local
npm run dev
~~~

Set only browser-safe values in .env.local:

~~~env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
~~~

Never place the service-role key, the administrator email mapping, or an administrator password in a VITE variable, browser source, Cloudflare Pages build variable, or Git repository.

## Supabase setup

1. Apply migrations in supabase/migrations in filename order:

   - 202612050001_private_guest_registrations.sql
   - 202612050002_admin_dashboard_workflow.sql
   - 202612050003_grant_edge_function_registration_access.sql
   - 202612050004_guest_codes_and_registration_statistics.sql
   - 202612050005_remove_temporary_guest_id_smoke_test_records.sql
   - 202612050006_remove_temporary_guest_id_retry_test.sql
   - 202612050007_simplify_food_allergy_responses.sql
   - 202612060001_admin_sessions_and_temporary_cleanup.sql

   The fourth migration is non-destructive. It backfills permanent `NKK-2027-####` Guest IDs, adds a uniqueness constraint and immutable-code trigger, exposes only a count-only public RPC, and creates administrator-only aggregate statistics. It does not grant anonymous `SELECT` access to private RSVP records.

   Migrations 005 and 006 are narrowly scoped historical cleanup migrations for the temporary production smoke-test records. They do not reset or otherwise alter the Guest ID sequence; on a fresh project they safely affect zero rows.

   Migration 007 is non-destructive: it preserves every historical allergy value, permits the new private free-text dietary-requirement response, and includes that response in protected administrator statistics.

   Migration 202612060001 changes administrator login limits to 20 failed attempts per hashed network/browser identifier in a fixed five-minute window. Successful logins clear that identifier's counter. It schedules hourly cleanup of stale visitor-presence and expired rate-limit rows only; it does not modify registrations, administrator records, Guest IDs, or Auth users. It enables the supported `pg_cron` extension if needed.

2. Set server-only Edge Function secrets and deploy the functions:

~~~bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
supabase secrets set ADMIN_LOGIN_EMAIL=administrator@example.com
supabase functions deploy submit-registration --no-verify-jwt
supabase functions deploy admin-login --no-verify-jwt
~~~

   submit-registration validates private RSVP input, limits attempts using a hashed network/browser key, and supports idempotent retries. It returns the database-generated Guest ID for a newly saved RSVP or a same-token retry. admin-login maps only the username admin to ADMIN_LOGIN_EMAIL on the server, counts failed password checks only, and returns a regular Supabase user session. The browser never receives the email mapping or password.

3. In Supabase Authentication, create the user whose email exactly matches ADMIN_LOGIN_EMAIL. Set a memorable password of at least 12 characters in Supabase Auth. Do not store that password in the project.

4. While connected as a database owner, grant the user access:

~~~sql
insert into public.event_admins (user_id)
select id from auth.users where email = 'administrator@example.com';
~~~

5. In Supabase Authentication → Sessions, configure the maximum session lifetime (Time-box user sessions) to 12 hours when the project's plan exposes that control. Keep Single session per user disabled so organizers can use separate devices. If the setting is unavailable, the 12-hour duration is not enforced; Supabase's normal persistent sessions and token refresh remain enabled.

6. Sign in at /admin with username admin and that Supabase Auth password. Existing valid sessions are restored on page refresh; the logout button ends the session on that device/browser only. The event_admins allow-list and Row Level Security enforce access to registrations, private comments, allergies, review state, and internal notes. Disable public administrator registration in Supabase Authentication.

## Venue configuration

src/config.ts intentionally uses the confirmed school-building name for the Google Maps query, rather than inventing a street address, coordinates, or walking time. Update `venue.verifiedAddress` only when a verified address is available.

## Privacy and retention

RSVP records include attendance, optional comments, and potentially sensitive allergy information. They are private by default. Kitchen exports include only the information needed for catering and must be handled privately.

Proposed process for organizer approval:

1. Confirm a retention date before the event; a reasonable starting proposal is 30 days after the event, unless school policy requires a different period.
2. Restrict exports to the named event organizers and delete locally downloaded kitchen or spreadsheet reports once their operational purpose has ended.
3. After the approved retention date, have a database owner delete or anonymize RSVP records according to the organizer's written decision. Temporary visitor-presence and rate-limit records are cleaned hourly by the scheduled database job. Do not reset the Guest ID sequence: identifiers must never be reused.
4. Record the completion date and the person who performed the cleanup without retaining guest details in that record.

## Recovery

Before any privileged production change, run `supabase db push --remote=<project-ref> --dry-run` and keep the migration history intact. This repository also contains an ignored, verified pre-Part-01 Git bundle checkpoint named `.part01-pre-change.bundle`. To inspect it, run `git bundle verify .part01-pre-change.bundle`; to recover its history into a separate directory, use `git clone .part01-pre-change.bundle nkk-wonder-recovery`. The bundle is a source-code recovery point only: it does not contain production RSVP data, Supabase secrets, or Cloudflare settings.

## Cloudflare Pages deployment

Use the existing Cloudflare Pages project and production domain: https://nkk-wonder.pages.dev.

1. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Workers & Pages → Settings → Variables and Secrets for Production (and Preview if needed).
2. Build locally:

~~~bash
npm run build
~~~

3. Push the configured branch, or upload dist only if the project already uses Direct Upload.

public/_redirects supplies the SPA fallback, so /admin and QR deep links work after refresh. Edge Functions and their secrets are deployed in Supabase, not Cloudflare Pages.

## Verification

~~~bash
npm ci
npm test
npm run build
git diff --check
~~~

The automated tests cover RSVP validation, mutually exclusive No Allergy behavior, and clearing allergies for non-attending guests. Production security and authentication verification must use read-only requests or organizer-approved test records; never place passwords, tokens, service-role keys, or test guest data in this repository.
