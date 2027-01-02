import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const bundled=await build({stdin:{contents:"export {getRewards} from './src/rewards.ts';export {sumActivityDays,addDays} from './src/domain';export {demoSustainable} from './src/sustainable.ts';",resolveDir:process.cwd()},bundle:true,resolveExtensions:['.ts','.tsx','.js'],format:'esm',platform:'node',write:false})
const {getRewards,sumActivityDays,addDays,demoSustainable}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'))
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
for(const m of ['running_distance','feature_poll','v112_activity_distance','v113_worlds','v114_faction_keys'])await sql('supabase/migrations/20270102_'+m+'.sql')
const day=(await db.query("select (now() at time zone 'Europe/Stockholm')::date::text d")).rows[0].d
const start=addDays(day,-28),legacy=addDays(start,10),challenge={id:G,name:'Test',start_date:start,duration:90,goal:30}
await db.exec(`insert into auth.users values ('${A}','a@example.invalid'),('${B}','b@example.invalid'),('${C}','c@example.invalid'),('${D}','d@example.invalid');
insert into public.challenges(id,name,start_date,invite_hash,legacy_bonus_before) values ('${G}','G','${start}','secret-g','${legacy}'),('${H}','H','${start}','secret-h','${legacy}');
insert into public.members(challenge_id,user_id,name,xp_faction,ui_theme) values ('${G}','${A}','Alice','iron_frontier','garden'),('${G}','${B}','Bob','lumen_concord','rts'),('${H}','${C}','Charlie','sporeweave','retro');
insert into public.feature_poll_ballots values ('${G}','${A}',array[1,4,10]);`)
const add=async(uid,group,offset,kind,minutes,intensity,distance=null)=>db.query('insert into public.activities(challenge_id,user_id,activity_date,kind,minutes,intensity,distance_m) values($1,$2,$3,$4,$5,$6,$7)',[group,uid,addDays(start,offset),kind,minutes,intensity,distance])
for(let i=0;i<28;i++){
 if(![9,10,11,21].includes(i))await add(A,G,i,['Promenad','Styrketräning','Yoga','Rodd','Dans'][i%5],i%3?30:60,i%4?2:4)
 if(i%6!==5)await add(B,G,i,'Löpning',i%3?20:70,i%2?3:2,5000)
}
await add(A,G,0,'Pilates',15,2)
await add(A,G,3,'Rodd',80,5)
await add(C,H,1,'Löpning',18,3,5000)
await add(B,G,28,'Promenad',30,1)
const rows=async(table,order='user_id')=>(await db.query('select * from public.'+table+' order by '+order)).rows
const activities=await rows('activities','id'),members=await rows('members'),poll=await rows('feature_poll_ballots')
const own=(uid)=>activities.filter(a=>a.user_id===uid).map(a=>({...a,activity_date:new Date(a.activity_date).toISOString().slice(0,10)}))
const group=[sumActivityDays(own(A)),sumActivityDays(own(B))]
const expected={[A]:getRewards(challenge,own(A),day,group,'iron_frontier',legacy).xp,[B]:getRewards(challenge,own(B),day,group,'lumen_concord',legacy).xp,[C]:getRewards({...challenge,id:H},own(C),day,[sumActivityDays(own(C))],'sporeweave',legacy).xp}
const migrate=()=>sql('supabase/migrations/20270102_v115_sustainable_xp.sql')
await migrate()
await sql('supabase/security-check-v115.sql')
const openings=(await db.query('select user_id,xp from challenge90_admin.reward_opening')).rows
assert.deepEqual(Object.fromEntries(openings.map(r=>[r.user_id,r.xp])),expected)
assert.deepEqual(await rows('activities','id'),activities)
assert.deepEqual(await rows('members'),members)
assert.deepEqual(await rows('feature_poll_ballots'),poll)
await migrate()
assert.deepEqual((await db.query('select user_id,xp from challenge90_admin.reward_opening')).rows,openings)
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const rpc=async()=>(await db.query('select public.get_sustainable_xp() r')).rows[0].r

