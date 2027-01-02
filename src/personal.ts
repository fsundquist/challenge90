import {dates,dayDone,sumActivityDays,dailyMinutes,today,kinds,supportsDistance,MAX_DISTANCE_METERS,type Activity,type Challenge,type Daily} from './domain'
import {weekBlocks} from './weekly'

export type PausePayload={me:string;challenge:string;days:string[]}
export function normalizePauseDays(c:Challenge,value:unknown):string[]|null{
 if(!Array.isArray(value)||value.length>c.duration)return null
 const allowed=new Set(dates(c))
 if(!value.every(d=>typeof d==='string'&&allowed.has(d))||new Set(value).size!==value.length)return null
 return [...value].sort()
}
export function parsePausePayload(value:unknown,c:Challenge,me:string):PausePayload|null{
 if(!value||typeof value!=='object')return null
 const p=value as PausePayload
 if(p.me!==me||p.challenge!==c.id)return null
 const days=normalizePauseDays(c,p.days)
 return days?{me,challenge:c.id,days}:null
}
export function validPauseRange(c:Challenge,start:string,end:string){
 const ds=dates(c)
 return start<=end&&ds.includes(start)&&ds.includes(end)
}
export function updatePauseDays(c:Challenge,days:string[],start:string,end:string,paused:boolean):string[]{
 if(!validPauseRange(c,start,end))return days
 const next=new Set(days)
 for(const d of dates(c).filter(d=>d>=start&&d<=end)){if(paused)next.add(d);else next.delete(d)}
 return [...next].sort()
}
// A recorded actual goal always wins over a pause. The pause itself grants no XP.
export const protectedDay=(d:string,daily:Daily,goal:number,pauses:ReadonlySet<string>)=>pauses.has(d)&&!dayDone(daily[d],goal)
export function personalProgress(c:Challenge,entries:Activity[],pauses:ReadonlySet<string>,now=today()){
 const all=new Set(dates(c)),valid=entries.filter(a=>all.has(a.activity_date)&&a.activity_date<=now&&a.minutes>0&&Number.isFinite(a.minutes))
 const daily=sumActivityDays(valid)
 const summarize=(days:string[])=>{
  const elapsed=days.filter(d=>d<=now), scored=elapsed.filter(d=>!protectedDay(d,daily,c.goal,pauses)&&(d<now||dayDone(daily[d],c.goal)))
  const done=elapsed.filter(d=>dayDone(daily[d],c.goal)).length
  const allowed=new Set(elapsed),rows=valid.filter(a=>allowed.has(a.activity_date))
  const activities=kinds.map(kind=>{
   const list=rows.filter(a=>a.kind===kind),dist=list.filter(a=>supportsDistance(kind)&&Number.isInteger(a.distance_m)&&a.distance_m!>0&&a.distance_m!<=MAX_DISTANCE_METERS)
   return {kind,minutes:list.reduce((n,a)=>n+a.minutes,0),sessions:list.length,distance:dist.length?dist.reduce((n,a)=>n+a.distance_m!,0):null}
  }).filter(a=>a.sessions>0)
  return {elapsed:elapsed.length,eligible:scored.length,done,paused:elapsed.filter(d=>protectedDay(d,daily,c.goal,pauses)).length,
   percent:scored.length?Math.round(done/scored.length*100):null,minutes:elapsed.reduce((n,d)=>n+dailyMinutes(daily[d]),0),sessions:rows.length,activities}
 }
 const blocks=weekBlocks(c),weeks=blocks.map((days,i)=>({number:i+1,start:days[0],end:days.at(-1)!,...summarize(days)}))
 const selected=Math.max(0,weeks.filter(w=>w.start<=now).length-1)
 const compare=(index:number)=>{
  const w=weeks[index],prev=index>0?blocks[index-1]:null
  // Compare identical numbers of elapsed calendar days, including partial weeks.
  if(!w||!prev||!w.elapsed)return null
  return summarize(prev.slice(0,w.elapsed))
 }
 return {weeks,selected,total:summarize(dates(c)),compare}
}
