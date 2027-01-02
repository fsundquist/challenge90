// Isolated PGlite; no calls to the live Supabase project.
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
await sql('supabase/migrations/20270102_running_distance.sql')
await db.exec(`
insert into auth.users values ('${A}','a@example.invalid'),('${B}','b@example.invalid'),('${C}','c@example.invalid'),('${D}','d@example.invalid');
insert into public.challenges(id,name,start_date,invite_hash) values ('${G}','G',(now() at time zone 'Europe/Stockholm')::date-1,'secret-g'),('${H}','H',(now() at time zone 'Europe/Stockholm')::date-1,'secret-h');
insert into public.members(challenge_id,user_id,name) values ('${G}','${A}','Alice'),('${G}','${B}','Bob'),('${H}','${C}','Charlie');
insert into public.activities(challenge_id,user_id,activity_date,kind,minutes) values ('${G}','${A}',(now() at time zone 'Europe/Stockholm')::date,'Rodd',30);`)
const before=(await db.query('select * from public.activities')).rows
const members=(await db.query('select * from public.members order by user_id')).rows
await sql('supabase/migrations/20270102_feature_poll.sql')
const role=async(uid,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r)}
const get=async()=>(await db.query('select public.get_feature_poll() d')).rows[0].d
const vote=async(choices)=>(await db.query('select public.set_feature_poll($1::int[]) d',[choices])).rows[0].d
await role(A)
assert.deepEqual(await get(),{own:[],counts:null,voters:0,members:2})
const first=await vote([14,1,3])
assert.deepEqual(first.own,[1,3,14]);assert.equal(first.voters,1)
assert.equal(first.counts.length,14);assert.equal(first.counts[0],1);assert.equal(first.counts[13],1)
assert.deepEqual(await vote([14,1,3]),first)
for(const v of [[1,2,3,4],[1,1],[0],[15],[null],null,[[1,2]]])await assert.rejects(vote(v))
assert.deepEqual(await get(),first)
await assert.rejects(db.query('select * from public.feature_poll_ballots'),/permission denied/)
await assert.rejects(db.query('delete from public.feature_poll_ballots'),/permission denied/)
await role(B)
assert.deepEqual(await get(),{own:[],counts:null,voters:1,members:2})
const both=await vote([1,4,10])
assert.deepEqual(both.own,[1,4,10]);assert.equal(both.voters,2);assert.equal(both.counts[0],2);assert.equal(both.counts[2],1)
assert.deepEqual(Object.keys(both).sort(),['counts','members','own','voters'])
await role(C)
assert.deepEqual(await get(),{own:[],counts:null,voters:0,members:1})
assert.equal((await vote([2])).counts[0],0)
await role(D)
assert.equal(await get(),null);await assert.rejects(vote([1]),/medlem/)
await role('', 'anon');await assert.rejects(get(),/permission denied/);await assert.rejects(vote([1]),/permission denied/)
await role(A)
const changed=await vote([4])
assert.deepEqual(changed.own,[4]);assert.equal(changed.voters,2);assert.equal(changed.counts[3],2);assert.equal(changed.counts[13],0)
await db.exec('reset role')
await sql('supabase/migrations/20270102_feature_poll.sql')
await role(A);assert.deepEqual(await get(),changed)
assert.deepEqual(await vote([]),{own:[],counts:null,voters:1,members:2})
await vote([1])
await db.exec('reset role')
assert.deepEqual((await db.query('select * from public.activities')).rows,before)
assert.deepEqual((await db.query('select * from public.members order by user_id')).rows,members)
await role(B);await db.query('select public.set_my_deletion_request(true)')
await db.exec('reset role')
await db.query('select challenge90_admin.process_account_deletion($1)',[B])
await role(A)
const after=await get();assert.equal(after.voters,1);assert.equal(after.members,1);assert.equal(after.counts[0],1);assert.equal(after.counts[3],0)
await db.close()
console.log('PASS: migration idempotent, ballots private, count limit, duplicates, unknown IDs, group isolation, no membership/no anonymous access, edit/withdraw, account deletion, historical data unchanged')