// Exercise live v1.15 bonuses too: allow a test-only earlier bonus cutoff.
await db.query('update challenge90_admin.reward_cutover set starts_on=$1',[addDays(start,21)])
const dashboard=async()=>(await db.query('select public.challenge_dashboard() d')).rows[0].d
const get=async()=>(await db.query('select public.get_my_pause_days() p')).rows[0].p
const set=async(from,to,on)=>(await db.query('select public.set_my_pause_range($1,$2,$3) p',[from,to,on])).rows[0].p
await role(A);const xpA=await rpc(),dashA=await dashboard()
await role(B);const xpB=await rpc(),dashB=await dashboard()
await role(C);const xpC=await rpc()
await db.exec('reset role')
const tables=['activities','members','feature_poll_ballots']
const before=await Promise.all(tables.map(t=>rows(t,t==='activities'?'id':'user_id')))
const oldOpenings=(await db.query('select * from challenge90_admin.reward_opening order by user_id')).rows
const cutover=(await db.query('select * from challenge90_admin.reward_cutover')).rows
const xpFunction=(await db.query("select pg_get_functiondef('public.get_sustainable_xp()'::regprocedure) def")).rows[0].def
const v116=()=>sql('supabase/migrations/20270102_v116_private_pauses.sql')
await v116();await sql('supabase/security-check-v116.sql')
await role(A);assert.deepEqual(await get(),{me:A,challenge:G,days:[]});assert.deepEqual(await rpc(),xpA)
assert.deepEqual(await dashboard(),dashA)
const from=addDays(day,-2),to=addDays(day,3)
const days=Array.from({length:6},(_,i)=>addDays(from,i))
assert.deepEqual(await set(from,to,true),{me:A,challenge:G,days})
assert.deepEqual(await set(from,to,true),{me:A,challenge:G,days})
assert.deepEqual(await rpc(),xpA);assert.deepEqual(await dashboard(),dashA)
await assert.rejects(db.query('select * from challenge90_admin.member_pauses'),/permission denied/)
await assert.rejects(db.query('delete from challenge90_admin.member_pauses'),/permission denied/)
for(const invalid of [[addDays(start,-1),day,true],[day,addDays(start,90),true],[day,from,true],[null,day,true],[day,day,null],['infinity','infinity',true]])await assert.rejects(set(...invalid),/Ogiltig|Välj datum/)
await role(B);assert.deepEqual(await get(),{me:B,challenge:G,days:[]})
assert.deepEqual(await rpc(),xpB);assert.deepEqual(await dashboard(),dashB)
await set(day,day,true)
await role(C);assert.deepEqual(await get(),{me:C,challenge:H,days:[]});assert.deepEqual(await rpc(),xpC)
await role(D);assert.equal(await get(),null);await assert.rejects(set(day,day,true),/inte medlem/)
await role('','anon');await assert.rejects(get(),/permission denied/);await assert.rejects(set(day,day,true),/permission denied/)
await role(A);assert.deepEqual((await set(day,to,false)).days,days.slice(0,2));assert.deepEqual(await rpc(),xpA)
await db.exec('reset role')
await v116()
await role(A);assert.deepEqual((await get()).days,days.slice(0,2))
await db.exec('reset role')
assert.deepEqual(await Promise.all(tables.map(t=>rows(t,t==='activities'?'id':'user_id'))),before)
assert.deepEqual((await db.query('select * from challenge90_admin.reward_opening order by user_id')).rows,oldOpenings)
assert.deepEqual((await db.query('select * from challenge90_admin.reward_cutover')).rows,cutover)
assert.equal((await db.query("select pg_get_functiondef('public.get_sustainable_xp()'::regprocedure) def")).rows[0].def,xpFunction)
await db.query('delete from auth.users where id=$1',[A])
assert.equal((await db.query('select count(*)::int n from challenge90_admin.member_pauses where user_id=$1',[A])).rows[0].n,0)
assert.equal((await db.query('select count(*)::int n from challenge90_admin.member_pauses where user_id=$1',[B])).rows[0].n,1)
await db.close()
console.log('PASS: identical XP, dashboard, opening balances, activities, members and votes; private range save/remove, replay, invalid bounds, member isolation, anon denial and account-deletion cascade')
