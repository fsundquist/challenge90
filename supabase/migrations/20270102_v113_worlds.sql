-- v1.13: widen existing type/theme checks without migrating any row.
begin;
alter table public.activities drop constraint if exists activities_kind_check;
alter table public.activities add constraint activities_kind_check
 check(kind in ('Promenad','Rodd','Löpning','Cykling','Styrketräning','Simning','Skidor','Yoga','Pilates','Dans','Rörlighet','Övrigt'));
alter table public.members drop constraint if exists members_ui_theme_check;
alter table public.members add constraint members_ui_theme_check
 check(ui_theme in ('modern','retro','rts','garden','fantasy','nordic'));
create or replace function public.set_ui_theme(p_theme text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_theme is null or p_theme not in ('modern','retro','rts','garden','fantasy','nordic') then
  raise exception 'Ogiltigt designläge.';
 end if;
 update public.members set ui_theme=p_theme where user_id=auth.uid();
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
end $$;
revoke all on function public.set_ui_theme(text) from public,anon,authenticated;
grant execute on function public.set_ui_theme(text) to authenticated;

-- Existing balance and XP rules unchanged; only dance is included as cardio
-- when the user reports intensity 3–5. All new types count toward variety.
create or replace function public.get_group_training_rewards() returns jsonb
language sql stable security definer set search_path='' as $$
 with me as (
  select c.id,c.start_date,c.duration,c.goal,c.legacy_bonus_before
  from public.members m join public.challenges c on c.id=m.challenge_id
  where m.user_id=auth.uid()
 ), eligible as (
  select a.user_id,a.kind,a.minutes,a.intensity,a.activity_date,me.goal,me.legacy_bonus_before,
   ((a.activity_date-me.start_date)/7) as wk
  from me join public.activities a on a.challenge_id=me.id
  where a.activity_date>=me.start_date and a.activity_date<me.start_date+me.duration
   and a.activity_date<=(now() at time zone 'Europe/Stockholm')::date
 ), type_total as (
  select user_id,kind,sum(minutes) total from eligible group by user_id,kind
 ), type_week as (
  select user_id,wk,kind,sum(minutes) total from eligible group by user_id,wk,kind
 ), variety_week as (
  select user_id,wk,count(*) filter(where total>=15) as varieties from type_week group by user_id,wk
 ), day_total as (
  select user_id,wk,activity_date,goal,legacy_bonus_before,
   least(60,coalesce(sum(minutes) filter(where kind in ('Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Dans') and intensity between 3 and 5),0)) as cardio,
   coalesce(sum(minutes) filter(where kind='Styrketräning'),0) as strength,
   bool_and(coalesce(intensity between 1 and 2,false)) and sum(minutes)>=goal as easy,
   coalesce(sum(minutes) filter(where intensity between 3 and 5),0) as legacy_moderate
  from eligible group by user_id,wk,activity_date,goal,legacy_bonus_before
 ), week_total as (
  select user_id,wk,sum(cardio)>=150 as cardio_ok,count(*) filter(where strength>=15)>=2 as strength_ok,
   count(*) filter(where easy)>=2 as easy_ok
  from day_total group by user_id,wk
 ), balance_scores as (
  select w.user_id,w.wk,
   (case when w.cardio_ok then 50 else 0 end)
   +(case when w.strength_ok then 50 else 0 end)
   +(case when v.varieties>=3 then 25 else 0 end)
   +(case when w.easy_ok then 25 else 0 end)
   +(case when w.cardio_ok and w.strength_ok and v.varieties>=3 and w.easy_ok then 50 else 0 end) as xp
  from week_total w join variety_week v using(user_id,wk)
 ), scores as (
  select m.user_id,
   (select count(*)*20 from type_total t where t.user_id=m.user_id and t.total>=30)
   +(select count(*)*5 from day_total d where d.user_id=m.user_id and d.activity_date<d.legacy_bonus_before and d.legacy_moderate>=d.goal)
   +coalesce((select sum(b.xp) from balance_scores b where b.user_id=m.user_id),0) as xp
  from me join public.members m on m.challenge_id=me.id
 )
 select jsonb_build_object('legacy_before',me.legacy_bonus_before,'bonuses',
  coalesce((select jsonb_object_agg(user_id,xp) from scores),'{}'::jsonb)) from me
$$;
revoke all on function public.get_group_training_rewards() from public,anon,authenticated;
grant execute on function public.get_group_training_rewards() to authenticated;

commit;
