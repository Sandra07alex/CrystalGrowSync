-- CrystalGrowSync — initial schema
-- Two tables:
--   app_users : managers + employees (hardcoded-login prototype, no Supabase Auth)
--   reviews   : one row per employee per month

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table public.app_users (
  id          uuid primary key default gen_random_uuid(),
  username    text not null unique,                 -- used by the login screen
  full_name   text not null,
  role        text not null check (role in ('manager', 'employee')),
  job_title   text,
  department  text,
  manager_id  uuid references public.app_users (id) on delete set null,
  created_at  timestamptz not null default now(),

  -- employees must report to someone; managers report to no one
  constraint employee_has_manager check (
    (role = 'employee' and manager_id is not null) or
    (role = 'manager'  and manager_id is null)
  )
);

create index app_users_manager_id_idx on public.app_users (manager_id);

-- ---------------------------------------------------------------------------
-- Reviews (one row per employee per month)
-- ---------------------------------------------------------------------------
create table public.reviews (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null references public.app_users (id) on delete cascade,
  manager_id      uuid not null references public.app_users (id) on delete restrict,
  review_month    date not null,                    -- always the 1st of the month
  output_quality  smallint not null check (output_quality between 1 and 5),
  attendance      smallint not null check (attendance     between 1 and 5),
  teamwork        smallint not null check (teamwork       between 1 and 5),
  overall_score   numeric(3, 2) generated always as
                    (round((output_quality + attendance + teamwork) / 3.0, 2)) stored,
  comment         text not null check (char_length(btrim(comment)) >= 10),
  created_at      timestamptz not null default now(),

  constraint review_month_is_first_day check (review_month = date_trunc('month', review_month)::date),
  constraint one_review_per_employee_per_month unique (employee_id, review_month)
);

create index reviews_employee_month_idx on public.reviews (employee_id, review_month desc);
create index reviews_manager_month_idx  on public.reviews (manager_id,  review_month desc);

-- A review may only be written by the employee's own manager.
create function public.check_review_manager()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.app_users
    where id = new.employee_id
      and role = 'employee'
      and manager_id = new.manager_id
  ) then
    raise exception 'Manager % is not the manager of employee %', new.manager_id, new.employee_id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger reviews_check_manager
  before insert or update on public.reviews
  for each row execute function public.check_review_manager();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- PROTOTYPE NOTE: login is hardcoded in the app, so the browser talks to
-- Supabase with the anon key and there is no per-user identity in the DB.
-- These policies allow read + insert only (no update/delete from the client).
-- With real auth, these would be scoped to auth.uid().
-- ---------------------------------------------------------------------------
alter table public.app_users enable row level security;
alter table public.reviews   enable row level security;

create policy "anon can read users"
  on public.app_users for select
  to anon, authenticated
  using (true);

create policy "anon can read reviews"
  on public.reviews for select
  to anon, authenticated
  using (true);

create policy "anon can insert reviews"
  on public.reviews for insert
  to anon, authenticated
  with check (true);
