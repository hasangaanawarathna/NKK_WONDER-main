# NKK Wonder Hotel — Graduation Project Guest Experience

Mobile-first React/Vite guest guide for the Hotel Management Course Graduation Project. It keeps the supplied branding and SVG floor plans while adding private RSVP registration, bilingual Japanese/English content, permanent QR access, directions, and a protected administrator route.

## What is included

- Japanese-first language switcher (stored in `localStorage`) with English translations and a dynamic document language.
- Event information for Monday, 15 February 2027, 12:45 PM JST, a JST-safe countdown, and downloadable calendar invite.
- Scannable SVG/canvas QR invitation, PNG and SVG downloads, native share fallback, LINE, WhatsApp, email, print view, full-screen view, and permanent deep links for RSVP, location, and each floor.
- Private RSVP form with explicit attendance choice, mutually exclusive allergy selections, `Other` detail, character limits, retry-safe idempotency token, and no public response list.
- Google Maps search/directions links without invented coordinates or automatic location requests.
- Preserved interactive SVG floor plans with searchable rooms/facilities, deep links, zoom/reset, touch panning, selected-room focus/highlighting, full-screen map, legend, QR links, and original image viewer.
- Anonymous heartbeat visitor indicator retained without linking visitor IDs to RSVP details.
- `/admin` dashboard with Supabase Auth sign-in, server-enforced authorization, live counts, search/filter/sort/pagination, edits/deletes, sanitized CSV and Excel-compatible `.xls` exports, kitchen allergy export, and print view.

## Local development

```bash
npm install
copy .env.example .env.local
npm run dev
```

Set only the browser-safe Supabase values in `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Never place `SUPABASE_SERVICE_ROLE_KEY` in a `VITE_` variable, Cloudflare Pages build variable, browser source file, or Git repository.

## Supabase setup

1. Apply every migration in `supabase/migrations/` in filename order using the Supabase CLI or SQL Editor. The new private RSVP migration is `202612050001_private_guest_registrations.sql`.
2. Set the service-role secret for the Edge Function. This is server-only:

   ```bash
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
   supabase functions deploy submit-registration --no-verify-jwt
   ```

   The function has its own server-side input validation, a hashed network/browser rate-limit key, and idempotency protection. It is intentionally public because guests do not sign in.
3. In Supabase Authentication, create each administrator account. Then, while connected as a database owner, grant access explicitly:

   ```sql
   insert into public.event_admins (user_id)
   select id from auth.users where email = 'administrator@example.com';
   ```

4. Sign in at `/admin`. Only users represented in `public.event_admins` can read, edit, delete, or export registrations. This restriction is implemented by RLS, not only by the React UI.

The migration preserves the legacy `public_feedback` table and existing records, but revokes the public read/submit RPCs because the new project does not publish guest names, messages, attendance, or allergy data.

## Venue configuration

`src/config.ts` intentionally uses a named Google Maps query for `日本国際工科専門学校 8号館`; no street address, latitude/longitude, or travel time is invented. Before printing/distributing invitations, set `venue.verifiedAddress` to the confirmed address. That value will be displayed and copied by the venue card.

## Privacy and retention

RSVP records contain attendance, optional comments, and potentially sensitive allergy information. They are private by default. Establish a post-event retention date with the event organizer and then delete or anonymize the records through the administrator workflow/database owner. Kitchen exports contain only name and allergy data needed for catering.

## Cloudflare Pages deployment

Use the existing Cloudflare Pages project and production domain (`https://nkk-wonder.pages.dev`). Do not deploy from this repository until Supabase configuration and the verified venue address are ready.

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Workers & Pages → Settings → Variables and Secrets** for Production (and Preview if needed).
2. Build locally:

   ```bash
   npm run build
   ```

3. Continue the existing project deployment method: push the configured Git branch, or upload `dist` only if the project already uses Direct Upload.

`public/_redirects` supplies the Cloudflare SPA fallback, so `/admin` and QR deep links continue to work after refresh.

## Verification commands

```bash
npm test
npm run build
```

The automated tests cover RSVP validation, allergy mutual exclusion, and clearing allergy data for a non-attending guest. Build verification covers TypeScript and production asset generation. Supabase submission, RLS, Edge Function deployment, administrator login, and Google Maps destination resolution require the real project configuration and were not run from this repository.
