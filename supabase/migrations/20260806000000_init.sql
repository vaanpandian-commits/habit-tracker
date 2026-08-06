-- Habit Tracker — initial schema
--
-- Run this once against a fresh Supabase project:
--   Dashboard → SQL Editor → New query → paste → Run
--
-- Safe to re-run: every statement is idempotent.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- habits
-- ---------------------------------------------------------------------------
create table if not exists public.habits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 80),
  icon          text not null default '✅' check (char_length(icon) between 1 and 8),
  color         text not null default 'teal',
  -- v1 ships daily-only habits. This column is the extension point for
  -- per-weekday schedules later ('mon,wed,fri', a 7-bit mask, a jsonb rule…)
  -- so adding them never requires backfilling existing rows.
  cadence       text not null default 'daily',
  reminder_time time null,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- habit_logs — exactly one row per habit per completed day.
-- Streaks are always DERIVED from these rows, never stored as a counter.
-- ---------------------------------------------------------------------------
create table if not exists public.habit_logs (
  id           uuid primary key default gen_random_uuid(),
  habit_id     uuid not null references public.habits (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  completed_on date not null,
  created_at   timestamptz not null default now(),
  unique (habit_id, completed_on)
);

create index if not exists habits_user_created_idx
  on public.habits (user_id, created_at);

create index if not exists habit_logs_user_date_idx
  on public.habit_logs (user_id, completed_on desc);

create index if not exists habit_logs_habit_date_idx
  on public.habit_logs (habit_id, completed_on desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- This is the actual privacy boundary. The app never filters by user_id in a
-- WHERE clause and relies on it for correctness — Postgres does the scoping,
-- so a bug in the UI cannot leak another account's data.
-- ---------------------------------------------------------------------------
alter table public.habits     enable row level security;
alter table public.habit_logs enable row level security;

drop policy if exists "Users manage their own habits" on public.habits;
create policy "Users manage their own habits"
  on public.habits
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- The `exists` clause is deliberate defence-in-depth: without it a caller could
-- insert a log carrying their own user_id but pointing at a habit_id they do
-- not own. Ownership of the parent row is checked at the database level too.
drop policy if exists "Users manage their own habit logs" on public.habit_logs;
create policy "Users manage their own habit logs"
  on public.habit_logs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.habits h
      where h.id = habit_logs.habit_id
        and h.user_id = auth.uid()
    )
  );
