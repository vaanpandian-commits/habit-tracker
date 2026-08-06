# 🔥 Habit Tracker

A small multi-user habit tracker. Sign up, add the handful of things you want to
do every day, tap them off, and watch the streaks build.

Every account is completely private — habits and completion history are scoped
per-user by Postgres **Row Level Security**, so the isolation holds at the
database level rather than depending on the UI remembering to filter.

## What it does

- **Email + password accounts** via Supabase Auth, with an auth guard on every
  page that reads your data.
- **Habits** with a name, an emoji, and a colour. Create, edit, delete.
- **One-tap check-off** for today, un-checkable if you mis-tap.
- **Streaks** — current and longest — always *derived* from the completion log,
  never stored as a counter. Edit a past day and the numbers stay honest.
- **Heatmaps** in the GitHub-contributions style: a per-habit grid on the detail
  page, plus a whole-account one on the dashboard shaded by how much of that
  day you completed.
- **Weekly stats** — active habits, this week's completion rate, best current
  streak.
- **Optional reminders** that fire a browser notification while the tab is open.
  See the honest limitation below.

### About those reminders

They only fire **while the app is open in a browser tab**. There is no service
worker, no Web Push, no VAPID keys and no push backend — those were deliberately
out of scope, and the app says so in the UI rather than letting you believe your
phone will buzz at 7am. Closing the tab stops reminders.

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, Turbopack) |
| Language | TypeScript, strict |
| UI | React 19 + Tailwind CSS v4 |
| Auth + DB | Supabase (Postgres + Supabase Auth) via `@supabase/ssr` |
| Hosting | Vercel |
| Charts | None. The heatmap is a CSS grid of divs. |

## Local setup

Requires **Node 22.18 or newer** (the test script uses Node's built-in
TypeScript stripping).

```bash
git clone https://github.com/vaanpandian-commits/habit-tracker.git
cd habit-tracker
npm install
```

### 1. Create a Supabase project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**.
2. Give it a name and a database password, pick a region near you, and wait for
   it to finish provisioning (about a minute).

### 2. Run the migration

1. In your project, open **SQL Editor → New query**.
2. Paste the entire contents of
   [`supabase/migrations/20260806000000_init.sql`](supabase/migrations/20260806000000_init.sql)
   and hit **Run**.

That creates the `habits` and `habit_logs` tables, their indexes, and the RLS
policies. It's idempotent, so re-running it is harmless.

### 3. Turn off email confirmation (optional, but nice for a first run)

**Authentication → Sign In / Providers → Email** and switch off *Confirm email*.
Sign-up then drops you straight into the dashboard.

If you'd rather keep confirmation on, the app already handles it — set the
confirmation email template's link to:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
```

and set **Authentication → URL Configuration → Site URL** to your app's URL.

### 4. Add your environment variables

```bash
cp .env.example .env.local
```

Fill in both values from **Project Settings**:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API Keys → anon / publishable |

Both are safe in the browser: the anon key only grants what your RLS policies
allow. **Never** put the `service_role` key in this file — it bypasses RLS
entirely.

### 5. Run it

```bash
npm run dev
```

Open <http://localhost:3000>.

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # tsc --noEmit
npm test           # streak + date unit tests (node:test, no test framework)
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. At [vercel.com/new](https://vercel.com/new), import the repository. Vercel
   detects Next.js on its own — no build settings to change.
3. Before deploying, add both environment variables under **Environment
   Variables**, ticking Production, Preview and Development:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**.
5. Back in Supabase, set **Authentication → URL Configuration → Site URL** to
   your new `https://<project>.vercel.app` URL, and add it under **Redirect
   URLs** too.

Every push to `main` redeploys automatically.

> If you add the env vars *after* the first deploy, redeploy — Next.js inlines
> `NEXT_PUBLIC_*` values at build time, so an existing build won't pick them up.

## How it's put together

```
src/
  app/
    page.tsx               dashboard (auth-protected)
    login/  signup/        auth pages
    auth/actions.ts        sign in / sign up / sign out server actions
    auth/confirm/route.ts  email-confirmation callback
    habits/actions.ts      habit CRUD + check-off server actions
    habits/new/            create form
    habits/[id]/           detail: heatmap, streaks, edit, delete
  components/              Dashboard, HabitDetail, HabitForm, Heatmap, …
  lib/
    streaks.ts             pure streak maths  ← unit-tested
    dates.ts               timezone-safe ISO date helpers
    queries.ts             server-side reads
    supabase/              browser / server / session-refresh clients
  proxy.ts                 session refresh + auth guard on every request
supabase/migrations/       the SQL you run in the Supabase dashboard
```

Three decisions worth knowing about:

**Dates belong to the browser.** The server runs in UTC on Vercel. Deriving
"today" there would roll a user in Auckland over to tomorrow at lunchtime and
strand one in Los Angeles on yesterday all evening. So the client computes the
local calendar date and sends it with the check-off; the server sanity-checks
that it's within ±1 day of UTC (the real span of world timezones) before
trusting it.

**Streaks are derived, never stored.** There is no `streak` column. Everything
comes from counting rows in `habit_logs`, so history edits can't leave a stale
counter behind. The logic lives in `src/lib/streaks.ts` and is covered by
`npm test`.

**RLS does the scoping, not the app.** Queries deliberately don't include
`.eq("user_id", …)`. Postgres applies the policy, which means a forgotten filter
in application code cannot leak another account's data.

### Verifying the isolation yourself

Sign up as two different users in two browser profiles and add habits to each.
Neither sees the other's. To confirm it's the database and not the UI, grab a
habit id from account A and open `/habits/<that-id>` while signed in as B — you
get the not-found page, because the row genuinely isn't visible to that session.

## Not in v1

Deliberately left out, with a clean path to adding them:

- **Per-weekday schedules.** Every habit is daily. The `habits.cadence` column
  exists as the extension point so adding `'mon,wed,fri'` later needs no
  backfill.
- **Push notifications** that work with the tab closed (see above).
- **Trend-line charts.** The heatmap covers the need without a chart dependency.

## Licence

[MIT](LICENSE).
