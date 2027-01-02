import {Check,ChevronRight,Leaf,Map,Mountain} from 'lucide-react'
import {type Appearance,worldMilestones,worldLevelTitle,isNewWorld,calmWorld} from './appearance'
import type {Rewards} from './rewards'

const gardenStages=[['🌱','Fröet'],['🌿','Grönska'],['🌷','Blomning'],['🌳','Lunden'],['🌻','Sommaräng'],['🏡','Trädgården']]
const fantasyStages=[['🧭','Starten'],['🌲','Skogsstigen'],['🌉','Stenbron'],['⛰️','Bergspasset'],['🔮','Kristalldalen'],['🏰','Borgen']]
const quietBadges:Record<string,[string,string]>={streak7:['🔥','En hel vecka'],streak14:['⭐','Två veckor'],legend:['🏆','90 dagar'],variety:['🌈','Variation'],balanced4:['🌿','Balans i vardagen'],strength20:['💪','Styrka för livet'],cardio8:['❤️','Konditionsvana'],easy8:['🧘','Återhämtning'],balanced10:['🏅','Hållbar vana'],boss1:['🤝','Första gemensamma målet'],boss13:['🌟','Alla gemensamma mål']}
export function presentRewards(reward:Rewards,mode:Appearance):Rewards{
 if(!isNewWorld(mode))return reward
 const level=(l:Rewards['level'])=>({...l,title:worldLevelTitle(mode,l.level,l.title)})
 return {...reward,level:level(reward.level),next:reward.next?level(reward.next):null,levels:reward.levels.map(level),
 achievements:calmWorld(mode)?reward.achievements.map(a=>quietBadges[a.id]?{...a,icon:quietBadges[a.id][0],name:quietBadges[a.id][1],description:a.id==='boss1'?'Gruppens första uppnådda veckomål':a.id==='boss13'?'Alla gemensamma veckomål uppnådda':a.description}:a):reward.achievements}
}
export function WorldProgress({mode,done,duration,onChange}:{mode:Appearance;done:number;duration:number;onChange:()=>void}){
 if(mode!=='garden'&&mode!=='fantasy')return null
 const garden=mode==='garden',stages=garden?gardenStages:fantasyStages,milestones=worldMilestones(done,duration)
 const Icon=garden?Leaf:Map
 return <section className="panel world-progress space-y-4" aria-label="Din spelvärld">
  <div className="flex items-start gap-3"><Icon className="text-app-strong shrink-0" size={25}/><div className="flex-1"><h2 className="font-bold text-xl">{garden?'Din trädgård':'Din upptäcktsresa'}</h2><p className="muted">{garden?'Låt trädgården växa i din takt.':'Upptäck nya platser en dag i taget.'}</p></div><button className="secondary !p-2" aria-label="Byt spelvärld" onClick={onChange}><ChevronRight size={19}/></button></div>
  <div className={'world-path '+(garden?'world-garden':'world-fantasy')}>
   {milestones.map(({target,unlocked},i)=><div className={'world-stage '+(unlocked?'world-stage-earned':'world-stage-pending')} key={i}>
    <span className="world-stage-icon" aria-hidden="true">{stages[i][0]}</span><span className="text-xs font-bold">{stages[i][1]}</span><span className="text-xs">{unlocked?<Check aria-label="Upplåst" size={14}/>:target+' dagar'}</span>
   </div>)}
  </div>
  <p className="text-sm font-semibold"><Mountain size={16} className="inline mr-1"/>{done} / {duration} godkända dagar · {milestones.filter(m=>m.unlocked).length}/6 etapper</p>
  <p className="muted">Varje godkänd dag räknas lika. Du behöver inte träna längre eller hårdare.</p>
 </section>
}
