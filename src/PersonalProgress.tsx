import {useState} from 'react'
import {ChartNoAxesCombined,ChevronLeft,ChevronRight,Pause,CalendarDays} from 'lucide-react'
import {dayLabel,dates,formatActivityDistance,type Challenge} from './domain'
import {personalProgress,validPauseRange} from './personal'

type Info=ReturnType<typeof personalProgress>
type PauseProps={challenge:Challenge;now:string;days:string[];ready:boolean;error:string;busy:boolean;online:boolean;change:(from:string,to:string,paused:boolean)=>Promise<boolean>;retry:()=>void}
const num=(n:number)=>n.toLocaleString('sv-SE')
const percentage=(n:number|null)=>n===null?'–':n+' %'
export function ProgressLink({onOpen}:{onOpen:()=>void}){
 return <button className="panel w-full text-left flex items-center gap-3" onClick={onOpen}><div className="rounded-xl bg-app-tint w-11 h-11 grid place-items-center shrink-0"><ChartNoAxesCombined size={24} className="text-app-strong"/></div><div className="flex-1"><h2 className="font-bold text-lg">Min utveckling</h2><p className="muted">Dina vanor, i din egen takt.</p></div><ChevronRight size={20}/></button>
}
export function PauseQuick({challenge,now,days,ready,error,busy,online,change,retry,onOpen}:PauseProps&{onOpen:()=>void}){
 const active=dates(challenge).includes(now),paused=days.includes(now)
 return <section className="panel space-y-3">
  <div className="flex items-start gap-3"><Pause size={23} className="text-app-strong shrink-0"/><div><h2 className="font-bold">Sjukdomspaus / vila</h2><p className="muted">{paused?'Du har en planerad paus idag. Ta den tid du behöver.':'Ta en paus när du behöver. Din streak skyddas, utan att pausen ger XP.'}</p></div></div>
  {error&&<p role="status" className="muted">{error} <button className="underline" onClick={retry}>Försök igen</button></p>}
  {active&&<button className="secondary w-full" disabled={!ready||busy||!online} onClick={()=>void change(now,now,!paused)}>{busy?'Sparar…':paused?'Ta bort dagens paus':'Pausa idag'}</button>}
  <button className="w-full font-semibold text-sm underline" onClick={onOpen}>Hantera pausdagar</button>
 </section>
}
export function PauseManager({challenge,now,days,ready,error,busy,online,change,retry,onBack}:PauseProps&{onBack:()=>void}){
 const last=dates(challenge).at(-1)!,initial=now<challenge.start_date?challenge.start_date:now>last?last:now
 const [from,setFrom]=useState(initial),[to,setTo]=useState(initial),[message,setMessage]=useState('')
 const valid=validPauseRange(challenge,from,to),disabled=!ready||busy||!online||!valid
 const future=days.filter(d=>d>=now)
 const ranges:{from:string;to:string}[]=[]
 for(const d of days){
  const tail=ranges.at(-1)
  if(tail&&(Date.parse(d)-Date.parse(tail.to))/86400000===1)tail.to=d
  else ranges.push({from:d,to:d})
 }
 async function save(start:string,end:string,paused:boolean){
  setMessage('')
  if(await change(start,end,paused))setMessage(paused?'Pausdagarna är sparade.':'Pausdagarna har tagits bort.')
 }
 return <div className="space-y-4">
  <button className="secondary" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <h1 className="text-3xl font-black">Dina pausdagar</h1>
  <section className="panel space-y-3"><h2 className="font-bold">Sjukdomspaus eller annan vila</h2><p className="text-sm">Välj en dag eller flera dagar inom challengen. En pausad dag utan uppnått dagsmål hoppas över i din streak och kontinuitet, men räknas inte som en träningsdag och ger ingen XP. Ingen anledning behöver anges.</p><p className="muted">Pausen förlänger inte challengen och ändrar inte lagmål eller XP-regler. Träning som redan är registrerad behålls och räknas som vanligt. Du kan ändra eller ta bort en paus när du vill.</p>
   {error&&<p role="alert" className="text-sm">{error} <button onClick={retry} className="underline font-bold">Försök igen</button></p>}
   {!ready&&!error&&<p role="status" className="muted">Läser pausdagar…</p>}
   {!online&&<p className="muted">Anslut för att spara pausdagar.</p>}
   <label className="block text-sm font-medium">Från och med<input className="field mt-1" type="date" min={challenge.start_date} max={last} value={from} onChange={e=>{setFrom(e.target.value);if(e.target.value>to)setTo(e.target.value)}}/></label>
   <label className="block text-sm font-medium">Till och med<input className="field mt-1" type="date" min={from||challenge.start_date} max={last} value={to} onChange={e=>setTo(e.target.value)}/></label>
   {!valid&&<p className="muted">Välj ett giltigt datumintervall.</p>}
   <button className="primary w-full" disabled={disabled} onClick={()=>void save(from,to,true)}>{busy?'Sparar…':'Spara paus'}</button>
   <button className="secondary w-full" disabled={disabled} onClick={()=>void save(from,to,false)}>Ta bort paus i intervallet</button>
   {future.length>0&&<button className="secondary w-full" disabled={!ready||busy||!online} onClick={()=>void save(future[0],last,false)}>Avsluta paus från idag och framåt</button>}
   {message&&<p role="status" className="text-sm font-bold text-app-strong">{message}</p>}
  </section>
  <section className="panel space-y-3"><h2 className="font-bold flex items-center gap-2"><CalendarDays size={20}/> Sparade pausdagar</h2>{!ready?<p className="muted">Inte tillgängliga just nu.</p>:ranges.length?ranges.map(r=><div key={r.from} className="flex flex-wrap gap-2 justify-between items-center border-t border-app-line pt-3"><b>{dayLabel(r.from)}{r.to!==r.from?' – '+dayLabel(r.to):''}</b><button className="secondary !py-1.5" disabled={busy||!online} onClick={()=>void save(r.from,r.to,false)}>Ta bort</button></div>):<p className="muted">Inga pausdagar sparade.</p>}</section>
  <p className="muted">Pausdatum visas endast för dig i appen. Övriga deltagare ser som tidigare endast ordinarie gruppresultat.</p>
 </div>
}
export function PersonalProgress({info,ready,streak,best,onBack,onPause}:{info:Info;ready:boolean;streak:number;best:number;onBack:()=>void;onPause:()=>void}){
 const [index,setIndex]=useState(info.selected),[metric,setMetric]=useState<'consistency'|'minutes'>('consistency')
 const current=Math.min(index,info.selected),w=info.weeks[current],previous=info.compare(current)
 const chart=info.weeks.slice(0,info.selected+1)
 const max=metric==='consistency'?100:Math.max(1,...chart.map(v=>v.minutes))
 const barValue=(v:Info['weeks'][number])=>metric==='consistency'?(ready?v.percent:null):v.minutes
 return <div className="space-y-4">
  <button className="secondary" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <h1 className="text-3xl font-black">Min utveckling</h1>
  <p className="muted">Jämför dina egna vanor över tid. Mer eller hårdare träning är inget krav.</p>
  <section className="panel space-y-3"><h2 className="font-bold text-xl">Sedan starten</h2><div className="grid grid-cols-2 gap-3">
   {[[ready?percentage(info.total.percent):'–','Kontinuitet'],[String(info.total.done),'Godkända dagar'],[ready?String(streak):'–','Streak · dagar'],[ready?String(best):'–','Längsta streak · dagar'],[num(info.total.minutes),'Aktiva minuter'],[ready?String(info.total.paused):'–','Skyddade pausdagar']].map(([value,label])=><div key={label} className="rounded-xl bg-app-soft p-3"><b className="text-2xl tabular-nums">{value}</b><p className="muted">{label}</p></div>)}
  </div><button className="secondary w-full" onClick={onPause}>Hantera pausdagar</button></section>
  <section className="panel space-y-4"><h2 className="font-bold text-xl">Vecka för vecka</h2>
   <div className="grid grid-cols-2 gap-2" role="group" aria-label="Välj veckograf"><button className={'secondary '+(metric==='consistency'?'!bg-app-tint':'')} aria-pressed={metric==='consistency'} onClick={()=>setMetric('consistency')}>Kontinuitet</button><button className={'secondary '+(metric==='minutes'?'!bg-app-tint':'')} aria-pressed={metric==='minutes'} onClick={()=>setMetric('minutes')}>Aktivitetstid</button></div>
   <div className="grid grid-cols-7 gap-1">
    {chart.map((v,i)=><button key={v.number} type="button" aria-label={'Vecka '+v.number+': '+(metric==='consistency'?percentage(barValue(v)):v.minutes+' minuter')} aria-pressed={i===current} onClick={()=>setIndex(i)} className={'rounded-lg border p-1 min-w-0 '+(i===current?'border-app-accent-edge bg-app-tint':'border-app-line')}><div className="h-16 flex items-end justify-center"><div className="w-full rounded bg-app-progress" style={{height:Math.max((barValue(v)??0)>0?4:0,100*(barValue(v)??0)/max)+'%'}}/></div><p className="text-xs font-bold">v{v.number}</p><p className="text-[10px] tabular-nums">{barValue(v)===null?'–':barValue(v)}{metric==='consistency'&&barValue(v)!==null?'%':''}</p></button>)}
   </div><p className="muted">{metric==='consistency'?'Staplarna visar andelen godkända dagar, utan skyddade pausdagar. – betyder att underlag saknas.':'Staplarna visar registrerade minuter, inte en målnivå.'}</p>
   <div className="flex items-center justify-between gap-2"><button className="secondary !p-2" aria-label="Föregående utvecklingsvecka" disabled={current===0} onClick={()=>setIndex(current-1)}><ChevronLeft/></button><div className="text-center"><h3 className="font-bold">Vecka {w.number}</h3><p className="muted">{dayLabel(w.start)} – {dayLabel(w.end)}</p></div><button className="secondary !p-2" aria-label="Nästa utvecklingsvecka" disabled={current>=info.selected} onClick={()=>setIndex(current+1)}><ChevronRight/></button></div>
   <div className="grid grid-cols-3 gap-2 text-sm"><b>Statistik</b><b>Vald vecka</b><b>Föregående*</b>
    {([['Kontinuitet',ready?percentage(w.percent):'–',ready&&previous?percentage(previous.percent):'–'],['Godkända dagar',String(w.done),previous?String(previous.done):'–'],['Minuter',num(w.minutes),previous?num(previous.minutes):'–'],['Pass',String(w.sessions),previous?String(previous.sessions):'–'],['Pausdagar',ready?String(w.paused):'–',ready&&previous?String(previous.paused):'–']] as const).map(([label,a,b])=><div key={label} className="contents"><span className="border-t border-app-line py-2">{label}</span><b className="border-t border-app-line py-2 tabular-nums">{a}</b><span className="border-t border-app-line py-2 tabular-nums">{b}</span></div>)}
   </div><p className="muted">* Samma antal förflutna kalenderdagar i föregående vecka. Dagens ej avslutade mål räknas inte som missat.</p>
  </section>
  <section className="panel space-y-3"><h2 className="font-bold text-xl">Aktiviteter · vecka {w.number}</h2>{w.activities.length?w.activities.map(a=>{const prior=previous?.activities.find(p=>p.kind===a.kind);return <div key={a.kind} className="flex justify-between gap-3 border-t border-app-line pt-3"><div><p className="font-bold">{a.kind}</p><p className="muted">{a.sessions} pass{a.distance!==null?' · '+formatActivityDistance(a.kind,a.distance):''}</p>{prior&&<p className="muted">Föregående: {num(prior.minutes)} min{prior.distance!==null?' · '+formatActivityDistance(a.kind,prior.distance):''}</p>}</div><b className="whitespace-nowrap">{num(a.minutes)} min</b></div>}):<p className="muted">Inga registrerade pass denna vecka.</p>}<p className="muted">Distans visas där den registrerats. Olika sporter jämförs inte direkt med varandra.</p></section>
 </div>
}
