-- 1. Perfiles de usuario (vinculados a Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. Salas guardables / reanudables en public.rooms
alter table public.rooms
  add column if not exists is_saved boolean not null default false,
  add column if not exists saved_label text,
  add column if not exists owner_user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_rooms_owner_saved
  on public.rooms (owner_user_id, updated_at desc)
  where is_saved = true;

-- 3. Partidas privadas por usuario en public.futbol_saves (manteniendo compatibilidad con 'public')
drop policy if exists "futbol_saves_select_public" on public.futbol_saves;
drop policy if exists "futbol_saves_insert_public" on public.futbol_saves;
drop policy if exists "futbol_saves_update_public" on public.futbol_saves;
drop policy if exists "futbol_saves_delete_public" on public.futbol_saves;

create policy "futbol_saves_select_anon"
  on public.futbol_saves
  for select
  to anon
  using (owner_id = 'public');

create policy "futbol_saves_insert_anon"
  on public.futbol_saves
  for insert
  to anon
  with check (owner_id = 'public');

create policy "futbol_saves_update_anon"
  on public.futbol_saves
  for update
  to anon
  using (owner_id = 'public')
  with check (owner_id = 'public');

create policy "futbol_saves_delete_anon"
  on public.futbol_saves
  for delete
  to anon
  using (owner_id = 'public');

create policy "futbol_saves_select_auth"
  on public.futbol_saves
  for select
  to authenticated
  using (owner_id = (select auth.uid())::text or owner_id = 'public');

create policy "futbol_saves_insert_auth"
  on public.futbol_saves
  for insert
  to authenticated
  with check (owner_id = (select auth.uid())::text or owner_id = 'public');

create policy "futbol_saves_update_auth"
  on public.futbol_saves
  for update
  to authenticated
  using (owner_id = (select auth.uid())::text or owner_id = 'public')
  with check (owner_id = (select auth.uid())::text or owner_id = 'public');

create policy "futbol_saves_delete_auth"
  on public.futbol_saves
  for delete
  to authenticated
  using (owner_id = (select auth.uid())::text or owner_id = 'public');

-- 4. Reto Diario y Ranking del Día
create table if not exists public.daily_results (
  id bigint generated always as identity primary key,
  challenge_date date not null,
  game_id text not null,
  player_name text not null,
  user_id uuid references auth.users(id) on delete set null,
  won boolean not null default false,
  attempts int not null,
  score int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_daily_results_board
  on public.daily_results (challenge_date, game_id, score desc, attempts asc, created_at asc);

alter table public.daily_results enable row level security;
grant select, insert on public.daily_results to anon, authenticated;

drop policy if exists "daily_results_select_all" on public.daily_results;
create policy "daily_results_select_all"
  on public.daily_results
  for select
  to anon, authenticated
  using (true);

drop policy if exists "daily_results_insert_valid" on public.daily_results;
create policy "daily_results_insert_valid"
  on public.daily_results
  for insert
  to anon, authenticated
  with check (
    char_length(trim(player_name)) between 1 and 24
    and attempts between 1 and 10
    and score between 0 and 1000
    and (user_id is null or user_id = (select auth.uid()))
  );
