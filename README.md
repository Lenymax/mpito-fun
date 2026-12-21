# Mpito Fun

A hangout games app with a Next.js web app, Cloudflare Durable Objects for
realtime rooms, and Supabase Auth/Postgres for profiles and leaderboards.

## Supabase and Cloudflare setup

### 1. Apply the database SQL

Ensure the base tables in your Supabase project include `profiles`,
`game_matches`, `match_participants`, `coin_transactions`, and `unlocked_items`.
Then run
[`supabase/migrations/202612170001_record_game_match.sql`](./supabase/migrations/202612170001_record_game_match.sql)
and [`supabase/migrations/202612180001_add_luna_and_spicy_game_types.sql`](./supabase/migrations/202612180001_add_luna_and_spicy_game_types.sql)
in the Supabase SQL Editor, followed by
[`supabase/migrations/202612210001_sync_game_match_types.sql`](./supabase/migrations/202612210001_sync_game_match_types.sql).
Then run
[`supabase/migrations/202612210002_add_profile_leaderboard_security.sql`](./supabase/migrations/202612210002_add_profile_leaderboard_security.sql).
Then run
[`supabase/migrations/202612210003_add_store_purchases.sql`](./supabase/migrations/202612210003_add_store_purchases.sql).
Run any migrations not yet applied in that order after the base tables exist.
They add the service-only match and coin RPCs, create profiles for new and
existing Auth users, expose read-only leaderboard views, and enable
deny-by-default RLS on the underlying tables. The game-type migration allows
every shipped game in saved matches; without it, Luna Basic, Spicy Truth or
Dare, and Charades matches cannot be saved. Daily account spins verify the
Supabase access token, award a server-selected reward, and enforce a 24-hour
per-user cooldown in a Durable Object; guest spins are limited in the browser.
The store migration adds authenticated, atomic coin purchases and a private
owned-item list for the web store.

Luna Basic and the age-confirmed Spicy 18+ prompt set are available in preview.
Payment checkout and server-side paid-entitlement enforcement are not
configured, and age confirmation is self-declared; do not treat the Spicy
preview as a paid or verified-age feature until billing and trusted entitlement
and age validation are implemented.

### 2. Configure Supabase Auth (optional)

The **Pass & Play** mode at `/play/setup` runs on one device and does not require
Supabase Auth or player accounts. The home screen's **Sign in** control uses
email magic links for both account creation and sign-in. Enable the **Email**
provider in Supabase Authentication, configure the project's Site URL, and
add the production app URL and local development URL to the allowed redirect
URLs. The app returns users to the home page after they follow the link.

Guest play remains available. Online rooms also fall back to guest identities
if Anonymous Sign-Ins are disabled; guest matches are not added to the
account-based leaderboard. Enable **Anonymous Sign-Ins** under Authentication
providers to use Supabase-backed guest identities. Users should sign in before
joining an online room for eligible match results to be associated with their
account.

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
`NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Settings → Secrets and variables →
Actions → Secrets**. The workflow also accepts the existing
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` secret or variable as a migration
fallback. The web build receives the URL and browser-safe key; never add a
service-role key to the web build. The realtime URL is discovered from the
Cloudflare Worker deployment; set an optional `NEXT_PUBLIC_REALTIME_URL` Actions
secret only if you need to override that generated URL.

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

For match saving, at least one room player must have a valid Supabase session.
If the room reports that no signed-in players are available, sign in before
joining or enable Anonymous Sign-Ins. If Supabase rejects the match, confirm
the match/game-type migrations above are applied and that the Worker has
`SUPABASE_SERVICE_ROLE_KEY` configured.

The current game clients initiate score actions, so this is suitable for a
casual MVP, not prizes or cheat-resistant competitive rankings. Enforce game
scoring rules in the Worker before relying on scores for anything valuable.
