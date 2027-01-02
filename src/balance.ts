import {kinds,today,type Activity,type Challenge} from './domain'
import {weekBlocks} from './weekly'

export const AEROBIC_KINDS=['Promenad','Rodd','Löpning','Cykling','Simning','Skidor','Dans'] as const
export const BALANCE_RULES=[
 {id:'cardio',label:'Kondition',target:150,xp:50,unit:'min',description:'150 min konditionsaktivitet på upplevd intensitet 3–5. Högst 60 min per dag; högre intensitet ger inte mer.'},
 {id:'strength',label:'Styrka',target:2,xp:50,unit:'dagar',description:'Minst 15 min styrketräning på två olika dagar.'},
 {id:'variety',label:'Variation',target:3,xp:25,unit:'former',description:'Minst 15 min vardera av tre olika aktivitetstyper.'},
 {id:'easy',label:'Lugna dagar',target:2,xp:25,unit:'dagar',description:'Två dagar med minst 30 min aktivitet, samtliga pass på nivå 1–2.'}
] as const
export const BALANCE_COMPLETE_XP=50
export const BALANCE_MAX_XP=200
export function balanceInfo(c:Challenge,entries:Activity[],now=today()){
 const weeks=weekBlocks(c).map((days,i)=>{
  const allowed=new Set(days.filter(d=>d<=now))
  const valid=entries.filter(a=>allowed.has(a.activity_date)&&Number.isInteger(a.minutes)&&a.minutes>0&&kinds.includes(a.kind as typeof kinds[number]))
  const byDay=new Map<string,Activity[]>(),byKind=new Map<string,number>()
  for(const a of valid){
   byDay.set(a.activity_date,[...(byDay.get(a.activity_date)||[]),a])
   byKind.set(a.kind,(byKind.get(a.kind)||0)+a.minutes)
  }
  let cardio=0,strength=0,easy=0
  for(const list of byDay.values()){
   const min=(pred:(a:Activity)=>boolean)=>list.filter(pred).reduce((n,a)=>n+a.minutes,0)
   cardio+=Math.min(60,min(a=>AEROBIC_KINDS.includes(a.kind as typeof AEROBIC_KINDS[number])&&a.intensity!=null&&a.intensity>=3&&a.intensity<=5))
   if(min(a=>a.kind==='Styrketräning')>=15)strength++
   if(list.every(a=>a.intensity===1||a.intensity===2)&&min(()=>true)>=c.goal)easy++
  }
  const variety=[...byKind.values()].filter(n=>n>=15).length
  const amounts={cardio,strength,variety,easy}
  const goals=BALANCE_RULES.map(r=>({...r,current:amounts[r.id],complete:amounts[r.id]>=r.target}))
  const complete=goals.every(g=>g.complete)
  const xp=goals.reduce((n,g)=>n+(g.complete?g.xp:0),0)+(complete?BALANCE_COMPLETE_XP:0)
  return {number:i+1,start:days[0],end:days.at(-1)!,closed:days.at(-1)!<now,goals,complete,xp}
 })
 const selected=Math.max(0,weeks.filter(w=>w.start<=now).length-1)
 return {weeks,current:weeks[selected],selected,xp:weeks.reduce((n,w)=>n+w.xp,0),balanced:weeks.filter(w=>w.complete).length,
  cardioWeeks:weeks.filter(w=>w.goals[0].complete).length,strengthDays:weeks.reduce((n,w)=>n+w.goals[1].current,0),easyWeeks:weeks.filter(w=>w.goals[3].complete).length}
}
export type BalanceInfo=ReturnType<typeof balanceInfo>
