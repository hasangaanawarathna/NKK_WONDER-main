# NKK Wonder Hotel Guest Guide

React, TypeScript, and Vite website containing the supplied hotel branding, Student Event information, interactive floor guide, anonymous online visitor count, and public guest feedback.

## Production hosting

- **Hosting provider:** Cloudflare Pages
- **Cloudflare Pages project:** `nkk-wonder`
- **Production URL:** https://nkk-wonder.pages.dev/
- **GitHub repository:** https://github.com/hasangaanawarathna/NKK_WONDER-main
- **Framework:** Vite
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Base path:** `/`

The repository does not contain enough information to prove whether the existing Cloudflare Pages project uses Git integration or Direct Upload. Check **Workers & Pages → nkk-wonder → Settings → Builds & deployments** in the Cloudflare dashboard before deploying. Continue using the method already configured there; do not disconnect an existing Git integration.

### Deploying future updates

First verify the production build locally:

```bash
npm install
npm run build
npm run preview
```

Then use the deployment method shown in the existing Cloudflare Pages project:

- **Git integration:** commit and push the update to the branch configured under Cloudflare **Builds & deployments**. Cloudflare will build with `npm run build` and publish `dist` automatically.
- **Direct Upload:** after `npm run build`, upload the generated `dist` directory through the existing Cloudflare Pages project or use Cloudflare Wrangler with the existing project name:

  ```bash
  npx wrangler pages deploy dist --project-name nkk-wonder
  ```

Do not run both methods for the same update. Confirm the existing project’s deployment method and production branch in Cloudflare first.

## Local development

```bash
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173/`.

## Cloudflare environment variables

The shared visitor count and feedback require these variables in the Cloudflare Pages production environment:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Configure them under **Workers & Pages → nkk-wonder → Settings → Variables and Secrets** for Production and, if needed, Preview deployments. The repository cannot confirm dashboard-only values. Never put a Supabase `service_role` key in Cloudflare’s frontend build variables or in this repository.

For local development, copy `.env.example` to `.env.local` and provide the same public values. Environment files containing real values are ignored by Git.

## Supabase backend

The website uses Supabase without guest accounts or login.

1. Run every SQL file in `supabase/migrations/` in filename order in the existing Supabase project’s SQL Editor.
2. Configure the public project URL and anon/publishable key as described above.
3. Restart Vite after changing local environment variables, or trigger a new Cloudflare build after changing production variables.

Backend behavior:

- Each browser tab has a random anonymous ID stored only in `sessionStorage`.
- Visible tabs send a heartbeat every 30 seconds.
- Visitors without a heartbeat for 90 seconds are excluded from the online count.
- Feedback is shared through Supabase and loaded through restricted RPC functions.
- The database enforces a 2–500 character comment limit, 50-character name limit, `Guest` fallback name, and a 30-second per-visitor cooldown.
- Direct anonymous table access is revoked.
- The client loads at most the 100 newest comments and renders comment content as text, not raw HTML.

## Contact details

Edit `src/config.ts` and set the real `contact.phone` and `contact.email` values. Configured values become clickable `tel:` and `mailto:` links. Empty values remain clearly marked as unavailable; the site does not invent contact information.

## Hotel information

- The only event is the supplied Student Event on 15 February 2027.
- Its location is shown as “Please confirm with reception.”
- Interactive SVG floor plans support room selection, highlighting, zoom, reset, and panning.
- The floor layouts follow the supplied reference image and are presented as wayfinding diagrams rather than measured architectural drawings.
