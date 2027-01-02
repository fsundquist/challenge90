export type Activity = {id:string; activity_date:string; kind:string; minutes:number; note:string; intensity?:number|null; distance_m?:number|null}
export type Member = {id:string; name:string; daily:Record<string,number>; distance_days?:string[]}
export type Challenge = {id:string; name:string; start_date:string; duration:number; goal:number}
export const kinds=['Promenad','Rodd','Löpning','Cykling','Styrketräning','Simning','Skidor','Yoga','Pilates','Dans','Rörlighet','Övrigt'] as const
export const today = (now=new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
export function addDays(date:string,n:number){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export const dates = (c:Challenge)=>Array.from({length:c.duration},(_,i)=>addDays(c.start_date,i))
export const RUN_GOAL_METERS=5000
export const MAX_DISTANCE_METERS=300000
export const MAX_RUN_METERS=MAX_DISTANCE_METERS
export const distanceKinds=['Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Övrigt'] as const
export const supportsDistance=(kind:string)=>distanceKinds.some(k=>k===kind)
export const distanceUnit=(kind:string):'m'|'km'=>kind==='Rodd'||kind==='Simning'?'m':'km'
export type DayValue=number|{minutes:number;runMeters?:number;distanceGoal?:boolean}
export type Daily=Record<string,DayValue>
export const dailyMinutes=(v:DayValue|undefined)=>typeof v==='number'?v:v?.minutes||0
export const runMeters=(v:DayValue|undefined)=>typeof v==='object'?v.runMeters||0:0
export const dayDone=(v:DayValue|undefined,goal:number)=>dailyMinutes(v)>=goal||runMeters(v)>=RUN_GOAL_METERS||(typeof v==='object'&&v.distanceGoal===true)
export const formatKm=(meters:number)=>new Intl.NumberFormat('sv-SE',{maximumFractionDigits:3}).format(meters/1000)
export function parseDistanceKm(value:string):number|null{
 const raw=value.trim();if(!raw)return null
 if(!/^\d+(?:[.,]\d{1,3})?$/.test(raw))return NaN
 return Math.round(Number(raw.replace(',','.'))*1000)
}
export function parseActivityDistance(kind:string,value:string):number|null{
 if(!supportsDistance(kind))return null
 if(distanceUnit(kind)==='km')return parseDistanceKm(value)
 const raw=value.trim();if(!raw)return null
 return /^\d+$/.test(raw)?Number(raw):NaN
}
export const distanceInputValue=(kind:string,meters:number|null|undefined)=>meters==null?'':String(distanceUnit(kind)==='m'?meters:meters/1000)
export const formatActivityDistance=(kind:string,meters:number)=>distanceUnit(kind)==='m'?new Intl.NumberFormat('sv-SE').format(meters)+' m':formatKm(meters)+' km'
export function sumActivityDays(entries:Activity[]):Daily{
 const daily:Daily={}
 for(const a of entries){
  const old=daily[a.activity_date]
  const distance=a.kind==='Löpning'&&Number.isInteger(a.distance_m)&&a.distance_m!>0&&a.distance_m!<=MAX_RUN_METERS?a.distance_m!:0
  daily[a.activity_date]={minutes:dailyMinutes(old)+a.minutes,runMeters:runMeters(old)+distance}
 }
 return daily
}
// Keep peer minutes truthful. Only share the additional goal-achieved flag,
// not private distance, pace or individual activity details.
export function memberDays(m:Member):Daily{
 const daily:Daily={...m.daily}
 for(const d of m.distance_days||[])daily[d]={minutes:dailyMinutes(daily[d]),distanceGoal:true}
 return daily
}
export function stats(c:Challenge,daily:Daily,now=today(),pauses:ReadonlySet<string>=new Set()){
 const ds=dates(c).filter(d=>d<=now), done=ds.filter(d=>dayDone(daily[d],c.goal)).length
 let streak=0,best=0,run=0
 for(const d of ds){if(dayDone(daily[d],c.goal)){run++;best=Math.max(best,run)}else if(!pauses.has(d))run=0}
 const eligible=ds.filter(d=>(d!==now||dayDone(daily[d],c.goal))&&(!pauses.has(d)||dayDone(daily[d],c.goal)))
 for(let i=eligible.length-1;i>=0;i--){if(!dayDone(daily[eligible[i]],c.goal))break;streak++}
 return {done,streak,best,total:ds.reduce((s,d)=>s+dailyMinutes(daily[d]),0),elapsed:ds.length}
}
export const sumActivities=(entries:Activity[])=>entries.reduce<Record<string,number>>((acc,e)=>{acc[e.activity_date]=(acc[e.activity_date]||0)+e.minutes;return acc},{})
export function validActivity(c:Challenge,e:Omit<Activity,'id'>,now=today()){
 return dates(c).includes(e.activity_date)&&e.activity_date<=now&&kinds.includes(e.kind as typeof kinds[number])&&Number.isInteger(e.minutes)&&e.minutes>=1&&e.minutes<=1440&&e.note.length<=300&&(e.distance_m==null||(supportsDistance(e.kind)&&Number.isInteger(e.distance_m)&&e.distance_m>=1&&e.distance_m<=MAX_DISTANCE_METERS))&&(e.intensity==null||(Number.isInteger(e.intensity)&&e.intensity>=1&&e.intensity<=5))
}
export const dayLabel=(d:string)=>new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'))

export const intensityLabels=['Mycket lätt','Lätt','Medel','Hård','Mycket ansträngande'] as const
