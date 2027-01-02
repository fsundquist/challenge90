-- Challenge90 v1.10. Add optional actual running distance, without touching existing data.
begin;
alter table public.activities add column if not exists distance_m integer
 check(distance_m is null or (kind='Löpning' and distance_m between 1 and 300000));

-- Same group boundary and safe display names as v1.9. Only disclose
-- an extra day-qualified flag when minutes alone do not reach the goal.
create or replace function public.challenge_dashboard() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'challenge',jsonb_build_object('id',c.id,'name',c.name,'start_date',c.start_date,'duration',c.duration,'goal',c.goal),
 'me',jsonb_build_object('id',m.user_id,'name',public.safe_member_name(m.name)),
 'members',coalesce((
 select jsonb_agg(jsonb_build_object('id',p.user_id,'name',public.safe_member_name(p.name),'daily',coalesce(
 (select jsonb_object_agg(d.activity_date,d.total) from
 (select a.activity_date,sum(a.minutes) total from public.activities a
 where a.challenge_id=c.id and a.user_id=p.user_id group by a.activity_date) d),'{}'::jsonb),'distance_days',coalesce((
 select jsonb_agg(r.activity_date order by r.activity_date) from (
  select a.activity_date from public.activities a
  where a.challenge_id=c.id and a.user_id=p.user_id
  group by a.activity_date
  having sum(a.minutes)<c.goal and coalesce(sum(a.distance_m) filter(where a.kind='Löpning'),0)>=5000
 ) r),'[]'::jsonb)) order by p.name)
 from public.members p where p.challenge_id=c.id),'[]'::jsonb))
 from public.members m join public.challenges c on c.id=m.challenge_id
 where m.user_id=auth.uid()
$$;
revoke all on function public.challenge_dashboard() from public,anon,authenticated;
grant execute on function public.challenge_dashboard() to authenticated;

commit;
