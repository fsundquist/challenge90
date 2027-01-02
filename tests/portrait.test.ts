import {describe,it,expect} from 'vitest'
import {WIDTH,HEIGHT,PORTRAITS,portraitCell,portraitStrip} from '../src/bossPortrait'
describe('local boss animation',()=>{
 it('maps every encounter to its own original atlas tile',()=>{
  expect(PORTRAITS).toHaveLength(13)
  expect(new Set(PORTRAITS.map((_,i)=>JSON.stringify([portraitCell(i+1).x,portraitCell(i+1).y]))).size).toBe(13)
 })
 it('keeps scan strips in the tile and vertically monotonic for all profiles',()=>{
  for(let n=1;n<=13;n++)for(const strength of [1,.67,.30])for(let t=0;t<14;t+=.25){
   let last=-1
   for(let y=0;y<=HEIGHT;y+=4){
    const s=portraitStrip(y,t,n,strength)
    if(s.x<0||s.x+s.width>WIDTH+.0001||s.y<last||s.y>HEIGHT)throw Error('Invalid strip '+JSON.stringify({n,t,y,s,last}))
    last=s.y
   }
  }
 })
 it('moves portrait geometry, not only particles, even for defeated bosses',()=>{
  for(let n=1;n<=13;n++)for(const strength of [1,.30]){
   const a=portraitStrip(96,0,n,strength),b=portraitStrip(96,1.8,n,strength)
   expect(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)).toBeGreaterThan(1)
  }
 })
})
