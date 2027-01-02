import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const db=new PGlite({extensions:{pgcrypto}})
const [A,B,C,D]=[1,2,3,4].map(n=>'00000000-0000-0000-0000-00000000000'+n)
const [G,H]=[1,2].map(n=>'10000000-0000-0000-0000-00000000000'+n)
await db.exec(`create role anon;create role authenticated;create schema auth;create schema extensions;
create table auth.users(id uuid primary key,email text not null);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;`)
const sql=async(path)=>db.exec(await readFile(new URL('../'+path,import.meta.url),'utf8'))
await sql('supabase/schema.sql')
for(const m of ['activity_feed','xp_factions','ui_theme','balanced_rewards','privacy'])await sql('supabase/migrations/20270101_'+m+'.sql')
for(const m of ['running_distance','feature_poll','v112_activity_distance'])await sql('supabase/migrations/20270102_'+m+'.sql')
await db.exec(`
insert into auth.users values ('${A}','a@example.invalid'),('${B}','b@example.invalid'),('${C}','c@example.invalid'),('${D}','d@example.invalid');
insert into public.challenges(id,name,start_date,invite_hash,legacy_bonus_before) values ('${G}','G',(now() at time zone 'Europe/Stockholm')::date-6,'secret-g',(now() at time zone 'Europe/Stockholm')::date-6),('${H}','H',(now() at time zone 'Europe/Stockholm')::date-6,'secret-h',(now() at time zone 'Europe/Stockholm')::date-6);
insert into public.members(challenge_id,user_id,name,ui_theme,xp_faction,feed_shared) values ('${G}','${A}','Alice','rts','zerg',true),('${G}','${B}','Bob','retro','protoss',true),('${H}','${C}','Charlie','modern','terran',true);
insert into public.activities(challenge_id,user_id,activity_date,kind,minutes,distance_m,intensity) values ('${G}','${B}',(now() at time zone 'Europe/Stockholm')::date,'Rodd',35,3000,3);
insert into public.feature_poll_ballots values ('${G}','${A}',array[1,4,10]);`)
const before=(await db.query('select * from public.activities')).rows
const members=(await db.query('select * from public.members order by user_id')).rows
const poll=(await db.query('select * from public.feature_poll_ballots')).rows
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const score=async()=>(await db.query('select public.get_group_training_rewards() as r')).rows[0].r
await role(A);const scoresBefore=await score()
await db.exec('reset role')
await sql('supabase/migrations/20270102_v113_worlds.sql')
await sql('supabase/migrations/20270102_v113_worlds.sql')
assert.deepEqual((await db.query('select * from public.activities')).rows,before)
assert.deepEqual((await db.query('select * from public.members order by user_id')).rows,members)
assert.deepEqual((await db.query('select * from public.feature_poll_ballots')).rows,poll)
const mode=async()=>(await db.query('select public.get_ui_theme() m')).rows[0].m
const set=async(m)=>db.query('select public.set_ui_theme($1)',[m])
await role(A);assert.deepEqual(await score(),scoresBefore);assert.equal(await mode(),'rts')
for(const m of ['garden','fantasy','nordic','modern','retro','rts']){await set(m);assert.equal(await mode(),m);assert.deepEqual(await score(),scoresBefore)}
await set('garden');await assert.rejects(set('bad'),/Ogiltigt/)
await assert.rejects(db.query("update public.members set ui_theme='garden' where user_id=$1",[B]),/permission denied/)
await role(B);assert.equal(await mode(),'retro')
await role(C);assert.equal(await mode(),'modern')
await role(D);assert.equal(await mode(),null);await assert.rejects(set('garden'),/inte medlem/)
await role('', 'anon');await assert.rejects(mode(),/permission denied/);await assert.rejects(set('garden'),/permission denied/)
await role(A)
const add=async(kind,minutes,intensity,day)=>db.query("insert into public.activities(challenge_id,activity_date,kind,minutes,intensity) values($1,(now() at time zone 'Europe/Stockholm')::date-6+$2::int,$3,$4,$5) returning id",[G,day,kind,minutes,intensity])
for(const [i,kind] of ['Yoga','Pilates','Dans','Rörlighet'].entries()){
 const id=(await add(kind,30,kind==='Dans'?3:2,i)).rows[0].id
 await assert.rejects(db.query('update public.activities set distance_m=5000 where id=$1',[id]),/check constraint/)
}
await assert.rejects(add('unknown',30,2,4),/check constraint/)
assert.equal((await score()).bonuses[A],130) // 80 type + 25 weekly variety + 25 easy
await add('Dans',60,3,4);await add('Dans',60,3,5)
assert.equal((await score()).bonuses[A],180) // only 50 cardio extra
const dash=(await db.query('select public.challenge_dashboard() d')).rows[0].d
assert.equal(dash.members.find(m=>m.id===A).distance_days.length,0)
assert.equal(Object.values(dash.members.find(m=>m.id===A).daily).reduce((a,b)=>a+b,0),240)
assert.ok(!JSON.stringify(dash).includes('ui_theme'))
await role(B);const feed=(await db.query('select public.get_group_feed(0) f')).rows[0].f
for(const kind of ['Yoga','Pilates','Dans','Rörlighet'])assert.ok(feed.items.some(i=>i.kind===kind))
assert.ok(!JSON.stringify(feed).includes('ui_theme'))
assert.equal((await score()).bonuses[A],180)
await role(C);assert.ok(!(A in (await score()).bonuses))
await db.close()
console.log('PASS: migration twice, activity/XP/theme/poll preservation, six private per-account choices, four activity types, no distance, cardio/variety/recovery parity, group isolation')
