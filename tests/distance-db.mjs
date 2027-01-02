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
insert into public.activities(id,challenge_id,user_id,activity_date,kind,minutes,note) values ('${P}','${G}','${A}',(now() at time zone 'Europe/Stockholm')::date,'Löpning',20,'private-alpha'),('${Q}','${G}','${B}',(now() at time zone 'Europe/Stockholm')::date,'Promenad',30,'private-beta'),('${R}','${H}','${C}',(now() at time zone 'Europe/Stockholm')::date,'Cykling',45,'private-gamma');
insert into public.activity_likes values ('${P}','${B}'),('${Q}','${A}'),('${R}','${C}');
`)
await sql('supabase/migrations/20270101_privacy.sql')
const before=(await db.query('select * from public.activities order by id')).rows
await sql('supabase/migrations/20270102_running_distance.sql')
await sql('supabase/migrations/20270102_running_distance.sql')
assert.deepEqual((await db.query('select * from public.activities order by id')).rows.map(({distance_m,...a})=>a),before)
assert.equal((await db.query('select count(*)::int n from public.activities where distance_m is not null')).rows[0].n,0)
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const dash=async()=>(await db.query('select public.challenge_dashboard() as d')).rows[0].d
const date=await db.query("select ((now() at time zone 'Europe/Stockholm')::date)::text d")
const day=date.rows[0].d
await role(A)
await db.query('update public.activities set distance_m=4999 where id=$1',[P])
let alice=(await dash()).members.find(x=>x.id===A)
assert.equal(alice.daily[day],20);assert.deepEqual(alice.distance_days,[])
await db.query('update public.activities set distance_m=5000 where id=$1',[P])
alice=(await dash()).members.find(x=>x.id===A)
assert.equal(alice.daily[day],20);assert.deepEqual(alice.distance_days,[day])
await assert.rejects(db.query('update public.activities set distance_m=0 where id=$1',[P]),/check constraint/)
await assert.rejects(db.query("update public.activities set kind='Rodd' where id=$1",[P]),/check constraint/)
await role(B)
assert.equal((await dash()).members.find(x=>x.id===A).name,'Medlem')
assert.deepEqual((await dash()).members.find(x=>x.id===A).distance_days,[day])
assert.equal((await db.query('select * from public.activities where id=$1',[P])).rows.length,0)
assert.equal((await db.query('update public.activities set distance_m=9000 where id=$1 returning id',[P])).rows.length,0)
const feed=(await db.query('select public.get_group_feed(0) as f')).rows[0].f
assert.ok(!JSON.stringify(feed).includes('distance_m'))
await role(C)
assert.equal((await dash()).members.length,1)
await role('', 'anon');await assert.rejects(dash(),/permission denied/)
await role(A)
await db.query('update public.activities set distance_m=2500,minutes=12 where id=$1',[P])
const added=(await db.query("insert into public.activities(challenge_id,activity_date,kind,minutes,distance_m) values($1,$2,'Löpning',12,2500) returning id",[G,day])).rows[0].id
alice=(await dash()).members.find(x=>x.id===A)
assert.equal(alice.daily[day],24);assert.deepEqual(alice.distance_days,[day])
await db.query('delete from public.activities where id=$1',[added])
assert.deepEqual((await dash()).members.find(x=>x.id===A).distance_days,[])
await db.query("update public.activities set minutes=30,distance_m=5000 where id=$1",[P])
assert.deepEqual((await dash()).members.find(x=>x.id===A).distance_days,[])
// v1.12: the old running-only constraint is widened without touching data.
await db.exec('reset role')
await sql('supabase/migrations/20270102_feature_poll.sql')
const priorActivities=(await db.query('select * from public.activities order by id')).rows
const priorMembers=(await db.query('select * from public.members order by user_id')).rows
const previousDashboardDefinition=(await db.query("select pg_get_functiondef('public.challenge_dashboard()'::regprocedure) as d")).rows[0].d
await sql('supabase/migrations/20270102_v112_activity_distance.sql')
await sql('supabase/migrations/20270102_v112_activity_distance.sql')
assert.deepEqual((await db.query('select * from public.activities order by id')).rows,priorActivities)
assert.deepEqual((await db.query('select * from public.members order by user_id')).rows,priorMembers)
assert.equal((await db.query("select pg_get_functiondef('public.challenge_dashboard()'::regprocedure) as d")).rows[0].d,previousDashboardDefinition)
await role(A)
await db.query('update public.activities set minutes=20,distance_m=4999 where id=$1',[P])
let other
for(const kind of ['Promenad','Rodd','Cykling','Simning','Skidor','Övrigt']){
 other=(await db.query("insert into public.activities(challenge_id,activity_date,kind,minutes,distance_m) values($1,$2,$3,5,7000) returning id",[G,day,kind])).rows[0].id
 const self=(await dash()).members.find(x=>x.id===A)
 assert.equal(self.daily[day],25);assert.deepEqual(self.distance_days,[])
 assert.equal((await db.query('select distance_m from public.activities where id=$1',[other])).rows[0].distance_m,7000)
 for(const value of [0,-5,300001])await assert.rejects(db.query('update public.activities set distance_m=$1 where id=$2',[value,other]),/check constraint/)
 await assert.rejects(db.query("update public.activities set kind='Styrketräning' where id=$1",[other]),/check constraint/)
 await db.query('delete from public.activities where id=$1',[other])
}
const row=(await db.query("insert into public.activities(challenge_id,activity_date,kind,minutes,distance_m) values($1,$2,'Rodd',5,2000) returning id",[G,day])).rows[0].id
await db.query('update public.activities set distance_m=5000 where id=$1',[P])
assert.deepEqual((await dash()).members.find(x=>x.id===A).distance_days,[day])
await role(B)
assert.equal((await db.query('select * from public.activities where id=$1',[row])).rows.length,0)
assert.equal((await db.query('update public.activities set distance_m=9000 where id=$1 returning id',[row])).rows.length,0)
assert.ok(!JSON.stringify(await dash()).includes('distance_m'))
assert.ok(!JSON.stringify((await db.query('select public.get_group_feed(0) as f')).rows[0].f).includes('distance_m'))
await db.close()
console.log('PASS: additive/idempotent migration, 5km threshold, summed distance, actual minutes, edit/delete, validation, masked names, group isolation, no private distance in feed; v1.12: expanded distance types, existing data unchanged, no non-running goal credit')
