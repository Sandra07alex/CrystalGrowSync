-- CrystalGrowSync — demo seed data
-- 2 managers, 20 employees (10 each), and reviews for Aug–Nov 2026.
-- December 2026 is left open so managers have reviews to submit in the demo.
-- Safe to re-run: it clears existing data first.

truncate public.reviews, public.app_users restart identity cascade;

-- ---------------------------------------------------------------------------
-- Managers
-- ---------------------------------------------------------------------------
insert into public.app_users (username, full_name, role, job_title, department) values
  ('priya.nair',  'Priya Nair',  'manager', 'Operations Manager',  'Operations'),
  ('arjun.menon', 'Arjun Menon', 'manager', 'Engineering Manager', 'Engineering');

-- ---------------------------------------------------------------------------
-- Employees
-- ---------------------------------------------------------------------------
insert into public.app_users (username, full_name, role, job_title, department, manager_id)
select e.username, e.full_name, 'employee', e.job_title, m.department, m.id
from (values
  -- Operations team (Priya)
  ('anjali.thomas',   'Anjali Thomas',   'Operations Executive',  'priya.nair'),
  ('rahul.varma',     'Rahul Varma',     'Logistics Coordinator', 'priya.nair'),
  ('meera.krishnan',  'Meera Krishnan',  'Inventory Analyst',     'priya.nair'),
  ('vishnu.prasad',   'Vishnu Prasad',   'Operations Executive',  'priya.nair'),
  ('sneha.joseph',    'Sneha Joseph',    'Customer Support Lead', 'priya.nair'),
  ('kiran.das',       'Kiran Das',       'Procurement Officer',   'priya.nair'),
  ('fathima.rasheed', 'Fathima Rasheed', 'Quality Inspector',     'priya.nair'),
  ('nikhil.george',   'Nikhil George',   'Logistics Coordinator', 'priya.nair'),
  ('divya.menon',     'Divya Menon',     'Customer Support',      'priya.nair'),
  ('akhil.raj',       'Akhil Raj',       'Warehouse Supervisor',  'priya.nair'),
  -- Engineering team (Arjun)
  ('aswin.kumar',     'Aswin Kumar',     'Frontend Developer',    'arjun.menon'),
  ('lakshmi.pillai',  'Lakshmi Pillai',  'Backend Developer',     'arjun.menon'),
  ('rohan.mathew',    'Rohan Mathew',    'QA Engineer',           'arjun.menon'),
  ('gayathri.s',      'Gayathri S',      'UI/UX Designer',        'arjun.menon'),
  ('sanjay.nambiar',  'Sanjay Nambiar',  'DevOps Engineer',       'arjun.menon'),
  ('reshma.ali',      'Reshma Ali',      'Full Stack Developer',  'arjun.menon'),
  ('abhishek.iyer',   'Abhishek Iyer',   'Backend Developer',     'arjun.menon'),
  ('neha.varghese',   'Neha Varghese',   'Data Analyst',          'arjun.menon'),
  ('manu.chandran',   'Manu Chandran',   'Support Engineer',      'arjun.menon'),
  ('teena.john',      'Teena John',      'Junior Developer',      'arjun.menon')
) as e(username, full_name, job_title, manager_username)
join public.app_users m on m.username = e.manager_username;

-- ---------------------------------------------------------------------------
-- Reviews: Aug, Sep, Oct, Nov 2026
-- Scores are deterministic (hash-based) so every run gives the same data.
-- Each employee gets a baseline and a monthly trend (some improve, some
-- decline) so the timeline and any later AI trend analysis have signal.
-- Comments are composed from the actual scores, so text and numbers agree.
-- ---------------------------------------------------------------------------
with months as (
  select (date '2026-08-01' + (n || ' months')::interval)::date as review_month, n as m
  from generate_series(0, 3) as n
),
params as (
  select
    u.id, u.username, u.manager_id,
    2.5 + (abs(hashtext(u.username)) % 20) / 10.0             as base,   -- 2.5 .. 4.4
    ((abs(hashtext(u.username || ':trend')) % 11) - 5) / 10.0 as trend   -- -0.5 .. +0.5 per month
  from public.app_users u
  where u.role = 'employee'
),
scored as (
  select
    p.id as employee_id, p.manager_id, mo.review_month,
    least(5, greatest(1, round(p.base + p.trend * mo.m
      + ((abs(hashtext(p.username || mo.review_month || 'oq')) % 3) - 1) * 0.6)))::smallint as oq,
    least(5, greatest(1, round(p.base + 0.3 + p.trend * mo.m * 0.5
      + ((abs(hashtext(p.username || mo.review_month || 'at')) % 3) - 1) * 0.6)))::smallint as at,
    least(5, greatest(1, round(p.base + p.trend * mo.m
      + ((abs(hashtext(p.username || mo.review_month || 'tw')) % 3) - 1) * 0.6)))::smallint as tw
  from params p
  cross join months mo
)
insert into public.reviews
  (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment, created_at)
select
  s.employee_id, s.manager_id, s.review_month, s.oq, s.at, s.tw,
  concat_ws(' ',
    (array[
      'Output quality fell well short this month; several deliverables needed significant rework.',
      'Work quality was inconsistent, with a few deliverables needing corrections before sign-off.',
      'Output met expectations, though there is room to be more thorough before handing work over.',
      'Delivered solid, reliable work with very few corrections needed.',
      'Outstanding output quality; deliverables were polished and set the standard for the team.'
    ])[s.oq],
    (array[
      'Attendance was a serious concern, with multiple unplanned absences affecting the schedule.',
      'There were several late arrivals and unplanned leaves this month that we need to address.',
      'Attendance was acceptable, with a couple of minor lapses.',
      'Attendance and punctuality were good throughout the month.',
      'Perfect attendance and always on time; fully dependable.'
    ])[s.at],
    (array[
      'Collaboration was a problem; teammates struggled to get responses and support.',
      'Needs to engage more with the team, as participation in shared work was limited.',
      'Worked well with the team when asked, and could take more initiative in supporting others.',
      'A good team player who regularly helps colleagues and shares updates proactively.',
      'Exceptional teammate who actively mentored others and lifted the whole group.'
    ])[s.tw]
  ),
  s.review_month + interval '27 days 10 hours'
from scored s;
