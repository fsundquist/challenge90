-- v1.15: one-time XP credit, then sustainable rewards. No activity mutation.
begin;
-- Prevent concurrent membership/activity edits during the cutover snapshot.
lock table public.challenges, public.members, public.activities in share row exclusive mode;
create schema if not exists challenge90_admin;
revoke all on schema challenge90_admin from public,anon,authenticated;
create table if not exists challenge90_admin.reward_cutover (
 singleton boolean primary key default true check(singleton),
 starts_on date not null
);
alter table challenge90_admin.reward_cutover enable row level security;
revoke all on challenge90_admin.reward_cutover from public,anon,authenticated;
create table if not exists challenge90_admin.reward_opening (
 challenge_id uuid not null,
 user_id uuid not null,
 xp integer not null check(xp>=0),
 credited_days date[] not null,
 primary key(challenge_id,user_id),
 foreign key(challenge_id,user_id) references public.members(challenge_id,user_id) on delete cascade
);
alter table challenge90_admin.reward_opening enable row level security;
revoke all on challenge90_admin.reward_opening from public,anon,authenticated;

-- Shared input: one row per elapsed challenge day and member. Private helper,
-- not a client API. All duration/intensity/distance inputs remain private.
create or replace function challenge90_admin.reward_days(p_group uuid,p_day date)
returns table(challenge_id uuid,user_id uuid,d date,k integer,wk integer,goal integer,
 minutes bigint,done boolean,easy boolean,cardio bigint,strength bigint,moderate bigint,legacy_before date)
language sql stable set search_path='' as $$
 select c.id,m.user_id,c.start_date+g.i,g.i,g.i/7,c.goal,
 coalesce(a.minutes,0),
 coalesce(a.minutes,0)>=c.goal or coalesce(a.run_m,0)>=5000,
 coalesce(a.minutes,0)>=c.goal and coalesce(a.easy,false),
 least(60,coalesce(a.cardio,0)),coalesce(a.strength,0),coalesce(a.moderate,0),c.legacy_bonus_before
 from public.challenges c join public.members m on m.challenge_id=c.id
 cross join lateral pg_catalog.generate_series(0,c.duration-1) g(i)
 left join lateral (
  select sum(x.minutes) minutes,sum(x.distance_m) filter(where x.kind='Löpning') run_m,
   bool_and(coalesce(x.intensity in (1,2),false)) easy,
   sum(x.minutes) filter(where x.kind in ('Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Dans') and x.intensity between 3 and 5) cardio,
   sum(x.minutes) filter(where x.kind='Styrketräning') strength,
   sum(x.minutes) filter(where x.intensity between 3 and 5) moderate
  from public.activities x where x.challenge_id=c.id and x.user_id=m.user_id and x.activity_date=c.start_date+g.i
 ) a on true
 where (p_group is null or c.id=p_group) and c.start_date+g.i<=p_day
$$;
revoke all on function challenge90_admin.reward_days(uuid,date) from public,anon,authenticated;

