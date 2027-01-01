-- Kör en gång i ett nytt Supabase-projekt.
begin;
create extension if not exists pgcrypto with schema extensions;
create table public.challenges (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 1 and 80),
 start_date date not null,
 duration integer not null default 90 check(duration=90),
 goal integer not null default 30 check(goal=30),
 invite_hash text not null
);
create table public.members (
 challenge_id uuid not null references public.challenges on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 name text not null check(char_length(name) between 1 and 40),
 primary key(challenge_id,user_id),
 unique(user_id)
);
create table public.activities (
 id uuid primary key default gen_random_uuid(),
 challenge_id uuid not null,
 user_id uuid not null default auth.uid(),
 activity_date date not null,
 kind text not null check(kind in ('Promenad','Rodd','Löpning','Cykling','Styrketräning','Simning','Skidor','Övrigt')),
 minutes integer not null check(minutes between 1 and 1440),
 note text not null default '' check(char_length(note)<=300),
 foreign key(challenge_id,user_id) references public.members(challenge_id,user_id) on delete cascade
);
create index activities_group_date on public.activities(challenge_id,activity_date,user_id);
alter table public.challenges enable row level security;
alter table public.members enable row level security;
alter table public.activities enable row level security;
revoke all on public.challenges,public.members,public.activities from anon,authenticated;
grant select,insert,update,delete on public.activities to authenticated;
create policy activities_read on public.activities for select to authenticated using (user_id=(select auth.uid()));
create policy activities_insert on public.activities for insert to authenticated with check (user_id=(select auth.uid()));
create policy activities_update on public.activities for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy activities_delete on public.activities for delete to authenticated using (user_id=(select auth.uid()));

create function public.check_activity_date() returns trigger
language plpgsql security definer set search_path='' as $$
declare c public.challenges%rowtype;
begin
 select * into c from public.challenges where id=new.challenge_id;
 if not found or new.activity_date<c.start_date or new.activity_date>=c.start_date+c.duration
 or new.activity_date>(now() at time zone 'Europe/Stockholm')::date then
 raise exception 'Datumet måste ligga inom challengen och får inte ligga i framtiden.';
 end if;
 return new;
end $$;
create trigger validate_activity before insert or update on public.activities for each row execute function public.check_activity_date();
revoke all on function public.check_activity_date() from public,anon,authenticated;

create function public.join_challenge(p_code text,p_name text) returns void
language plpgsql security definer set search_path='' as $$
declare c_id uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Du måste logga in.'; end if;
 if char_length(trim(p_name)) not between 1 and 40 or p_name is null then raise exception 'Ange ditt namn.'; end if;
 if p_code is null or char_length(p_code) not between 12 and 128 then raise exception 'Fel inbjudningskod.'; end if;
 if exists(select 1 from public.members where user_id=uid) then raise exception 'Du är redan medlem.'; end if;
 select id into c_id from public.challenges where invite_hash=encode(extensions.digest(trim(p_code),'sha256'),'hex') limit 1;
 if c_id is null then raise exception 'Fel inbjudningskod.'; end if;
 insert into public.members(challenge_id,user_id,name) values(c_id,uid,trim(p_name));
end $$;
revoke all on function public.join_challenge(text,text) from public,anon;
grant execute on function public.join_challenge(text,text) to authenticated;

-- Bara gruppmedlemmar får se namn och summerade minuter; aldrig e-post eller anteckningar.
create function public.challenge_dashboard() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'challenge',jsonb_build_object('id',c.id,'name',c.name,'start_date',c.start_date,'duration',c.duration,'goal',c.goal),
 'me',jsonb_build_object('id',m.user_id,'name',m.name),
 'members',coalesce((
 select jsonb_agg(jsonb_build_object('id',p.user_id,'name',p.name,'daily',coalesce(
 (select jsonb_object_agg(d.activity_date,d.total) from
 (select a.activity_date,sum(a.minutes) total from public.activities a
 where a.challenge_id=c.id and a.user_id=p.user_id group by a.activity_date) d),'{}'::jsonb)) order by p.name)
 from public.members p where p.challenge_id=c.id),'[]'::jsonb))
 from public.members m join public.challenges c on c.id=m.challenge_id
 where m.user_id=auth.uid()
$$;
revoke all on function public.challenge_dashboard() from public,anon;
grant execute on function public.challenge_dashboard() to authenticated;
commit;
