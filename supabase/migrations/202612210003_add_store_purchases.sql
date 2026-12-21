create table if not exists public.mpito_store_purchases (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (
    item_id in (
      'couples-deep-dive',
      'spicy18-bonus',
      'neon-dice',
      'golden-card-back'
    )
  ),
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.mpito_store_purchases enable row level security;
revoke all on table public.mpito_store_purchases
  from public, anon, authenticated;

create or replace function public.get_mpito_store_account()
returns table (coin_balance integer, owned_item_ids text[])
language sql
security definer
set search_path = ''
as $$
  select
    coalesce(profile.coin_balance, 0)::integer,
    coalesce(
      array_agg(purchase.item_id) filter (where purchase.item_id is not null),
      array[]::text[]
    )
  from public.profiles profile
  left join public.mpito_store_purchases purchase
    on purchase.user_id = profile.id
  where profile.id = auth.uid()
  group by profile.coin_balance;
$$;

revoke all on function public.get_mpito_store_account()
  from public, anon, authenticated;
grant execute on function public.get_mpito_store_account()
  to authenticated;

create or replace function public.purchase_mpito_store_item(p_item_id text)
returns table (
  coin_balance integer,
  owned_item_ids text[],
  was_purchased boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_price integer;
  v_balance integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  v_price := case p_item_id
    when 'couples-deep-dive' then 120
    when 'spicy18-bonus' then 150
    when 'neon-dice' then 80
    when 'golden-card-back' then 100
    else null
  end;
  if v_price is null then
    raise exception 'Unknown store item';
  end if;

  select coalesce(profile.coin_balance, 0)::integer
    into v_balance
    from public.profiles profile
    where profile.id = v_user_id
    for update;
  if not found then
    raise exception 'Profile not found';
  end if;

  if exists (
    select 1
      from public.mpito_store_purchases purchase
      where purchase.user_id = v_user_id
        and purchase.item_id = p_item_id
  ) then
    return query
      select v_balance, account.owned_item_ids, false
      from public.get_mpito_store_account() account;
    return;
  end if;

  if v_balance < v_price then
    raise exception using message = 'INSUFFICIENT_COINS';
  end if;

  update public.profiles profile
    set coin_balance = coalesce(profile.coin_balance, 0) - v_price
    where profile.id = v_user_id
    returning profile.coin_balance into v_balance;

  insert into public.mpito_store_purchases (user_id, item_id)
    values (v_user_id, p_item_id);

  insert into public.coin_transactions (user_id, amount, reason, metadata)
    values (
      v_user_id,
      -v_price,
      'store_purchase',
      jsonb_build_object('item_id', p_item_id)
    );

  return query
    select v_balance, account.owned_item_ids, true
    from public.get_mpito_store_account() account;
end;
$$;

revoke all on function public.purchase_mpito_store_item(text)
  from public, anon, authenticated;
grant execute on function public.purchase_mpito_store_item(text)
  to authenticated;
