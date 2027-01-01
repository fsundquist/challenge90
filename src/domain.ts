export type Activity = {id:string; activity_date:string; kind:string; minutes:number; note:string; intensity?:number|null}
export type Member = {id:string; name:string; daily:Record<string,number>}
export type Challenge = {id:string; name:string; start_date:string; duration:number; goal:number}
export const kinds=['Promenad','Rodd','Löpning','Cykling','Styrketräning','Simning','Skidor','Övrigt'] as const
export const today = (now=new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
export function addDays(date:string,n:number){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export const dates = (c:Challenge)=>Array.from({length:c.duration},(_,i)=>addDays(c.start_date,i))
export function stats(c:Challenge,daily:Record<string,number>,now=today()){
 const ds=dates(c).filter(d=>d<=now), done=ds.filter(d=>(daily[d]||0)>=c.goal).length
 let streak=0,best=0,run=0
 for(const d of ds){if((daily[d]||0)>=c.goal){run++;best=Math.max(best,run)}else run=0}
 const eligible=ds.filter(d=>d!==now||(daily[d]||0)>=c.goal)
 for(let i=eligible.length-1;i>=0;i--){if((daily[eligible[i]]||0)<c.goal)break;streak++}
 return {done,streak,best,total:ds.reduce((s,d)=>s+(daily[d]||0),0),elapsed:ds.length}
}
export const sumActivities=(entries:Activity[])=>entries.reduce<Record<string,number>>((acc,e)=>{acc[e.activity_date]=(acc[e.activity_date]||0)+e.minutes;return acc},{})
export function validActivity(c:Challenge,e:Omit<Activity,'id'>,now=today()){
 return dates(c).includes(e.activity_date)&&e.activity_date<=now&&kinds.includes(e.kind as typeof kinds[number])&&Number.isInteger(e.minutes)&&e.minutes>=1&&e.minutes<=1440&&e.note.length<=300&&(e.intensity==null||(Number.isInteger(e.intensity)&&e.intensity>=1&&e.intensity<=5))
}
export const dayLabel=(d:string)=>new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'))

export const intensityLabels=['Mycket lätt','Lätt','Medel','Hård','Mycket ansträngande'] as const
