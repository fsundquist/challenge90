import {describe,it,expect} from 'vitest'
import {balanceInfo} from '../src/balance'
import {bossInfo} from '../src/boss'
import {getRewards,activityBonuses,sharedBonuses} from '../src/rewards'
import {addDays,validActivity,supportsDistance,type Activity,type Challenge} from '../src/domain'
const c:Challenge={id:'a',name:'test',start_date:'2027-01-01',duration:90,goal:30}
const a=(d:number,kind:string,minutes:number,intensity?:number|null):Activity=>({id:d+kind+minutes,activity_date:addDays(c.start_date,d),kind,minutes,intensity,note:''})
const balanced=[a(0,'Rodd',60,3),a(1,'Cykling',60,4),a(2,'Promenad',30,3),a(3,'Styrketräning',15,2),a(3,'Promenad',15,1),a(4,'Styrketräning',15,2),a(4,'Promenad',15,2)]
const day=(n:number)=>addDays(c.start_date,n)
const series=(days:number,start=0,minutes=30)=>Object.fromEntries(Array.from({length:days},(_,i)=>[day(start+i),minutes]))
describe('balanced training',()=>{
 it('counts yoga, pilates, dance and mobility without requiring hard exercise or distance',()=>{
  const forms=['Yoga','Pilates','Dans','Rörlighet']
  const entries=forms.map((kind,i)=>a(i,kind,30,i===2?3:2))
  for(const entry of entries){expect(validActivity(c,entry,day(6))).toBe(true);expect(supportsDistance(entry.kind)).toBe(false);expect(validActivity(c,{...entry,distance_m:1000},day(6))).toBe(false)}
  const r=getRewards(c,entries,day(6),[],'iron_frontier',day(0))
  expect(r.base).toBe(400);expect(r.bonuses.variation).toBe(80)
  expect(r.balance?.current.goals.map(g=>g.current)).toEqual([30,0,4,3])
 })
 it('awards exactly 200 XP for a balanced week and aggregates split activities',()=>{const r=balanceInfo(c,balanced,day(6));expect(r.current.goals.map(g=>g.current)).toEqual([150,2,4,2]);expect(r.current.xp).toBe(200);expect(r.xp).toBe(200);expect(r.balanced).toBe(1)})
 it('limits cardio to 60 minutes per day, gives no extra credit for higher intensity',()=>{const low=balanceInfo(c,[a(0,'Rodd',200,3)],day(0)),high=balanceInfo(c,[a(0,'Rodd',200,5)],day(0));expect(low.current.goals[0].current).toBe(60);expect(high).toEqual(low)})
 it('counts neither unclassified nor non-aerobic activity toward cardio',()=>{const r=balanceInfo(c,[a(0,'Rodd',120),a(1,'Styrketräning',120,5),a(2,'Övrigt',60,3)],day(6));expect(r.current.goals[0].current).toBe(0);expect(r.current.goals[1].current).toBe(1)})
 it('requires strength on two dates, qualifying variety, and exclusively light known intensity on easy days',()=>{const r=balanceInfo(c,[a(0,'Styrketräning',7,1),a(0,'Styrketräning',8,2),a(0,'Rodd',15,1),a(1,'Promenad',30,2),a(1,'Cykling',1,3),a(2,'Promenad',30,1),a(2,'Rodd',1,null),a(3,'Simning',14,1)],day(6));expect(r.current.goals.map(g=>g.current)).toEqual([1,1,3,1])})
 it('does not count future, outside challenge or across week boundaries',()=>{const r=balanceInfo(c,[a(-1,'Rodd',90,3),a(0,'Rodd',60,3),a(7,'Rodd',60,3),a(8,'Rodd',60,3),a(90,'Rodd',60,3)],day(7));expect(r.weeks[0].goals[0].current).toBe(60);expect(r.weeks[1].goals[0].current).toBe(60);expect(r.weeks[12].goals[0].current).toBe(0)})
 it('recomputes after editing, and never mutates the activity list',()=>{const before=JSON.stringify(balanced);const revised=balanced.map((x,i)=>i===2?{...x,minutes:29}:x);expect(balanceInfo(c,revised,day(6)).xp).toBe(100);expect(JSON.stringify(balanced)).toBe(before)})
 it('keeps old bonus XP only before the shared cutover',()=>{const dates=[a(0,'Rodd',60,5),a(1,'Rodd',60,5)];expect(activityBonuses(c,dates,day(2),day(1))).toEqual({variation:20,intensity:5});expect(sharedBonuses(c,series(2),[series(2),series(2)],day(2),day(1)).leader).toBe(25)})
 it('keeps existing base XP and adds the new bounded weekly bonus',()=>{const old=getRewards(c,balanced,day(6));const current=getRewards(c,balanced,day(6),[],'iron_frontier',day(7));expect(current.base).toBe(old.base);expect(current.xp).toBe(old.xp+200);expect(current.bonuses.balance).toBe(200)})
})
describe('weekly group boss',()=>{
 it('creates 13 original bosses, last 6 days and no solo boss XP',()=>{const r=bossInfo(c,[series(90)],day(89));expect(r.weeks).toHaveLength(13);expect(new Set(r.weeks.map(w=>w.name)).size).toBe(13);expect(r.weeks[12].end).toBe(day(89));expect(r.xp).toBe(0)})
 it('normalizes each pass day to 100 damage regardless of minutes',()=>{const r=bossInfo(c,[series(1,0,1440),series(1)],day(0));expect(r.current.damage).toBe(200);expect(r.current.teamDamage).toBe(0);expect(r.current.hp).toBe(1200)})
 it('gives a rest margin and awards group bonuses exactly once per won boss',()=>{const r=bossInfo(c,[series(5),series(5)],day(5));expect(r.current.teamDamage).toBe(250);expect(r.current.damage).toBe(1250);expect(r.current.won).toBe(true);expect(r.current.remaining).toBe(0);expect(r.xp).toBe(100);expect(bossInfo(c,[series(90),series(90)],day(89)).xp).toBe(1300)})
 it('excludes future activity and recalculates if a day is corrected',()=>{const g=[series(10),series(10)];expect(bossInfo(c,g,day(0)).current.damage).toBe(200);expect(bossInfo(c,[series(4),series(5)],day(5)).current.won).toBe(false)})
 it('counts boss XP identically for all members, not tied to their own damage',()=>{const r=getRewards(c,[],day(5),[series(5),series(5),{}],'sporeweave',day(0));expect(r.bonuses.boss).toBe(0);const won=getRewards(c,[],day(6),[series(7),series(7),series(3)],'sporeweave',day(0));expect(won.bonuses.boss).toBe(100)})
})
