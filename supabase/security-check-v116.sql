-- Expected: RLS true; all direct client permissions false.
select c.relrowsecurity as rls,
 has_table_privilege('anon',c.oid,'select,insert,update,delete') as anon_access,
 has_table_privilege('authenticated',c.oid,'select,insert,update,delete') as authenticated_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='challenge90_admin' and c.relname='member_pauses';
-- Expected: anon false; authenticated true; security_definer true and empty search_path.
select p.proname,p.prosecdef as security_definer,p.proconfig as configuration,
 has_function_privilege('anon',p.oid,'execute') as anon_execute,
 has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in ('get_my_pause_days','set_my_pause_range')
order by p.proname;
