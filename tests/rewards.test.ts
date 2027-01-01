import {describe,it,expect} from 'vitest'
import {getRewards,levelProgress,sharedBonuses,activityBonuses} from '../src/rewards'
import {addDays,type Activity,type Challenge} from '../src/domain'
const c:Challenge={id:'a',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
const entry=(day:number,min=30,kind='Rodd'):Activity=>({id:String(day)+kind,activity_date:addDays(c.start_date,day),kind,minutes:min,note:''})
const series=(days:number,start=0)=>Array.from({length:days},(_,i)=>entry(start+i))
const reward=(a:Activity[],day=89)=>getRewards(c,a,addDays(c.start_date,day))
const unlocked=(a:Activity[],id:string,day=89)=>reward(a,day).achievements.find(x=>x.id===id)!.unlocked
describe('gamification',()=>{
 it('starts at level one with no badges',()=>{const r=reward([],0);expect(r.xp).toBe(0);expect(r.level.level).toBe(1);expect(r.unlocked).toBe(0)})
 it('retroactively counts two half sessions once',()=>expect(reward([entry(0,15),entry(0,15,'Promenad')],0).xp).toBe(100))
 it('does not reward excess minutes or incomplete days',()=>expect(reward([entry(0,120),entry(1,29)],1).base).toBe(100))
 it('ignores future and out-of-range data',()=>expect(reward([entry(-1),entry(0),entry(2),entry(90)],1).base).toBe(100))
 it('correctly crosses all exact level thresholds',()=>{for(const [d,level] of [[0,1],[9,1],[10,2],[20,3],[30,4],[60,5],[90,6]])expect(levelProgress(d).level.level).toBe(level)})
 it('has a bounded maximum level and sensible progress',()=>{expect(levelProgress(9).percent).toBe(90);expect(levelProgress(90).next).toBeNull();expect(levelProgress(90).percent).toBe(100)})
 it('unlocks historical streaks even after a later missed day',()=>{expect(unlocked(series(14),'streak14')).toBe(true);expect(unlocked(series(13),'streak14')).toBe(false)})
 it('unlocks 30/60/90 milestones',()=>{expect(unlocked(series(29),'bronze')).toBe(false);expect(unlocked(series(30),'bronze')).toBe(true);expect(unlocked(series(60),'silver')).toBe(true);expect(unlocked(series(90),'legend')).toBe(true)})
 it('counts unique activity kinds, not sessions',()=>{expect(unlocked(series(7),'variety')).toBe(false);expect(unlocked(['Rodd','Promenad','Cykling','Löpning','Simning'].map(k=>entry(0,6,k)),'variety')).toBe(true)})
 it('requires a prior successful day and missed day before comeback',()=>{expect(unlocked(series(7,3),'comeback')).toBe(false);expect(unlocked(series(8),'comeback')).toBe(false);expect(unlocked([entry(0),...series(7,2)],'comeback')).toBe(true)})
 it('recomputes after correction without mutating entries',()=>{const a=series(10);const copy=JSON.stringify(a);expect(reward(a).xp).toBe(1150);expect(reward(a.slice(1)).xp).toBe(1050);expect(JSON.stringify(a)).toBe(copy)})
})

describe('v1.2 XP bonuses',()=>{
 it('counts completed seven-day streak blocks without rolling duplicates',()=>{expect(reward(series(13)).bonuses.streak).toBe(50);expect(reward(series(14)).bonuses.streak).toBe(100);expect(reward([...series(6),...series(6,7)]).bonuses.streak).toBe(0)})
 it('limits daily leader bonus to past days, ties at 60 minutes and at least two eligible members',()=>{
  const a={'2027-01-01':120,'2027-01-02':45,'2027-01-03':60},b={'2027-01-01':60,'2027-01-02':30,'2027-01-03':30}
  expect(sharedBonuses(c,a,[a,b],'2027-01-03').leader).toBe(50)
  expect(sharedBonuses(c,b,[a,b],'2027-01-03').leader).toBe(25)
  expect(sharedBonuses(c,a,[a],'2027-01-03').leader).toBe(0)
 })
 it('requires 30 accumulated minutes of each type and caps intensity XP once per eligible day',()=>{
  const a=[{...entry(0,15),intensity:3},{...entry(0,15),id:'b',intensity:5},{...entry(1,30,'Simning'),intensity:1},entry(2,29,'Promenad')]
  expect(activityBonuses(c,a,'2027-01-03')).toEqual({variation:40,intensity:5})
  expect(activityBonuses(c,[{...entry(0,90),intensity:5}],'2027-01-01').intensity).toBe(5)
 })
 it('has no intensity bonus for historical missing intensity',()=>expect(activityBonuses(c,[entry(0,60)],'2027-01-01').intensity).toBe(0))
})
