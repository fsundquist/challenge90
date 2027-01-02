import {describe,it,expect} from 'vitest'
import {sumActivityDays,dayDone,stats,memberDays,validActivity,parseDistanceKm,runMeters,type Activity,type Challenge} from '../src/domain'
import {getRewards,sharedBonuses} from '../src/rewards'
import {weekInfo} from '../src/weekly'
import {bossInfo} from '../src/boss'
import {balanceInfo} from '../src/balance'
const c:Challenge={id:'c',name:'test',start_date:'2027-01-01',duration:90,goal:30}
const d='2027-01-01',now='2027-01-02'
const a=(meters:number|null,minutes=20,day=d,kind='Löpning'):Activity=>({id:day+":"+meters+":"+minutes,activity_date:day,kind,minutes,note:'',distance_m:meters,intensity:2})
describe('alternate daily running goal',()=>{
 it('passes precisely at 5 km, or at 30 actual minutes, not a combination of incomplete goals',()=>{
  expect(dayDone(sumActivityDays([a(5000,24)])[d],30)).toBe(true)
  expect(dayDone(sumActivityDays([a(4999,29)])[d],30)).toBe(false)
  expect(dayDone(sumActivityDays([a(null,30)])[d],30)).toBe(true)
  expect(dayDone(sumActivityDays([a(5000,10,d,'Cykling')])[d],30)).toBe(false)
 })
 it('sums same-day runs only and correctly handles deletion & edit',()=>{
  const first=a(2500,12),second=a(2500,12)
  expect(dayDone(sumActivityDays([first,second])[d],30)).toBe(true)
  expect(dayDone(sumActivityDays([first])[d],30)).toBe(false)
  expect(dayDone(sumActivityDays([first,{...second,distance_m:2499}])[d],30)).toBe(false)
  expect(dayDone(sumActivityDays([first,{...second,activity_date:now}])[d],30)).toBe(false)
 })
 it('counts once, preserves real minutes, ignores tomorrow, and propagates across all daily rewards',()=>{
  const entries=[a(5100,22),a(5000,31,now),a(5500,25,'2027-01-03')]
  const daily=sumActivityDays(entries)
  const peer=memberDays({id:'m',name:'test',daily:{[d]:24,[now]:30},distance_days:[d]})
  expect(runMeters(peer[d])).toBe(0)
  expect(stats(c,daily,now)).toMatchObject({done:2,streak:2,total:53})
  expect(stats(c,peer,now)).toMatchObject({done:2,total:54})
  const w=weekInfo(c,daily,[daily,peer],now)
  expect(w.current).toMatchObject({ownDays:2,groupDays:4,ownMinutes:53,groupMinutes:107})
  expect(w.group).toBe(10)
  expect(bossInfo(c,[daily,peer],now).current).toMatchObject({damage:450,contributions:[200,200]})
  const r=getRewards(c,entries,now,[daily,peer],'terran','2027-01-02')
  expect(r.base).toBe(200)
  expect(r.achievements.find(x=>x.id==='first')?.unlocked).toBe(true)
  expect(r.bonuses.leader).toBe(0) // old minute-only bonus must stay minute-only
  expect(balanceInfo(c,[a(5000,24)],now).current.goals.find(x=>x.id==='easy')?.current).toBe(0)
 })
 it('supports streak and weekly missions across both ways',()=>{
  const entries=Array.from({length:7},(_,i)=>a(i%2?null:5000,i%2?30:24,'2027-01-0'+(i+1)))
  const daily=sumActivityDays(entries)
  expect(sharedBonuses(c,daily,[daily],'2027-01-08').streak).toBe(50)
  expect(weekInfo(c,daily,[daily],'2027-01-08').current.number).toBe(2)
  expect(weekInfo(c,daily,[daily],'2027-01-08').weeks[0].mission.complete).toBe(true)
 })
 it('validates meters and locale-aware inputs',()=>{
  for(const x of [0,-5,1.5,300001,NaN])expect(validActivity(c,a(x),now)).toBe(false)
  expect(validActivity(c,a(5000),now)).toBe(true)
  expect(validActivity(c,a(5000,24,d,'Rodd'),now)).toBe(false)
  expect(validActivity(c,a(null,30,d,'Rodd'),now)).toBe(true)
  expect(parseDistanceKm('5,001')).toBe(5001)
  expect(parseDistanceKm('5.0')).toBe(5000)
  expect(parseDistanceKm('')).toBe(null)
  expect(parseDistanceKm('5e0')).toBeNaN()
 })
})