-- Snapshot only on first application. Re-running cannot grant new opening XP.
-- Reproduce v1.14 precisely, including the distance goal, partial weeks,
-- shared bonuses, longest-pass cap, old intensity and boss wins.
with inserted as (
 insert into challenge90_admin.reward_cutover(singleton,starts_on)
 values(true,(now() at time zone 'Europe/Stockholm')::date+1)
 on conflict do nothing returning starts_on-1 as asof
), ds as (
 select d.* from inserted i cross join lateral challenge90_admin.reward_days(null,i.asof) d
), group_day as (
 select challenge_id,d,count(*) n,count(*) filter(where done) qualified,
 count(*) filter(where minutes>=goal) minute_qualified,
 max(least(60,minutes)) filter(where minutes>=goal) leader
 from ds group by challenge_id,d
), marks as (
 select ds.*,sum(case when done then 0 else 1 end) over(partition by challenge_id,user_id order by d) island,
 sum(case when done then 0 else 1 end) over(partition by challenge_id,user_id,wk order by d) week_island
 from ds
), runs as (
 select challenge_id,user_id,sum(n/7)*50 xp from (
  select challenge_id,user_id,island,count(*) n from marks where done group by challenge_id,user_id,island
 ) t group by challenge_id,user_id
), week_runs as (
 select challenge_id,user_id,wk,max(n) n from (
  select challenge_id,user_id,wk,week_island,count(*) n from marks where done group by challenge_id,user_id,wk,week_island
 ) t group by challenge_id,user_id,wk
), type_week as (
 select a.challenge_id,a.user_id,(a.activity_date-c.start_date)/7 wk,a.kind,sum(a.minutes) n
 from inserted i join public.challenges c on true join public.activities a on a.challenge_id=c.id
 where a.activity_date>=c.start_date and a.activity_date<c.start_date+c.duration and a.activity_date<=i.asof
 group by a.challenge_id,a.user_id,(a.activity_date-c.start_date)/7,a.kind
), type_xp as (
 select challenge_id,user_id,count(*) filter(where n>=30)*20 xp from (
  select challenge_id,user_id,kind,sum(n) n from type_week group by challenge_id,user_id,kind
 ) t group by challenge_id,user_id
), varieties as (
 select challenge_id,user_id,wk,count(*) filter(where n>=15) n from type_week group by challenge_id,user_id,wk
), week_stats as (
 select d.challenge_id,d.user_id,d.wk,least(7,c.duration-d.wk*7) len,
 count(*) filter(where d.done) n,
 count(*) filter(where d.done and d.k%7<least(7,c.duration-d.wk*7)/2) first_half,
 count(*) filter(where d.done and d.k%7>=least(7,c.duration-d.wk*7)/2) last_half,
 sum(d.cardio)>=150 cardio_ok,count(*) filter(where d.strength>=15)>=2 strength_ok,
 count(*) filter(where d.easy)>=2 easy_ok
 from ds d join public.challenges c on c.id=d.challenge_id group by d.challenge_id,d.user_id,d.wk,c.duration
), week_scores as (
 select w.challenge_id,w.user_id,
 sum(case w.wk%5 when 0 then case when w.n>=least(5,w.len) then 40 else 0 end
 when 1 then case when coalesce(r.n,0)>=least(3,w.len) then 40 else 0 end
 when 2 then case when w.n>=least(6,w.len) then 40 else 0 end
 when 3 then case when w.first_half>=least(2,w.len/2) and w.last_half>=least(2,w.len-w.len/2) then 40 else 0 end
 else case when w.n=w.len then 40 else 0 end end
 +case when w.cardio_ok then 50 else 0 end +case when w.strength_ok then 50 else 0 end
 +case when coalesce(v.n,0)>=3 then 25 else 0 end +case when w.easy_ok then 25 else 0 end
 +case when w.cardio_ok and w.strength_ok and coalesce(v.n,0)>=3 and w.easy_ok then 50 else 0 end) xp
 from week_stats w left join week_runs r using(challenge_id,user_id,wk)
 left join varieties v using(challenge_id,user_id,wk) group by w.challenge_id,w.user_id
), daily_scores as (
 select d.challenge_id,d.user_id,
 coalesce(array_agg(d.d order by d.d) filter(where d.done),'{}'::date[]) credited_days,
 count(*) filter(where d.done)*100
 +count(*) filter(where d.d<i.asof and d.d<d.legacy_before and d.minutes>=d.goal and g.minute_qualified>=2 and least(60,d.minutes)=g.leader)*25
 +count(*) filter(where d.d<d.legacy_before and d.moderate>=d.goal)*5
 +count(*) filter(where d.d<i.asof and g.n>=2 and g.qualified=g.n and d.done)*10 xp
 from ds d join group_day g using(challenge_id,d) cross join inserted i group by d.challenge_id,d.user_id
), bosses as (
 select g.challenge_id,(g.d-c.start_date)/7 wk,
 sum(g.qualified*100+case when g.d<i.asof and g.qualified=g.n then 50 else 0 end)>=ceil(least(7,c.duration-((g.d-c.start_date)/7)*7)*max(g.n)*0.8)*100 won
 from group_day g join public.challenges c on c.id=g.challenge_id cross join inserted i
 where g.n>=2 group by g.challenge_id,(g.d-c.start_date)/7,c.duration
), boss_scores as (
 select challenge_id,count(*) filter(where won)*100 xp from bosses group by challenge_id
)
insert into challenge90_admin.reward_opening(challenge_id,user_id,xp,credited_days)
select m.challenge_id,m.user_id,
 (coalesce(d.xp,0)+coalesce(r.xp,0)+coalesce(t.xp,0)+coalesce(w.xp,0)+coalesce(b.xp,0))::int,
 coalesce(d.credited_days,'{}'::date[])
