import {useEffect,useState,useCallback,useRef} from 'react'
import {Heart,RefreshCw,ShieldCheck,ChevronLeft,ChevronRight,Users} from 'lucide-react'
import {supabase} from './supabase'
import {addDays,dayLabel,intensityLabels,type Activity} from './domain'
import {activityEmoji,changeLike,demoFeed,type FeedItem,type FeedPage} from './feed'
const PAGE_SIZE=30
export default function Feed({entries,name,now,online}:{entries:Activity[];name:string;now:string;online:boolean}){
 const [page,setPage]=useState(0),[data,setData]=useState<FeedPage|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(!!supabase)
 const [demoSharing,setDemoSharing]=useState(false)
 const [demoLikes,setDemoLikes]=useState<Record<string,boolean>>({})
 const request=useRef(0)
 const load=useCallback(async()=>{
  if(!supabase)return
  const serial=++request.current
  setLoading(true);setError('');setData(null)
  try{
   const {data:d,error:e}=await supabase.rpc('get_group_feed',{p_page:page})
   if(e)throw e
   if(!d)throw new Error('Du är inte medlem i någon grupp.')
   if(serial===request.current)setData(d as FeedPage)
  }catch(e){if(serial===request.current)setError((e as Error).message||'Kunde inte ladda aktivitetsflödet.')}
  finally{if(serial===request.current)setLoading(false)}
 },[page])
 useEffect(()=>{void load();return()=>{request.current++}},[load])
 useEffect(()=>{
  if(!supabase)return
  const refresh=()=>{if(document.visibilityState==='visible'&&!busy)void load()}
  const id=setInterval(refresh,60000)
  document.addEventListener('visibilitychange',refresh)
  return()=>{clearInterval(id);document.removeEventListener('visibilitychange',refresh)}
 },[load,busy])
 const demoOthers:FeedItem[]=[
  {id:'sample-kim',activity_date:now,kind:'Styrketräning',minutes:45,name:'Kim',own:false,likes:2,liked:false},
  {id:'sample-alex',activity_date:now,kind:'Promenad',minutes:30,name:'Alex',own:false,likes:1,liked:false},
  {id:'sample-sam',activity_date:addDays(now,-1),kind:'Cykling',minutes:40,name:'Sam',own:false,likes:3,liked:false}
 ].map(i=>changeLike(i,!!demoLikes[i.id]))
 const demoItems=demoFeed(entries,name,demoSharing,demoOthers,now)
 const view=supabase?data:{sharing:demoSharing,has_more:demoItems.length>(page+1)*PAGE_SIZE,items:demoItems.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)}
 async function updateSharing(){
  if(!view||busy)return
  const next=!view.sharing
  if(next&&!confirm('Vill du dela dina tidigare och kommande pass i gruppen? Aktivitetstyp, datum, minuter och eventuell intensitet blir synliga. Anteckningar förblir privata.'))return
  if(!supabase){setDemoSharing(next);setPage(0);return}
  setBusy(true);setError('')
  try{const {error:e}=await supabase.rpc('set_feed_sharing',{p_shared:next});if(e)throw e;if(page===0)await load();else setPage(0)}
  catch(e){setError((e as Error).message||'Kunde inte ändra delning.')}
  finally{setBusy(false)}
 }
 async function like(item:FeedItem){
  if(item.own||busy)return
  if(!supabase){setDemoLikes(old=>({...old,[item.id]:!item.liked}));return}
  setBusy(true);setError('')
  // Only update local UI after successful server write, then reconcile with fresh count.
  try{
   const {error:e}=await supabase.rpc('set_activity_like',{p_activity_id:item.id,p_liked:!item.liked})
   if(e)throw e
   await load()
  }catch(e){setError((e as Error).message||'Kunde inte gilla passet.')}
  finally{setBusy(false)}
 }
 return <div className="space-y-5">
  <div className="flex items-center justify-between gap-2"><div><h1 className="text-3xl font-black tracking-tight">Aktivitetsfeed</h1><p className="muted mt-1">Heja på varandra!</p></div><button className="secondary !p-3" aria-label="Uppdatera aktivitetsfeed" disabled={busy||loading||!online} onClick={()=>void load()}><RefreshCw size={19}/></button></div>
  {error&&<div role="alert" className="rounded-xl bg-red-50 text-red-800 p-3 text-sm">{error}</div>}
  {view&&<section className="panel !p-4 flex items-start gap-3"><ShieldCheck className="shrink-0 text-app-strong mt-1" size={23}/><div className="flex-1"><h2 className="font-bold">Dela mina pass</h2><p className="muted">Visa typ, datum, minuter och eventuell intensitet för gruppen. Anteckningar delas aldrig.</p></div><button type="button" role="switch" aria-label="Dela mina pass" aria-checked={view.sharing} disabled={busy||(!!supabase&&!online)} onClick={updateSharing} className={`w-12 h-7 rounded-full shrink-0 relative transition-colors ${view.sharing?'bg-app-progress':'bg-app-track'}`}><span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${view.sharing?'translate-x-5':''}`}/></button></section>}
  {loading&&<p role="status" className="muted text-center p-4">Laddar aktivitetsfeed…</p>}
  {view&&<section className="panel !p-4 sm:!p-6"><h2 className="text-lg font-bold mb-3">Gruppens pass</h2>
  {!view.items.length?<div className="text-center py-10"><Users className="mx-auto text-app-faint mb-3" size={32}/><p className="font-bold">Inga delade pass än</p><p className="muted mt-1">Aktivera delning för att visa dina pass.</p></div>:view.items.map(item=><article className="flex items-center gap-3 border-t border-app-line py-4" key={item.id}>
    <div className="bg-app-tint w-11 h-11 rounded-xl grid place-items-center text-xl shrink-0" aria-hidden="true">{activityEmoji[item.kind]||'💪'}</div>
    <div className="min-w-0 flex-1"><p className="font-bold break-words">{item.name}{item.own?' (du)':''}</p><p className="text-sm break-words">{item.kind} · {item.minutes} min</p>{item.intensity!=null&&<p className="text-xs font-medium text-app-strong">Intensitet {item.intensity}/5 · {intensityLabels[item.intensity-1]}</p>}<p className="text-xs text-app-muted">{item.activity_date===now?'Idag':dayLabel(item.activity_date)}</p></div>
    {item.own?<span className="flex items-center gap-1 text-app-muted text-sm" aria-label={`${item.likes} gilla-markeringar`}><Heart size={20}/>{item.likes}</span>:<button aria-label={item.liked?'Ta bort gilla':'Gilla pass'} aria-pressed={item.liked} disabled={busy||(!!supabase&&!online)} className={`min-w-[60px] px-3 py-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-bold text-sm ${item.liked?'bg-rose-50 text-rose-700 border-rose-200':'border-app-border hover:bg-app-soft'}`} onClick={()=>void like(item)}><Heart size={20} fill={item.liked?'currentColor':'none'}/>{item.likes}</button>}
   </article>)}
  {(page>0||view.has_more)&&<div className="flex items-center justify-between border-t border-app-line pt-4"><button className="secondary !p-2" aria-label="Föregående sida" disabled={busy||page===0} onClick={()=>setPage(p=>p-1)}><ChevronLeft/></button><p className="muted">Sida {page+1}</p><button className="secondary !p-2" aria-label="Nästa sida" disabled={busy||!view.has_more} onClick={()=>setPage(p=>p+1)}><ChevronRight/></button></div>}
  </section>}
 </div>
}
