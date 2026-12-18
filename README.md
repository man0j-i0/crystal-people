# Crystal People (Lite)

**Live demo:** [crystal-people-delta.vercel.app](https://crystal-people-delta.vercel.app/)

A monthly employee performance check-in platform. Managers score each direct
report from 1–5 on **Output Quality**, **Attendance** and **Teamwork**, write one
honest paragraph, and submit. Employees see their own history, how it has moved
over time, and an **AI Growth Coach** summary drawn only from what their manager
actually wrote.

Built with Next.js (App Router) + TypeScript, Tailwind CSS v4, Supabase
PostgreSQL, Recharts, Lucide icons and the Google Gemini API.

---

## 1. Quick start

```bash
npm install
Copy-Item .env.example .env.local # PowerShell; then fill in section 3
# run supabase/schema.sql then supabase/seed.sql in the Supabase SQL editor
npm run dev                       # http://localhost:3000
```

Then pick any demo account on the sign-in screen — there are no passwords.

**Requires Node.js 20.9+.** Developed and tested on Node v24.14.1 / npm 11.11.0.

---

## 2. Project structure

```
src/
  app/
    layout.tsx                      Root layout, fonts, metadata
    globals.css                     Design tokens (colour, radius, shadow) + base styles
    page.tsx                        Sign-in: the demo user picker
    error.tsx  not-found.tsx        Global error and 404 screens
    (app)/                          Everything behind a demo session
      layout.tsx                    Session gate + app shell
      manager/page.tsx              Manager dashboard (team overview)
      manager/review/[employeeId]/  Review form + that person's history
      me/page.tsx                   Employee: scores, trends, coach, timeline
      about/page.tsx                Demo credentials + security notes
    api/
      reviews/route.ts              POST a review (validation + authorisation)
      coach/route.ts                POST for an AI growth summary

  components/
    ui/          Card, Button, Badge, Avatar, Skeleton, StatTile,
                 score displays, empty/error/setup states
    layout/      AppShell, Nav, Logo, RoleBadge, UserSwitcher
    manager/     TeamTable, ReviewForm, RatingControl, MonthSelect
    employee/    ReviewTimeline, trend charts, GrowthCoachPanel

  lib/
    auth/        demo-users.ts (the hardcoded directory), session.ts, actions.ts
    db/          employees.ts, reviews.ts, mappers.ts, errors.ts, safe.ts
    supabase/    server.ts — the only place the service-role key is read
    ai/          gemini.ts (transport), growth-coach.ts (prompt + validation),
                 cache.ts, rate-limit.ts, errors.ts
    validation/  review.ts — Zod schemas shared by form and server
    utils/       cn.ts, month.ts, score.ts
    types.ts     Domain types and database row types

supabase/
  schema.sql     Tables, constraints, indexes, trigger, RLS
  seed.sql       2 managers, 5 employees, 19 reviews
```

**Layering.** UI components never touch the database. Pages call `src/lib/db/*`,
which is the only code that talks to Supabase, and which is marked `server-only`
so importing it from a Client Component is a build error. Database rows
(`snake_case`) are mapped to domain types (`camelCase`) at that boundary, so no
component depends on column naming.

---

## 3. Environment variables

Copy `.env.example` to `.env.local`. **Every variable is server-only** — none is
prefixed `NEXT_PUBLIC_`, so none is bundled into client JavaScript.

| Variable | Required | What it is |
|---|---|---|
| `SUPABASE_URL` | yes | Supabase → Project Settings → Data API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Project Settings → API keys → `service_role` |
| `GEMINI_API_KEY` | no | [Google AI Studio API keys](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.5-flash-lite` |
| `ALLOW_INSECURE_COOKIES` | no | Local production-build HTTP testing only; never set on Vercel |

Without `GEMINI_API_KEY` the whole app still works; the Growth Coach panel shows
a clear "not configured" state. Without the Supabase variables every data screen
shows a "Database setup required" panel that names the missing variables rather
than crashing.

`.env.local` is gitignored. `.env.example` is committed and contains no secrets.

---

## 4. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run **`supabase/schema.sql`** in full.
3. Then run **`supabase/seed.sql`** in full.
4. Copy the project URL and the `service_role` key into `.env.local`.
5. Restart the dev server (Next.js reads env at boot).

In PowerShell, copy the SQL as UTF-8 before pasting it into SQL Editor:

```powershell
Get-Content -Raw -Encoding utf8 .\supabase\schema.sql | Set-Clipboard
# Paste and run the schema, then:
Get-Content -Raw -Encoding utf8 .\supabase\seed.sql | Set-Clipboard
```

If the project has revoked the default `service_role` table grants, run this
once in SQL Editor so the server can read and create reviews:

```sql
grant usage on schema public to service_role;
grant select on public.employees, public.reviews to service_role;
grant insert on public.reviews to service_role;
```

Both scripts are idempotent for these seed IDs; existing rows are left as they
are. To verify a fresh installation:

```sql
select (select count(*) from public.employees) as employees,   -- expect 7
       (select count(*) from public.reviews)   as reviews;     -- expect 19
```

### Schema

**`employees`** — managers and employees in one table, so a review can reference
either side by foreign key and a manager is simply an employee others point at
via `manager_id`.

**`reviews`** — one row per employee per month:

| Constraint | Purpose |
|---|---|
| `reviews_unique_employee_month` | **UNIQUE (employee_id, review_month)** — the duplicate guard |
| `reviews_month_is_first_day` | `review_month` is always the 1st, so uniqueness is per calendar month |
| `output_quality / attendance / teamwork between 1 and 5` | Scores cannot leave the scale |
| `length(trim(comment)) >= 20` | No empty feedback |
| `reviews_no_self_review` | A manager cannot review themselves |
| FK to `employees` | Reviews cannot reference people who do not exist |
| `reviews_set_updated_at` trigger | Maintains `updated_at` |

### Seed data

| Person | Role | Reports to | History | Why it is there |
|---|---|---|---|---|
| Priya Raghavan | manager | — | — | Main manager, 4 reports |
| Daniel Osei | manager | — | — | Second manager, 1 report — proves team isolation |
| Aarav Mehta | employee | Priya | 6 months, improving | The upward-trend story |
| Lena Fischer | employee | Priya | 6 months, consistently high | The steady high performer |
| Marcus Hale | employee | Priya | 6 months, recurring attendance issue | Gives the AI a real recurring theme |
| Noah Bergström | employee | Priya | **none** | Exercises every empty state |
| Sofia Duarte | employee | Daniel | 1 review | Exercises the short-history path |

History runs June–November 2026. **December 2026 is deliberately left
unreviewed** so you can submit a live review during evaluation.

---

## 5. Demo credentials

No passwords. Pick an account on the sign-in screen, or switch at any time from
the user switcher at the bottom of the sidebar (top-right on mobile). The same
list is on the **About this demo** page inside the app.

**Managers**

| Name | Email | What you will see |
|---|---|---|
| Priya Raghavan | `priya.raghavan@crystal.example` | 4 engineers with six months of history |
| Daniel Osei | `daniel.osei@crystal.example` | 1 designer — a smaller team to compare |

**Employees**

| Name | Email | What you will see |
|---|---|---|
| Aarav Mehta | `aarav.mehta@crystal.example` | Six months of steadily improving scores |
| Lena Fischer | `lena.fischer@crystal.example` | Consistently high performer |
| Marcus Hale | `marcus.hale@crystal.example` | Strong output, a recurring attendance pattern |
| Noah Bergström | `noah.bergstrom@crystal.example` | No reviews yet — empty states |
| Sofia Duarte | `sofia.duarte@crystal.example` | A single review — short-history path |

### Suggested evaluation path

1. Sign in as **Priya Raghavan** → team overview, December shows 0 of 4 written.
2. Open **Noah Bergström** → empty history, write his first review and submit.
3. Open him again → the month is now locked; the duplicate rule is visible.
4. Switch to **Noah** in the sidebar → the review you just wrote is on his page.
5. Switch to **Marcus Hale** → six months of trends and the recurring attendance
   theme; the AI Growth Coach picks it up without being told.
6. Switch to **Daniel Osei** → he sees only Sofia, never Priya's team.

---

## 6. Features implemented

**Manager**
- Dashboard with team size, reviews written this month, team average, and a
  count of people with no history at all.
- Team table (desktop) / stacked cards (mobile): latest month, per-dimension
  scores, overall score, and this month's status per person.
- Review screen with a month picker (the month lives in the URL, so it survives
  a refresh and can be shared), three 1–5 rating controls built as real radio
  groups, a feedback textarea with a live character counter, and inline
  validation.
- Already-reviewed months are read-only with an explanation, not a silent
  failure.
- Full prior history and a dimension trend chart for context while reviewing.
- Submission confirmation with the resulting overall score.

**Employee**
- Only ever the signed-in employee's own reviews — scoped at the query level.
- Stat tiles: latest overall, month-on-month change, reviews on record,
  strongest dimension.
- Overall score trend (area chart) and a per-dimension chart (Recharts).
- Month-by-month timeline with all three scores, the manager's comment and who
  wrote it.
- AI Growth Coach panel.

**AI Growth Coach**
- Summary, observed improvements, recurring development areas, and 2–3
  actionable suggestions.
- Analyses only the employee's real review rows from the database.
- Structured JSON output via Gemini's `responseSchema`, then parsed and
  validated with Zod before anything renders.
- Distinct, specific handling for: no history, missing API key, rate limiting,
  malformed JSON, schema mismatch, blocked prompts, truncated output, upstream
  errors and timeouts.
- Results are cached in-process for 15 minutes, keyed on a fingerprint of the
  review history, so a new review invalidates it immediately and page reloads
  do not burn free-tier quota.
- Provider calls are limited to 8 per user and 20 per process each minute.
  Cache and counters are per process, so serverless instances do not share them.
  Gemini's project quota remains the backstop across instances.
- **Regenerate** repeats the request for the same history. A cache hit returns
  the existing summary; an expired cache or a different instance can call
  Gemini again. The button disappears while loading. If the request fails, the
  previous summary is replaced by an error and a retry option.

**Throughout**
- Loading skeletons on every data region via Suspense boundaries.
- Purpose-written empty states, error states and a setup-required state.
- Responsive from 320px to 1920px.
- Visible focus rings, `role="meter"` on score bars, `aria-live` loading
  announcements, and `prefers-reduced-motion` support.

---

## 7. Security model

The assignment permits hardcoded users, so sign-in is a demo user picker:
choosing a user sets an `httpOnly` cookie holding that user's id. **This is not
production authentication** — anyone who can reach the app can become any demo
user. The app says so on its own About page rather than implying otherwise.

Within that constraint the prototype is locked down as far as is practical:

- **Row Level Security is ON for both hosted tables with no policies.** A live
  check using the project's anon key returned `42501 permission denied` for
  both tables because the anon role lacks table privileges. Application data
  access uses a server-side service-role client, which bypasses RLS.
- The Supabase module is marked `server-only`, which makes importing the
  service-role key into a Client Component a build error.
- The manager id on a submitted review comes from the session cookie, never the
  request body, so a client cannot submit a review as somebody else.
- A manager can only read or write reviews for their own direct reports; an
  employee can only read their own. Both are enforced server-side on every
  request, not just hidden in the UI.
- Every write is re-validated against the Zod schema on the server regardless of
  what the form did.
- One review per employee per month is a database constraint. The API also
  pre-checks it to give a friendly message, and catches the unique violation to
  handle two submissions racing.

**For production** you would: adopt Supabase Auth, add `auth_user_id` to
`employees`, enable per-user RLS policies (examples are included, commented out,
at the bottom of `supabase/schema.sql`), drop the service-role key from the
request path in favour of the caller's JWT, add an audit trail for review edits,
and use a shared quota guard for the AI endpoint.

### AI guardrails

- The model receives only review rows that already exist in the database.
- The response schema contains **no score fields**, so the model structurally
  cannot change a score.
- The system instruction forbids inventing projects, dates, metrics or quotes,
  and forbids any comment on promotion, pay, performance plans or termination.
- Output failing validation is rejected and surfaced as an error, never shown.
- With no review history the model is not called at all.
- Validation checks structure and lengths, not every factual implication in
  free text. In particular, a single-review development area may appear under
  the "Recurring development areas" heading; read the original review as the
  source of truth.

---

## 8. Scripts

```bash
npm run dev     # dev server
npm run build   # production build (runs TypeScript)
npm start       # serve the production build
npm run lint    # ESLint
npm test        # Node.js regression suite (Node 24)
npx tsc --noEmit  # type check only
```

---

## 9. Deployment (Vercel)

The demo is deployed at [crystal-people-delta.vercel.app](https://crystal-people-delta.vercel.app/).
The application code was last changed in commit
[`6d18d55`](https://github.com/man0j-i0/crystal-people/commit/6d18d55d9a1aeec9eb70b61fc995ab6db1f6ef34).
Vercel Functions run in Dublin (`dub1`), configured in the project dashboard.
Requests from the audit location reached Vercel's `bom1` edge region and then
`dub1` for function execution, as shown by `x-vercel-id: bom1::dub1::…` on
server-rendered pages and `/api/coach`. The hosted Supabase project's region
was not independently checked.

For a new environment or redeployment, use the Next.js preset and configure
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server-only variables. Add
`GEMINI_API_KEY` for coaching. Leave `ALLOW_INSECURE_COOKIES` unset; set
`GEMINI_MODEL` only when changing models. The Google AI Studio project used for
this demo was manually confirmed to be on the free tier with paid billing
disabled. The app has no build-time database dependency.

The same three variables work on any Node host — `npm run build && npm start`.

The coach route allows up to 60 seconds. Its two Gemini attempts have 20-second
timeouts, separated by one 700 ms delay after a 503, leaving time for database
reads. The cache and rate limits are per instance, and the provider can still
return rate limits or be unavailable. The demo data is shared by every visitor;
their actions are visible to others. Use only synthetic data and restrict access
if this is deployed beyond evaluation.
