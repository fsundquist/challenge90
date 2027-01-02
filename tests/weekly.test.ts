import {describe,it,expect} from 'vitest'
import {weekBlocks,weekMission,weekInfo} from '../src/weekly'
import {addDays,type Challenge} from '../src/domain'
import {levelProgress,getRewards} from '../src/rewards'
import {factionOf,FACTIONS} from '../src/factions'
import {newMilestones} from '../src/Celebration'
const c:Challenge={id:'a',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
const series=(days:number,start=0)=>Object.fromEntries(Array.from({length:days},(_,i)=>[addDays(c.start_date,start+i),30]))
describe('weekly missions',()=>{
 it('starts on challenge start date and partitions 90 days into 13 weeks',()=>{const w=weekBlocks(c);expect(w).toHaveLength(13);expect(w[0][0]).toBe('2027-01-01');expect(w[12]).toHaveLength(6);expect(w[12].at(-1)).toBe('2027-03-31');expect(new Set(w.flat()).size).toBe(90)})
 it('ignores future activity and grants each personal challenge only once',()=>{const d=series(14);expect(weekInfo(c,d,[d],'2027-01-04').weekly).toBe(0);expect(weekInfo(c,d,[d],'2027-01-05').weekly).toBe(40);expect(weekInfo(c,d,[d],'2027-01-10').weekly).toBe(80);expect(weekInfo(c,d,[d],'2027-01-14').weekly).toBe(80)})
 it('requires both halves rather than four days in only one half',()=>{const block=weekBlocks(c)[3];const first=Object.fromEntries(block.slice(0,3).map(d=>[d,30]));expect(weekMission(block,4,first,30,block.at(-1)!).complete).toBe(false);expect(weekMission(block,4,{...first,[block[3]]:30,[block[4]]:30},30,block.at(-1)!).complete).toBe(true)})
 it('uses longest run within the second week',()=>{const d=series(3,6);expect(weekInfo(c,d,[d],'2027-01-14').weeks[1].mission.complete).toBe(false);expect(weekInfo(c,series(3,7),[],'2027-01-14').weeks[1].mission.complete).toBe(true)})
 it('closes the group bonus at end of day, and never grants it to a solo member',()=>{const a=series(3),b=series(2);expect(weekInfo(c,a,[a,b],'2027-01-02').group).toBe(10);expect(weekInfo(c,a,[a,b],'2027-01-03').group).toBe(20);expect(weekInfo(c,a,[a],'2027-01-03').group).toBe(0)})
 it('counts shared weekly goal against the full week, not just elapsed days',()=>{const d=series(3),w=weekInfo(c,d,[d,d],'2027-01-03').current;expect(w.groupDays).toBe(6);expect(w.capacity).toBe(14);expect(w.groupTarget).toBe(12)})
 it('never counts outside the challenge and uses last week when finished',()=>{const a={...series(90),'2026-12-31':80,'2027-04-01':80};const r=weekInfo(c,a,[a],'2027-04-02');expect(r.selected).toBe(12);expect(r.records.streak).toBe(90);expect(r.records.weekMinutes).toBe(210);expect(r.weekly).toBe(520)})
 it('recomputes group and personal XP on corrections',()=>{const a=series(5),b=series(5);expect(weekInfo(c,a,[a,b],'2027-01-06').weekly).toBe(40);const corrected={...a,'2027-01-01':0};expect(weekInfo(c,corrected,[corrected,b],'2027-01-06').weekly).toBe(0);expect(weekInfo(c,corrected,[corrected,b],'2027-01-06').group).toBe(40)})
 it('uses first week before start and no unearned progress',()=>{const w=weekInfo(c,series(5),[],'2026-12-31');expect(w.selected).toBe(0);expect(w.weekly).toBe(0);expect(w.current.elapsed).toBe(0)})
})
describe('unit ranks and celebrations',()=>{
 it('all factions use identical thresholds and six original labels',()=>{for(const f of ['iron_frontier','lumen_concord','sporeweave'] as const){expect(FACTIONS[f].units).toHaveLength(6);expect(levelProgress(10,0,f).level.title).toBe(FACTIONS[f].units[1]);expect(levelProgress(90,0,f).level.title).toBe(FACTIONS[f].units[5]);expect(levelProgress(90,0,f).xp).toBe(9000)}})
 it('exposes three new names and 18 distinct unit titles without changing persistent keys',()=>{
  expect(Object.keys(FACTIONS)).toEqual(['iron_frontier','lumen_concord','sporeweave'])
  expect(Object.values(FACTIONS).map(f=>f.name)).toEqual(['Iron Frontier','Lumen Concord','Sporeweave'])
  expect(new Set(Object.values(FACTIONS).flatMap(f=>[...f.units])).size).toBe(18)
  expect(levelProgress(10,0,'iron_frontier').level.title).toBe('Patrol Scout')
  expect(levelProgress(10,0,'lumen_concord').level.title).toBe('Prism Scout')
  expect(levelProgress(10,0,'sporeweave').level.title).toBe('Rootstalker')
 })
 it('validates faction data and defaults to the saved Iron Frontier key',()=>{expect(factionOf('sporeweave')).toBe('sporeweave');expect(factionOf('constructor')).toBe('iron_frontier');expect(factionOf(null)).toBe('iron_frontier')})
 it('celebrates a newly reached milestone, not an unchanged one',()=>{const r=getRewards(c,[{id:'one',activity_date:'2027-01-01',kind:'Rodd',minutes:30,note:''}],'2027-01-01');const w=weekInfo(c,series(1),[],'2027-01-01');const old={level:1,badges:[],weeks:[],goalDay:''},next={level:1,badges:['first'],weeks:[],goalDay:'2027-01-01'};expect(newMilestones(old,next,r,w)).toEqual(['Nytt märke: Första steget!','Dagens mål uppnått!']);expect(newMilestones(next,next,r,w)).toEqual([])})
})
