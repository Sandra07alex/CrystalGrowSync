# CrystalGrowSync

A web app for Crystal Group to run monthly performance check-ins for a team of 20.

**Live app:** https://crystal-grow-sync.vercel.app/

To try it, choose **Manager** or **Employee** on the sign-in form and select **Quick demo**. All data is demo data, shared by every visitor.

- **Managers** score each team member monthly (1–5) on Output Quality, Attendance and Teamwork, with a written comment.
- **Employees** see their score history and manager feedback as a timeline.
- **AI** coaches managers while they write a review, and turns an employee's reviews into a growth plan they can track.

## Tech stack

| Part | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Charts | Custom SVG components |
| Database | Supabase (Postgres) |
| Sessions | Signed JWT cookies (`jose`) |
| AI | Google Gemini API (free tier) |
| Hosting | Vercel |

## Getting started

Needs Node.js 20.9 or later.

```bash
git clone https://github.com/Sandra07alex/CrystalGrowSync.git
cd CrystalGrowSync
npm install
cp .env.example .env.local   # then fill in the Supabase, session and Gemini values
npm run dev
```

Set up the database (below), then open http://localhost:3000.

## Database setup (Supabase)

1. Create a free project at https://supabase.com.
2. In **SQL Editor**, run `supabase/migrations/20261217000000_init_schema.sql`.
3. Then run `supabase/seed.sql` (re-running it deletes all users, reviews and growth plans, then restores the demo data).
4. Then run `supabase/migrations/20261217010000_security_hardening.sql` (least-privilege grants, tighter insert policy).
5. Then run `supabase/migrations/20261218000000_growth_plans.sql` (AI growth plans).
6. Copy the project URL and anon key from **Project Settings → API** into `.env.local`.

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

## Landing page and login (demo)

`/` is the public landing page: hero, features for managers and employees, how it works, the scoring scale, Crystal Group values and a **sign-in section** (`#signin`). `/login` shows the same sign-in panel on its own (protected pages redirect there). Logging out returns to `/`.

The sign-in panel has a **Manager / Employee toggle**. It filters the name list to that role and offers a one-click demo user. Pick a name and enter the demo PIN (`DEMO_PIN`, default **1234**). Already signed in? The panel shows a shortcut to your dashboard instead.

| Try as | Username | Lands on |
|---|---|---|
| Manager | Priya Nair (Operations) or Arjun Menon (Engineering) | `/manager` |
| Employee | any of the 20 employees, e.g. Anjali Thomas | `/employee` |

How it works:
- A Server Action checks the PIN on the server. The sign-in form also shows the PIN, on purpose, so reviewers can try both roles.
- On success it sets an **httpOnly, signed JWT cookie** (`jose`, HS256, 7 days) holding only the user id and role. Signed with `SESSION_SECRET`.
- Every protected page re-verifies the cookie and the user's role on the server (`requireUser` in `src/lib/dal.ts`). Employees who open `/manager` are sent to `/employee`, and vice versa. A tampered or expired cookie sends you back to `/login`.
- Wrong PIN and unknown user return the same message, so the form does not reveal which names exist.

## Manager workflow

1. **Roster** (`/manager`): cycle progress, team KPIs, a "needs attention" list (below 3.0 or down ≥ 0.5), and every team member with latest score, change and trend. Each row has **Review** (due) or **View** (done).
2. **Review page** (`/manager/review/[employeeId]`):
   - Pick the period: current month, or last month as a late review. Months already reviewed are disabled.
   - Score Output Quality, Attendance and Teamwork 1–5. Each level shows a written anchor from a shared rubric (`src/lib/rubric.ts`), so every manager scores against the same definitions. The previous score is shown next to each area.
   - Write the comment (min 20 characters) and see a live overall preview before submitting.
   - All earlier reviews are shown below the form for consistency.
