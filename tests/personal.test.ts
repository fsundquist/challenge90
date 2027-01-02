import {describe,it,expect} from 'vitest'
import {stats,sumActivityDays,addDays,type Challenge,type Activity} from '../src/domain'
import {personalProgress,parsePausePayload,updatePauseDays,protectedDay,validPauseRange} from '../src/personal'
import {demoSustainable,sustainableProgress} from '../src/sustainable'
import {getRewards,withSustainableRewards} from '../src/rewards'
const c:Challenge={id:'a',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
const d=(n:number)=>addDays(c.start_date,n)
const row=(n:number,kind='Promenad',minutes=30,distance_m?:number):Activity=>({id:n+kind,activity_date:d(n),kind,minutes,distance_m,intensity:2,note:''})
describe('private pause days',()=>{
 it('bridges past or current missed dates without adding days or minutes',()=>{
  const entries=[row(0),row(1),row(4)],daily=sumActivityDays(entries),pauses=new Set([d(2),d(3)])
  expect(stats(c,daily,d(4),pauses)).toMatchObject({done:3,streak:3,best:3,total:90,elapsed:5})
  expect(stats(c,daily,d(4))).toMatchObject({done:3,streak:1,best:2,total:90})
  expect(stats(c,daily,d(3),pauses).streak).toBe(2)
 })
 it('does not bridge an actual missed unpaused date or count a goal twice',()=>{
  const a=[row(0),row(1,'Löpning',20,5000),row(4)]
  const daily=sumActivityDays(a),pauses=new Set([d(1),d(2)])
  expect(protectedDay(d(1),daily,30,pauses)).toBe(false)
  expect(stats(c,daily,d(4),pauses)).toMatchObject({done:3,streak:1,best:2,total:80})
 })
 it('excludes paused and unfinished dates from continuity; all paused is unknown not 100%',()=>{
  const e=[row(0)],pauses=new Set([d(1),d(2),d(5)])
  expect(sustainableProgress(c,e,d(0),d(3),pauses)).toMatchObject({achieved:1,elapsed:1,paused:2,percent:100})
  expect(sustainableProgress(c,[],d(0),d(1),new Set([d(0),d(1)]))).toMatchObject({elapsed:0,paused:2,percent:null})
  expect(personalProgress(c,e,pauses,d(3)).total).toMatchObject({done:1,eligible:1,paused:2,percent:100})
 })
 it('does not change XP or previously completed streak badge when pause is added',()=>{
  const e=Array.from({length:7},(_,i)=>row(i))
  const own=sumActivityDays(e),score=demoSustainable(c,e,[own],d(0),d(9)),p=new Set([d(7),d(8)])
  const raw=getRewards(c,e,d(9),[own],'iron_frontier',d(0),d(0))
  const protectedRewards=getRewards(c,e,d(9),[own],'iron_frontier',d(0),d(0),p)
  expect(protectedRewards.xp).toBe(raw.xp)
  expect(withSustainableRewards(protectedRewards,score,sustainableProgress(c,e,d(0),d(9),p)).xp).toBe(score.xp)
  expect(protectedRewards.achievements.find(a=>a.id==='streak7')?.unlocked).toBe(true)
 })
 it('adds and removes exact ranges idempotently; rejects invalid and cross-account payload',()=>{
  expect(updatePauseDays(c,[d(1)],d(1),d(3),true)).toEqual([d(1),d(2),d(3)])
  expect(updatePauseDays(c,[d(1),d(2),d(3)],d(2),d(3),false)).toEqual([d(1)])
  expect(validPauseRange(c,d(-1),d(0))).toBe(false)
  expect(validPauseRange(c,d(2),d(1))).toBe(false)
  expect(validPauseRange(c,d(0),d(90))).toBe(false)
  const p={me:'u',challenge:c.id,days:[d(3),d(1)]}
  expect(parsePausePayload(p,c,'u')?.days).toEqual([d(1),d(3)])
  expect(parsePausePayload(p,c,'other')).toBeNull()
  expect(parsePausePayload({...p,challenge:'other'},c,'u')).toBeNull()
  expect(parsePausePayload({...p,days:[d(90)]},c,'u')).toBeNull()
  expect(parsePausePayload({...p,days:[d(1),d(1)]},c,'u')).toBeNull()
 })
})
describe('personal comparisons',()=>{
 it('compares same elapsed portion of earlier week and excludes future/outside data',()=>{
  const e=[row(-1),row(0,'Rodd',35,3000),row(1,'Rodd',30,2500),row(6,'Yoga',60),row(7,'Rodd',40,3500),row(8,'Promenad',25,1500),row(9,'Rodd',200,50000)]
  const p=personalProgress(c,e,new Set(),d(8))
  expect(p.selected).toBe(1)
  expect(p.weeks[1]).toMatchObject({elapsed:2,minutes:65,sessions:2,done:1})
  expect(p.compare(1)).toMatchObject({elapsed:2,minutes:65,sessions:2,done:2})
  expect(p.compare(1)?.activities).toEqual([{kind:'Rodd',minutes:65,sessions:2,distance:5500}])
  expect(p.total.minutes).toBe(190)
  expect(p.compare(0)).toBeNull()
 })
 it('handles future, ended and empty challenge; does not merge distances across sports',()=>{
  expect(personalProgress(c,[],new Set(),d(-1)).total.percent).toBeNull()
  const e=[row(0,'Rodd',30,3000),row(0,'Promenad',20,2000),row(89,'Yoga',30),row(90)]
  const p=personalProgress(c,e,new Set([d(88),d(100)]),d(100))
  expect(p.selected).toBe(12)
  expect(p.total).toMatchObject({elapsed:90,done:2,paused:1,minutes:80})
  expect(p.total.activities.map(a=>[a.kind,a.distance])).toEqual([['Promenad',2000],['Rodd',3000],['Yoga',null]])
 })
})
