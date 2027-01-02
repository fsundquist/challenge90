import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Shield,ChevronLeft,ChevronRight,Trophy,Users,Leaf,Heart} from 'lucide-react'
import {type CooperativeBossInfo} from './boss'
import {dayLabel} from './domain'
import bossAtlas from './assets/boss-atlas.webp'
import {BossMotion} from './BossMotion'
import {calmWorld,type Appearance} from './appearance'
type Names={id:string;name:string}[]
function BossCard({info,week,onOpen}:{info:CooperativeBossInfo;week:CooperativeBossInfo['current'];onOpen?:()=>void}){
 const remainingPercent=week.hp?Math.max(0,Math.min(100,week.remaining/week.hp*100)):0
 const weak=info.enabled&&week.hp>0&&!week.won&&remainingPercent<=25
 const cell=(week.number-1)%16
 const previous=useRef({number:week.number,hp:week.hp,remaining:week.remaining})
 const [hit,setHit]=useState(0)
 useEffect(()=>{
  const old=previous.current
  previous.current={number:week.number,hp:week.hp,remaining:week.remaining}
  if(old.number!==week.number||old.hp!==week.hp){setHit(0);return}
  if(old.remaining>week.remaining){
   setHit(old.remaining-week.remaining)
   const timer=setTimeout(()=>setHit(0),1600)
   return()=>clearTimeout(timer)
  }
  setHit(0)
 },[week.number,week.hp,week.remaining])
 return <section className="panel boss-card space-y-4">
  <div className={`boss-portrait relative overflow-hidden ${week.won?'boss-defeated':''} ${weak?'boss-weakened':''} ${hit>0?'boss-taking-hit':''}`}>
   <div className="boss-art" role="img" aria-label={`Illustration av ${week.name}`} style={{backgroundImage:`url(${bossAtlas})`,backgroundPosition:`${(cell%4)/3*100}% ${Math.floor(cell/4)/3*100}%`}}/>
   <BossMotion key={week.number} number={week.number} weak={weak} defeated={week.won}/>
   <div className="boss-shade" aria-hidden="true"/>
   <div className="boss-top">
    <span>Vecka {week.number}/{info.weeks.length}</span>
    {week.won?<span className="boss-status boss-status-won"><Trophy size={14}/> Besegrad</span>:<span className="boss-status">{week.closed?'Avslutad':info.enabled&&week.started?'Pågående':'Väntar'}</span>}
   </div>
   {hit>0&&<div className="boss-hit" aria-hidden="true">−{hit} HP</div>}
   <div className="boss-caption">
    <h2 className="boss-name">{week.name}</h2>
    <p>{dayLabel(week.start)} – {dayLabel(week.end)}</p>
   </div>
  </div>
  {!info.enabled?<p className="muted">Bossen aktiveras när minst två personer deltar.</p>:<>
   <div className={`boss-health ${week.won?'boss-health-won':''}`}>
    <div className="boss-health-label"><p className="text-sm font-bold">{week.won?'Besegrad!':'Bossens hälsa'}</p><p className="font-black tabular-nums">{week.remaining.toLocaleString('sv-SE')} / {week.hp.toLocaleString('sv-SE')} HP</p></div>
    <div role="progressbar" aria-label="Bossens återstående hälsa" aria-valuenow={week.remaining} aria-valuemin={0} aria-valuemax={week.hp} className="boss-hp-track">
      <div className="boss-hp-fill" style={{width:remainingPercent+'%'}}/>
      <span className="boss-hp-value" aria-hidden="true">{Math.round(remainingPercent)} %</span>
    </div>
    <div className="boss-health-label text-sm"><span>{week.damage.toLocaleString('sv-SE')} av {week.hp.toLocaleString('sv-SE')} dagsmål</span><span className="font-bold">{100-Math.round(remainingPercent)} % besegrad</span></div>
   </div>
   <div className="flex items-center gap-2 text-sm"><Trophy size={18} className="text-app-strong"/><b>{week.won?'Gemensamt mål uppnått!':week.closed?'Veckan avslutad':`${week.remaining} dagsmål kvar – tillsammans`}</b></div>
  </>}
  {onOpen&&<button className="secondary w-full" onClick={onOpen}>Boss Battles</button>}
 </section>
}
function CalmGoal({info,week,mode,onOpen}:{info:CooperativeBossInfo;week:CooperativeBossInfo['current'];mode:Appearance;onOpen?:()=>void}){
 const achieved=week.hp?Math.min(100,Math.round(week.damage/week.hp*100)):0
 const Icon=mode==='garden'?Leaf:Heart
 return <section className="panel space-y-4" aria-label="Gemensamt veckomål">
  <div className="flex items-center gap-3"><div className="rounded-2xl bg-app-tint p-3 text-app-strong"><Icon size={28}/></div><div><h2 className="font-bold text-xl">{mode==='garden'?'Gruppens odling':'Gemensamt veckomål'}</h2><p className="muted">Vecka {week.number} · {dayLabel(week.start)} – {dayLabel(week.end)}</p></div></div>
  {info.enabled?<><div className="flex justify-between gap-2 text-sm font-bold"><span>{week.won?'Målet uppnått!':'Tillsammans mot målet'}</span><span>{achieved} %</span></div><div role="progressbar" aria-label="Gemensamt veckomål" aria-valuenow={achieved} aria-valuemax={100} aria-valuemin={0} className="h-4 bg-app-track rounded-full overflow-hidden"><div className="bg-app-progress h-full rounded-full" style={{width:achieved+'%'}}/></div><p className="muted">{week.damage.toLocaleString('sv-SE')} / {week.hp.toLocaleString('sv-SE')} godkända dagsmål · {week.won?'Målet uppnått':week.closed?'Veckan avslutad':week.remaining+' kvar'}.</p></>:<p className="muted">Målet aktiveras när minst två personer deltar.</p>}
  {onOpen&&<button className="secondary w-full" onClick={onOpen}>Gemensamt veckomål</button>}
 </section>
}
export function BossSummary({info,onOpen,mode='modern'}:{info:CooperativeBossInfo;onOpen:()=>void;mode?:Appearance}){return calmWorld(mode)?<CalmGoal info={info} week={info.current} mode={mode} onOpen={onOpen}/>:<BossCard info={info} week={info.current} onOpen={onOpen}/>}
export function BossPage({info,members,onBack,mode='modern'}:{info:CooperativeBossInfo;members:Names;onBack:()=>void;mode?:Appearance}){
 useLayoutEffect(()=>{window.scrollTo(0,0)},[])
 const [index,setIndex]=useState(info.selected)
 const last=info.selected,w=info.weeks[Math.min(index,last)]||info.current
 const calm=calmWorld(mode)
 return <div className="space-y-5">
  <button className="secondary inline-flex items-center gap-2" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black">{calm?'Gemensamma veckomål':'Boss Battles'}</h1><p className="muted">Samarbeta – varje dagsmål räknas, inte hur hårt du tränat.</p></div>
  <div className="flex justify-between items-center gap-2"><button className="secondary !p-2" aria-label={calm?'Föregående vecka':'Föregående boss'} disabled={w.number<=1} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><p className="font-bold">Vecka {w.number}</p><button className="secondary !p-2" aria-label={calm?'Nästa vecka':'Nästa boss'} disabled={w.number-1>=last} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
  {calm?<CalmGoal info={info} week={w} mode={mode}/>:<BossCard info={info} week={w}/>}
  {info.enabled&&<section className="panel space-y-3"><h2 className="font-bold flex items-center gap-2"><Users size={20} className="text-app-strong"/> Gruppens bidrag</h2><p className="muted">Varje deltagare kan bidra med ett dagsmål per dag. Ingen rangordning.</p>{members.map((m,i)=><div key={m.id} className="flex items-center justify-between gap-2 border-t border-app-line pt-3"><span className="min-w-0 break-words">{m.name}</span><b className="shrink-0 tabular-nums">{w.contributions[i]??0} dagsmål</b></div>)}</section>}
  <TeamJourney info={info} mode={mode}/><section className="panel space-y-2"><h2 className="font-bold flex items-center gap-2"><Shield size={20} className="text-app-strong"/> {calm?'Så fungerar målet':'Så fungerar striden'}</h2><p className="text-sm">Ett godkänt dagsmål ger exakt ett bidrag. 30 min promenad och 5 km löpning räknas lika. Fler pass, längre tid eller högre intensitet ger inte mer.</p><p className="text-sm">Laget når målet vid 80 % av veckans möjliga dagsmål (avrundat uppåt). Vila när det behövs. Ingen måste bidra varje dag och en sjukdomspaus ger inga extra bidrag. Bossresultaten bygger på aktuella registreringar och gruppmedlemskap. Inga nya XP ges för bossar.</p><p className="muted">{calm?'Uppnådda veckomål':'Besegrade bossar'}: {info.wins}/{info.weeks.length}</p></section>
 </div>
}