3. **Submit**: a Server Action (`src/app/actions/reviews.ts`) re-checks the session, that the employee is on this manager's team, the month, scores and comment, then inserts the row. Database errors (duplicate month, closed month, constraint) become friendly messages. On success you return to the roster with a confirmation.

Reviews are final once submitted: the client has no update/delete permission (see security migration).

## Employee view

`/employee` shows only the signed-in employee's own reviews:

- **Latest review**: the manager's comment, the overall score and its change, and each area with your average. Next to it, your strongest area and a focus area with what the next score up looks like.
- **Score graphs**, first on the page: one full-width SVG chart at a time (overall, then each area), changed with tabs, arrows or a swipe. The 3–5 "in range" band is shaded.
- **Earlier reviews**, newest first: each month shows its overall score and change, and opens to show each area's score with its own change, the manager's full comment, who wrote it and when. Reviews submitted after their month ended are tagged **Late review**.

## Note on AI use

Monthly reviews tend to fail in two ways: managers judge the month in isolation and write vague comments, and employees read the feedback but do nothing with it. The AI works on those two problems.

**Manager: review coach** (on the review page, after the three scores are set)
- Compares this month with earlier reviews and points out patterns, with the months behind each one.
- Checks the draft comment for wording that contradicts a score, is too vague to act on, or reads as harsh.
- Suggests areas to improve and a feedback draft the manager can use, edit, undo or ignore.

**Employee: growth plan** (on `/employee`)
- Shows strengths and improvement areas from their scores and their manager's comments.
- Sets one or two goals with small steps. Each goal starts from the current score and aims one point higher (or keeps a 5).
- When the next review arrives, the plan shows whether each goal moved. "Update my plan" gives the AI that result, so the next plan builds on it. Earlier plans are kept.

**Limits we enforce in code, not just in the prompt**
- The AI never sets a score or submits a review. Averages, targets and progress are calculated by the app.
- Each insight must name a month that has a review, and each quote must appear in the draft. Anything else is dropped. This does not prove the wording is right, so AI text is labelled and people are told to check it.
- When the AI lacks an example it writes `[add …]`. A review cannot be submitted until those are replaced.
- Names of everyone in `app_users` are replaced with placeholders before a prompt is sent, because Google may use free-tier content to improve its products. Comments, scores and job titles are still sent, so use a paid tier for real staff data.
- If the AI fails or hits its limit, reviews and timelines keep working.

**How a request works**
1. The server checks the user's role and calculates averages and changes, so the model does no arithmetic.
2. Known names are masked, and the scores, comments and scoring definitions are sent to Gemini.
3. Gemini returns structured JSON. If the first model fails, the second is tried.
4. The app drops unsupported claims, restores the names and labels the result as AI.

**AI used in development:** Claude Code was used as a coding assistant and to draft documentation.

**Setup:** create a free key at https://aistudio.google.com/apikey, put it in `.env.local` as `AI_API_KEY`, and restart the server. The key stays on the server. The default model is `gemini-3.5-flash-lite` (answers in seconds), with `gemini-4-hydrogen` as a fallback; change them with `AI_MODEL`. All provider code is in `src/lib/ai/provider.ts`.

## Deployment

The app runs on Vercel. To deploy your own copy, import the repository, add the variables from `.env.example`, and deploy. AI requests can take up to 60 seconds.

## Known limitations

This is a prototype. Before it handles real staff data, it needs:
- Individual logins in place of the shared PIN, and a limit on sign-in attempts.
- Per-user database policies. Today, anyone with the project URL and anon key can read all records and add new ones.
- A paid AI tier, for privacy.
- A way to correct submitted reviews, and automated tests.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Project setup (Next.js, Tailwind, Supabase client) | Done |
| 2 | Database schema + seed data | Done |
| 3 | Hardcoded login + role routing | Done |
| 4 | Manager dashboard (score + comment + submit) | Done |
| 5 | Employee timeline | Done |
| 6 | AI review coach + growth plans | Done |
| 7 | Polish + deploy | Done |
