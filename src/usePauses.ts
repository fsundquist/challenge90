import {useCallback,useEffect,useRef,useState} from 'react'
import {supabase} from './supabase'
import {normalizePauseDays,parsePausePayload,updatePauseDays,validPauseRange,type PausePayload} from './personal'
import type {Challenge} from './domain'

const DEMO_KEY='challenge90-demo-pauses-v116'
export function usePauses(challenge:Challenge|null,me:string|null){
 const key=challenge&&me?me+':'+challenge.id+':'+challenge.start_date:''
 const live=useRef(key);live.current=key
 const serial=useRef(0),writing=useRef(false)
 const [state,setState]=useState<{key:string;payload:PausePayload|null;error:string;busy:boolean}>({key:'',payload:null,error:'',busy:false})
 const [demo,setDemo]=useState<{key:string;days:string[]}>(()=>{try{return JSON.parse(localStorage.getItem(DEMO_KEY)||'null')||{key:'',days:[]}}catch{return {key:'',days:[]}}})
 const challengeId=challenge?.id,start=challenge?.start_date,duration=challenge?.duration
 // Only stable scalar identity dependencies, not reconstructed demo challenge objects.
 const read=useCallback(async()=>{
  if(!supabase||!challengeId||!me||!start||!duration||writing.current)return
  const n=++serial.current,c={id:challengeId,start_date:start,duration,name:'',goal:30}
  try{
   const {data,error}=await supabase.rpc('get_my_pause_days')
   const payload=error?null:parsePausePayload(data,c,me)
   if(!payload)throw new Error('Kunde inte läsa dina pausdagar.')
   if(n===serial.current&&live.current===key)setState({key,payload,error:'',busy:false})
  }catch{if(n===serial.current&&live.current===key)setState({key,payload:null,error:'Pausdagar kunde inte läsas. Försök igen när du är ansluten.',busy:false})}
 },[key,challengeId,me,start,duration])
 useEffect(()=>{
  serial.current++;writing.current=false;setState({key,payload:null,error:'',busy:false})
  if(!supabase||!key)return
  void read()
  const reload=()=>{if(document.visibilityState==='visible')void read()}
  window.addEventListener('online',reload);document.addEventListener('visibilitychange',reload)
  const timer=setInterval(reload,60000)
  return()=>{serial.current++;writing.current=false;clearInterval(timer);window.removeEventListener('online',reload);document.removeEventListener('visibilitychange',reload)}
 },[key,read])
 const localDays=challenge&&demo.key===key?normalizePauseDays(challenge,demo.days)||[]:[]
 const payload=state.key===key?state.payload:null
 const error=state.key===key?state.error:'',busy=state.key===key&&state.busy
 const ready=!!challenge&&(!supabase||!!payload)
 const days=supabase?payload?.days??[]:localDays
 async function change(from:string,to:string,paused:boolean){
  if(!challenge||!me||!ready||!validPauseRange(challenge,from,to)||writing.current)return false
  if(!supabase){
   const next={key,days:updatePauseDays(challenge,localDays,from,to,paused)}
   setDemo(next);try{localStorage.setItem(DEMO_KEY,JSON.stringify(next))}catch{};return true
  }
  if(!navigator.onLine)return false
  writing.current=true;const n=++serial.current
  setState({key,payload,error:'',busy:true})
  try{
   const {data,error}=await supabase.rpc('set_my_pause_range',{p_start:from,p_end:to,p_paused:paused})
   const result=error?null:parsePausePayload(data,challenge,me)
   if(!result)throw new Error('Pausen kunde inte bekräftas.')
   if(n!==serial.current||live.current!==key)return false
   setState({key,payload:result,error:'',busy:false});return true
  }catch{
   if(n===serial.current&&live.current===key)setState({key,payload:null,error:'Pausen kunde inte bekräftas. Läs in dina pausdagar igen.',busy:false})
   return false
  }finally{if(n===serial.current&&live.current===key)writing.current=false}
 }
 return {days,ready,error,busy,change,retry:read}
}
