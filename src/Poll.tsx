import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,Check,ChevronRight,RefreshCw,Vote} from 'lucide-react'
import {supabase} from './supabase'
import {demoPoll,MAX_CHOICES,normalizeChoices,pollOptions,toggleChoice,voteResults,type PollSnapshot} from './poll'

const DEMO_KEY='challenge90-demo-feature-poll'
export function PollLink({onOpen}:{onOpen:()=>void}){
 return <button type="button" className="panel !p-4 w-full flex items-center gap-3 text-left" onClick={onOpen}>
  <span className="bg-app-tint text-app-strong rounded-xl w-12 h-12 grid place-items-center shrink-0"><Vote size={26}/></span>
  <span className="flex-1 min-w-0"><span className="block font-bold">Rösta om nästa funktion</span><span className="muted block">Välj dina tre favoriter</span></span><ChevronRight size={20} className="shrink-0 text-app-muted"/>
 </button>
}
export default function Poll({online,onBack}:{online:boolean;onBack:()=>void}){
 const [snapshot,setSnapshot]=useState<PollSnapshot|null>(null),[draft,setDraft]=useState<number[]>([])
 const [busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const generation=useRef(0), locked=useRef(false)
 useLayoutEffect(()=>{window.scrollTo(0,0)},[])
 useLayoutEffect(()=>{if(notice==='Din röst är sparad!'||notice==='Din röst är borttagen.')window.scrollTo(0,0)},[notice])
 const dirty=JSON.stringify(draft)!==JSON.stringify(snapshot?.own??[])
 const canWrite=!busy&&(!supabase||online)
 function readDemo(){try{return demoPoll(normalizeChoices(JSON.parse(localStorage.getItem(DEMO_KEY)||'[]'))??[])}catch{return demoPoll([])}}
 async function load(){
  if(locked.current)return
  locked.current=true;const serial=++generation.current
  setBusy(true);setError('');setNotice('')
  try{
   let next:PollSnapshot
   if(supabase){const {data,error:e}=await supabase.rpc('get_feature_poll');if(e||!data)throw e??new Error();next=data as PollSnapshot}
   else next=readDemo()
   if(serial===generation.current){setSnapshot(next);setDraft(next.own)}
  }catch{if(serial===generation.current)setError('Kunde inte läsa omröstningen. Försök igen när du är ansluten.')}
  finally{if(serial===generation.current){locked.current=false;setBusy(false)}}
 }
 useEffect(()=>{void load();return()=>{generation.current++;locked.current=false}},[])
 async function save(choices:number[]){
  const normalized=normalizeChoices(choices)
  if(locked.current||!snapshot||!canWrite||!normalized)return
  locked.current=true;const serial=++generation.current
  setBusy(true);setError('');setNotice('')
  try{
   let next:PollSnapshot
   if(supabase){const {data,error:e}=await supabase.rpc('set_feature_poll',{p_choices:normalized});if(e||!data)throw e??new Error();next=data as PollSnapshot}
   else{localStorage.setItem(DEMO_KEY,JSON.stringify(normalized));next=demoPoll(normalized)}
   if(serial===generation.current){setSnapshot(next);setDraft(next.own);setNotice(normalized.length?'Din röst är sparad!':'Din röst är borttagen.')}
  }catch{if(serial===generation.current)setError('Kunde inte bekräfta att din röst sparades. Uppdatera eller försök igen.')}
  finally{if(serial===generation.current){locked.current=false;setBusy(false)}}
 }
 const results=snapshot?.counts?voteResults(snapshot.counts,snapshot.voters):null
 return <div className="space-y-5">
  <button className="secondary !py-2" onClick={onBack}><ArrowLeft size={17}/> Översikt</button>
  <div><h1 className="text-3xl font-black tracking-tight">Omröstning</h1><p className="muted mt-1">Vad ska vi bygga härnäst?</p></div>
  {!supabase&&<p className="muted">Demoläge – övriga röster är exempel.</p>}
  {error&&<p role="alert" className="rounded-xl bg-red-50 text-red-800 p-3 text-sm">{error}</p>}
  {notice&&<p role="status" className="rounded-xl bg-app-tint p-3 text-sm">{notice}</p>}
  {busy&&!snapshot&&<p role="status" className="muted">Laddar omröstningen…</p>}
  {!snapshot&&!busy&&<button className="secondary w-full" disabled={!!supabase&&!online} onClick={()=>void load()}>Försök igen</button>}
  {snapshot&&<>
   <section className="panel space-y-3">
    <div className="flex items-center justify-between gap-3"><h2 className="font-bold text-lg">Gruppens omröstning</h2><button className="secondary !p-2" aria-label="Uppdatera omröstningen" disabled={!canWrite} onClick={()=>{if(!dirty||confirm('Kasta dina osparade val och uppdatera?'))void load()}}><RefreshCw size={18}/></button></div>
    <p className="font-semibold">{snapshot.voters} av {snapshot.members} deltagare har röstat</p>
    <div className="rounded-full bg-app-track h-2 overflow-hidden"><div className="bg-app-progress h-full rounded-full" style={{width:Math.min(100,snapshot.voters/Math.max(1,snapshot.members)*100)+'%'}}/></div>
    <p className="muted">{snapshot.own.length?'Du har röstat. Du kan ändra eller ta bort dina val.':'Rösta för att se gruppens resultat.'} Individuella röster visas inte.</p>
   </section>
   {results&&<section className="panel space-y-4" aria-label="Omröstningsresultat"><h2 className="text-xl font-black">Resultat</h2><p className="muted">Andel av de som röstat. Varje person kan välja flera alternativ, så summan kan överstiga 100 %.</p>
    {results.map((r,i)=><div key={r.id} className="space-y-1">
     <div className="flex items-start gap-2"><span className="font-bold text-app-muted text-xs mt-1 w-5 shrink-0">{results.findIndex(v=>v.votes===r.votes)+1}.</span><span aria-hidden="true">{r.icon}</span><span className="flex-1 min-w-0 text-sm font-bold">{r.title}{snapshot.own.includes(r.id)&&<Check className="inline ml-1 text-app-strong" size={14} aria-label="Ditt val"/>}</span><span className="shrink-0 text-sm font-semibold tabular-nums">{r.votes} · {r.percent}%</span></div>
     <div role="progressbar" aria-label={r.title+' – röstandel'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.percent} className="ml-7 bg-app-track h-2 rounded-full overflow-hidden"><div className={`h-full rounded-full ${i===0&&r.votes>0?'bg-app-strong':'bg-app-progress'}`} style={{width:r.percent+'%'}}/></div>
    </div>)}
   </section>}
   <section className="panel space-y-3">
    <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">{snapshot.own.length?'Ändra dina favoriter':'Välj dina favoriter'}</h2><span aria-live="polite" className="font-black text-app-strong shrink-0">{draft.length} / {MAX_CHOICES}</span></div>
    <p className="muted">Välj 1–3 alternativ och spara din röst. Alla val väger lika.</p>
    <fieldset className="space-y-2" disabled={!canWrite}>
     <legend className="sr-only">Förslag</legend>
     {pollOptions.map(o=>{const selected=draft.includes(o.id);return <label key={o.id} className={`flex items-start gap-3 border rounded-xl p-3 ${selected?'border-app-accent-edge bg-app-tint':'border-app-border'} ${!selected&&draft.length>=MAX_CHOICES?'opacity-60':''}`}>
      <input type="checkbox" className="mt-1 shrink-0 w-5 h-5 accent-current" aria-label={o.title} checked={selected} disabled={!selected&&draft.length>=MAX_CHOICES} onChange={()=>setDraft(old=>toggleChoice(old,o.id))}/>
      <span className="text-xl shrink-0" aria-hidden="true">{o.icon}</span><span className="flex-1 min-w-0"><span className="font-bold text-sm block">{o.title}</span><span className="muted block mt-0.5">{o.description}</span></span>
     </label>})}
    </fieldset>
    <button className="primary w-full" disabled={!canWrite||!dirty||draft.length===0} onClick={()=>void save(draft)}>{busy?'Sparar…':snapshot.own.length?'Spara ändringar':'Skicka min röst'}<Check size={18}/></button>
    {!!snapshot.own.length&&<button className="secondary w-full" disabled={!canWrite} onClick={()=>{if(confirm('Vill du ta bort hela din röst?'))void save([])}}>Ta bort min röst</button>}
   </section>
  </>}
 </div>
}
