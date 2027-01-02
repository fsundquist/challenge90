import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {Pause,Play} from 'lucide-react'
import bossAtlas from './assets/boss-atlas.webp'
import {WIDTH,HEIGHT,drawPortrait,portraitCell} from './bossPortrait'

const preference='challenge90-boss-motion'
function enabledByDefault(){try{return localStorage.getItem(preference)!=='off'}catch{return true}}
const reducedQuery='(prefers-reduced-motion: reduce)'
let reducedOverride=false

export function BossMotion({number,weak,defeated}:{number:number;weak:boolean;defeated:boolean}){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const [enabled,setEnabled]=useState(enabledByDefault)
 const [reduced,setReduced]=useState(()=>window.matchMedia(reducedQuery).matches)
 const [override,setOverride]=useState(()=>reducedOverride)
 const [visible,setVisible]=useState(false)
 const [foreground,setForeground]=useState(()=>!document.hidden)
 const [ready,setReady]=useState(false)
 const [failed,setFailed]=useState(false)
 const {index,profile}=portraitCell(number)
 useEffect(()=>{
  const media=window.matchMedia(reducedQuery)
  const motion=()=>{setReduced(media.matches);reducedOverride=false;setOverride(false)}
  const visibility=()=>setForeground(!document.hidden)
  if(media.addEventListener)media.addEventListener('change',motion);else media.addListener(motion)
  document.addEventListener('visibilitychange',visibility)
  let observer:IntersectionObserver|undefined
  if('IntersectionObserver' in window&&host.current){
   observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:0})
   observer.observe(host.current)
  }else setVisible(true)
  return()=>{observer?.disconnect();if(media.removeEventListener)media.removeEventListener('change',motion);else media.removeListener(motion);document.removeEventListener('visibilitychange',visibility)}
 },[])
 const permitted=enabled&&(!reduced||override)
 const active=permitted&&visible&&foreground
 useEffect(()=>{
  setReady(false)
  if(!active||failed)return
  const el=canvas.current
  if(!el)return
  let ctx:CanvasRenderingContext2D|null
  try{ctx=el.getContext('2d',{alpha:false})}catch{setFailed(true);return}
  if(!ctx){setFailed(true);return}
  const context=ctx
  const art=new Image()
  let cancelled=false,frame=0,last=-Infinity,start=0
  // Decode the same locally cached atlas as the static portrait. Only run
  // while visible and in the foreground; repaint at most 25 times/second.
  const tick=(ts:number)=>{
   if(cancelled)return
   if(!start)start=ts
   if(ts-last>=40){
    try{drawPortrait(context,art,number,(ts-start)/1000,weak,defeated)}
    catch{setFailed(true);setReady(false);return}
    if(last===-Infinity)setReady(true)
    last=ts
   }
   frame=requestAnimationFrame(tick)
  }
  art.onload=()=>{if(!cancelled)frame=requestAnimationFrame(tick)}
  art.onerror=()=>{if(!cancelled)setFailed(true)}
  art.src=bossAtlas
  return()=>{cancelled=true;cancelAnimationFrame(frame);art.onload=null;art.onerror=null}
 },[active,failed,number,weak,defeated])
 function toggle(){
  const next=!permitted
  setEnabled(next)
  if(reduced){reducedOverride=next;setOverride(next)}
  try{localStorage.setItem(preference,next?'on':'off')}catch{}
 }
 const live=active&&ready&&!failed
 const label=permitted?'Pausa bossanimation':'Spela bossanimation'
 // CSS is an independent fallback while the canvas loads or is unavailable.
 // No HTMLMediaElement, playback permission or codec is required.
 return <div ref={host} className="boss-motion-layer" data-motion={!permitted?'paused':!active?'waiting':live?'live':'fallback'}>
  {active&&<div className={'boss-motion-fallback'+(live?' is-hidden':'')} aria-hidden="true" style={{backgroundImage:`url(${bossAtlas})`,backgroundPosition:`${(index%4)/3*100}% ${Math.floor(index/4)/3*100}%`,'--boss-glow':profile.color} as CSSProperties}/>}
  {active&&!failed&&<canvas ref={canvas} width={WIDTH} height={HEIGHT} className={'boss-motion-canvas'+(live?' is-playing':'')} aria-hidden="true"/>}
  <button type="button" className="boss-motion-control" aria-label={label} title={label} onClick={toggle}>{permitted?<Pause size={16}/>:<Play size={16}/>}</button>
 </div>
}
