-- v1.14: replace persisted faction keys, preserving all other data.
-- Legacy values occur only in this migration's mapping and the historical
-- v1.3 migration. Old installed clients use the same permission-scoped API.
begin;

-- Keep the temporary compatibility dictionary out of the public schema/API.
create schema if not exists challenge90_admin;
revoke all on schema challenge90_admin from public,anon,authenticated;
create table if not exists challenge90_admin.faction_key_compat (
 legacy_key text primary key,
 current_key text not null unique check(current_key in ('iron_frontier','lumen_concord','sporeweave'))
);
alter table challenge90_admin.faction_key_compat enable row level security;
revoke all on challenge90_admin.faction_key_compat from public,anon,authenticated;
insert into challenge90_admin.faction_key_compat(legacy_key,current_key) values
 ('terran','iron_frontier'),('protoss','lumen_concord'),('zerg','sporeweave')
on conflict(legacy_key) do update set current_key=excluded.current_key;

-- Lock the membership table transactionally, widen the allowed transition,
-- then enforce only the new canonical keys. Unexpected data aborts the transaction.
alter table public.members drop constraint if exists members_xp_faction_check;
alter table public.members alter column xp_faction set default 'iron_frontier';
update public.members m set xp_faction=k.current_key
from challenge90_admin.faction_key_compat k where m.xp_faction=k.legacy_key;
alter table public.members add constraint members_xp_faction_check
 check(xp_faction in ('iron_frontier','lumen_concord','sporeweave'));

-- Current frontend API. No old identifiers, no client-provided user/group ID.
create or replace function public.set_faction_key(p_faction text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_faction is null or p_faction not in ('iron_frontier','lumen_concord','sporeweave') then
  raise exception 'Ogiltig fraktion.';
 end if;
 update public.members set xp_faction=p_faction where user_id=auth.uid();
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
end $$;
revoke all on function public.set_faction_key(text) from public,anon,authenticated;
grant execute on function public.set_faction_key(text) to authenticated;
create or replace function public.get_group_faction_keys() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(m.user_id,m.xp_faction),'{}'::jsonb)
 from public.members me join public.members m on m.challenge_id=me.challenge_id
 where me.user_id=auth.uid()
$$;
revoke all on function public.get_group_faction_keys() from public,anon,authenticated;
grant execute on function public.get_group_faction_keys() to authenticated;

-- Transitional adapters for cached clients. No legacy literals in functions;
-- dictionary has no direct client access and contains no personal data.
create or replace function public.set_xp_faction(p_faction text) returns void
language plpgsql security definer set search_path='' as $$
declare mapped text;
begin
 if auth.uid() is null then raise exception 'Ogiltig fraktion.'; end if;
 select current_key into mapped from challenge90_admin.faction_key_compat where legacy_key=p_faction;
 if mapped is null then raise exception 'Ogiltig fraktion.'; end if;
 perform public.set_faction_key(mapped);
end $$;
revoke all on function public.set_xp_faction(text) from public,anon,authenticated;
grant execute on function public.set_xp_faction(text) to authenticated;
create or replace function public.get_group_factions() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(m.user_id,k.legacy_key),'{}'::jsonb)
 from public.members me join public.members m on m.challenge_id=me.challenge_id
 join challenge90_admin.faction_key_compat k on k.current_key=m.xp_faction
 where me.user_id=auth.uid()
$$;
revoke all on function public.get_group_factions() from public,anon,authenticated;
grant execute on function public.get_group_factions() to authenticated;
commit;
