-- Challenge90 v1.2. Additive migration. Run before publishing frontend.
-- Existing membership and activities remain unchanged; sharing defaults to off.
begin;
alter table public.activities add column if not exists intensity smallint check(intensity between 1 and 5);
alter table public.members add column if not exists feed_shared boolean not null default false;
create table if not exists public.activity_likes (
 activity_id uuid not null references public.activities(id) on delete cascade,
 user_id uuid not null references public.members(user_id) on delete cascade,
 primary key(activity_id,user_id)
);
alter table public.activity_likes enable row level security;
revoke all on public.activity_likes from public,anon,authenticated;

-- Only the caller's own membership may be changed.
create or replace function public.set_feed_sharing(p_shared boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_shared is null then raise exception 'Ogiltig begäran.'; end if;
 update public.members set feed_shared=p_shared where user_id=auth.uid();
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
end $$;
revoke all on function public.set_feed_sharing(boolean) from public,anon,authenticated;
grant execute on function public.set_feed_sharing(boolean) to authenticated;

-- Caller must belong to the same group as the activity's author.
-- Explicitly select only the shared data (never note, email or auth user ID).
-- Every call resolves the group from auth.uid(), not a supplied group identifier.
create or replace function public.get_group_feed(p_page integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
 with me as (
   select user_id,challenge_id,feed_shared from public.members where user_id=auth.uid()
 ), items as (
   select a.id,a.activity_date,a.kind,a.minutes,a.intensity,m.name,
          a.user_id=me.user_id as own,
          (select count(*) from public.activity_likes l where l.activity_id=a.id) as likes,
          exists(select 1 from public.activity_likes l where l.activity_id=a.id and l.user_id=me.user_id) as liked
   from me
   join public.activities a on a.challenge_id=me.challenge_id
   join public.members m on m.challenge_id=a.challenge_id and m.user_id=a.user_id
   where m.feed_shared
   order by a.activity_date desc,a.id desc
   limit 31 offset (greatest(0,least(coalesce(p_page,0),10000))*30)
 )
 select jsonb_build_object(
   'sharing',me.feed_shared,
   'has_more',(select count(*)>30 from items),
   'items',coalesce((select jsonb_agg(to_jsonb(i) order by i.activity_date desc,i.id desc)
                        from (select * from items order by activity_date desc,id desc limit 30) i),'[]'::jsonb)
 ) from me
$$;
revoke all on function public.get_group_feed(integer) from public,anon,authenticated;
grant execute on function public.get_group_feed(integer) to authenticated;

-- Idempotent set/unset rather than toggle: retries cannot double-toggle.
-- No self-likes or likes of private/cross-group activities.
create or replace function public.set_activity_like(p_activity_id uuid,p_liked boolean) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or p_activity_id is null or p_liked is null then raise exception 'Ogiltig begäran.'; end if;
 if not exists(
   select 1 from public.activities a
   join public.members author on author.challenge_id=a.challenge_id and author.user_id=a.user_id
   join public.members viewer on viewer.challenge_id=a.challenge_id and viewer.user_id=uid
   where a.id=p_activity_id and author.feed_shared and a.user_id<>uid
 ) then raise exception 'Aktiviteten är inte tillgänglig.'; end if;
 if p_liked then
   insert into public.activity_likes(activity_id,user_id) values(p_activity_id,uid)
   on conflict(activity_id,user_id) do nothing;
 else
   delete from public.activity_likes where activity_id=p_activity_id and user_id=uid;
 end if;
end $$;
revoke all on function public.set_activity_like(uuid,boolean) from public,anon,authenticated;
grant execute on function public.set_activity_like(uuid,boolean) to authenticated;
-- Expose only bonus XP totals, never individual private activity types or intensity.
create or replace function public.get_group_bonus_xp() returns jsonb
language sql stable security definer set search_path='' as $$
 with me as (select challenge_id from public.members where user_id=auth.uid()),
 eligible as (
  select a.user_id,a.kind,a.minutes,a.intensity,a.activity_date,c.goal
  from me join public.challenges c on c.id=me.challenge_id
  join public.activities a on a.challenge_id=c.id
  where a.activity_date>=c.start_date and a.activity_date<c.start_date+c.duration
    and a.activity_date<=(now() at time zone 'Europe/Stockholm')::date
 ), type_totals as (
  select user_id,kind,sum(minutes) as total from eligible group by user_id,kind
 ), day_totals as (
  select user_id,activity_date,goal,sum(minutes) filter(where intensity>=3) as moderate
  from eligible group by user_id,activity_date,goal
 ), scores as (
  select m.user_id,
   (select count(*)*20 from type_totals t where t.user_id=m.user_id and t.total>=30) +
   (select count(*)*5 from day_totals d where d.user_id=m.user_id and d.moderate>=d.goal) as xp
  from me join public.members m on m.challenge_id=me.challenge_id
 )
 select coalesce(jsonb_object_agg(user_id,xp),'{}'::jsonb) from scores
$$;
revoke all on function public.get_group_bonus_xp() from public,anon,authenticated;
grant execute on function public.get_group_bonus_xp() to authenticated;
commit;
