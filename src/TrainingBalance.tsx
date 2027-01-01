import {useState} from 'react'
import {HeartPulse,Check,ChevronLeft,ChevronRight,ShieldCheck} from 'lucide-react'
import {BALANCE_MAX_XP,type BalanceInfo} from './balance'
import {dayLabel} from './domain'
export function BalanceSummary({info,onOpen}:{info:BalanceInfo;onOpen:()=>void}){
 const w=info.current
 return <section className="panel space-y-3">
  <div className="flex items-start gap-3"><div className="grid place-items-center shrink-0 w-11 h-11 rounded-xl bg-app-tint text-app-strong"><HeartPulse size={23}/></div><div className="flex-1"><h2 className="font-bold text-lg">Veckans träningsbalans</h2><p className="muted">Vecka {w.number} · {w.goals.filter(g=>g.complete).length}/4 mål</p></div><span className="text-sm font-bold text-app-strong">{w.xp}/{BALANCE_MAX_XP} XP</span></div>
  <div className="grid grid-cols-2 gap-2">{w.goals.map(g=><div key={g.id} className="rounded-xl bg-app-soft p-2.5"><p className="text-sm font-bold flex items-center gap-1">{g.complete&&<Check size={15} className="text-app-strong"/>}{g.label}</p><p className="muted tabular-nums">{Math.min(g.current,g.target)}/{g.target} {g.unit}</p></div>)}</div>
  <button className="secondary w-full" onClick={onOpen}>Träningsbalans</button>
 </section>
}
export function BalancePage({info,onBack}:{info:BalanceInfo;onBack:()=>void}){
 const [index,setIndex]=useState(info.selected)
 const last=info.selected,w=info.weeks[Math.min(index,last)]||info.current
 return <div className="space-y-5">
  <button className="secondary inline-flex items-center gap-2" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black">Träningsbalans</h1><p className="muted">Sunda vanor före träningsmängd och intensitet.</p></div>
  <section className="panel space-y-4">
   <div className="flex justify-between items-center gap-2"><button className="secondary !p-2" aria-label="Föregående balansvecka" disabled={w.number<=1} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><div className="text-center"><h2 className="font-bold">Vecka {w.number}</h2><p className="muted">{dayLabel(w.start)} – {dayLabel(w.end)}</p></div><button className="secondary !p-2" aria-label="Nästa balansvecka" disabled={w.number-1>=last} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
   {w.goals.map(g=><div key={g.id} className="space-y-2 border-t border-app-line pt-3"><div className="flex items-center justify-between gap-2"><p className="font-bold flex items-center gap-1">{g.complete&&<Check size={18} className="text-app-strong"/>}{g.label}</p><span className="text-app-strong text-sm font-bold whitespace-nowrap">+{g.xp} XP</span></div><div role="progressbar" aria-label={g.label} aria-valuenow={Math.min(g.current,g.target)} aria-valuemin={0} aria-valuemax={g.target} className="h-2.5 rounded-full bg-app-track overflow-hidden"><div className="h-full bg-app-progress rounded-full" style={{width:Math.min(g.current/g.target*100,100)+'%'}}/></div><p className="text-sm font-semibold tabular-nums">{Math.min(g.current,g.target)}/{g.target} {g.unit}</p><p className="muted">{g.description}</p></div>)}
   <div className="rounded-xl bg-app-tint p-3"><div className="flex justify-between gap-2 font-bold"><span>Veckans balansbonus</span><span>{w.xp}/200 XP</span></div><p className="muted">{w.complete?'Alla fyra mål uppnådda!':'Alla fyra mål ger ytterligare 50 XP.'}</p></div>
  </section>
  <section className="panel space-y-2"><h2 className="font-bold flex items-center gap-2"><ShieldCheck size={20} className="text-app-strong"/> Träna hållbart</h2><p className="text-sm">Du behöver inte träna hårt för att få XP. Anpassa aktivitet efter din förmåga och vila när du är sjuk eller behöver återhämtning. Intensitet är frivillig; om den saknas räknas passet fortfarande till dagsmålet och relevanta aktivitetsmål. Målen är spelregler, inte en individuell träningsrekommendation.</p></section>
  <section className="panel"><h2 className="font-bold mb-2">Din balans genom utmaningen</h2><p className="text-2xl font-black">{info.balanced}/{info.weeks.length} veckor</p><p className="muted">{info.xp} XP från balansbonusar</p></section>
 </div>
}
