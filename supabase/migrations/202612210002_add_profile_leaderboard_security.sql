create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 20), ''),
      nullif(left(split_part(coalesce(new.email, ''), '@', 1), 20), ''),
      'Player'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, display_name)
select
  users.id,
  coalesce(
    nullif(left(btrim(users.raw_user_meta_data ->> 'display_name'), 20), ''),
    nullif(left(split_part(coalesce(users.email, ''), '@', 1), 20), ''),
    'Player'
  )
from auth.users users
on conflict (id) do nothing;

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_profile_updated_at();

create or replace view public.leaderboard_global as
select
  id,
  display_name,
  avatar_url,
  country_code,
  region_code,
  total_points,
  elo_rating,
  wins,
  games_played,
  row_number() over (
    order by total_points desc, wins desc, elo_rating desc, id
  ) as global_rank
from public.profiles;

create or replace view public.leaderboard_national as
select
  id,
  display_name,
  avatar_url,
  country_code,
  region_code,
  total_points,
  elo_rating,
  wins,
  games_played,
  row_number() over (
    partition by country_code
    order by total_points desc, wins desc, elo_rating desc, id
  ) as national_rank
from public.profiles;

create or replace view public.leaderboard_regional as
select
  id,
  display_name,
  avatar_url,
  country_code,
  region_code,
  total_points,
  elo_rating,
  wins,
  games_played,
  row_number() over (
    partition by country_code, region_code
    order by total_points desc, wins desc, elo_rating desc, id
  ) as regional_rank
from public.profiles;

alter table public.profiles enable row level security;
alter table public.game_matches enable row level security;
alter table public.match_participants enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.unlocked_items enable row level security;

revoke all on table
  public.profiles,
  public.game_matches,
  public.match_participants,
  public.coin_transactions,
  public.unlocked_items
from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
revoke all on public.leaderboard_global from public, anon, authenticated;
revoke all on public.leaderboard_national from public, anon, authenticated;
revoke all on public.leaderboard_regional from public, anon, authenticated;
grant select on public.leaderboard_global to anon, authenticated;
grant select on public.leaderboard_national to anon, authenticated;
grant select on public.leaderboard_regional to anon, authenticated;

create or replace function public.adjust_coins(
  p_user_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_amount is null or p_amount not in (10, 20, 30, 50, 75, 100) then
    raise exception 'Unsupported coin reward';
  end if;

  update public.profiles
  set coin_balance = coin_balance + p_amount
  where id = p_user_id;

  if not found then
    raise exception 'Profile not found';
  end if;

  insert into public.coin_transactions (user_id, amount, reason, metadata)
  values (p_user_id, p_amount, 'daily_spin', jsonb_build_object('source', 'daily_spin'));
end;
$$;

revoke all on function public.adjust_coins(uuid, integer)
  from public, anon, authenticated;
grant execute on function public.adjust_coins(uuid, integer)
  to service_role;
