-- Challenge90 v1.9. No existing users, activities or memberships are changed.
begin;
create table if not exists public.account_deletion_requests (
 user_id uuid primary key references auth.users(id) on delete cascade,
 requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
-- No direct access, including new default grants; RPCs below derive the user ID.
revoke all on public.account_deletion_requests from public,anon,authenticated;

create or replace function public.get_my_deletion_request() returns timestamptz
language sql stable security definer set search_path='' as $$
 select requested_at from public.account_deletion_requests where user_id=auth.uid()
$$;
revoke all on function public.get_my_deletion_request() from public,anon,authenticated;
grant execute on function public.get_my_deletion_request() to authenticated;

-- One pending request per real account, including accounts not yet in a group.
-- Retrying preserves the timestamp. Cancellation removes only the caller's request.
create or replace function public.set_my_deletion_request(p_requested boolean) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result timestamptz;
begin
 if uid is null or p_requested is null then raise exception 'Ogiltig begäran.'; end if;
 if not exists(select 1 from auth.users where id=uid) then raise exception 'Kontot finns inte.'; end if;
 if p_requested then
  insert into public.account_deletion_requests(user_id) values(uid) on conflict(user_id) do nothing;
  select requested_at into result from public.account_deletion_requests where user_id=uid;
 else
  delete from public.account_deletion_requests where user_id=uid;
 end if;
 return result;
end $$;
revoke all on function public.set_my_deletion_request(boolean) from public,anon,authenticated;
grant execute on function public.set_my_deletion_request(boolean) to authenticated;
-- SQL Editor only; never grant client access. Invoker must already be able
-- to delete from auth.users. The row lock makes cancellation vs deletion atomic.
create schema if not exists challenge90_admin;
revoke all on schema challenge90_admin from public,anon,authenticated;
create or replace function challenge90_admin.process_account_deletion(p_user_id uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.account_deletion_requests where user_id=p_user_id for update;
 if not found then raise exception 'Ingen väntande raderingsbegäran.'; end if;
 delete from auth.users where id=p_user_id;
 if not found then raise exception 'Kontot finns inte.'; end if;
end $$;
revoke all on function challenge90_admin.process_account_deletion(uuid) from public,anon,authenticated;

-- Defence in depth: no direct access to membership, invitation hashes or likes.
alter table public.challenges enable row level security;
alter table public.members enable row level security;
alter table public.activities enable row level security;
alter table public.activity_likes enable row level security;
revoke all on public.challenges,public.members,public.activity_likes from public,anon,authenticated;
revoke all on public.activities from public,anon;
-- A legacy display name may itself contain an address. Mask it at the API boundary
-- without changing the existing row or breaking theme/feed settings.
create or replace function public.safe_member_name(p_name text) returns text
language sql immutable set search_path='' as $$
 select case when p_name ~ '[^[:space:]@]+@[^[:space:]@]+' then 'Medlem' else p_name end
$$;
revoke all on function public.safe_member_name(text) from public,anon,authenticated;
create or replace function public.join_challenge(p_code text,p_name text) returns void
language plpgsql security definer set search_path='' as $$
declare c_id uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Du måste logga in.'; end if;
 if char_length(trim(p_name)) not between 1 and 40 or p_name is null then raise exception 'Ange ditt namn.'; end if;
 if p_name ~ '[^[:space:]@]+@[^[:space:]@]+' then raise exception 'Använd ett visningsnamn, inte en e-postadress.'; end if;
 if p_code is null or char_length(p_code) not between 12 and 128 then raise exception 'Fel inbjudningskod.'; end if;
 if exists(select 1 from public.members where user_id=uid) then raise exception 'Du är redan medlem.'; end if;
 select id into c_id from public.challenges where invite_hash=encode(extensions.digest(trim(p_code),'sha256'),'hex') limit 1;
 if c_id is null then raise exception 'Fel inbjudningskod.'; end if;
 insert into public.members(challenge_id,user_id,name) values(c_id,uid,trim(p_name));
end $$;
revoke all on function public.join_challenge(text,text) from public,anon,authenticated;
grant execute on function public.join_challenge(text,text) to authenticated;

create or replace function public.challenge_dashboard() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'challenge',jsonb_build_object('id',c.id,'name',c.name,'start_date',c.start_date,'duration',c.duration,'goal',c.goal),
 'me',jsonb_build_object('id',m.user_id,'name',public.safe_member_name(m.name)),
 'members',coalesce((
 select jsonb_agg(jsonb_build_object('id',p.user_id,'name',public.safe_member_name(p.name),'daily',coalesce(
 (select jsonb_object_agg(d.activity_date,d.total) from
 (select a.activity_date,sum(a.minutes) total from public.activities a
 where a.challenge_id=c.id and a.user_id=p.user_id group by a.activity_date) d),'{}'::jsonb)) order by p.name)
 from public.members p where p.challenge_id=c.id),'[]'::jsonb))
 from public.members m join public.challenges c on c.id=m.challenge_id
 where m.user_id=auth.uid()
$$;
revoke all on function public.challenge_dashboard() from public,anon,authenticated;
grant execute on function public.challenge_dashboard() to authenticated;
create or replace function public.get_group_feed(p_page integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
 with me as (
   select user_id,challenge_id,feed_shared from public.members where user_id=auth.uid()
 ), items as (
   select a.id,a.activity_date,a.kind,a.minutes,a.intensity,public.safe_member_name(m.name) as name,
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

commit;
