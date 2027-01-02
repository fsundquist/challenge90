-- Read-only after v1.9. Run in Supabase SQL Editor as project administrator.
-- No emails, passwords, hashes, invite codes or user IDs are returned.
-- Expected: all 5 rows rls=true; anon_* all false; authenticated only activities
-- SELECT/INSERT/UPDATE/DELETE; other tables no direct privileges.
select c.relname as table_name,c.relrowsecurity as rls,
 has_table_privilege('anon',c.oid,'select') as anon_select,
 has_table_privilege('anon',c.oid,'insert,update,delete') as anon_write,
 has_table_privilege('authenticated',c.oid,'select') as authenticated_select,
 has_table_privilege('authenticated',c.oid,'insert') as authenticated_insert,
 has_table_privilege('authenticated',c.oid,'update') as authenticated_update,
 has_table_privilege('authenticated',c.oid,'delete') as authenticated_delete
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('challenges','members','activities','activity_likes','account_deletion_requests')
order by c.relname;

-- Expected: 4 activity policies for authenticated, no broad policies.
select tablename,policyname,roles,cmd,qual,with_check
from pg_policies where schemaname='public' and tablename in ('challenges','members','activities','activity_likes','account_deletion_requests')
order by tablename,policyname;

-- Expected: neither anon nor authenticated can execute internal helper/trigger;
-- only authenticated can execute the other app RPCs.
select p.proname, pg_get_function_identity_arguments(p.oid) as arguments,
 p.prosecdef as security_definer,p.proconfig as configuration,
 has_function_privilege('anon',p.oid,'execute') as anon_execute,
 has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in ('join_challenge','challenge_dashboard','get_group_feed','set_feed_sharing','set_activity_like','get_group_bonus_xp','get_group_training_rewards','get_group_faction_keys','set_faction_key','get_group_factions','set_xp_faction','get_ui_theme','set_ui_theme','get_my_deletion_request','set_my_deletion_request','safe_member_name','check_activity_date')
order by p.proname;

-- Count only: legacy names containing @ are masked by v1.9's group RPCs.
select count(*) as masked_display_names from public.members where name ~ '[^[:space:]@]+@[^[:space:]@]+';
select count(*) as pending_deletion_requests from public.account_deletion_requests;


-- v1.14: canonical stored keys only; counts not individual membership records.
select xp_faction,count(*) as memberships from public.members group by xp_faction order by xp_faction;
-- Expect no direct client access to the compatibility dictionary.
select c.relrowsecurity as rls,
 has_table_privilege('anon',c.oid,'select,insert,update,delete') as anon_access,
 has_table_privilege('authenticated',c.oid,'select,insert,update,delete') as authenticated_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='challenge90_admin' and c.relname='faction_key_compat';
