import {describe,it,expect} from 'vitest'
import {addDays,dates,stats,sumActivities,today,validActivity,type Challenge} from '../src/domain'
const c:Challenge={id:'a',name:'Test',start_date:'2027-01-01',duration:90,goal:30}
describe('90 dagar',()=>{
 it('ends after 90 inclusive days',()=>{expect(dates(c)).toHaveLength(90);expect(dates(c).at(-1)).toBe('2027-03-31')})
 it('sums multiple activities',()=>expect(sumActivities([{id:'1',activity_date:'2027-01-01',minutes:15,kind:'Rodd',note:''},{id:'2',activity_date:'2027-01-01',minutes:15,kind:'Promenad',note:''}])).toEqual({'2027-01-01':30}))
 it('keeps streak until current day ends',()=>expect(stats(c,{'2027-01-01':30,'2027-01-02':45},'2027-01-03').streak).toBe(2))
 it('breaks streak on missed past day',()=>expect(stats(c,{'2027-01-01':30},'2027-01-03').streak).toBe(0))
 it('ignores future days and handles ended challenge',()=>{expect(stats(c,{'2027-01-01':30,'2027-01-02':30},'2027-01-01').done).toBe(1);expect(stats(c,{},'2027-04-04').elapsed).toBe(90)})
 it('uses Swedish local date',()=>expect(today(new Date('2027-01-01T23:05:00Z'))).toBe('2027-01-02'))
 it('validates activity',()=>{const e={activity_date:'2027-01-01',kind:'Rodd',minutes:30,note:''};expect(validActivity(c,e,'2027-01-01')).toBe(true);expect(validActivity(c,{...e,minutes:0},'2027-01-01')).toBe(false);expect(validActivity(c,{...e,activity_date:addDays(e.activity_date,1)},'2027-01-01')).toBe(false)})
})
