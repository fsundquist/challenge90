import {describe,it,expect} from 'vitest'
import {normalizeChoices,toggleChoice,voteResults,pollOptions,demoPoll} from '../src/poll'
describe('feature poll',()=>{
 it('has fourteen stable and unique IDs',()=>expect(pollOptions.map(o=>o.id)).toEqual(Array.from({length:14},(_,i)=>i+1)))
 it('normalizes and enforces 1–3 distinct valid choices or withdrawal',()=>{
  expect(normalizeChoices([14,1,6])).toEqual([1,6,14])
  expect(normalizeChoices([])).toEqual([])
  for(const x of [[1,2,3,4],[1,1],[0],[15],[null],[1.5],['1'],null,{}])expect(normalizeChoices(x)).toBeNull()
 })
 it('prevents a fourth choice and permits deselection',()=>{
  expect(toggleChoice([1,2,3],4)).toEqual([1,2,3])
  expect(toggleChoice([1,2,3],2)).toEqual([1,3])
  expect(toggleChoice([1,3],4)).toEqual([1,3,4])
 })
 it('sorts by votes and then ID, using voters as denominator',()=>{
  const counts=Array(14).fill(0);counts[0]=2;counts[1]=3;counts[2]=3
  const results=voteResults(counts,4)
  expect(results.slice(0,3).map(r=>[r.id,r.votes,r.percent])).toEqual([[2,3,75],[3,3,75],[1,2,50]])
  expect(voteResults(Array(14).fill(0),0).every(r=>r.percent===0)).toBe(true)
 })
 it('demo result is hidden until voting and replaces old choices',()=>{
  expect(demoPoll([]).counts).toBeNull()
  expect(demoPoll([1,2,3]).voters).toBe(4)
  expect(demoPoll([1,2,3]).counts?.[1]).toBe(1)
  expect(demoPoll([4]).counts?.[1]).toBe(0)
 })
})
