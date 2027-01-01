import {describe,it,expect} from 'vitest'
import {appearanceOf,isAppearance,APPEARANCES} from '../src/appearance'
describe('appearance preferences',()=>{
 it('allows exactly the three UI modes',()=>{expect(Object.keys(APPEARANCES)).toEqual(['modern','retro','rts']);for(const mode of Object.keys(APPEARANCES))expect(isAppearance(mode)).toBe(true)})
 it('falls back to modern for stale/malformed data',()=>{for(const value of [undefined,null,42,'','terran','constructor','__proto__',{}])expect(appearanceOf(value)).toBe('modern')})
})
