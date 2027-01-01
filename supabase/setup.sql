create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar text not null default '♟',
  color text not null default '#5b7553',
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  draws integer not null default 0 check (draws >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  result text not null check (result in ('win', 'loss', 'draw')),
  mode text not null check (mode in ('bot', 'friend')),
  opponent text not null,
  pgn text not null,
  played_at timestamptz not null default now()
);

create index if not exists games_player_played_idx
  on public.games (player_id, played_at desc);

alter table public.profiles enable row level security;
alter table public.games enable row level security;

drop policy if exists "read own profile" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "read own games" on public.games;
drop policy if exists "create own games" on public.games;

create policy "read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "create own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "read own games"
  on public.games for select to authenticated
  using ((select auth.uid()) = player_id);

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.games from anon, authenticated;

grant select on table public.profiles to authenticated;
grant insert (id, display_name, avatar, color)
  on table public.profiles to authenticated;
grant update (display_name, avatar, color)
  on table public.profiles to authenticated;
grant select on table public.games to authenticated;

create or replace function public.record_chess_game(
  p_game_id uuid,
  p_result text,
  p_mode text,
  p_opponent text,
  p_pgn text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_user_id is null then
    raise exception 'Authentication is required to record a game';
  end if;

  if p_result not in ('win', 'loss', 'draw') then
    raise exception 'Invalid game result';
  end if;

  if p_mode not in ('bot', 'friend') then
    raise exception 'Invalid game mode';
  end if;

  insert into public.games (id, player_id, result, mode, opponent, pgn)
  values (p_game_id, v_user_id, p_result, p_mode, p_opponent, p_pgn)
  on conflict (id) do nothing;

  if not found then
    select * into v_profile
      from public.profiles
      where id = v_user_id;
    if not found then
      raise exception 'Player profile was not found';
    end if;
    return to_jsonb(v_profile);
  end if;

  update public.profiles
  set wins = wins + case when p_result = 'win' then 1 else 0 end,
      losses = losses + case when p_result = 'loss' then 1 else 0 end,
      draws = draws + case when p_result = 'draw' then 1 else 0 end
  where id = v_user_id
  returning * into v_profile;

  if not found then
    raise exception 'Player profile was not found';
  end if;

  return to_jsonb(v_profile);
end;
$$;

revoke all on function public.record_chess_game(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.record_chess_game(uuid, text, text, text, text)
  to authenticated;
