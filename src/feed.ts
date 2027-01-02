import type {Activity} from './domain'
export type FeedItem={id:string;activity_date:string;kind:string;minutes:number;intensity?:number|null;name:string;own:boolean;likes:number;liked:boolean}
export type FeedPage={sharing:boolean;has_more:boolean;items:FeedItem[]}
export const activityEmoji:Record<string,string>={Promenad:'🚶',Rodd:'🚣',Löpning:'🏃',Cykling:'🚴',Styrketräning:'🏋️',Simning:'🏊',Skidor:'⛷️',Yoga:'🧘',Pilates:'🤸',Dans:'💃',Rörlighet:'🤸',Övrigt:'💪'}
export function changeLike(item:FeedItem,liked:boolean):FeedItem{
 if(item.own||item.liked===liked)return item
 return {...item,liked,likes:Math.max(0,item.likes+(liked?1:-1))}
}
export function demoFeed(entries:Activity[],name:string,sharing:boolean,others:FeedItem[],now:string):FeedItem[]{
 // In demo, not even private local notes are included in feed objects.
 const mine:FeedItem[]=sharing?entries.filter(e=>e.activity_date<=now).map(e=>({id:e.id,activity_date:e.activity_date,kind:e.kind,minutes:e.minutes,intensity:e.intensity??null,name,own:true,likes:0,liked:false})):[]
 return [...mine,...others].sort((a,b)=>b.activity_date.localeCompare(a.activity_date)||b.id.localeCompare(a.id))
}
