import {describe,it,expect} from 'vitest'
import {appearanceOf,isAppearance,APPEARANCES,worldMilestones,worldLevelTitle} from '../src/appearance'
describe('appearance preferences',()=>{
 it('allows all six UI modes',()=>{expect(Object.keys(APPEARANCES)).toEqual(['modern','retro','rts','garden','fantasy','nordic']);for(const mode of Object.keys(APPEARANCES))expect(isAppearance(mode)).toBe(true)})
 it('unlocks six visual stages by actual qualified days, irrespective of XP',()=>{expect(worldMilestones(29).filter(x=>x.unlocked).length).toBe(1);expect(worldMilestones(30).filter(x=>x.unlocked).length).toBe(2);expect(worldMilestones(90).filter(x=>x.unlocked).length).toBe(6);expect(worldLevelTitle('garden',1,'Field Tech')).toBe('Frö');expect(worldLevelTitle('nordic',6,'Field Tech')).toBe('Legenden');expect(worldLevelTitle('rts',1,'Field Tech')).toBe('Field Tech')})
 it('falls back to modern for stale/malformed data',()=>{for(const value of [undefined,null,42,'','iron_frontier','constructor','__proto__',{}])expect(appearanceOf(value)).toBe('modern')})
})
