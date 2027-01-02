import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Shield,ChevronLeft,ChevronRight,Swords,Trophy,Users,Leaf,Heart} from 'lucide-react'
import {BOSS_DAY_DAMAGE,BOSS_TEAM_DAMAGE,type BossInfo} from './boss'
import {dayLabel} from './domain'
import bossAtlas from './assets/boss-atlas.webp'
import {BossMotion} from './BossMotion'
import {calmWorld,type Appearance} from './appearance'
type Names={id:string;name:string}[]
function BossCard({info,week,onOpen}:{info:BossInfo;week:BossInfo['current'];onOpen?:()=>void}){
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
    {week.won?<span className="boss-status boss-status-won"><Trophy size={14}/> Besegrad</span>:<span className="boss-status">{week.closed?'Avslutad':info.enabled?'Pågående':'Väntar'}</span>}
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
    <div className="boss-health-label text-sm"><span>{week.damage.toLocaleString('sv-SE')} damage</span><span className="font-bold">{100-Math.round(remainingPercent)} % besegrad</span></div>
   </div>
   <div className="flex items-center gap-2 text-sm"><Trophy size={18} className="text-app-strong"/><b>{week.won?'Gemensamt mål uppnått!':'Gemensamt mål – alla bidrag räknas'}</b></div>
  </>}
  {onOpen&&<button className="secondary w-full" onClick={onOpen}>Boss Battles</button>}
 </section>
}
function CalmGoal({info,week,mode,onOpen}:{info:BossInfo;week:BossInfo['current'];mode:Appearance;onOpen?:()=>void}){
 const achieved=week.hp?Math.min(100,Math.round(week.damage/week.hp*100)):0
 const Icon=mode==='garden'?Leaf:Heart
 return <section className="panel space-y-4" aria-label="Gemensamt veckomål">
  <div className="flex items-center gap-3"><div className="rounded-2xl bg-app-tint p-3 text-app-strong"><Icon size={28}/></div><div><h2 className="font-bold text-xl">{mode==='garden'?'Gruppens odling':'Gemensamt veckomål'}</h2><p className="muted">Vecka {week.number} · {dayLabel(week.start)} – {dayLabel(week.end)}</p></div></div>
  {info.enabled?<><div className="flex justify-between gap-2 text-sm font-bold"><span>{week.won?'Målet uppnått!':'Tillsammans mot målet'}</span><span>{achieved} %</span></div><div role="progressbar" aria-label="Gemensamt veckomål" aria-valuenow={achieved} aria-valuemax={100} aria-valuemin={0} className="h-4 bg-app-track rounded-full overflow-hidden"><div className="bg-app-progress h-full rounded-full" style={{width:achieved+'%'}}/></div><p className="muted">{Math.min(week.damage,week.hp).toLocaleString('sv-SE')} / {week.hp.toLocaleString('sv-SE')} poäng · varje deltagare bidrar lika.</p></>:<p className="muted">Målet aktiveras när minst två personer deltar.</p>}
  {onOpen&&<button className="secondary w-full" onClick={onOpen}>Gemensamt veckomål</button>}
 </section>
}
export function BossSummary({info,onOpen,mode='modern'}:{info:BossInfo;onOpen:()=>void;mode?:Appearance}){return calmWorld(mode)?<CalmGoal info={info} week={info.current} mode={mode} onOpen={onOpen}/>:<BossCard info={info} week={info.current} onOpen={onOpen}/>}
export function BossPage({info,members,onBack,mode='modern'}:{info:BossInfo;members:Names;onBack:()=>void;mode?:Appearance}){
 useLayoutEffect(()=>{window.scrollTo(0,0)},[])
 const [index,setIndex]=useState(info.selected)
 const last=info.selected,w=info.weeks[Math.min(index,last)]||info.current
 const calm=calmWorld(mode),unit=calm?'poäng':'damage'
 return <div className="space-y-5">
  <button className="secondary inline-flex items-center gap-2" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black">{calm?'Gemensamma veckomål':'Boss Battles'}</h1><p className="muted">Samarbeta – varje dagsmål räknas, inte hur hårt du tränat.</p></div>
  <div className="flex justify-between items-center gap-2"><button className="secondary !p-2" aria-label={calm?'Föregående vecka':'Föregående boss'} disabled={w.number<=1} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><p className="font-bold">Vecka {w.number}</p><button className="secondary !p-2" aria-label={calm?'Nästa vecka':'Nästa boss'} disabled={w.number-1>=last} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
  {calm?<CalmGoal info={info} week={w} mode={mode}/>:<BossCard info={info} week={w}/>}
  {info.enabled&&<section className="panel space-y-3"><h2 className="font-bold flex items-center gap-2"><Users size={20} className="text-app-strong"/> Gruppens bidrag</h2>{members.map((m,i)=><div key={m.id} className="flex items-center justify-between gap-2 border-t border-app-line pt-3"><span className="min-w-0 break-words">{m.name}</span><b className="shrink-0 tabular-nums">{w.contributions[i]?.toLocaleString('sv-SE')} {unit}</b></div>)}<div className="border-t border-app-line pt-3 flex justify-between gap-2"><p className="flex items-center gap-2">{calm?<Heart size={16}/>:<Swords size={16}/>} {calm?'Gemensam bonus':'Gemensam attackbonus'}</p><b>{w.teamDamage} {unit}</b></div></section>}
  <section className="panel space-y-2"><h2 className="font-bold flex items-center gap-2"><Shield size={20} className="text-app-strong"/> {calm?'Så fungerar målet':'Så fungerar striden'}</h2><p className="text-sm">{BOSS_DAY_DAMAGE} {unit} per godkänt dagsmål, max ett bidrag per person och dag. {BOSS_TEAM_DAMAGE} extra gemensamma {unit} när alla uppnått dagsmålet en avslutad dag.</p><p className="text-sm">{calm?'Veckomålet':'Bossens HP'} motsvarar cirka 80 % av gruppens möjliga dagsmål. Ni behöver inte alla träna varje dag. Vila när det behövs; inga personliga bestraffningar. Bossresultat räknas om vid ändrade registreringar eller medlemskap. Tidigare intjänad XP har sparats; bossar ger nu märken och gemensamma mål.</p><p className="muted">{calm?'Uppnådda veckomål':'Besegrade bossar'}: {info.wins}/{info.weeks.length}</p></section>
 </div>
}
