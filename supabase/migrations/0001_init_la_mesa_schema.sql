-- 1. Salas multijugador (privada: solo accesible por backend con service_role)
create table if not exists public.rooms (
  code text primary key,
  host_id text not null,
  phase text not null default 'lobby',
  game_id text not null default 'tutti-frutti',
  configs jsonb not null default '{}'::jsonb,
  players jsonb not null default '[]'::jsonb,
  game_state jsonb,
  version bigint not null default 1,
  notice text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rooms_updated_at on public.rooms (updated_at);

alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;

-- 2. Señal liviana para Supabase Realtime (sin secretos de juego)
create table if not exists public.room_signals (
  code text primary key references public.rooms(code) on delete cascade,
  version bigint not null default 1,
  notice text,
  updated_at timestamptz not null default now()
);

alter table public.room_signals enable row level security;
grant select on public.room_signals to anon, authenticated;

drop policy if exists "room_signals_select_public" on public.room_signals;
create policy "room_signals_select_public"
  on public.room_signals
  for select
  to anon, authenticated
  using (true);

create or replace function public.sync_room_signal()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.room_signals (code, version, notice, updated_at)
  values (new.code, new.version, new.notice, new.updated_at)
  on conflict (code) do update
    set version = excluded.version,
        notice = excluded.notice,
        updated_at = excluded.updated_at;
  return new;
end;
$$;

revoke all on function public.sync_room_signal() from public, anon, authenticated;

drop trigger if exists trg_sync_room_signal on public.rooms;
create trigger trg_sync_room_signal
after insert or update on public.rooms
for each row
execute function public.sync_room_signal();

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'room_signals'
  ) then
    alter publication supabase_realtime add table public.room_signals;
  end if;
end $$;

-- 3. RPC atómica para guardar borradores de Tutti Frutti sin colisiones ni spam de Realtime
create or replace function public.set_tutti_draft(
  p_code text,
  p_player_id text,
  p_answers jsonb
)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.rooms
  set
    game_state = jsonb_set(
      coalesce(game_state, '{}'::jsonb),
      array['draftsByPlayer', p_player_id],
      coalesce(p_answers, '{}'::jsonb),
      true
    ),
    updated_at = now()
  where code = p_code
    and phase = 'playing'
    and game_state->>'gameId' = 'tutti-frutti'
    and game_state->>'phase' = 'playing';

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.set_tutti_draft(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.set_tutti_draft(text, text, jsonb) to service_role;

-- 4. Partidas guardadas de DT de Liga (acceso directo desde cliente, sin límite de 4.5 MB de Vercel)
create table if not exists public.futbol_saves (
  id text primary key,
  owner_id text not null default 'public',
  meta jsonb not null,
  career jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_futbol_saves_owner_updated
  on public.futbol_saves (owner_id, updated_at desc);

alter table public.futbol_saves enable row level security;
grant select, insert, update, delete on public.futbol_saves to anon, authenticated;

drop policy if exists "futbol_saves_select_public" on public.futbol_saves;
create policy "futbol_saves_select_public"
  on public.futbol_saves
  for select
  to anon, authenticated
  using (true);

drop policy if exists "futbol_saves_insert_public" on public.futbol_saves;
create policy "futbol_saves_insert_public"
  on public.futbol_saves
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "futbol_saves_update_public" on public.futbol_saves;
create policy "futbol_saves_update_public"
  on public.futbol_saves
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "futbol_saves_delete_public" on public.futbol_saves;
create policy "futbol_saves_delete_public"
  on public.futbol_saves
  for delete
  to anon, authenticated
  using (true);
