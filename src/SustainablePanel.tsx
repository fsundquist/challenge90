import {useState} from 'react'
import {Check,ChevronLeft,ChevronRight,HeartPulse} from 'lucide-react'
import {dayLabel} from './domain'
import {sustainableProgress} from './sustainable'
type Info=ReturnType<typeof sustainableProgress>
function Bar({n,max,label}:{n:number;max:number;label:string}){
 return <div role="progressbar" aria-label={label} aria-valuenow={Math.min(n,max)} aria-valuemin={0} aria-valuemax={max} className="h-2.5 bg-app-track rounded-full overflow-hidden"><div className="h-full bg-app-progress rounded-full" style={{width:Math.min(100,n/max*100)+'%'}}/></div>
}
export function ConsistencyCard({info,starts,now,ready,pauseReady=true,onOpen}:{info:Info;starts:string;now:string;ready:boolean;pauseReady?:boolean;onOpen:()=>void}){
 return <section className="panel space-y-3">
  <div className="flex items-center gap-3"><HeartPulse className="text-app-strong shrink-0" size={28}/><div className="flex-1"><h2 className="font-bold text-lg">Din kontinuitet</h2><p className="muted">{pauseReady?<>{info.achieved} av {info.elapsed} räknade dagar</>:'Pausdagar kunde inte läsas'}</p></div><b className="text-2xl tabular-nums">{!pauseReady||info.percent===null?'–':info.percent+'%'}</b></div>
  {pauseReady&&<Bar n={info.achieved} max={Math.max(1,info.elapsed)} label="Kontinuitet"/>}
  <p className="muted">Dagens oavslutade mål räknas inte som missat. Pausdagar hoppas över om dagsmålet inte är uppnått. {pauseReady&&info.paused>0&&<>{info.paused} skyddade pausdagar.</>}</p>
  {ready&&now<starts&&<p className="text-sm font-semibold">Nya bonusregler börjar {dayLabel(starts)}. Tidigare XP finns kvar.</p>}
  <button className="secondary w-full" onClick={onOpen}>Träningsbalans</button>
 </section>
}
export function SustainableBalance({info,starts,now,ready,onBack}:{info:Info;starts:string;now:string;ready:boolean;onBack:()=>void}){
 const [index,setIndex]=useState(info.selected),w=info.weeks[Math.min(index,info.selected)]
 return <div className="space-y-4">
  <button className="secondary" onClick={onBack}><ChevronLeft size={16}/> Översikt</button>
  <h1 className="text-3xl font-black">Träningsbalans</h1>
  <section className="panel space-y-4">
   <div className="flex justify-between items-center"><button aria-label="Föregående balansvecka" className="secondary !p-2" disabled={index===0} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><div className="text-center"><h2 className="font-bold">Vecka {w.number}</h2><p className="muted">{dayLabel(w.start)} – {dayLabel(w.end)}</p></div><button aria-label="Nästa balansvecka" className="secondary !p-2" disabled={index>=info.selected} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
   {!ready?<p className="muted">Bonusreglerna kunde inte läsas.</p>:w.eligible===0||now<starts?<p className="muted">Tidigare XP har sparats. De nya bonusarna börjar {dayLabel(starts)}.</p>:<>
   <div><p className="font-bold">Kontinuitet · {w.done}/5 dagar</p><Bar n={w.done} max={5} label="Fem godkända dagar"/><p className="muted">75 XP vid fem dagar, ytterligare 100 XP vid sju. Under en kort övergångsvecka kan färre dagar återstå.</p></div>
   <div className="space-y-2 border-t border-app-line pt-3"><h3 className="font-bold">{w.varied&&<Check size={18} className="inline"/>} Balanced Athlete</h3><p className="muted">100 XP för minst 15 min i var och en av tre kategorier, oavsett intensitet.</p>
   {([['Kondition','cardio'],['Styrka','strength'],['Rörlighet','mobility']] as const).map(([label,key])=><div key={key}><p className="text-sm font-medium">{label} · {Math.min(w.minutes[key],15)}/15 min</p><Bar n={w.minutes[key]} max={15} label={label}/></div>)}</div>
   <div className="border-t border-app-line pt-3"><p className="font-bold">Lugna aktivitetsdagar · {Math.min(2,w.easy)}/2</p><Bar n={w.easy} max={2} label="Lugna aktivitetsdagar"/><p className="muted">30 XP per dag med minst 30 min lätt aktivitet (nivå 1–2 på alla pass), högst två dagar per vecka. Vila när du behöver; en bonus är aldrig ett träningskrav.</p></div>
   </>}
  </section>
  <section className="panel space-y-2"><h2 className="font-bold">Tillbaka i din takt</h2><p className="muted">En comeback efter minst tre missade dagar sedan ett tidigare godkänt mål ger 50 XP, en gång per challenge. Du behöver inte ta igen missade pass. Träna inte när du behöver vila eller är sjuk.</p></section>
 </div>
}
