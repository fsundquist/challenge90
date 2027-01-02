import {ArrowLeft,Check,LayoutGrid,Monitor,Orbit,Leaf,Map,Mountain} from 'lucide-react'
import {APPEARANCES,worldModes,classicModes,isNewWorld,type Appearance} from './appearance'
import {FACTIONS,type Faction} from './factions'
const icons={modern:LayoutGrid,retro:Monitor,rts:Orbit,garden:Leaf,fantasy:Map,nordic:Mountain}
export function AppearancePage({value,faction,ready,saving,failed,error,onChange,onRetry,onBack,onFaction}:{value:Appearance;faction:Faction;ready:boolean;saving:boolean;failed:boolean;error:string;onChange:(value:Appearance)=>void;onRetry:()=>void;onBack:()=>void;onFaction:()=>void}){
 return <div className="space-y-5">
  <button type="button" className="secondary inline-flex items-center gap-2" onClick={onBack}><ArrowLeft size={16}/> Tillbaka</button>
  <div><h1 className="text-3xl font-black tracking-tight">Utseende</h1><p className="muted mt-1">Välj din spelvärld. Alla delar samma träningsmål, gruppresultat och XP.</p></div>
  {error&&<p role="alert" className="bg-red-50 text-red-800 rounded-xl p-3 text-sm">{error}</p>}
  {failed&&<button className="secondary w-full" onClick={onRetry}>Försök läsa igen</button>}
  {!ready&&!failed&&<p role="status" className="muted">{saving?'Sparar designval…':'Läser designval…'}</p>}
  <section className="space-y-3" aria-label="Välj gränssnitt">
   {[...worldModes,...classicModes].map(mode=>{const Icon=icons[mode];return <button key={mode} type="button" className="appearance-option panel w-full text-left flex items-center gap-3" aria-pressed={mode===value} disabled={!ready} onClick={()=>onChange(mode)}>
    <div className="appearance-preview shrink-0" data-preview={mode} data-preview-faction={faction} aria-hidden="true"><div className="preview-top"><Icon size={16}/><span>90</span></div><div className="preview-main"><span/><span/><span/></div><div className="preview-bottom"/></div>
    <div className="flex-1 min-w-0"><p className="font-bold text-lg">{APPEARANCES[mode].name}</p><p className="muted">{APPEARANCES[mode].description}</p></div>
    {mode===value&&<Check size={20} className="text-app-strong shrink-0" aria-label="Valt"/>}
   </button>})}
  </section>
  {!isNewWorld(value)&&<section className="panel space-y-3"><h2 className="font-bold">Din fraktion: {FACTIONS[faction].name}</h2><p className="muted">I RTS får varje fraktion en egen kontrollcentral. Fraktionen ändras i Märken.</p><button className="secondary w-full" onClick={onFaction}>Byt fraktion</button></section>}
 </div>
}
