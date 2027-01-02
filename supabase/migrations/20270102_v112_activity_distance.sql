-- v1.12: widen the v1.10 distance constraint, preserving all existing rows.
-- Only running distance contributes to the existing 5 km goal.
begin;
-- PostgreSQL's automatic name for the v1.10 two-column check is activities_check.
-- Fail rather than dropping an unrelated constraint if the live schema differs.
do $$
begin
 if exists(select 1 from pg_catalog.pg_constraint
   where conrelid='public.activities'::regclass and conname='activities_check'
   and pg_catalog.pg_get_constraintdef(oid) <>
     'CHECK (((distance_m IS NULL) OR ((kind = ''Löpning''::text) AND ((distance_m >= 1) AND (distance_m <= 300000)))))')
 then raise exception 'Oväntad constraint activities_check. Kontrollera schemat innan migrering.';
 end if;
end $$;
alter table public.activities drop constraint if exists activities_check;
alter table public.activities drop constraint if exists activities_supported_distance_check;
alter table public.activities add constraint activities_supported_distance_check
 check(distance_m is null or (
   kind in ('Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Övrigt')
   and distance_m between 1 and 300000
 ));
-- Existing RLS, dashboard (only running), feed and XP functions remain intact.
commit;
