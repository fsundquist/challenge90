import {Award,ChevronRight,Lock,Sparkles,Trophy} from 'lucide-react'
import {type Rewards, type Achievement} from './rewards'

import {FACTIONS,factionStyle,type Faction} from './factions'
import {APPEARANCES,isNewWorld,calmWorld,type Appearance} from './appearance'

const format=(n:number)=>n.toLocaleString('sv-SE')
function LevelCard({reward,mode}:{reward:Rewards;mode:Appearance}) {
  const {level,next,xp,percent,remainingXp,faction,levels}=reward
  return <section className="level-panel rounded-3xl bg-app-tint border border-app-tint-edge p-5 sm:p-6 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-14 h-14 shrink-0 rounded-2xl bg-app-dark text-app-accent grid place-items-center"><Trophy size={28}/></div>
      <div className="flex-1 min-w-0"><p className="text-sm font-bold text-app-strong">{isNewWorld(mode)?APPEARANCES[mode].name:FACTIONS[faction].name} · Nivå {level.level} av {levels.length}</p><h2 className="text-2xl font-black tracking-tight break-words">{level.title}</h2></div>
      <div className="text-right shrink-0"><p className="text-2xl font-black tabular-nums">{format(xp)}</p><p className="text-xs font-semibold text-app-muted">XP</p></div>
    </div>
    <div role="progressbar" aria-label="Framsteg till nästa nivå" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className="h-3 rounded-full bg-app-surface overflow-hidden"><div className="h-full rounded-full motion-safe:transition-all bg-app-progress" style={{width:percent+'%'}}/></div>
    <p className="text-sm font-medium">{next?<>{format(remainingXp)} XP till <b>{next.title}</b> ({format(next.xp)} XP)</>:<><Sparkles size={16} className="inline mr-1"/> Högsta nivån uppnådd!</>}</p>
    <p className="text-xs text-app-muted">100 XP per godkänd dag, plus begränsade bonusar.</p>
  </section>
}
function Badge({a}:{a:Achievement}) {
  return <article className={`rounded-2xl border p-3 sm:p-4 flex flex-col gap-2 min-w-0 ${a.unlocked?'bg-app-reward border-app-tint-edge':'bg-app-soft border-app-border'}`}>
    <div className="flex items-start justify-between gap-1">
      <span className={`text-3xl ${a.unlocked?'':'grayscale opacity-60'}`} aria-hidden="true">{a.icon}</span>
      {a.unlocked?<span className="text-app-strong text-[10px] sm:text-xs font-semibold rounded-full bg-app-badge px-2 py-1">Upplåst</span>:<Lock size={16} className="text-app-muted mt-1" aria-label="Låst"/>}
    </div>
    <div className="flex-1"><h3 className="font-bold leading-tight break-words">{a.name}</h3><p className="text-xs text-app-muted leading-snug mt-1">{a.description}</p></div>
    <div role="progressbar" aria-label={`Framsteg: ${a.name}`} aria-valuenow={a.current} aria-valuemax={a.target} aria-valuemin={0} className="h-1.5 rounded-full bg-app-track overflow-hidden"><div className="h-full bg-app-progress rounded-full" style={{width:100*a.current/a.target+'%'}}/></div>
    <p className="text-xs font-semibold text-app-muted tabular-nums">{a.current}/{a.target}</p>
  </article>
}
export function RewardsSummary({reward,onOpen,mode='modern'}:{reward:Rewards;onOpen:()=>void;mode?:Appearance}) {
  const unlocked=reward.achievements.filter(a=>a.unlocked)
  return <div className="space-y-3">
    <LevelCard reward={reward} mode={mode}/>
    <button onClick={onOpen} className="panel w-full text-left flex items-center gap-3 hover:border-app-accent-edge">
      <div className="w-11 h-11 shrink-0 rounded-xl bg-app-tint grid place-items-center"><Award size={24} className="text-app-strong"/></div>
      <div className="flex-1 min-w-0"><p className="font-bold">Achievements</p><p className="muted">{reward.unlocked} av {reward.achievements.length} upplåsta</p></div>
      <div className="flex gap-0.5" aria-hidden="true">{unlocked.slice(0,2).map(a=><span className="text-xl" key={a.id}>{a.icon}</span>)}</div>
      <ChevronRight className="shrink-0" size={20}/>
    </button>
  </div>
}
export function RewardsPage({reward,onFactionChange,canChange,mode='modern'}:{reward:Rewards;onFactionChange:(f:Faction)=>void;canChange:boolean;mode?:Appearance}) {
  return <>
    <div><h1 className="text-3xl font-black tracking-tight">Din utveckling</h1><p className="muted mt-1">Varje godkänd dag räknas.</p></div>
    <LevelCard reward={reward} mode={mode}/>
    {!isNewWorld(mode)&&<section className="panel space-y-3"><h2 className="text-xl font-bold">Välj fraktion</h2><p className="muted">Samma XP, olika unit-namn. Du kan byta när du vill.</p><div className="grid grid-cols-3 gap-2" role="group" aria-label="Välj fraktion">{(Object.keys(FACTIONS) as Faction[]).map(f=><button key={f} type="button" aria-pressed={reward.faction===f} disabled={!canChange} onClick={()=>onFactionChange(f)} className={`faction-option rounded-xl border p-3 text-center min-w-0 ${reward.faction===f?factionStyle[f].selected:'bg-app-surface border-app-border'}`}><div className={`mx-auto rounded-full w-9 h-9 grid place-items-center font-black ${factionStyle[f].tile} ${factionStyle[f].ink}`}>{FACTIONS[f].name[0]}</div><p className="text-sm font-bold mt-2 break-words">{FACTIONS[f].name}</p><p className="text-[11px] text-app-muted break-words">{FACTIONS[f].units[reward.level.level-1]}</p></button>)}</div>{!canChange&&<p className="muted">Fraktionsvalet är tillfälligt otillgängligt.</p>}</section>}
    <section className="panel space-y-3"><h2 className="text-xl font-bold">Dina XP</h2>{[
     ['Godkända dagar',reward.base,'100 XP per dag'],
     [reward.balance?'Tidigare träningsledarbonus':'Dagens träningsledare',reward.bonuses.leader,reward.balance?`Dagar före ${reward.legacyBefore} enligt tidigare XP-regler. Ingen ny bonus för längst pass.`:'25 XP efter dagens slut, max 60 min räknas. Minst två godkända deltagare, delad bonus vid lika.'],
     ['Streakbonus',reward.bonuses.streak,'50 XP per helt sjudagarsblock i en streak'],
     ['Variation',reward.bonuses.variation,'20 XP per aktivitetstyp med sammanlagt minst 30 min'],
     [reward.balance?'Tidigare intensitetsbonus':'Intensitet',reward.bonuses.intensity,reward.balance?`Dagar före ${reward.legacyBefore} enligt tidigare XP-regler. Intensitet ger inte längre någon direkt bonus.`:'5 XP per dag med minst 30 min på nivå 3–5; ingen extra bonus för högre intensitet'],
     ['Veckoutmaningar',reward.bonuses.weekly,'40 XP per klar veckoutmaning'],
     ['Lagbonus',reward.bonuses.group,'10 XP per avslutad dag då alla deltagare nått sitt dagsmål (minst två deltagare)'],
     ...(reward.balance?[['Träningsbalans',reward.bonuses.balance,'Upp till 200 XP per vecka för fyra balanserade mål'],[calmWorld(mode)?'Gemensamma veckomål':'Boss Battles',reward.bonuses.boss,calmWorld(mode)?'100 XP per uppnått gemensamt mål':'100 XP per besegrad boss till hela gruppen']]:[])
    ].map(([label,xp,desc])=><div key={label} className="border-t border-app-line pt-3 flex items-start gap-3"><div className="flex-1"><p className="font-bold">{label}</p><p className="muted text-xs">{desc}</p></div><b className="shrink-0 text-app-strong">+{format(Number(xp))} XP</b></div>)}</section>
    <section className="panel space-y-4">
      <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold">Achievements</h2><span className="text-sm font-bold text-app-strong tabular-nums">{reward.unlocked}/{reward.achievements.length}</span></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{reward.achievements.map(a=><Badge key={a.id} a={a}/>)}</div>
    </section>
    <section className="panel"><h2 className="text-xl font-bold mb-3">Nivåer</h2><div className="space-y-1">
      {reward.levels.map(l=><div key={l.level} className={`flex items-center gap-3 rounded-xl px-3 py-3 ${l.level===reward.level.level?'bg-app-tint':'border-b border-app-line'}`}>
        <span className="text-sm font-bold text-app-muted w-12">Nivå {l.level}</span><b className="min-w-0 flex-1 break-words">{l.title}</b><span className="text-sm tabular-nums">{format(l.xp)} XP</span>
      </div>)}
    </div></section>
  </>
}
