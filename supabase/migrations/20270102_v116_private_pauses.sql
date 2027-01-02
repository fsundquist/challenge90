-- v1.16: private voluntary pause dates. No changes to activities, XP or group RPCs.
begin;
create schema if not exists challenge90_admin;
revoke all on schema challenge90_admin from public,anon,authenticated;
create table if not exists challenge90_admin.member_pauses (
 challenge_id uuid not null,
 user_id uuid not null,
 pause_date date not null,
 primary key(challenge_id,user_id,pause_date),
 foreign key(challenge_id,user_id) references public.members(challenge_id,user_id) on delete cascade
);
alter table challenge90_admin.member_pauses enable row level security;
revoke all on challenge90_admin.member_pauses from public,anon,authenticated;

-- No reason, diagnosis, peer ID or challenge ID is accepted from the client.
create or replace function public.get_my_pause_days() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('me',m.user_id,'challenge',m.challenge_id,
 'days',coalesce((select jsonb_agg(p.pause_date order by p.pause_date)
 from challenge90_admin.member_pauses p
 where p.challenge_id=m.challenge_id and p.user_id=m.user_id),'[]'::jsonb))
 from public.members m where m.user_id=auth.uid()
$$;
revoke all on function public.get_my_pause_days() from public,anon,authenticated;
grant execute on function public.get_my_pause_days() to authenticated;

create or replace function public.set_my_pause_range(p_start date,p_end date,p_paused boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); cid uuid; first_day date; last_day date;
begin
 if uid is null or p_start is null or p_end is null or p_paused is null then raise exception 'Ogiltig paus.'; end if;
 -- Lock membership to serialize writes for this member and prevent deletion races.
 select m.challenge_id,c.start_date,c.start_date+c.duration-1 into cid,first_day,last_day
 from public.members m join public.challenges c on c.id=m.challenge_id
 where m.user_id=uid for update of m;
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
 if not isfinite(p_start) or not isfinite(p_end) or p_start<first_day or p_end>last_day or p_start>p_end then
  raise exception 'Välj datum inom challengen.';
 end if;
 if p_paused then
  insert into challenge90_admin.member_pauses(challenge_id,user_id,pause_date)
  select cid,uid,p_start+i from pg_catalog.generate_series(0,p_end-p_start) g(i)
  on conflict do nothing;
 else
  delete from challenge90_admin.member_pauses p where p.challenge_id=cid and p.user_id=uid and p.pause_date between p_start and p_end;
 end if;
 -- Read the transaction's own writes directly (avoid STABLE snapshot semantics).
 return jsonb_build_object('me',uid,'challenge',cid,'days',
 coalesce((select jsonb_agg(p.pause_date order by p.pause_date) from challenge90_admin.member_pauses p
 where p.challenge_id=cid and p.user_id=uid),'[]'::jsonb));
end $$;
revoke all on function public.set_my_pause_range(date,date,boolean) from public,anon,authenticated;
grant execute on function public.set_my_pause_range(date,date,boolean) to authenticated;
commit;
