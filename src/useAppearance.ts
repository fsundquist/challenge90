import {useEffect,useState} from 'react'
import {supabase} from './supabase'
import {appearanceOf,isAppearance,type Appearance} from './appearance'

type State={identity:string;value:Appearance;phase:'loading'|'ready'|'saving'|'failed';error:string}
const DEMO_KEY='challenge90-demo-appearance'
const readDemo=()=>{try{return appearanceOf(localStorage.getItem(DEMO_KEY))}catch{return 'modern' as const}}
const initial=(identity:string):State=>({identity,value:supabase?'modern':readDemo(),phase:supabase?'loading':'ready',error:''})

// Preferences are private to the authenticated member. Re-read on membership
// change or reload; no group broadcast and no activity or XP mutation.
export function useAppearance(identity:string|null){
 const [state,setState]=useState<State>(()=>initial(identity||''))
 const [retry,setRetry]=useState(0)
 const current=state.identity===identity?state:initial(identity||'')
 useEffect(()=>{
  if(!identity)return
  let cancelled=false
  setState(initial(identity))
  if(!supabase)return
  void (async()=>{
   try{
    const {data,error}=await supabase.rpc('get_ui_theme')
    if(error||!isAppearance(data))throw error||new Error('Ogiltigt svar')
    if(!cancelled)setState({identity,value:data,phase:'ready',error:''})
   }catch{
    if(!cancelled)setState({identity,value:'modern',phase:'failed',error:'Kunde inte läsa ditt designval. Försök igen.'})
   }
  })()
  return()=>{cancelled=true}
 },[identity,retry])
 async function change(value:Appearance){
  if(!identity||current.phase!=='ready'||value===current.value)return
  if(!supabase){setState({identity,value,phase:'ready',error:''});try{localStorage.setItem(DEMO_KEY,value)}catch{};return}
  setState(s=>s.identity===identity?{...s,phase:'saving',error:''}:s)
  try{
   const {error}=await supabase.rpc('set_ui_theme',{p_theme:value})
   if(error)throw error
   setState(s=>s.identity===identity?{identity,value,phase:'ready',error:''}:s)
  }catch{
   setState(s=>s.identity===identity?{...s,phase:'ready',error:'Kunde inte spara designvalet. Försök igen.'}:s)
  }
 }
 return {value:current.value,ready:current.phase==='ready',saving:current.phase==='saving',failed:current.phase==='failed',error:current.error,change,retry:()=>setRetry(n=>n+1)}
}
