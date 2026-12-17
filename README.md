# CrystalGrowSync

Internal tool for Crystal Group to run monthly performance check-ins for a team of 20.

- **Managers** score each team member monthly (1–5) on Output Quality, Attendance and Teamwork, with a written comment.
- **Employees** see their score history and manager feedback as a timeline.
- **AI** feature — to be decided (Phase 6).

## Tech stack

- Next.js (App Router, TypeScript) + Tailwind CSS
- Supabase (Postgres)
- Free AI API (TBD)

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev
```

Open http://localhost:3000.

## Database setup (Supabase)

1. Create a free project at https://supabase.com.
2. In **SQL Editor**, run `supabase/migrations/20261217000000_init_schema.sql`.
3. Then run `supabase/seed.sql` (safe to re-run; it resets the demo data).
4. Then run `supabase/migrations/20261217010000_security_hardening.sql` (least-privilege grants, tighter insert policy).
5. Copy the project URL and anon key from **Project Settings → API** into `.env.local`.

### Schema

**`app_users`** — 2 managers + 20 employees (10 per manager). `username` is used by the login screen.

**`reviews`** — one row per employee per month:

| Column | Notes |
|---|---|
| `employee_id`, `manager_id` | FKs to `app_users` |
| `review_month` | Always the 1st of the month |
| `output_quality`, `attendance`, `teamwork` | 1–5 each |
| `overall_score` | Generated: average of the three |
| `comment` | Required, min 10 chars |
| `created_at` | Timestamp |

Rules enforced in the database, not just the UI:
- One review per employee per month (unique constraint).
- Scores must be 1–5.
- A review can only be written by the employee's own manager (trigger).

Seed data covers **Aug–Nov 2026**; December is left open so there are reviews to submit in the demo.

> **Prototype note:** login is hardcoded (per the brief), so the app uses the anon key and there is no per-user identity in Postgres. RLS allows read + insert only — no updates or deletes from the client. With real Supabase Auth, the policies would be scoped to `auth.uid()`.

Check the connection any time with `npm run db:check`.

## Login (demo)

Pick a name on `/login` and enter the demo PIN (`DEMO_PIN`, default **1234**).

| Try as | Username | Lands on |
|---|---|---|
| Manager | Priya Nair (Operations) or Arjun Menon (Engineering) | `/manager` |
| Employee | any of the 20 employees, e.g. Anjali Thomas | `/employee` |

How it works:
- A Server Action checks the PIN on the server (the PIN never reaches the browser bundle).
- On success it sets an **httpOnly, signed JWT cookie** (`jose`, HS256, 7 days) holding only the user id and role. Signed with `SESSION_SECRET`.
- Every protected page re-verifies the cookie and the user's role on the server (`requireUser` in `src/lib/dal.ts`). Employees who open `/manager` are sent to `/employee`, and vice versa. A tampered or expired cookie sends you back to `/login`.
- Wrong PIN and unknown user return the same message, so the form does not reveal which names exist.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Project setup (Next.js, Tailwind, Supabase client) | Done |
| 2 | Database schema + seed data | Done |
| 3 | Hardcoded login + role routing | Done |
| 4 | Manager dashboard (score + comment + submit) | Planned |
| 5 | Employee timeline | Planned |
| 6 | AI feature | Planned |
| 7 | Polish + deploy | Planned |
