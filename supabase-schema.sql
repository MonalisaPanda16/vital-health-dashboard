create table if not exists public.health_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  weight numeric,
  steps integer,
  running_index numeric,
  sleep_hours numeric,
  mental_state text,
  notes text,
  activities jsonb not null default '[]'::jsonb,
  meals jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_date)
);

alter table public.health_days enable row level security;
revoke all on table public.health_days from anon;
grant select, insert, update, delete on table public.health_days to authenticated;

drop policy if exists "health_days_select_own" on public.health_days;
drop policy if exists "health_days_insert_own" on public.health_days;
drop policy if exists "health_days_update_own" on public.health_days;
drop policy if exists "health_days_delete_own" on public.health_days;

create policy "health_days_select_own" on public.health_days for select to authenticated using ((select auth.uid()) = user_id);
create policy "health_days_insert_own" on public.health_days for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "health_days_update_own" on public.health_days for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "health_days_delete_own" on public.health_days for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists health_days_user_date_idx on public.health_days (user_id, entry_date desc);
