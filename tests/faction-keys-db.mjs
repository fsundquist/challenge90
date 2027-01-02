// Test the migration and concurrent generations of client APIs in isolated PGlite.
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {readFile,readdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const db=new PGlite({extensions:{pgcrypto}})
const [A,B,C,D,E]=[1,2,3,4,5].map(n=>'00000000-0000-0000-0000-00000000000'+n)
const [G,H]=[1,2].map(n=>'10000000-0000-0000-0000-00000000000'+n)
const legacy={terran:'iron_frontier',protoss:'lumen_concord',zerg:'sporeweave'}
await db.exec(`create role anon;create role authenticated;create schema auth;create schema extensions;
create table auth.users(id uuid primary key,email text not null);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;`)
const sql=async(path)=>db.exec(await readFile(new URL('../'+path,import.meta.url),'utf8'))
await sql('supabase/schema.sql')
for(const m of ['activity_feed','xp_factions','ui_theme','balanced_rewards','privacy'])await sql('supabase/migrations/20270101_'+m+'.sql')
for(const m of ['running_distance','feature_poll','v112_activity_distance','v113_worlds'])await sql('supabase/migrations/20270102_'+m+'.sql')
await db.exec(`
insert into auth.users values ('${A}','a@example.invalid'),('${B}','b@example.invalid'),('${C}','c@example.invalid'),('${D}','d@example.invalid'),('${E}','e@example.invalid');
insert into public.challenges(id,name,start_date,invite_hash,legacy_bonus_before) values ('${G}','G',(now() at time zone 'Europe/Stockholm')::date-6,encode(extensions.digest('valid-invite-code','sha256'),'hex'),(now() at time zone 'Europe/Stockholm')::date-6),('${H}','H',(now() at time zone 'Europe/Stockholm')::date-6,'secret-h',(now() at time zone 'Europe/Stockholm')::date-6);
insert into public.members(challenge_id,user_id,name,ui_theme,xp_faction,feed_shared) values ('${G}','${A}','Alice','rts','zerg',true),('${G}','${B}','Bob','garden','protoss',true),('${H}','${C}','Charlie','retro','terran',false);
insert into public.activities(challenge_id,user_id,activity_date,kind,minutes,distance_m,intensity) values ('${G}','${A}',(now() at time zone 'Europe/Stockholm')::date,'Löpning',20,5000,3),('${G}','${B}',(now() at time zone 'Europe/Stockholm')::date,'Yoga',30,null,2);
insert into public.feature_poll_ballots values ('${G}','${A}',array[1,4,10]);`)
const snapshot=async(table,order='user_id')=>(await db.query('select * from public.'+table+' order by '+order)).rows
const members=await snapshot('members'),activities=await snapshot('activities','id'),poll=await snapshot('feature_poll_ballots')
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const rpc=async(name)=>(await db.query('select public.'+name+'() r')).rows[0].r
const get=()=>rpc('get_group_faction_keys'),oldGet=()=>rpc('get_group_factions')
const set=(key)=>db.query('select public.set_faction_key($1)',[key]),oldSet=(key)=>db.query('select public.set_xp_faction($1)',[key])
await role(A)
const score=await rpc('get_group_training_rewards'),dash=await rpc('challenge_dashboard'),feed=await db.query('select public.get_group_feed(0) f')
const oldKeys=await oldGet()
await db.exec('reset role')
await sql('supabase/migrations/20270102_v114_faction_keys.sql')
assert.deepEqual(await snapshot('members'),members.map(m=>({...m,xp_faction:legacy[m.xp_faction]})))
assert.deepEqual(await snapshot('activities','id'),activities)
assert.deepEqual(await snapshot('feature_poll_ballots'),poll)
await role(A)
assert.deepEqual(await get(),{[A]:'sporeweave',[B]:'lumen_concord'})
assert.deepEqual(await oldGet(),oldKeys)
assert.deepEqual(await rpc('get_group_training_rewards'),score)
assert.deepEqual(await rpc('challenge_dashboard'),dash)
assert.deepEqual(await db.query('select public.get_group_feed(0) f'),feed)
assert.equal(await rpc('get_ui_theme'),'rts')
await set('iron_frontier')
assert.deepEqual(await oldGet(),{[A]:'terran',[B]:'protoss'})
await oldSet('protoss')
assert.deepEqual(await get(),{[A]:'lumen_concord',[B]:'lumen_concord'})
for(const invalid of ['unknown',null,'zerg'])await assert.rejects(set(invalid),/Ogiltig/)
for(const invalid of ['unknown',null,'sporeweave'])await assert.rejects(oldSet(invalid),/Ogiltig/)
await assert.rejects(db.query("update public.members set xp_faction='sporeweave' where user_id=$1",[B]),/permission denied/)
await assert.rejects(db.query('select * from challenge90_admin.faction_key_compat'),/permission denied/)
await role(B);assert.deepEqual(await get(),{[A]:'lumen_concord',[B]:'lumen_concord'})
assert.equal(await rpc('get_ui_theme'),'garden')
await role(C);assert.deepEqual(await get(),{[C]:'iron_frontier'})
assert.deepEqual(await oldGet(),{[C]:'terran'})
await role(D);assert.deepEqual(await get(),{});assert.deepEqual(await oldGet(),{})
await assert.rejects(set('sporeweave'),/inte medlem/);await assert.rejects(oldSet('zerg'),/inte medlem/)
await db.query("select public.join_challenge('valid-invite-code','New member')")
assert.equal((await get())[D],'iron_frontier');assert.equal((await oldGet())[D],'terran')
await role('', 'anon');for(const fn of [get,oldGet,()=>set('iron_frontier'),()=>oldSet('terran')])await assert.rejects(fn(),/permission denied/)
await db.exec('reset role')
const after=await snapshot('members')
await sql('supabase/migrations/20270102_v114_faction_keys.sql')
assert.deepEqual(await snapshot('members'),after)
assert.deepEqual(await snapshot('activities','id'),activities)
assert.deepEqual(await snapshot('feature_poll_ballots'),poll)
await assert.rejects(db.query("update public.members set xp_faction='zerg' where user_id=$1",[A]),/check constraint/)
await db.close()

// Enforce that the shipped frontend does not contain any old faction identifiers.
async function scan(dir){
 for(const f of await readdir(dir,{withFileTypes:true})){
  const path=new URL(f.name+(f.isDirectory()?'/':''),dir)
  if(f.isDirectory()){await scan(path);continue}
  if(!/\.(tsx?|css)$/.test(f.name))continue
  assert.ok(!/\b(terran|protoss|zerg|starcraft)\b/i.test(await readFile(path,'utf8')),String(path))
 }
}
await scan(new URL('../src/',import.meta.url))
console.log('PASS: all legacy selections migrated, exact scores/data/settings preserved, old/new API compatibility, new member defaults, idempotency, RLS, group isolation, no legacy names in frontend source')
