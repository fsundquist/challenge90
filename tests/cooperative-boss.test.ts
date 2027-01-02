import {describe,it,expect} from 'vitest'
import {bossInfo,cooperativeBossInfo} from '../src/boss'
import {dates,memberDays,sumActivityDays,type Activity,type Challenge,type Daily} from '../src/domain'
import {getRewards,withCooperativeBosses} from '../src/rewards'
import {weekInfo} from '../src/weekly'

const c:Challenge={id:'team',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
const days=dates(c),now=days[6]
const full=(n:number,v:Daily[string]=30):Daily=>Object.fromEntries(days.slice(0,n).map(d=>[d,v]))
describe('v1.17 cooperative bosses',()=>{
 it('counts short qualifying runs, ordinary exercise, longer workouts and multiple sessions equally',()=>{
  const entries:Activity[]=[{id:'a',activity_date:days[0],kind:'Promenad',minutes:15,note:''},{id:'b',activity_date:days[0],kind:'Yoga',minutes:15,note:''},{id:'c',activity_date:days[0],kind:'Rodd',minutes:120,note:'',intensity:5}]
  const group=[full(1),full(1,180),full(1,{minutes:22,runMeters:5000}),memberDays({id:'m',name:'M',daily:{[days[0]]:23},distance_days:[days[0]]}),sumActivityDays(entries)]
  const info=cooperativeBossInfo(c,group,days[0])
  expect(info.current.contributions).toEqual([1,1,1,1,1])
  expect(info.current.damage).toBe(5)
  expect(info.current.teamDamage).toBe(0)
  expect(info.xp).toBe(0)
 })
 it('has an exact 80% rounded threshold and no unanimous-day multiplier',()=>{
  const group=[full(6),full(5)]
  const w=cooperativeBossInfo(c,group,now).current
  expect(w.hp).toBe(12)
  expect(w.damage).toBe(11)
  expect(w.won).toBe(false)
  expect(bossInfo(c,group,now).current.won).toBe(true) // legacy formula stays intact
  expect(cooperativeBossInfo(c,[full(6),full(6)],now).current.won).toBe(true)
  expect(w.hp).toBe(weekInfo(c,group[0],group,now).current.groupTarget)
 })
 it('ignores future days, handles corrections, no group and a shortened final week',()=>{
  expect(cooperativeBossInfo(c,[full(90),full(90)],days[0]).total).toBe(2)
  expect(cooperativeBossInfo(c,[full(90)],now).enabled).toBe(false)
  expect(cooperativeBossInfo(c,[full(90)],now).wins).toBe(0)
  expect(cooperativeBossInfo(c,[full(90),full(90)],'2026-12-31').total).toBe(0)
  const season=cooperativeBossInfo(c,[full(90),full(90)],days[89])
  expect(season.wins).toBe(13)
  expect(season.total).toBe(180)
  expect(season.current.hp).toBe(10)
  expect(cooperativeBossInfo(c,[full(6),full(4)],now).current.remaining).toBe(2)
 })
 it('updates team badges only, leaving XP, level and bonus data byte-for-byte unchanged',()=>{
  const old=getRewards(c,[],now,[full(6),full(6)])
  const frozen={...old,xp:9876,remainingXp:123}
  const next=withCooperativeBosses(frozen,cooperativeBossInfo(c,[full(6),full(6)],now))
  const {boss,achievements,unlocked,...rest}=next
  const {boss:oldBoss,achievements:oldBadges,unlocked:oldUnlocked,...original}=frozen
  expect(rest).toEqual(original)
  expect(next.achievements.find(a=>a.id==='boss1')?.unlocked).toBe(true)
  expect(next.achievements.find(a=>a.id==='team3')?.unlocked).toBe(false)
 })
})
