-- Challenge90 v1.3. Additive migration; no changes to activity history or XP.
begin;
alter table public.members add column if not exists xp_faction text not null default 'terran'
 check(xp_faction in ('terran','protoss','zerg'));

-- Users may only change their own membership.
create or replace function public.set_xp_faction(p_faction text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_faction is null or p_faction not in ('terran','protoss','zerg') then
  raise exception 'Ogiltig fraktion.';
 end if;
 update public.members set xp_faction=p_faction where user_id=auth.uid();
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
end $$;
revoke all on function public.set_xp_faction(text) from public,anon,authenticated;
grant execute on function public.set_xp_faction(text) to authenticated;

-- Only the caller's own group, no client-supplied group identifier.
create or replace function public.get_group_factions() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(m.user_id,m.xp_faction),'{}'::jsonb)
 from public.members me join public.members m on m.challenge_id=me.challenge_id
 where me.user_id=auth.uid()
$$;
revoke all on function public.get_group_factions() from public,anon,authenticated;
grant execute on function public.get_group_factions() to authenticated;
commit;
