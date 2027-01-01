import {useEffect,useRef,useState} from 'react'
import {Pause,Play} from 'lucide-react'

const sources=import.meta.glob('./assets/boss-motion/*.mp4',{eager:true,query:'?url',import:'default'}) as Record<string,string>
const preference='challenge90-boss-motion'
function enabledByDefault(){try{return localStorage.getItem(preference)!=='off'}catch{return true}}

export function BossMotion({number,weak,defeated}:{number:number;weak:boolean;defeated:boolean}){
 const host=useRef<HTMLDivElement>(null)
 const video=useRef<HTMLVideoElement>(null)
 const [enabled,setEnabled]=useState(enabledByDefault)
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [visible,setVisible]=useState(false)
 const [foreground,setForeground]=useState(()=>!document.hidden)
 const [playing,setPlaying]=useState(false)
 const [blocked,setBlocked]=useState(false)
 const [failed,setFailed]=useState(false)
 const src=sources['./assets/boss-motion/boss-'+String(number).padStart(2,'0')+'.mp4']
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)')
  const motion=()=>setReduced(media.matches)
  const visibility=()=>setForeground(!document.hidden)
  media.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility)
  let observer:IntersectionObserver|undefined
  if('IntersectionObserver' in window&&host.current){
   observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:0.1})
   observer.observe(host.current)
  }else setVisible(true)
  return()=>{observer?.disconnect();media.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)}
 },[])
 const active=!!src&&enabled&&!reduced&&!defeated&&visible&&foreground&&!failed
 useEffect(()=>{
  setPlaying(false)
  if(!active)return
  const el=video.current
  if(el){el.muted=true;el.play().catch(()=>{if(video.current===el)setBlocked(true)})}
 },[active,src])
 useEffect(()=>{if(video.current)video.current.playbackRate=weak ? .75 : 1},[weak,active])
 function toggle(){
  if(blocked&&video.current){
   setBlocked(false)
   video.current.play().catch(()=>setBlocked(true))
   return
  }
  const next=!enabled
  setEnabled(next);setBlocked(false)
  try{localStorage.setItem(preference,next?'on':'off')}catch{}
 }
 const paused=!enabled||blocked
 return <div ref={host} className="boss-motion-layer">
  {active&&<video ref={video} className={'boss-motion-video'+(playing?' is-playing':'')} src={src} muted loop playsInline autoPlay preload="none" aria-hidden="true" tabIndex={-1}
   onPlaying={()=>{setPlaying(true);setBlocked(false)}} onPause={()=>setPlaying(false)} onError={()=>{setFailed(true);setPlaying(false)}}/>}
  {!!src&&!defeated&&!reduced&&!failed&&<button type="button" className="boss-motion-control" aria-label={paused?'Spela bossanimation':'Pausa bossanimation'} title={paused?'Spela bossanimation':'Pausa bossanimation'} onClick={toggle}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}
 </div>
}
