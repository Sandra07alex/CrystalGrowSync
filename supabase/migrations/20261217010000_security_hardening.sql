-- CrystalGrowSync — security hardening (run after 20261217000000_init_schema.sql)

-- 1. Least-privilege table grants.
--    Supabase grants ALL on new public tables to anon/authenticated by default.
--    RLS already blocks update/delete (no policies for them), but we also
--    remove the privileges themselves so the client can only read + insert.
revoke all on public.app_users from anon, authenticated;
revoke all on public.reviews   from anon, authenticated;

grant select         on public.app_users to anon, authenticated;
grant select, insert on public.reviews   to anon, authenticated;

-- 2. Pin the trigger function's search_path (fixes the Security Advisor
--    "function_search_path_mutable" warning).
alter function public.check_review_manager() set search_path = '';

-- 3. Tighter insert policy: a review can only be filed for the current
--    month or the previous one (managers often review last month early in
--    the new month). No back-dating old months, no future months.
drop policy "anon can insert reviews" on public.reviews;

create policy "anon can insert recent reviews"
  on public.reviews for insert
  to anon, authenticated
  with check (
    review_month between (date_trunc('month', now()) - interval '1 month')::date
                     and  date_trunc('month', now())::date
  );
