-- ===========================================================================
-- Crystal People (Lite) — schema
-- Run this first, in the Supabase SQL editor, then run seed.sql.
-- Safe to re-run: every statement is idempotent.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- employees
-- Managers and employees live in one table so a review can reference either
-- side with a foreign key, and so a manager is simply an employee that other
-- rows point at via manager_id.
-- ---------------------------------------------------------------------------
create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  full_name   text        not null check (length(trim(full_name)) > 0),
  email       text        not null unique,
  role        text        not null check (role in ('manager', 'employee')),
  job_title   text        not null,
  department  text        not null,
  manager_id  uuid        references public.employees (id) on delete set null,
  created_at  timestamptz not null default now(),

  -- An employee cannot be their own manager.
  constraint employees_not_self_managed check (manager_id is distinct from id)
);

create index if not exists employees_manager_id_idx
  on public.employees (manager_id);

-- ---------------------------------------------------------------------------
-- reviews
-- One row per employee per month. `review_month` is stored as the first day of
-- the month so that a plain unique constraint enforces that rule.
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id             uuid        primary key default gen_random_uuid(),
  employee_id    uuid        not null references public.employees (id) on delete cascade,
  manager_id     uuid        not null references public.employees (id) on delete restrict,
  review_month   date        not null,
  output_quality smallint    not null check (output_quality between 1 and 5),
  attendance     smallint    not null check (attendance     between 1 and 5),
  teamwork       smallint    not null check (teamwork       between 1 and 5),
  comment        text        not null check (length(trim(comment)) >= 20),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  -- Normalise the month: always the 1st, so uniqueness is per calendar month.
  constraint reviews_month_is_first_day
    check (extract(day from review_month) = 1),

  -- A manager cannot review themselves.
  constraint reviews_no_self_review
    check (employee_id <> manager_id),

  -- THE duplicate guard: one review per employee per month.
  constraint reviews_unique_employee_month
    unique (employee_id, review_month)
);

create index if not exists reviews_employee_month_idx
  on public.reviews (employee_id, review_month desc);

create index if not exists reviews_manager_month_idx
  on public.reviews (manager_id, review_month desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- RLS is ON with NO policies, which means the anon and authenticated roles can
-- read and write NOTHING through the public Supabase API. The application
-- reaches the data only through the server-side service-role client, which
-- bypasses RLS and applies its own authorisation checks (see
-- src/lib/db/employees.ts → isDirectReport, and the API routes).
--
-- This is the strongest practical lock for a prototype whose sign-in is a
-- hardcoded demo user picker: there is no real JWT to write policies against.
--
-- PRODUCTION: replace the demo login with Supabase Auth, store auth.uid() on
-- employees, and enable per-user policies like the commented examples below.
-- Only then should the client ever talk to Supabase directly.
-- ---------------------------------------------------------------------------
alter table public.employees enable row level security;
alter table public.reviews   enable row level security;

-- Example production policies (require Supabase Auth; intentionally inactive):
--
-- alter table public.employees add column auth_user_id uuid unique
--   references auth.users (id) on delete set null;
--
-- create policy "employees read own record"
--   on public.employees for select
--   using (auth_user_id = auth.uid());
--
-- create policy "employees read own reviews"
--   on public.reviews for select
--   using (
--     employee_id in (
--       select id from public.employees where auth_user_id = auth.uid()
--     )
--   );
--
-- create policy "managers read their team's reviews"
--   on public.reviews for select
--   using (
--     manager_id in (
--       select id from public.employees where auth_user_id = auth.uid()
--     )
--   );
--
-- create policy "managers insert reviews for direct reports"
--   on public.reviews for insert
--   with check (
--     manager_id in (
--       select id from public.employees where auth_user_id = auth.uid()
--     )
--     and employee_id in (
--       select id from public.employees
--       where manager_id = reviews.manager_id
--     )
--   );
