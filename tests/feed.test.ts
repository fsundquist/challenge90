import {describe,it,expect} from 'vitest'
import {changeLike,demoFeed,type FeedItem} from '../src/feed'
const item:FeedItem={id:'a',name:'Alex',activity_date:'2027-01-01',kind:'Promenad',minutes:30,own:false,likes:2,liked:false}
describe('activity feed',()=>{
 it('adds and removes exactly one like',()=>{const liked=changeLike(item,true);expect(liked.likes).toBe(3);expect(liked.liked).toBe(true);expect(changeLike(liked,false)).toEqual(item)})
 it('ignores repeated likes and self-likes',()=>{const liked=changeLike(item,true);expect(changeLike(liked,true)).toEqual(liked);const own={...item,own:true};expect(changeLike(own,true)).toBe(own)})
 it('does not expose local notes or unshared and future activities',()=>{const entries=[{id:'p',activity_date:'2027-01-01',kind:'Rodd',minutes:30,note:'private'},{id:'f',activity_date:'2027-01-02',kind:'Rodd',minutes:30,note:'future'}];expect(demoFeed(entries,'Fredrik',false,[item],'2027-01-01')).toEqual([item]);const feed=demoFeed(entries,'Fredrik',true,[item],'2027-01-01');expect(feed).toHaveLength(2);expect(feed.find(i=>i.own)).not.toHaveProperty('note');expect(feed.some(i=>i.id==='f')).toBe(false)})
})
