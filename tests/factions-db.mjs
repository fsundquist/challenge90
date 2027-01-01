import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const db=new PGlite({extensions:{pgcrypto}})
const A='00000000-0000-0000-0000-000000000001', B='00000000-0000-0000-0000-000000000002', C='00000000-0000-0000-0000-000000000003', D='00000000-0000-0000-0000-000000000004'
const G='10000000-0000-0000-0000-000000000001', H='10000000-0000-0000-0000-000000000002'
const P='20000000-0000-0000-0000-000000000001', Q='20000000-0000-0000-0000-000000000002', R='20000000-0000-0000-0000-000000000003'
await db.exec(`create role anon; create role authenticated; create schema auth; create schema extensions;
create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon; grant execute on function auth.uid() to authenticated,anon;`)
await db.exec(await readFile(root+'/supabase/schema.sql','utf8'))
await db.exec(`insert into auth.users values ('${A}'),('${B}'),('${C}'),('${D}');
insert into public.challenges(id,name,start_date,invite_hash) values ('${G}','G',(now() at time zone 'Europe/Stockholm')::date-1,'x'),('${H}','H',(now() at time zone 'Europe/Stockholm')::date-1,'y');
insert into public.members(challenge_id,user_id,name) values ('${G}','${A}','Alice'),('${G}','${B}','Bob'),('${H}','${C}','Charlie');
insert into public.activities(id,challenge_id,user_id,activity_date,kind,minutes,note) values ('${P}','${G}','${A}',(now() at time zone 'Europe/Stockholm')::date,'Rodd',35,'secret'),('${Q}','${G}','${B}',(now() at time zone 'Europe/Stockholm')::date,'Promenad',30,'private'),('${R}','${H}','${C}',(now() at time zone 'Europe/Stockholm')::date,'Cykling',45,'hidden');`)
const before=(await db.query('select * from public.activities order by id')).rows
const migration=await readFile(root+'/supabase/migrations/20270101_activity_feed.sql','utf8')
await db.exec(migration);await db.exec(migration)
assert.deepEqual((await db.query('select id,challenge_id,user_id,activity_date,kind,minutes,note from public.activities order by id')).rows,before)
assert.equal((await db.query('select count(*)::int as n from public.activities where intensity is not null')).rows[0].n,0)
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const feed=async()=>(await db.query('select public.get_group_feed(0) as f')).rows[0].f
const share=async(v)=>db.query('select public.set_feed_sharing($1)',[v])
const like=async(id,v)=>db.query('select public.set_activity_like($1,$2)',[id,v])
await role(A)
assert.deepEqual((await db.query('select public.get_group_bonus_xp() as b')).rows[0].b,{[A]:20,[B]:20})
await db.query('update public.activities set intensity=3 where id=$1',[P])
assert.deepEqual((await db.query('select public.get_group_bonus_xp() as b')).rows[0].b,{[A]:25,[B]:20})
assert.deepEqual(await feed(),{sharing:false,has_more:false,items:[]})
await share(true);assert.equal((await feed()).items[0].own,true)
await assert.rejects(like(P,true),/inte tillgänglig/)
await assert.rejects(like(Q,true),/inte tillgänglig/)
await role(B)
let f=await feed();assert.equal(f.items.length,1);assert.equal(f.items[0].name,'Alice');assert.equal(f.items[0].own,false);assert.equal(Object.hasOwn(f.items[0],'note'),false);assert.equal(Object.hasOwn(f.items[0],'user_id'),false)
await like(P,true);await like(P,true);f=await feed();assert.equal(f.items[0].likes,1);assert.equal(f.items[0].liked,true)
await like(P,false);assert.equal((await feed()).items[0].likes,0)
await like(P,true)
assert.equal((await db.query('select * from public.activities')).rows.length,1)
await assert.rejects(db.query('select * from public.activity_likes'),/permission denied/)
await role(C);assert.deepEqual((await db.query('select public.get_group_bonus_xp() as b')).rows[0].b,{[C]:20});await share(true);assert.equal((await feed()).items.length,1);assert.equal((await feed()).items[0].name,'Charlie')
await assert.rejects(like(P,true),/inte tillgänglig/)
await role(D);assert.equal(await feed(),null);await assert.rejects(share(true),/inte medlem/)
await role('', 'anon');await assert.rejects(db.query('select public.get_group_bonus_xp()'),/permission denied/);await assert.rejects(feed(),/permission denied/);await assert.rejects(like(P,true),/permission denied/)
await role(A);await share(false);await role(B);assert.deepEqual((await feed()).items,[]);await assert.rejects(like(P,true),/inte tillgänglig/)
await role(A);await share(true);await db.query('delete from public.activities where id=$1',[P]);await db.exec('reset role');assert.equal((await db.query('select * from public.activity_likes')).rows.length,0)
const previous=(await db.query('select * from public.activities order by id')).rows
const factionMigration=await readFile(root+'/supabase/migrations/20270101_xp_factions.sql','utf8')
await db.exec(factionMigration);await db.exec(factionMigration)
assert.deepEqual((await db.query('select * from public.activities order by id')).rows,previous)
await role(A)
assert.deepEqual((await db.query('select public.get_group_factions() as f')).rows[0].f,{[A]:'terran',[B]:'terran'})
await db.query("select public.set_xp_faction('protoss')")
await assert.rejects(db.query("select public.set_xp_faction('invalid')"),/Ogiltig fraktion/)
await assert.rejects(db.query("update public.members set xp_faction='zerg' where user_id=$1",[B]),/permission denied/)
await role(B);assert.deepEqual((await db.query('select public.get_group_factions() as f')).rows[0].f,{[A]:'protoss',[B]:'terran'})
await db.query("select public.set_xp_faction('zerg')")
await role(C);assert.deepEqual((await db.query('select public.get_group_factions() as f')).rows[0].f,{[C]:'terran'})
await role(D);assert.deepEqual((await db.query('select public.get_group_factions() as f')).rows[0].f,{});await assert.rejects(db.query("select public.set_xp_faction('zerg')"),/inte medlem/)
await role('', 'anon');await assert.rejects(db.query('select public.get_group_factions()'),/permission denied/)
console.log('PASS: previous v1.2 SQL checks, faction migration twice, existing activities unchanged, own selection, other groups excluded, nonmember/anon denied')
await db.exec('reset role')
const preserved=(await db.query('select * from public.activities order by id')).rows
const factionsBefore=(await db.query('select user_id,xp_faction from public.members order by user_id')).rows
const themeMigration=await readFile(root+'/supabase/migrations/20270101_ui_theme.sql','utf8')
await db.exec(themeMigration);await db.exec(themeMigration)
const mode=async()=>(await db.query('select public.get_ui_theme() as mode')).rows[0].mode
const setMode=async(v)=>db.query('select public.set_ui_theme($1)',[v])
await role(A);assert.equal(await mode(),'modern');await setMode('rts');assert.equal(await mode(),'rts')
await assert.rejects(setMode('zerg'),/Ogiltigt designläge/);await assert.rejects(setMode(null),/Ogiltigt designläge/)
await assert.rejects(db.query("update public.members set ui_theme='retro' where user_id=$1",[B]),/permission denied/)
await role(B);assert.equal(await mode(),'modern');await setMode('retro');assert.equal(await mode(),'retro')
await role(C);assert.equal(await mode(),'modern')
await role(D);assert.equal(await mode(),null);await assert.rejects(setMode('rts'),/inte medlem/)
await role('', 'anon');await assert.rejects(mode(),/permission denied/);await assert.rejects(setMode('rts'),/permission denied/)
await role(A);assert.equal(await mode(),'rts');await db.exec('reset role')
assert.deepEqual((await db.query('select * from public.activities order by id')).rows,preserved)
assert.deepEqual((await db.query('select user_id,xp_faction from public.members order by user_id')).rows,factionsBefore)
console.log('PASS: theme migration twice, defaults, private per-member preference, invalid and anonymous denied; activity/faction data unchanged')
// v1.6: compare the SQL total to the TypeScript fixture's 200 XP balance week.
await db.exec('reset role')
await db.exec(`update public.challenges set start_date=(now() at time zone 'Europe/Stockholm')::date-6 where id='${G}'`)
const beforeV16=(await db.query('select * from public.activities order by id')).rows
const membersV16=(await db.query('select * from public.members order by user_id')).rows
const rewardsMigration=await readFile(root+'/supabase/migrations/20270101_balanced_rewards.sql','utf8')
await db.exec(rewardsMigration)
const cutoff=(await db.query('select legacy_bonus_before::text as cut from public.challenges where id=$1',[G])).rows[0].cut
await db.exec(rewardsMigration)
assert.equal((await db.query('select legacy_bonus_before::text as cut from public.challenges where id=$1',[G])).rows[0].cut,cutoff)
assert.deepEqual((await db.query('select * from public.activities order by id')).rows,beforeV16)
assert.deepEqual((await db.query('select * from public.members order by user_id')).rows,membersV16)
const fixture=[[0,'Rodd',60,3],[1,'Cykling',60,4],[2,'Promenad',30,3],[3,'Styrketräning',15,2],[3,'Promenad',15,1],[4,'Styrketräning',15,2],[4,'Promenad',15,2]]
for(const [day,kind,minutes,intensity] of fixture)await db.query(`insert into public.activities(challenge_id,user_id,activity_date,kind,minutes,intensity) values($1,$2,(now() at time zone 'Europe/Stockholm')::date-6+$3::int,$4,$5,$6)`,[G,A,day,kind,minutes,intensity])
const score=async()=>(await db.query('select public.get_group_training_rewards() as r')).rows[0].r
await role(A);let v=await score();assert.deepEqual(v,{legacy_before:cutoff,bonuses:{[A]:295,[B]:20}})
await role(B);assert.deepEqual(await score(),v);await assert.rejects(db.query('select * from public.challenges'),/permission denied/)
await role(C);assert.deepEqual((await score()).bonuses,{[C]:20})
await role(D);assert.equal(await score(),null)
await role('', 'anon');await assert.rejects(score(),/permission denied/)
await db.exec('reset role')
await db.query("update public.challenges set legacy_bonus_before=start_date where id=$1",[G])
await role(A);assert.equal((await score()).bonuses[A],280)
await db.query("update public.activities set minutes=29 where user_id=$1 and kind='Promenad' and intensity=3",[A]);assert.equal((await score()).bonuses[A],180)
console.log('PASS: v1.6 migration idempotent, existing registrations and membership preserved, correct aggregate balances, legacy cutoff, corrections, group isolation and role denial')
await db.close()
