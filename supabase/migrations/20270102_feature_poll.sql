-- v1.11: fixed feature survey. IDs 1–14 match src/poll.ts.
-- No changes to training, XP, accounts or existing group data.
begin;
create table if not exists public.feature_poll_ballots (
 challenge_id uuid not null,
 user_id uuid not null,
 choices integer[] not null,
 primary key(challenge_id,user_id),
 foreign key(challenge_id,user_id) references public.members(challenge_id,user_id) on delete cascade,
 constraint feature_poll_valid_choices check (
   array_ndims(choices)=1 and array_lower(choices,1)=1
   and cardinality(choices) between 1 and 3
   and array_position(choices,null) is null
   and choices <@ array[1,2,3,4,5,6,7,8,9,10,11,12,13,14]
   and (cardinality(choices)<2 or choices[1]<choices[2])
   and (cardinality(choices)<3 or choices[2]<choices[3])
 )
);
alter table public.feature_poll_ballots enable row level security;
revoke all on public.feature_poll_ballots from public,anon,authenticated;

-- Only the caller's ballot and aggregates for their own group.
-- Results are revealed after voting. No individual peer votes returned.
create or replace function public.get_feature_poll() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
   'own',coalesce(b.choices,'{}'::integer[]),
   'voters',(select count(*) from public.feature_poll_ballots v where v.challenge_id=m.challenge_id),
   'members',(select count(*) from public.members p where p.challenge_id=m.challenge_id),
   'counts',case when b.user_id is not null then
     (select jsonb_agg((select count(*) from public.feature_poll_ballots v
                         where v.challenge_id=m.challenge_id and n=any(v.choices)) order by n)
      from generate_series(1,14) n)
     else null end
 )
 from public.members m left join public.feature_poll_ballots b
  on b.challenge_id=m.challenge_id and b.user_id=m.user_id
 where m.user_id=auth.uid()
$$;
revoke all on function public.get_feature_poll() from public,anon,authenticated;
grant execute on function public.get_feature_poll() to authenticated;

-- Full replacement of own ballot (empty array withdraws). No client-provided IDs.
create or replace function public.set_feature_poll(p_choices integer[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); cid uuid; normalized integer[];
begin
 select challenge_id into cid from public.members where user_id=uid;
 if cid is null then raise exception 'Du måste vara medlem i en grupp.'; end if;
 if p_choices is null or cardinality(p_choices)>3 or coalesce(array_ndims(p_choices),1)<>1 then
  raise exception 'Välj högst tre alternativ.';
 end if;
 if exists(select 1 from unnest(p_choices) n where n is null or n not between 1 and 14) then
  raise exception 'Ogiltigt alternativ.';
 end if;
 select coalesce(array_agg(distinct n order by n),'{}'::integer[]) into normalized from unnest(p_choices) n;
 if cardinality(normalized)<>cardinality(p_choices) then raise exception 'Dubbletter är inte tillåtna.'; end if;
 if cardinality(normalized)=0 then
  delete from public.feature_poll_ballots where challenge_id=cid and user_id=uid;
 else
  insert into public.feature_poll_ballots(challenge_id,user_id,choices) values(cid,uid,normalized)
    on conflict(challenge_id,user_id) do update set choices=excluded.choices;
 end if;
 return public.get_feature_poll();
end $$;
revoke all on function public.set_feature_poll(integer[]) from public,anon,authenticated;
grant execute on function public.set_feature_poll(integer[]) to authenticated;
commit;
