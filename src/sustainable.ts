import {dates,dayDone,sumActivityDays,today,type Activity,type Challenge,type Daily} from './domain'
import {weekBlocks} from './weekly'

export type SustainableScore={opening:number;base:number;consistency:number;variation:number;recovery:number;comeback:number;team:number;xp:number}
export type SustainablePayload={starts_on:string;me:string;totals:Record<string,number>;own:SustainableScore}
const fields=['opening','base','consistency','variation','recovery','comeback','team'] as const
const validXP=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
export function parseSustainable(value:unknown,member:string,ids:string[]):SustainablePayload|null{
 if(!value||typeof value!=='object')return null
 const v=value as SustainablePayload
 if(v.me!==member||typeof v.starts_on!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.starts_on)||!v.own||!v.totals)return null
 if(!fields.every(f=>validXP(v.own[f]))||!validXP(v.own.xp)||fields.reduce((n,f)=>n+v.own[f],0)!==v.own.xp)return null
 if(!ids.every(id=>Object.prototype.hasOwnProperty.call(v.totals,id)&&validXP(v.totals[id]))||v.totals[member]!==v.own.xp)return null
 return v
}
const category=(kind:string):'cardio'|'strength'|'mobility'|null=>
 ['Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Dans'].includes(kind)?'cardio':
 kind==='Styrketräning'?'strength':['Yoga','Pilates','Rörlighet'].includes(kind)?'mobility':null
export function sustainableProgress(c:Challenge,entries:Activity[],starts:string,now=today(),pauses:ReadonlySet<string>=new Set()){
 const daily=sumActivityDays(entries)
 const elapsed=dates(c).filter(d=>d<=now)
 // Today's unfinished goal is not a missed day until midnight.
 const scored=elapsed.filter(d=>dayDone(daily[d],c.goal)||(d!==now&&!pauses.has(d)))
 const paused=elapsed.filter(d=>pauses.has(d)&&!dayDone(daily[d],c.goal)).length
 const achieved=scored.filter(d=>dayDone(daily[d],c.goal)).length
 const weeks=weekBlocks(c).map((days,i)=>{
  const active=days.filter(d=>d>=starts&&d<=now)
  const rows=entries.filter(a=>active.includes(a.activity_date)&&a.minutes>0)
  const minutes={cardio:0,strength:0,mobility:0}
  for(const a of rows){const k=category(a.kind);if(k)minutes[k]+=a.minutes}
  const done=active.filter(d=>dayDone(daily[d],c.goal)).length
  const easy=active.filter(d=>{const list=rows.filter(a=>a.activity_date===d);return list.length>0&&list.every(a=>a.intensity===1||a.intensity===2)&&list.reduce((s,a)=>s+a.minutes,0)>=c.goal}).length
  return {number:i+1,start:days[0],end:days.at(-1)!,done,easy,minutes,varied:Object.values(minutes).every(n=>n>=15),eligible:days.filter(d=>d>=starts).length}
 })
 const selected=Math.max(0,weeks.filter(w=>w.start<=now).length-1)
 return {achieved,elapsed:scored.length,paused,percent:scored.length?Math.round(100*achieved/scored.length):null,weeks,current:weeks[selected],selected}
}
// Used by the offline demo only; production scores come from the server.
export function demoSustainable(c:Challenge,entries:Activity[],group:Daily[],starts:string,now=today()):SustainableScore{
 const daily=sumActivityDays(entries),p=sustainableProgress(c,entries,starts,now)
 const done=dates(c).filter(d=>d<=now&&dayDone(daily[d],c.goal))
 const score={opening:0,base:done.length*100,
  consistency:p.weeks.reduce((n,w)=>n+(w.done>=5?75:0)+(w.done>=7?100:0),0),
  variation:p.weeks.filter(w=>w.varied).length*100,
  recovery:p.weeks.reduce((n,w)=>n+Math.min(2,w.easy)*30,0),
  comeback:done.some((d,i)=>i>0&&d>=starts&&(Date.parse(d)-Date.parse(done[i-1]))/86400000>=4)?50:0,
  team:group.length>=2?done.filter(d=>d>=starts&&d<now&&group.every(g=>dayDone(g[d],c.goal))).length*10:0}
 return {...score,xp:Object.values(score).reduce((a,b)=>a+b,0)}
}
