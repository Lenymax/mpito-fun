# Mpito Fun

A hangout games app with a Next.js web app, Cloudflare Durable Objects for
realtime rooms, and Supabase Auth/Postgres for profiles and leaderboards.

## Supabase and Cloudflare setup

### 1. Apply the database SQL

Run the Supabase schema that creates `profiles`, `game_matches`,
`match_participants`, the leaderboard views, and the signup trigger. Then run
[`supabase/migrations/202612170001_record_game_match.sql`](./supabase/migrations/202612170001_record_game_match.sql)
and [`supabase/migrations/202612180001_add_luna_and_spicy_game_types.sql`](./supabase/migrations/202612180001_add_luna_and_spicy_game_types.sql)
in the Supabase SQL Editor. These migrations add and update the service-only
RPC used by the Worker to save a completed match and update profile totals.
Daily account spins also require the existing service-only
`adjust_coins(p_user_id uuid, p_amount integer)` RPC. The Worker verifies the
Supabase access token, awards a server-selected reward, and enforces a 24-hour
per-user cooldown in a Durable Object; guest spins are limited in the browser.

Luna Basic and the age-confirmed Spicy 18+ prompt set are available in preview.
Payment checkout and server-side paid-entitlement enforcement are not
configured, and age confirmation is self-declared; do not treat the Spicy
preview as a paid or verified-age feature until billing and trusted entitlement
and age validation are implemented.

### 2. Configure Supabase Auth (optional)

The **Pass-and-Play** mode at `/party` runs on one device and does not require
Supabase Auth or player accounts. Online rooms also fall back to guest
identities if Anonymous Sign-Ins are disabled; those guest matches are not
added to the account-based leaderboard. To include online players in
leaderboards without adding a sign-in screen, enable **Anonymous Sign-Ins**
under Authentication providers.

### 3. Configure the web app

Create `apps/web/.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_REALTIME_URL=https://YOUR_WORKER.YOUR_SUBDOMAIN.workers.dev
```

Use the project's **publishable** key (`sb_publishable_...`) here. It is
intended for browser use and is protected by your database grants and RLS.
`NEXT_PUBLIC_SUPABASE_ANON_KEY` remains supported for projects still using the
legacy anon key. `.env.local` is for local development; add the same three
variables to your web hosting provider's environment settings before deploying
the web app.

For GitHub Actions deployments, add `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables
→ Actions**, as repository Variables or Secrets. The workflow accepts either
storage type and checks these exact names before building the web app.

### 4. Configure the Cloudflare Worker

Log Wrangler in if needed, then from `apps/realtime`, set Worker secrets
interactively:

```bash
npx wrangler login
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

Use the same project URL, then use a Supabase **secret** key (`sb_secret_...`)
or the legacy `service_role` key. Never use a `sb_publishable_...` key for
`SUPABASE_SERVICE_ROLE_KEY`.

These are encrypted Worker secrets; do not put their values in `wrangler.toml`,
Wrangler `vars`, `.env` files committed to Git, or browser code. For local
Worker development, create `apps/realtime/.dev.vars` with the same two names.
That file is gitignored.

### 5. Deploy and test

From the repository root:

```bash
npm run deploy:realtime
npm --workspace=apps/realtime run typecheck
npm --workspace=apps/web run build
```

After deployment, visit `https://YOUR_WORKER.YOUR_SUBDOMAIN.workers.dev/health`
and expect `mpito-realtime ok`. Then create a room, play a round, and use
**FINISH & SAVE MATCH** as the room host. Authenticated (including anonymous
Auth) players are added to `match_participants`; their scores and wins update
their leaderboard profile. Guest-only sessions without Supabase configuration
can still play, but are not added to the Supabase leaderboard.

The current game clients initiate score actions, so this is suitable for a
casual MVP, not prizes or cheat-resistant competitive rankings. Enforce game
scoring rules in the Worker before relying on scores for anything valuable.
