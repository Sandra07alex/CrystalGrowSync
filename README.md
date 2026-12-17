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

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Project setup (Next.js, Tailwind, Supabase client) | Done |
| 2 | Database schema + seed data | Planned |
| 3 | Hardcoded login + role routing | Planned |
| 4 | Manager dashboard (score + comment + submit) | Planned |
| 5 | Employee timeline | Planned |
| 6 | AI feature | Planned |
| 7 | Polish + deploy | Planned |
