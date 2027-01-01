// Run in isolated PGlite; does not connect to production.
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const db=new PGlite({extensions:{pgcrypto}})
const [A,B,C,D]=[1,2,3,4].map(n=>'00000000-0000-0000-0000-00000000000'+n)
const [G,H]=[1,2].map(n=>'10000000-0000-0000-0000-00000000000'+n)
const [P,Q,R]=[1,2,3].map(n=>'20000000-0000-0000-0000-00000000000'+n)
await db.exec(`create role anon;create role authenticated;create schema auth;create schema extensions;
create table auth.users(id uuid primary key,email text not null);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;`)
const sql=async(path)=>db.exec(await readFile(new URL('../'+path,import.meta.url),'utf8'))
await sql('supabase/schema.sql')
for(const m of ['activity_feed','xp_factions','ui_theme','balanced_rewards'])await sql('supabase/migrations/20270101_'+m+'.sql')
await db.exec(`
insert into auth.users values ('${A}','alice@example.invalid'),('${B}','bob@example.invalid'),('${C}','charlie@example.invalid'),('${D}','d@example.invalid');
insert into public.challenges(id,name,start_date,invite_hash) values ('${G}','G',(now() at time zone 'Europe/Stockholm')::date-1,encode(extensions.digest('valid-invite-code','sha256'),'hex')),('${H}','H',(now() at time zone 'Europe/Stockholm')::date-1,'secret-hash');
insert into public.members(challenge_id,user_id,name,feed_shared) values ('${G}','${A}','alice@example.invalid',true),('${G}','${B}','Bob',true),('${H}','${C}','Charlie',true);
insert into public.activities(id,challenge_id,user_id,activity_date,kind,minutes,note) values ('${P}','${G}','${A}',(now() at time zone 'Europe/Stockholm')::date,'Rodd',35,'private-alpha'),('${Q}','${G}','${B}',(now() at time zone 'Europe/Stockholm')::date,'Promenad',30,'private-beta'),('${R}','${H}','${C}',(now() at time zone 'Europe/Stockholm')::date,'Cykling',45,'private-gamma');
insert into public.activity_likes values ('${P}','${B}'),('${Q}','${A}'),('${R}','${C}');
`)
const snapshot=async()=>Promise.all(['members','activities','activity_likes','challenges'].map(async t=>(await db.query('select * from public.'+t+' order by 1,2')).rows))
const before=await snapshot()
await sql('supabase/migrations/20270101_privacy.sql');await sql('supabase/migrations/20270101_privacy.sql')
assert.deepEqual(await snapshot(),before)
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const val=async(q,args=[])=>Object.values((await db.query(q,args)).rows[0])[0]
const get=()=>val('select public.get_my_deletion_request()')
const set=v=>val('select public.set_my_deletion_request($1)',[v])
const dashboard=()=>val('select public.challenge_dashboard()')
const feed=()=>val('select public.get_group_feed(0)')
const denied=async(q,args=[])=>assert.rejects(db.query(q,args),/permission denied/)
await role('', 'anon');await denied('select public.get_my_deletion_request()');await denied('select public.set_my_deletion_request(true)');await denied('select public.challenge_dashboard()');await denied('select * from public.activities')
await role(A)
assert.equal(await get(),null)
const first=await set(true);assert.ok(first);assert.deepEqual(await set(true),first);assert.deepEqual(await get(),first)
await denied('select * from public.account_deletion_requests');await denied('delete from public.account_deletion_requests');await denied('select challenge90_admin.process_account_deletion($1)',[B]);await denied('select email from auth.users')
assert.equal((await db.query('select id from public.activities')).rows.length,1)
assert.equal((await db.query('update public.activities set minutes=99 where id=$1 returning id',[Q])).rows.length,0)
assert.equal((await db.query('delete from public.activities where id=$1 returning id',[Q])).rows.length,0)
await assert.rejects(db.query("insert into public.activities(challenge_id,user_id,activity_date,kind,minutes) values($1,$2,(now() at time zone 'Europe/Stockholm')::date,'Rodd',30)",[G,B]),/row-level security/)
await role(B)
assert.equal(await get(),null);assert.equal(await set(false),null)
const d=await dashboard(),f=await feed()
assert.deepEqual(d.members.map(m=>m.id).sort(),[A,B]);assert.equal(d.members.find(m=>m.id===A).name,'Medlem')
assert.equal(f.items.find(i=>i.id===P).name,'Medlem')
assert.ok(!JSON.stringify([d,f]).includes('@example.invalid'))
assert.ok(!JSON.stringify([d,f]).includes('private-alpha'))
await role(C);assert.deepEqual((await dashboard()).members.map(m=>m.id),[C]);assert.equal((await feed()).items.length,1)
await role(D);assert.equal(await dashboard(),null);assert.ok(await set(true));assert.equal(await set(false),null)
await assert.rejects(db.query("select public.join_challenge('valid-invite-code','d@example.invalid')"),/visningsnamn/)
await role(A);assert.deepEqual(await get(),first);await set(false)
await db.exec('reset role')
await assert.rejects(db.query('select challenge90_admin.process_account_deletion($1)',[A]),/Ingen väntande/)
assert.deepEqual(await snapshot(),before)
await role(A);await set(true)
await db.exec('reset role')
await db.query('select challenge90_admin.process_account_deletion($1)',[A])
assert.equal(await val('select count(*)::int from auth.users where id=$1',[A]),0)
assert.equal(await val('select count(*)::int from public.members where user_id=$1',[A]),0)
assert.equal(await val('select count(*)::int from public.activities where user_id=$1',[A]),0)
assert.equal(await val('select count(*)::int from public.activity_likes where user_id=$1 or activity_id=$2',[A,P]),0)
assert.equal(await val('select count(*)::int from public.account_deletion_requests'),0)
assert.equal(await val('select count(*)::int from public.activities'),2)
assert.deepEqual((await db.query('select * from public.activities order by 1,2')).rows,before[1].filter(a=>a.user_id!==A))
await role(A);assert.equal(await dashboard(),null);await assert.rejects(set(true),/Kontot finns inte/);await assert.rejects(db.query("select public.join_challenge('valid-invite-code','Alice')"),/foreign key/)
await role(B);assert.deepEqual((await dashboard()).members.map(m=>m.id),[B])
await db.exec('reset role');await sql('supabase/security-check.sql')
await db.close()
console.log('PASS: idempotent additive migration; request isolation and cancellation; unauthorized access denied; email masking; group isolation; confirmed admin-only deletion and cascades; other activities preserved; stale token cannot rejoin.')
