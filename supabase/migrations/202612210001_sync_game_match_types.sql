alter table public.game_matches
  drop constraint if exists game_matches_game_type_check;

alter table public.game_matches
  add constraint game_matches_game_type_check
  check (
    game_type = any (
      array[
        'truth-or-dare',
        'spicy-truth-or-dare',
        'luna-basic',
        'hint-rush',
        'couples-sync',
        'charades',
        'color-clash',
        'ludo',
        'dice'
      ]::text[]
    )
  );

create or replace function public.record_game_match(
  p_match_id uuid,
  p_room_code text,
  p_game_type text,
  p_winner_id uuid,
  p_participants jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match_id uuid;
begin
  if p_game_type not in (
    'truth-or-dare',
    'spicy-truth-or-dare',
    'luna-basic',
    'hint-rush',
    'couples-sync',
    'charades',
    'color-clash',
    'ludo',
    'dice'
  ) then
    raise exception 'Unsupported game type';
  end if;

  if jsonb_typeof(coalesce(p_participants, '[]'::jsonb)) <> 'array' then
    raise exception 'Participants must be a JSON array';
  end if;

  insert into public.game_matches (id, room_code, game_type, scope, winner_id)
  values (p_match_id, p_room_code, p_game_type, 'friends', p_winner_id)
  on conflict (id) do nothing
  returning id into v_match_id;

  if v_match_id is null then
    return p_match_id;
  end if;

  with parsed_participants as (
    select
      (participant ->> 'user_id')::uuid as user_id,
      greatest(0, coalesce((participant ->> 'score')::integer, 0)) as score
    from jsonb_array_elements(coalesce(p_participants, '[]'::jsonb))
      as entries(participant)
    where entries.participant ? 'user_id'
  ),
  normalized_participants as (
    select user_id, max(score) as score
    from parsed_participants
    group by user_id
  ),
  inserted_participants as (
    insert into public.match_participants (
      match_id,
      user_id,
      score,
      points_awarded,
      is_winner
    )
    select
      p_match_id,
      user_id,
      score,
      score,
      coalesce(user_id = p_winner_id, false)
    from normalized_participants
    returning user_id, points_awarded, is_winner
  )
  update public.profiles profile
  set
    total_points = profile.total_points + participant.points_awarded,
    games_played = profile.games_played + 1,
    wins = profile.wins + case when participant.is_winner then 1 else 0 end
  from inserted_participants participant
  where profile.id = participant.user_id;

  return p_match_id;
end;
$$;

revoke all on function public.record_game_match(uuid, text, text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.record_game_match(uuid, text, text, uuid, jsonb)
  to service_role;
