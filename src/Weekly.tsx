import {useState} from 'react'
import {CalendarRange,Check,ChevronLeft,ChevronRight,Flag,Users,Trophy,Flame,Clock} from 'lucide-react'
import {dayLabel,dayDone,dailyMinutes,type Challenge} from './domain'
import {GROUP_DAY_XP,type WeekInfo,type Daily} from './weekly'

function Progress({value,max,label}:{value:number;max:number;label:string}){
 const percent=max?Math.min(value/max*100,100):0
 return <div role="progressbar" aria-label={label} aria-valuenow={Math.min(value,max)} aria-valuemin={0} aria-valuemax={Math.max(1,max)} className="rounded-full h-2.5 bg-app-track overflow-hidden"><div className="bg-app-progress h-full rounded-full motion-safe:transition-all" style={{width:percent+'%'}}/></div>
}
const range=(start:string,end:string)=>`${dayLabel(start)} – ${dayLabel(end)}`
export function WeeklySummary({info,onOpen}:{info:WeekInfo;onOpen:()=>void}){
 const w=info.current
 return <section className="panel space-y-3">
  <div className="flex items-start gap-3"><div className="rounded-xl bg-app-tint w-11 h-11 grid place-items-center shrink-0"><Flag size={22} className="text-app-strong"/></div><div className="flex-1 min-w-0"><p className="muted">Vecka {w.number} · {range(w.start,w.end)}</p><h2 className="text-lg font-bold">{w.mission.name}</h2><p className="muted">{w.mission.description}</p></div><span className="rounded-full bg-app-tint px-2.5 py-1 font-bold text-xs whitespace-nowrap">Personligt mål</span></div>
  <Progress value={w.mission.current} max={w.mission.target} label="Veckoutmaning"/>
  <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{w.mission.current}/{w.mission.target} {w.mission.complete?'· Klar!':''}</span><button className="text-sm font-bold underline" onClick={onOpen}>Veckostatistik</button></div>
 </section>
}
export function GroupGoal({info,active}:{info:WeekInfo;active:boolean}){
 const w=info.current,team=info.participants>=2
 return <section className="panel space-y-4">
  <div className="flex items-center gap-3"><Users size={24} className="text-app-strong"/><h2 className="text-xl font-bold">Gruppmål</h2></div>
  {team?<><div className="space-y-2"><div className="flex justify-between gap-2"><p className="font-bold">{active?'Dagens lagmål':'Dagsmålet'}</p><p className="font-bold tabular-nums">{active?info.groupToday:'–'}/{info.participants}</p></div><Progress value={active?info.groupToday:0} max={info.participants} label="Gruppens dagsmål"/><p className="muted">{active&&info.groupToday===info.participants?<span className="font-semibold text-app-strong">Alla har klarat målet idag!</span>:active?'Varje uppnått dagsmål hjälper laget. Vila vid behov.':'Challengen är inte aktiv idag.'} {active&&`+${GROUP_DAY_XP} XP till var och en när alla klarat målet vid dagens slut enligt de nya bonusreglerna.`}</p></div>
  <div className="border-t border-app-line pt-4 space-y-2"><div className="flex justify-between gap-2"><p className="font-bold">Veckans lagmål · 80 %</p><p className="font-bold tabular-nums">{w.groupDays}/{w.groupTarget}</p></div><Progress value={w.groupDays} max={w.groupTarget} label="Gruppens veckomål"/><p className="muted">{w.groupDays>=w.groupTarget?'Veckans lagmål är uppnått!':'Godkända dagar tillsammans, inte träningsmängd.'}</p></div></>:<p className="muted">Lagmålet aktiveras när minst två personer deltar.</p>}
 </section>
}
export function WeeklyPage({info,challenge,daily,now,onBack,pauseReady=true}:{pauseReady?:boolean;info:WeekInfo;challenge:Challenge;daily:Daily;now:string;onBack:()=>void}){
 const [index,setIndex]=useState(info.selected)
 const last=info.selected,w=info.weeks[Math.min(index,last)]||info.current
 const previous=info.weeks[w.number-2]
 const active=w.days.includes(now)
 return <div className="space-y-5">
  <button className="flex items-center gap-1 text-sm font-bold" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black tracking-tight">Din träningsvecka</h1><p className="muted">Veckomål, lagmål och personlig statistik</p></div>
  <section className="panel space-y-4">
   <div className="flex justify-between items-center gap-2"><button className="secondary !p-2" aria-label="Föregående vecka" disabled={w.number<=1} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><div className="text-center"><h2 className="font-bold text-lg">Vecka {w.number}</h2><p className="muted">{range(w.start,w.end)}</p></div><button className="secondary !p-2" aria-label="Nästa vecka" disabled={w.number-1>=last} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
   <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-app-soft p-3"><p className="muted">Godkända dagar</p><p className="text-2xl font-black">{w.ownDays}/{w.days.length}</p></div><div className="rounded-xl bg-app-soft p-3"><p className="muted">Aktivitet</p><p className="text-2xl font-black">{w.ownMinutes} <span className="text-sm">min</span></p></div></div>
   <div className="grid gap-2" style={{gridTemplateColumns:`repeat(${w.days.length},minmax(0,1fr))`}}>{w.days.map(d=>{const n=d<=now?dailyMinutes(daily[d]):0;return <div key={d} className="min-w-0 text-center"><div className="h-20 rounded-lg bg-app-soft flex flex-col justify-end overflow-hidden"><div className={`rounded-lg ${d<=now&&dayDone(daily[d],challenge.goal)?'bg-app-progress':'bg-app-track'}`} style={{height:Math.min(n/Math.max(challenge.goal,1)*70,100)+'%'}}/></div><p className="text-[10px] text-app-muted mt-1">{d.slice(-2)}</p><p className="text-[10px] font-semibold">{d<=now?n:'–'}</p></div>})}</div>
   <p className="muted">Minuter per dag · markerat i din fraktionsfärg när dagsmålet nås</p>
   {previous&&w.closed&&previous.closed&&<p className="muted">Förra veckan: {previous.ownDays} godkända dagar · {previous.ownMinutes} min.</p>}
  </section>
  <section className="panel space-y-3"><div className="flex justify-between gap-2"><div><p className="muted">Veckoutmaning</p><h2 className="text-xl font-bold">{w.mission.name}</h2></div><span className="text-sm font-bold text-app-strong">Personligt mål</span></div><p className="text-sm">{w.mission.description}</p><Progress value={w.mission.current} max={w.mission.target} label="Vald veckas utmaning"/><p className="text-sm font-semibold">{w.mission.current}/{w.mission.target} {w.mission.complete?<><Check size={16} className="inline"/> Klar</>:w.closed?'· Avslutad':''}</p></section>
  <section className="panel space-y-3"><h2 className="text-xl font-bold">Gruppens vecka</h2><p className="muted">{info.participants} deltagare</p><div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-app-soft p-3"><p className="muted">Godkända dagar</p><p className="text-2xl font-black">{w.groupDays}/{w.capacity}</p></div><div className="rounded-xl bg-app-soft p-3"><p className="muted">Totalt</p><p className="text-2xl font-black">{w.groupMinutes} <span className="text-sm">min</span></p></div></div>{info.participants>=2&&<><Progress value={w.groupDays} max={w.groupTarget} label="Vald veckas lagmål"/><p className="muted">{w.groupDays}/{w.groupTarget} mot lagmålet · {w.teamDays} dagar då alla lyckades</p></>}</section>
  <section className="panel space-y-3"><h2 className="text-xl font-bold flex items-center gap-2"><Trophy size={21} className="text-app-strong"/> Personliga rekord</h2>{[[Flame,'Längsta streak',pauseReady?info.records.streak+' dagar':'–'],[CalendarRange,'Bästa vecka',info.records.weekDays+' godkända dagar'],[Clock,'Mest aktiv vecka',info.records.weekMinutes+' min']].map(([I,l,v])=>{const Icon=I as typeof Flame;return <div key={String(l)} className="border-t border-app-line pt-3 flex items-center gap-3"><Icon size={20} className="text-app-strong"/><p className="flex-1 text-sm font-medium">{String(l)}</p><b className="text-sm tabular-nums">{String(v)}</b></div>})}<p className="muted">Rekord är statistik och ger ingen bonus för extra träningsvolym.</p></section>
  {active&&<button className="secondary w-full" onClick={onBack}>Till dagens översikt</button>}
 </div>
}
