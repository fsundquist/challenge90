import {useEffect,useRef,useState} from 'react'
import {Sparkles,X} from 'lucide-react'
import type {Rewards} from './rewards'
import type {WeekInfo} from './weekly'
type Snapshot={level:number;badges:string[];weeks:number[];goalDay:string;bosses?:number[];balanceWeeks?:number[]}
export function newMilestones(previous:Snapshot,next:Snapshot,reward:Rewards,info:WeekInfo,calm=false){
 const messages:string[]=[]
 if(next.level>previous.level)messages.push(`Ny nivå: ${reward.level.title}!`)
 const badges=reward.achievements.filter(a=>next.badges.includes(a.id)&&!previous.badges.includes(a.id))
 if(badges.length)messages.push(...badges.map(a=>`Nytt märke: ${a.name}!`))
 const weeks=info.weeks.filter(w=>next.weeks.includes(w.number)&&!previous.weeks.includes(w.number))
 if(weeks.length)messages.push(...weeks.map(w=>`Veckoutmaning klar: ${w.mission.name}!`))
 if(Array.isArray(previous.bosses)&&Array.isArray(next.bosses))for(const b of reward.boss?.weeks||[])if(next.bosses.includes(b.number)&&!previous.bosses.includes(b.number))messages.push(calm?`Gemensamt veckomål klart: vecka ${b.number}!`:`Boss besegrad: ${b.name}!`)
 if(Array.isArray(previous.balanceWeeks)&&Array.isArray(next.balanceWeeks))for(const w of reward.balance?.weeks||[])if(next.balanceWeeks.includes(w.number)&&!previous.balanceWeeks.includes(w.number))messages.push(`Träningsbalans klar: vecka ${w.number}!`)
 if(next.goalDay&&next.goalDay!==previous.goalDay)messages.push('Dagens mål uppnått!')
 return messages
}
export default function Celebration({identity,reward,info,goalDay,calm=false}:{identity:string;reward:Rewards;info:WeekInfo;goalDay:string;calm?:boolean}){
 const [messages,setMessages]=useState<string[]>([]),prev=useRef<{key:string,value:Snapshot}|null>(null)
 const snapshot:Snapshot={level:reward.level.level,badges:reward.achievements.filter(a=>a.unlocked).map(a=>a.id),weeks:info.weeks.filter(w=>w.mission.complete).map(w=>w.number),goalDay,bosses:reward.boss?.weeks.filter(w=>w.won).map(w=>w.number),balanceWeeks:reward.balance?.weeks.filter(w=>w.complete).map(w=>w.number)}
 const signature=JSON.stringify(snapshot)
 useEffect(()=>{
  // Baseline on first visit. Only celebratory history, no activity details or account data, is kept.
  const key='challenge90-celebrate-v1:'+identity
  let old=prev.current?.key===key?prev.current.value:null
  if(!old){try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(stored&&Number.isInteger(stored.level)&&Array.isArray(stored.badges)&&Array.isArray(stored.weeks)&&typeof stored.goalDay==='string')old=stored}catch{}}
  const current=JSON.parse(signature) as Snapshot
  if(old){const next=newMilestones(old,current,reward,info,calm);if(next.length)setMessages(next)}
  prev.current={key,value:current}
  try{localStorage.setItem(key,signature)}catch{}
 },[identity,signature])
 useEffect(()=>{if(!messages.length)return;const id=setTimeout(()=>setMessages([]),6500);return()=>clearTimeout(id)},[messages])
 if(!messages.length)return null
 return <div className="fixed inset-x-3 top-4 sm:left-auto sm:right-6 sm:max-w-sm z-40 pointer-events-none">
  <div role="status" className="pointer-events-auto bg-app-dark text-white rounded-2xl shadow-xl p-4 flex gap-3 relative overflow-hidden">
   <div className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden" aria-hidden="true">{Array.from({length:18},(_,i)=><span key={i} className="absolute w-2 h-3 rounded-sm animate-celebrate" style={{left:`${(i*37)%100}%`,background:['var(--app-accent)','var(--app-badge)','var(--app-progress)','var(--app-tint-edge)'][i%4],animationDelay:`${(i%5)*0.07}s`}}/>)}</div>
   <Sparkles size={25} className="shrink-0 text-app-accent"/><div className="flex-1 min-w-0 relative"><p className="font-black text-lg">Snyggt jobbat!</p>{messages.slice(0,4).map(m=><p key={m} className="text-sm">{m}</p>)}{messages.length>4&&<p className="text-sm">+{messages.length-4} till</p>}</div><button type="button" className="shrink-0 self-start relative" onClick={()=>setMessages([])} aria-label="Stäng firande"><X size={20}/></button>
  </div>
 </div>
}
