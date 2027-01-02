-- v1.15: old credits have no direct client access and are removed with membership.
select c.relname,c.relrowsecurity,
 has_table_privilege('anon',c.oid,'select,insert,update,delete') as anon_access,
 has_table_privilege('authenticated',c.oid,'select,insert,update,delete') as authenticated_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='challenge90_admin' and c.relname in ('reward_cutover','reward_opening');
select starts_on as new_bonus_start from challenge90_admin.reward_cutover;
select count(*) as preserved_memberships,coalesce(sum(xp),0) as preserved_xp from challenge90_admin.reward_opening;
select has_function_privilege('anon','public.get_sustainable_xp()','execute') as anon_execute,
 has_function_privilege('authenticated','public.get_sustainable_xp()','execute') as authenticated_execute,
 has_function_privilege('authenticated','challenge90_admin.reward_days(uuid,date)','execute') as authenticated_internal;