export function TeamJourney({info,mode,onCheer}:{info:CooperativeBossInfo;mode:Appearance;onCheer?:()=>void}){
 const calm=calmWorld(mode)
 return <section className="panel space-y-3" aria-label="Lagets säsongsresa">
  <div className="flex items-center gap-3"><Trophy size={24} className="text-app-strong"/><div><h2 className="text-xl font-bold">Lagets säsongsresa</h2><p className="muted">{info.enabled?info.wins+' av '+info.weeks.length+' '+(calm?'veckomål uppnådda':'bossar besegrade'):'Aktiveras när två personer deltar'}</p></div></div>
  <div className="grid grid-cols-7 gap-2">{info.weeks.map(w=><div key={w.number} aria-label={`Vecka ${w.number}: ${w.won?'klar':w.closed?'avslutad':w.started?'pågående':'kommande'}`} className={`rounded-lg border border-app-line text-center py-2 ${w.won?'bg-app-tint text-app-strong':w.started&&!w.closed?'bg-app-soft':'text-app-muted'}`}><span aria-hidden="true" className="block text-lg">{w.won?'✓':w.started&&!w.closed?'●':'·'}</span><span className="text-xs font-semibold">{w.number}</span></div>)}</div>
  {info.enabled&&<><p className="font-semibold text-sm">{info.total.toLocaleString('sv-SE')} uppnådda dagsmål tillsammans</p><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[...new Set([1,Math.min(3,info.weeks.length),Math.min(6,info.weeks.length),info.weeks.length])].filter(n=>n>0).map(n=><div key={n} className="rounded-xl bg-app-soft p-2 text-center"><div className="text-xl" aria-hidden="true">{info.wins>=n?'🏅':'○'}</div><p className="text-xs font-bold">{n} {n===1?'lagseger':'lagsegrar'}</p><p className="muted">{info.wins>=n?'Klar!':Math.min(info.wins,n)+'/'+n}</p></div>)}</div><p className="muted">Vi bygger säsongen tillsammans – varje dagsmål räknas lika, oavsett träningsform.</p></>}
  {onCheer&&<button className="secondary w-full flex items-center justify-center gap-2" onClick={onCheer}><Heart size={18}/> Heja på laget i flödet</button>}
 </section>
}
