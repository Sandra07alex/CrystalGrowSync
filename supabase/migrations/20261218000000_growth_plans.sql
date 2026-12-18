-- CrystalGrowSync — AI growth plans (run after 20261217010000_security_hardening.sql)
--
-- One plan per employee per review month. The AI writes the words; baselines,
-- targets and progress are NOT stored, because the app derives them from reviews.

create table public.growth_plans (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null,
  based_on_month  date not null,       -- the latest review when the plan was made
  summary         text  not null check (char_length(summary) between 1 and 1000),
  strengths       jsonb not null check (jsonb_typeof(strengths)    = 'array'),
  improvements    jsonb not null check (jsonb_typeof(improvements) = 'array'),
  goals           jsonb not null check (jsonb_typeof(goals) = 'array' and jsonb_array_length(goals) between 1 and 3),
  created_at      timestamptz not null default now(),

  constraint one_plan_per_employee_per_month unique (employee_id, based_on_month),
  -- A plan must be based on a review that exists, and is removed with it.
  constraint plan_is_based_on_a_review
    foreign key (employee_id, based_on_month)
    references public.reviews (employee_id, review_month) on delete cascade
);

alter table public.growth_plans enable row level security;

-- Same prototype model as reviews: read + insert only, no update or delete.
revoke all on public.growth_plans from anon, authenticated;
grant select, insert on public.growth_plans to anon, authenticated;

create policy "anon can read growth plans"
  on public.growth_plans for select
  to anon, authenticated
  using (true);

create policy "anon can insert growth plans"
  on public.growth_plans for insert
  to anon, authenticated
  with check (true);
