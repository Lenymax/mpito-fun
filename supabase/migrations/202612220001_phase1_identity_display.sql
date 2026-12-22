create or replace function public.generate_player_name()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'Player ' || upper(substr(md5(random()::text), 1, 4));
$$;

revoke all on function public.generate_player_name() from public, anon, authenticated;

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
      public.generate_player_name()
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

update public.profiles p
set display_name = 'Player ' || upper(substr(md5(random()::text), 1, 4))
from auth.users u
where p.id = u.id
  and u.email is not null
  and lower(btrim(p.display_name)) =
      lower(split_part(u.email, '@', 1));

create or replace view public.leaderboard_global as
select p.id,
       p.display_name,
       p.avatar_url,
       p.country_code,
       p.region_code,
       p.total_points,
       p.elo_rating,
       p.wins,
       p.games_played,
       row_number() over (
         order by p.total_points desc, p.wins desc, p.elo_rating desc, p.id
       ) as global_rank
from public.profiles p
join auth.users u on u.id = p.id
where coalesce(u.is_anonymous, false) = false;

create or replace view public.leaderboard_national as
select p.id,
       p.display_name,
       p.avatar_url,
       p.country_code,
       p.region_code,
       p.total_points,
       p.elo_rating,
       p.wins,
       p.games_played,
       row_number() over (
         partition by p.country_code
         order by p.total_points desc, p.wins desc, p.elo_rating desc, p.id
       ) as national_rank
from public.profiles p
join auth.users u on u.id = p.id
where coalesce(u.is_anonymous, false) = false;

create or replace view public.leaderboard_regional as
select p.id,
       p.display_name,
       p.avatar_url,
       p.country_code,
       p.region_code,
       p.total_points,
       p.elo_rating,
       p.wins,
       p.games_played,
       row_number() over (
         partition by p.country_code, p.region_code
         order by p.total_points desc, p.wins desc, p.elo_rating desc, p.id
       ) as regional_rank
from public.profiles p
join auth.users u on u.id = p.id
where coalesce(u.is_anonymous, false) = false;
