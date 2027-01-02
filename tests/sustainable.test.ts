import {describe,it,expect} from 'vitest'
import {addDays,sumActivityDays,type Activity,type Challenge} from '../src/domain'
import {demoSustainable,parseSustainable,sustainableProgress} from '../src/sustainable'
const c:Challenge={id:'group',name:'test',start_date:'2027-01-01',duration:90,goal:30}
const row=(day:number,kind='Promenad',minutes=30,intensity:number|null=2):Activity=>({id:crypto.randomUUID(),activity_date:addDays(c.start_date,day),kind,minutes,intensity,note:''})
const score=(a:Activity[],now='2027-01-07',start=c.start_date)=>demoSustainable(c,a,[sumActivityDays(a)],start,now)
describe('sustainable rewards',()=>{
 it('gives 75 XP for five days and 175 for seven, not a length or intensity bonus',()=>{
  const series=Array.from({length:7},(_,i)=>row(i))
  expect(score(series.slice(0,5)).consistency).toBe(75)
  expect(score(series).consistency).toBe(175)
  const hard=series.map(a=>({...a,minutes:120,intensity:5}))
  expect(score(hard).xp).toBe(875)
  expect(score(series).xp).toBe(935)
  expect(score(hard.map(a=>({...a,minutes:30,intensity:3}))).xp).toBe(875)
 })
 it('counts categories not number of entries or intensity; caps easy days at two',()=>{
  const rows=[row(0,'Promenad',15,1),row(0,'Rodd',15,1),row(1,'Styrketräning',15,5),row(1,'Yoga',15,5),row(2,'Dans',30,1),row(3,'Pilates',30,2)]
  expect(score(rows).variation).toBe(100)
  expect(score(rows).recovery).toBe(60)
  expect(score(rows.filter(a=>a.kind!=='Styrketräning')).variation).toBe(0)
  expect(score([row(0,'Promenad',30,null)]).recovery).toBe(0)
  expect(score([row(0,'Promenad',30,1),row(0,'Rodd',1,5)]).recovery).toBe(0)
 })
 it('comeback needs prior success and three missed days, once per challenge',()=>{
  expect(score([row(4)],'2027-01-14').comeback).toBe(0)
  expect(score([row(0),row(3)],'2027-01-14').comeback).toBe(0)
  expect(score([row(0),row(4),row(8),row(12)],'2027-01-14').comeback).toBe(50)
 })
 it('excludes future activity and before cutover bonuses; never penalizes an unfinished today',()=>{
  const rows=[row(0),row(1),row(5)]
  const info=sustainableProgress(c,rows,'2027-01-03','2027-01-03')
  expect(info.percent).toBe(100);expect(info.elapsed).toBe(2)
  expect(score(rows,'2027-01-03','2027-01-03').xp).toBe(200)
  expect(sustainableProgress(c,[],c.start_date,'2026-12-31').percent).toBeNull()
 })
 it('accepts a running goal below 30 min, but not recovery with insufficient time',()=>{
  const run={...row(0,'Löpning',20,2),distance_m:5000}
  expect(score([run]).base).toBe(100);expect(score([run]).recovery).toBe(0)
 })
 it('rejects invalid/incomplete or cross-account RPC data',()=>{
  const own=score([row(0)]),p={starts_on:c.start_date,me:'a',totals:{a:own.xp,b:100},own}
  expect(parseSustainable(p,'a',['a','b'])).toEqual(p)
  expect(parseSustainable(p,'b',['a','b'])).toBeNull()
  expect(parseSustainable(p,'a',['a','b','c'])).toBeNull()
  expect(parseSustainable({...p,own:{...p.own,xp:0}},'a',['a','b'])).toBeNull()
 })
})
