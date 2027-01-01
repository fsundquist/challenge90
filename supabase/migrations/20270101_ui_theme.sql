-- Challenge90 v1.5: private UI preference, no activity or XP changes.
begin;
alter table public.members add column if not exists ui_theme text not null default 'modern'
 check (ui_theme in ('modern','retro','rts'));

create or replace function public.get_ui_theme() returns text
language sql stable security definer set search_path='' as $$
 select m.ui_theme from public.members m where m.user_id=auth.uid()
$$;
revoke all on function public.get_ui_theme() from public,anon,authenticated;
grant execute on function public.get_ui_theme() to authenticated;

create or replace function public.set_ui_theme(p_theme text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_theme is null or p_theme not in ('modern','retro','rts') then
  raise exception 'Ogiltigt designläge.';
 end if;
 update public.members set ui_theme=p_theme where user_id=auth.uid();
 if not found then raise exception 'Du är inte medlem i någon grupp.'; end if;
end $$;
revoke all on function public.set_ui_theme(text) from public,anon,authenticated;
grant execute on function public.set_ui_theme(text) to authenticated;
commit;
