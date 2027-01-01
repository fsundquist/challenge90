import {useState} from 'react'
import {Shield,ChevronLeft,ChevronRight,Swords,Trophy,Users} from 'lucide-react'
import {BOSS_DAY_DAMAGE,BOSS_TEAM_DAMAGE,BOSS_WIN_XP,type BossInfo} from './boss'
import {dayLabel} from './domain'
type Names={id:string;name:string}[]
function BossCard({info,week,onOpen}:{info:BossInfo;week:BossInfo['current'];onOpen?:()=>void}){
 const percent=week.hp?Math.min(100,week.damage/week.hp*100):0
 return <section className="panel space-y-4">
  <div className="boss-portrait rounded-2xl bg-app-dark text-app-accent p-5 flex items-center gap-4 relative overflow-hidden">
   <div className="boss-emblem" aria-hidden="true"><span>{week.icon}</span></div>
   <div className="relative min-w-0 flex-1"><p className="text-xs text-white/80 font-semibold">Veckans boss · {week.number}/{info.weeks.length}</p><h2 className="text-xl font-black text-white break-words">{week.name}</h2><p className="text-xs text-white/70">{dayLabel(week.start)} – {dayLabel(week.end)}</p></div>
  </div>
  {!info.enabled?<p className="muted">Bossen aktiveras när minst två personer deltar.</p>:<>
   <div className="flex justify-between items-center gap-2"><p className="text-sm font-semibold">{week.won?'Besegrad!':week.closed?'Veckan avslutad':'Bossens hälsa'}</p><span className="font-black tabular-nums">{week.remaining.toLocaleString('sv-SE')} / {week.hp.toLocaleString('sv-SE')} HP</span></div>
   <div role="progressbar" aria-label="Bossens återstående hälsa" aria-valuenow={week.remaining} aria-valuemin={0} aria-valuemax={week.hp} className="rounded-full bg-app-track overflow-hidden h-3"><div className="bg-app-progress h-full rounded-full" style={{width:(100-percent)+'%'}}/></div>
   <div className="flex items-center gap-2 text-sm"><Trophy size={18} className="text-app-strong"/><b>{week.won?'Alla har fått':'Belöning till alla:'} {BOSS_WIN_XP} XP</b></div>
  </>}
  {onOpen&&<button className="secondary w-full" onClick={onOpen}>Boss Battles</button>}
 </section>
}
export function BossSummary({info,onOpen}:{info:BossInfo;onOpen:()=>void}){return <BossCard info={info} week={info.current} onOpen={onOpen}/>}
export function BossPage({info,members,onBack}:{info:BossInfo;members:Names;onBack:()=>void}){
 const [index,setIndex]=useState(info.selected)
 const last=info.selected,w=info.weeks[Math.min(index,last)]||info.current
 return <div className="space-y-5">
  <button className="secondary inline-flex items-center gap-2" onClick={onBack}><ChevronLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black">Boss Battles</h1><p className="muted">Samarbeta – varje dagsmål räknas, inte hur hårt du tränat.</p></div>
  <div className="flex justify-between items-center gap-2"><button className="secondary !p-2" aria-label="Föregående boss" disabled={w.number<=1} onClick={()=>setIndex(i=>i-1)}><ChevronLeft/></button><p className="font-bold">Vecka {w.number}</p><button className="secondary !p-2" aria-label="Nästa boss" disabled={w.number-1>=last} onClick={()=>setIndex(i=>i+1)}><ChevronRight/></button></div>
  <BossCard info={info} week={w}/>
  {info.enabled&&<section className="panel space-y-3"><h2 className="font-bold flex items-center gap-2"><Users size={20} className="text-app-strong"/> Gruppens bidrag</h2>{members.map((m,i)=><div key={m.id} className="flex items-center justify-between gap-2 border-t border-app-line pt-3"><span className="min-w-0 break-words">{m.name}</span><b className="shrink-0 tabular-nums">{w.contributions[i]?.toLocaleString('sv-SE')} damage</b></div>)}<div className="border-t border-app-line pt-3 flex justify-between gap-2"><p className="flex items-center gap-2"><Swords size={16}/> Gemensam attackbonus</p><b>{w.teamDamage} damage</b></div></section>}
  <section className="panel space-y-2"><h2 className="font-bold flex items-center gap-2"><Shield size={20} className="text-app-strong"/> Så fungerar striden</h2><p className="text-sm">{BOSS_DAY_DAMAGE} damage per godkänt dagsmål, max en attack per person och dag. {BOSS_TEAM_DAMAGE} extra gemensam damage när alla uppnått dagsmålet en avslutad dag.</p><p className="text-sm">Bossens HP motsvarar cirka 80 % av gruppens möjliga dagsmål. Ni behöver inte alla träna varje dag. Vila när det behövs; inga personliga bestraffningar. Allas XP räknas om vid ändrade registreringar eller medlemskap.</p><p className="muted">Besegrade bossar: {info.wins}/{info.weeks.length} · {info.xp} XP</p></section>
 </div>
}