from inserted i join public.members m on true
left join daily_scores d using(challenge_id,user_id)
left join runs r using(challenge_id,user_id)
left join type_xp t using(challenge_id,user_id)
left join week_scores w using(challenge_id,user_id)
left join boss_scores b using(challenge_id)
on conflict do nothing;

-- New formula is authoritative server-side. Only total XP of group peers
-- and the caller's own breakdown are returned. No client chooses a date or ID.
create or replace function public.get_sustainable_xp() returns jsonb
language sql stable security definer set search_path='' as $$
 with me as (
  select m.challenge_id,m.user_id,co.starts_on,(now() at time zone 'Europe/Stockholm')::date asof
  from public.members m cross join challenge90_admin.reward_cutover co where m.user_id=auth.uid()
 ), ds as (
  select d.* from me cross join lateral challenge90_admin.reward_days(me.challenge_id,me.asof) d
 ), marks as (
  select d.*,lag(d.d) over(partition by d.user_id order by d.d) previous_done
  from ds d where d.done
 ), group_day as (
  select d,count(*) n,count(*) filter(where done) qualified from ds group by d
 ), category_minutes as (
  select a.user_id,(a.activity_date-c.start_date)/7 wk,
   case when a.kind in ('Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Dans') then 'cardio'
   when a.kind='Styrketräning' then 'strength' when a.kind in ('Yoga','Pilates','Rörlighet') then 'mobility' end category,
   sum(a.minutes) n
  from me join public.challenges c on c.id=me.challenge_id join public.activities a on a.challenge_id=c.id
  where a.activity_date>=greatest(c.start_date,me.starts_on) and a.activity_date<=me.asof and a.activity_date<c.start_date+c.duration
  group by a.user_id,(a.activity_date-c.start_date)/7,category
 ), category_week as (
  select user_id,wk,count(*) filter(where category is not null and n>=15) n from category_minutes group by user_id,wk
 ), weeks as (
  select d.user_id,d.wk,count(*) filter(where d.done) n,count(*) filter(where d.easy) easy
  from ds d cross join me where d.d>=me.starts_on group by d.user_id,d.wk
 ), week_bonuses as (
  select w.user_id,sum(case when w.n>=5 then 75 else 0 end+case when w.n>=7 then 100 else 0 end) consistency,
   sum(case when coalesce(c.n,0)>=3 then 100 else 0 end) variation,
   sum(least(w.easy,2)*30) recovery
  from weeks w left join category_week c using(user_id,wk) group by w.user_id
 ), scores as (
  select m.user_id,coalesce(o.xp,0) opening,
   (select count(*)*100 from ds d where d.user_id=m.user_id and d.done and not(d.d=any(coalesce(o.credited_days,'{}'::date[])))) base,
   coalesce(w.consistency,0) consistency,coalesce(w.variation,0) variation,coalesce(w.recovery,0) recovery,
   case when exists(select 1 from marks t where t.user_id=m.user_id and t.d>=me.starts_on and t.d-t.previous_done>=4) then 50 else 0 end comeback,
   (select count(*)*10 from ds d join group_day g using(d) where d.user_id=m.user_id and d.d>=me.starts_on and d.d<me.asof and d.done and g.n>=2 and g.n=g.qualified) team
  from me join public.members m on m.challenge_id=me.challenge_id
  left join challenge90_admin.reward_opening o on o.challenge_id=m.challenge_id and o.user_id=m.user_id
  left join week_bonuses w on w.user_id=m.user_id
 ), totals as (
  select s.*,opening+base+consistency+variation+recovery+comeback+team xp from scores s
 )
 select jsonb_build_object('starts_on',me.starts_on,'me',me.user_id,
 'totals',coalesce((select jsonb_object_agg(t.user_id,t.xp) from totals t),'{}'::jsonb),
 'own',(select to_jsonb(t)-'user_id' from totals t where t.user_id=me.user_id)) from me
$$;
revoke all on function public.get_sustainable_xp() from public,anon,authenticated;
grant execute on function public.get_sustainable_xp() to authenticated;
commit;
