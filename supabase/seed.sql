-- ===========================================================================
-- Crystal People (Lite) — seed data
-- Run AFTER schema.sql. Safe to re-run (every insert is conflict-guarded).
--
-- The employee UUIDs below are the same ids used by the hardcoded demo users
-- in src/lib/auth/demo-users.ts — that is what links a demo login to a row.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- People: 2 managers, 5 employees
-- ---------------------------------------------------------------------------
insert into public.employees
  (id, full_name, email, role, job_title, department, manager_id)
values
  ('10000000-0000-4000-8000-000000000001', 'Priya Raghavan', 'priya.raghavan@crystal.example', 'manager',  'Engineering Manager',       'Engineering', null),
  ('10000000-0000-4000-8000-000000000002', 'Daniel Osei',    'daniel.osei@crystal.example',    'manager',  'Design Lead',               'Design',      null)
on conflict (id) do nothing;

insert into public.employees
  (id, full_name, email, role, job_title, department, manager_id)
values
  ('20000000-0000-4000-8000-000000000001', 'Aarav Mehta',     'aarav.mehta@crystal.example',     'employee', 'Software Engineer II',      'Engineering', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', 'Lena Fischer',    'lena.fischer@crystal.example',    'employee', 'Senior Software Engineer',  'Engineering', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000003', 'Marcus Hale',     'marcus.hale@crystal.example',     'employee', 'Software Engineer I',       'Engineering', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000004', 'Noah Bergström',  'noah.bergstrom@crystal.example',  'employee', 'Software Engineer I',       'Engineering', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000005', 'Sofia Duarte',    'sofia.duarte@crystal.example',    'employee', 'Product Designer',          'Design',      '10000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Reviews
--
-- Six months of history (June–November 2026) shaped so each flow has something
-- real to show, and so the AI Growth Coach has genuine material to summarise:
--
--   Aarav Mehta     — a clear upward trend
--   Lena Fischer    — consistently high, small month-to-month wobble
--   Marcus Hale     — strong output with a recurring attendance problem
--   Sofia Duarte    — one review only (short-history path)
--   Noah Bergström  — no reviews at all (empty states, "no history" AI path)
--
-- December 2026 is deliberately left unreviewed so a manager can submit a live
-- review during evaluation.
--
-- created_at/updated_at are set explicitly rather than defaulting to now(), so
-- the history reads like reviews written in the first week of each following
-- month instead of nineteen rows stamped with the moment the seed was run. The
-- values are fixed, so a fresh database always reproduces the same history.
-- ---------------------------------------------------------------------------
insert into public.reviews
  (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment,
   created_at, updated_at)
values
  -- Aarav Mehta — improving
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-06-01', 3, 3, 3,
   'First full month owning parts of the billing service. Work lands, but three of five pull requests needed a second pass for unhandled edge cases. Attendance is steady. Pairs willingly, though stays quiet in design discussions unless asked directly.',
   '2026-07-02T09:40:00+05:30', '2026-07-02T09:40:00+05:30'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-07-01', 3, 3, 3,
   'Shipped the invoice export on the date he committed to. Still relying on reviewers to catch missing error handling rather than finding it himself. Started asking clarifying questions in standup, which is new and welcome.',
   '2026-08-04T09:40:00+05:30', '2026-08-04T09:40:00+05:30'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-08-01', 3, 4, 3,
   'Review comments on his pull requests have dropped noticeably — writing tests before asking for review is becoming a habit. Picked up two on-call shifts at short notice when the rota broke. Still waits too long to flag that a ticket is blocked.',
   '2026-09-02T09:40:00+05:30', '2026-09-02T09:40:00+05:30'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-09-01', 4, 4, 4,
   'Owned webhook retry handling end to end, including the runbook. First month with no rework on any merged change. Volunteered to help onboard Noah without being asked.',
   '2026-10-05T09:40:00+05:30', '2026-10-05T09:40:00+05:30'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-10-01', 4, 4, 4,
   'Consistent, low-drama delivery all month. Caught a data migration bug in review that would otherwise have reached production. He is now the person the team asks first about the billing service.',
   '2026-11-03T09:40:00+05:30', '2026-11-03T09:40:00+05:30'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-11-01', 5, 4, 5,
   'Led payment reconciliation across two teams and shipped it a week early, with documentation good enough that support used it unaided. Meets Noah weekly; Noah is ramping up visibly faster for it. Raised a scope risk early this month rather than absorbing it quietly.',
   '2026-12-02T09:40:00+05:30', '2026-12-02T09:40:00+05:30'),

  -- Lena Fischer — consistently high
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-06-01', 5, 5, 4,
   'Carried the search index rewrite with no production incidents. Estimates were accurate to the day. Direct in review, which is useful, but a couple of comments landed sharply with newer engineers.',
   '2026-07-02T10:15:00+05:30', '2026-07-02T10:15:00+05:30'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-07-01', 5, 4, 5,
   'Excellent technical month — the query latency work cut p95 by half. Took three days off mid-sprint at short notice, handed over cleanly. Noticeably softer and more specific in code review feedback.',
   '2026-08-04T10:15:00+05:30', '2026-08-04T10:15:00+05:30'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-08-01', 5, 5, 5,
   'Strongest month on the team. Designed the caching layer, documented the trade-offs, and ran a brown-bag session on it that four people said changed how they think about invalidation.',
   '2026-09-02T10:15:00+05:30', '2026-09-02T10:15:00+05:30'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-09-01', 4, 5, 5,
   'Quieter delivery month because she spent much of it unblocking others, which was the right call. Always available, always prepared. One shipped change needed a follow-up fix for a locale edge case.',
   '2026-10-05T10:15:00+05:30', '2026-10-05T10:15:00+05:30'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-10-01', 5, 5, 5,
   'Took the incident lead role during the October outage and ran it calmly. Postmortem was thorough and blameless. Continues to set the bar for engineering quality here.',
   '2026-11-03T10:15:00+05:30', '2026-11-03T10:15:00+05:30'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-11-01', 5, 5, 4,
   'Delivered the API versioning work cleanly. Pushed back hard on a product deadline in a planning meeting — the position was correct, the delivery of it put the room on edge. Worth working on how disagreement is voiced.',
   '2026-12-02T10:15:00+05:30', '2026-12-02T10:15:00+05:30'),

  -- Marcus Hale — strong output, recurring attendance problem
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-06-01', 4, 2, 4,
   'The code he writes is genuinely good for his level. Missed four standups and arrived after 11am on six days this month with no notice, which left his pairing partner idle. Helpful and well liked when he is here.',
   '2026-07-02T11:05:00+05:30', '2026-07-02T11:05:00+05:30'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-07-01', 4, 2, 3,
   'Shipped the notifications refactor and it has held up. Attendance has not improved: three unflagged absences this month. The team has started routing around him on time-sensitive work, which is beginning to affect how much he is included.',
   '2026-08-04T11:05:00+05:30', '2026-08-04T11:05:00+05:30'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-08-01', 3, 3, 3,
   'We agreed a core-hours arrangement at the start of the month and he kept to it for three of four weeks — real improvement. Output dipped slightly while he was context-switching between two half-finished tickets.',
   '2026-09-02T11:05:00+05:30', '2026-09-02T11:05:00+05:30'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-09-01', 4, 2, 4,
   'Back to strong technical output; the rate-limiter work was clean. Core-hours arrangement slipped again — five late starts without a heads-up. Pairs generously and explains his thinking well when present.',
   '2026-10-05T11:05:00+05:30', '2026-10-05T11:05:00+05:30'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-10-01', 4, 3, 3,
   'Better: he now messages the channel when he will be late, which is what the team actually needed. Still missed two sprint planning sessions. Was short with a reviewer over a disagreement about test structure.',
   '2026-11-03T11:05:00+05:30', '2026-11-03T11:05:00+05:30'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-11-01', 4, 2, 4,
   'Technically his best month — the queue migration was handled carefully and without incident. Attendance regressed again, with four days of unexplained absence in the second half of the month. This is now the single thing holding his review back.',
   '2026-12-02T11:05:00+05:30', '2026-12-02T11:05:00+05:30'),

  -- Sofia Duarte — one review only
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', '2026-11-01', 4, 5, 4,
   'First month after joining. Picked up the design system conventions quickly and delivered the onboarding flow mocks ahead of schedule. Reliable and well prepared for every session. Still finding her footing in cross-team critique.',
   '2026-12-02T16:20:00+05:30', '2026-12-02T16:20:00+05:30')
on conflict (employee_id, review_month) do nothing;

-- ---------------------------------------------------------------------------
-- Verification: expect 7 employees and 19 reviews.
-- ---------------------------------------------------------------------------
-- select
--   (select count(*) from public.employees) as employees,
--   (select count(*) from public.reviews)   as reviews;
