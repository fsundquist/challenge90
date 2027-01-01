import {Award,ChevronRight,Lock,Sparkles,Trophy} from 'lucide-react'
import {type Rewards, type Achievement} from './rewards'

import {FACTIONS,factionStyle,type Faction} from './factions'

const format=(n:number)=>n.toLocaleString('sv-SE')
function LevelCard({reward}:{reward:Rewards}) {
  const {level,next,xp,percent,remainingXp,faction,levels}=reward
  const style=factionStyle[faction]
  return <section className="rounded-3xl bg-[#e6eddb] border border-[#d6e0c8] p-5 sm:p-6 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-14 h-14 shrink-0 rounded-2xl bg-[#13251f] text-[#c7f36a] grid place-items-center"><Trophy size={28}/></div>
      <div className="flex-1 min-w-0"><p className="text-sm font-bold text-[#55713a]">{FACTIONS[faction].name} · Nivå {level.level} av {levels.length}</p><h2 className="text-2xl font-black tracking-tight">{level.title}</h2></div>
      <div className="text-right shrink-0"><p className="text-2xl font-black tabular-nums">{format(xp)}</p><p className="text-xs font-semibold text-stone-600">XP</p></div>
    </div>
    <div role="progressbar" aria-label="Framsteg till nästa nivå" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className="h-3 rounded-full bg-white overflow-hidden"><div className="h-full rounded-full motion-safe:transition-all" style={{width:percent+'%',backgroundColor:style.bar}}/></div>
    <p className="text-sm font-medium">{next?<>{format(remainingXp)} XP till <b>{next.title}</b> ({format(next.xp)} XP)</>:<><Sparkles size={16} className="inline mr-1"/> Högsta nivån uppnådd!</>}</p>
    <p className="text-xs text-stone-600">100 XP per godkänd dag, plus begränsade bonusar.</p>
  </section>
}
function Badge({a}:{a:Achievement}) {
  return <article className={`rounded-2xl border p-3 sm:p-4 flex flex-col gap-2 min-w-0 ${a.unlocked?'bg-[#f0f7df] border-[#cadfa5]':'bg-stone-50 border-stone-200'}`}>
    <div className="flex items-start justify-between gap-1">
      <span className={`text-3xl ${a.unlocked?'':'grayscale opacity-60'}`} aria-hidden="true">{a.icon}</span>
      {a.unlocked?<span className="text-[#365e22] text-[10px] sm:text-xs font-semibold rounded-full bg-[#dbeeb5] px-2 py-1">Upplåst</span>:<Lock size={16} className="text-stone-500 mt-1" aria-label="Låst"/>}
    </div>
    <div className="flex-1"><h3 className="font-bold leading-tight break-words">{a.name}</h3><p className="text-xs text-stone-600 leading-snug mt-1">{a.description}</p></div>
    <div role="progressbar" aria-label={`Framsteg: ${a.name}`} aria-valuenow={a.current} aria-valuemax={a.target} aria-valuemin={0} className="h-1.5 rounded-full bg-stone-200 overflow-hidden"><div className="h-full bg-[#759e28] rounded-full" style={{width:100*a.current/a.target+'%'}}/></div>
    <p className="text-xs font-semibold text-stone-600 tabular-nums">{a.current}/{a.target}</p>
  </article>
}
export function RewardsSummary({reward,onOpen}:{reward:Rewards;onOpen:()=>void}) {
  const unlocked=reward.achievements.filter(a=>a.unlocked)
  return <div className="space-y-3">
    <LevelCard reward={reward}/>
    <button onClick={onOpen} className="panel w-full text-left flex items-center gap-3 hover:border-[#95b55b]">
      <div className="w-11 h-11 shrink-0 rounded-xl bg-[#e6eddb] grid place-items-center"><Award size={24} className="text-[#63852b]"/></div>
      <div className="flex-1 min-w-0"><p className="font-bold">Achievements</p><p className="muted">{reward.unlocked} av {reward.achievements.length} upplåsta</p></div>
      <div className="flex gap-0.5" aria-hidden="true">{unlocked.slice(0,2).map(a=><span className="text-xl" key={a.id}>{a.icon}</span>)}</div>
      <ChevronRight className="shrink-0" size={20}/>
    </button>
  </div>
}
export function RewardsPage({reward,onFactionChange,canChange}:{reward:Rewards;onFactionChange:(f:Faction)=>void;canChange:boolean}) {
  return <>
    <div><h1 className="text-3xl font-black tracking-tight">Din utveckling</h1><p className="muted mt-1">Varje godkänd dag räknas.</p></div>
    <LevelCard reward={reward}/>
    <section className="panel space-y-3"><h2 className="text-xl font-bold">Välj fraktion</h2><p className="muted">Samma XP, olika unit-namn. Du kan byta när du vill.</p><div className="grid grid-cols-3 gap-2" role="group" aria-label="Välj fraktion">{(Object.keys(FACTIONS) as Faction[]).map(f=><button key={f} type="button" aria-pressed={reward.faction===f} disabled={!canChange} onClick={()=>onFactionChange(f)} className={`rounded-xl border p-3 text-center min-w-0 ${reward.faction===f?factionStyle[f].selected:'bg-white border-stone-200'}`}><div className={`mx-auto rounded-full w-9 h-9 grid place-items-center font-black ${factionStyle[f].tile} ${factionStyle[f].ink}`}>{FACTIONS[f].name[0]}</div><p className="text-sm font-bold mt-2">{FACTIONS[f].name}</p><p className="text-[11px] text-stone-600 break-words">{FACTIONS[f].units[reward.level.level-1]}</p></button>)}</div>{!canChange&&<p className="muted">Fraktionsvalet är tillfälligt otillgängligt.</p>}</section>
    <section className="panel space-y-3"><h2 className="text-xl font-bold">Dina XP</h2>{[
     ['Godkända dagar',reward.base,'100 XP per dag'],
     ['Dagens träningsledare',reward.bonuses.leader,'25 XP efter dagens slut, max 60 min räknas. Minst två godkända deltagare, delad bonus vid lika.'],
     ['Streakbonus',reward.bonuses.streak,'50 XP per helt sjudagarsblock i en streak'],
     ['Variation',reward.bonuses.variation,'20 XP per aktivitetstyp med sammanlagt minst 30 min'],
     ['Intensitet',reward.bonuses.intensity,'5 XP per dag med minst 30 min på nivå 3–5; ingen extra bonus för högre intensitet'],
     ['Veckoutmaningar',reward.bonuses.weekly,'40 XP per klar veckoutmaning'],
     ['Lagbonus',reward.bonuses.group,'10 XP per avslutad dag då alla deltagare nått sitt dagsmål (minst två deltagare)']
    ].map(([label,xp,desc])=><div key={label} className="border-t border-stone-100 pt-3 flex items-start gap-3"><div className="flex-1"><p className="font-bold">{label}</p><p className="muted text-xs">{desc}</p></div><b className="shrink-0 text-[#55713a]">+{format(Number(xp))} XP</b></div>)}</section>
    <section className="panel space-y-4">
      <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold">Achievements</h2><span className="text-sm font-bold text-[#63852b] tabular-nums">{reward.unlocked}/{reward.achievements.length}</span></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{reward.achievements.map(a=><Badge key={a.id} a={a}/>)}</div>
    </section>
    <section className="panel"><h2 className="text-xl font-bold mb-3">Nivåer</h2><div className="space-y-1">
      {reward.levels.map(l=><div key={l.level} className={`flex items-center gap-3 rounded-xl px-3 py-3 ${l.level===reward.level.level?'bg-[#e6eddb]':'border-b border-stone-100'}`}>
        <span className="text-sm font-bold text-stone-500 w-12">Nivå {l.level}</span><b className="flex-1">{l.title}</b><span className="text-sm tabular-nums">{format(l.xp)} XP</span>
      </div>)}
    </div></section>
  </>
}
