import {describe,it,expect} from 'vitest'
import {getRewards,levelProgress} from '../src/rewards'
import {addDays,type Activity,type Challenge} from '../src/domain'
const c:Challenge={id:'a',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
const entry=(day:number,min=30,kind='Rodd'):Activity=>({id:String(day)+kind,activity_date:addDays(c.start_date,day),kind,minutes:min,note:''})
const series=(days:number,start=0)=>Array.from({length:days},(_,i)=>entry(start+i))
const reward=(a:Activity[],day=89)=>getRewards(c,a,addDays(c.start_date,day))
const unlocked=(a:Activity[],id:string,day=89)=>reward(a,day).achievements.find(x=>x.id===id)!.unlocked
describe('gamification',()=>{
 it('starts at level one with no badges',()=>{const r=reward([],0);expect(r.xp).toBe(0);expect(r.level.level).toBe(1);expect(r.unlocked).toBe(0)})
 it('retroactively counts two half sessions once',()=>expect(reward([entry(0,15),entry(0,15,'Promenad')],0).xp).toBe(100))
 it('does not reward excess minutes or incomplete days',()=>expect(reward([entry(0,120),entry(1,29)],1).xp).toBe(100))
 it('ignores future and out-of-range data',()=>expect(reward([entry(-1),entry(0),entry(2),entry(90)],1).xp).toBe(100))
 it('correctly crosses all exact level thresholds',()=>{for(const [d,level] of [[0,1],[9,1],[10,2],[20,3],[30,4],[60,5],[90,6]])expect(levelProgress(d).level.level).toBe(level)})
 it('has a bounded maximum level and sensible progress',()=>{expect(levelProgress(9).percent).toBe(90);expect(levelProgress(90).next).toBeNull();expect(levelProgress(90).percent).toBe(100)})
 it('unlocks historical streaks even after a later missed day',()=>{expect(unlocked(series(14),'streak14')).toBe(true);expect(unlocked(series(13),'streak14')).toBe(false)})
 it('unlocks 30/60/90 milestones',()=>{expect(unlocked(series(29),'bronze')).toBe(false);expect(unlocked(series(30),'bronze')).toBe(true);expect(unlocked(series(60),'silver')).toBe(true);expect(unlocked(series(90),'legend')).toBe(true)})
 it('counts unique activity kinds, not sessions',()=>{expect(unlocked(series(7),'variety')).toBe(false);expect(unlocked(['Rodd','Promenad','Cykling','Löpning','Simning'].map(k=>entry(0,6,k)),'variety')).toBe(true)})
 it('requires a prior successful day and missed day before comeback',()=>{expect(unlocked(series(7,3),'comeback')).toBe(false);expect(unlocked(series(8),'comeback')).toBe(false);expect(unlocked([entry(0),...series(7,2)],'comeback')).toBe(true)})
 it('recomputes after correction without mutating entries',()=>{const a=series(10);const copy=JSON.stringify(a);expect(reward(a).xp).toBe(1000);expect(reward(a.slice(1)).xp).toBe(900);expect(JSON.stringify(a)).toBe(copy)})
})
