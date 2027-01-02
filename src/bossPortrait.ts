// Local, deterministic 2.5D animation. Uses only the original atlas; no video,
// media autoplay, WebGL, remote requests, random flashes or health data.
export const WIDTH=384,HEIGHT=256
type Effect='energy'|'snow'|'metal'|'wave'|'ember'|'orbit'
type Profile={color:string;focus:number;style:Effect;period:number}
export const PORTRAITS:readonly Profile[]=[
 {color:'#b887ff',focus:.35,style:'energy',period:5},
 {color:'#c6ecff',focus:.32,style:'snow',period:6},
 {color:'#ffad72',focus:.37,style:'metal',period:5.8},
 {color:'#83ceff',focus:.36,style:'wave',period:4.7},
 {color:'#ffbc65',focus:.42,style:'ember',period:5},
 {color:'#85ffda',focus:.35,style:'energy',period:5.5},
 {color:'#f38b9e',focus:.40,style:'energy',period:5.7},
 {color:'#8cf4ff',focus:.36,style:'wave',period:4.6},
 {color:'#c58cff',focus:.41,style:'wave',period:4.8},
 {color:'#ffdc8a',focus:.38,style:'orbit',period:6},
 {color:'#b8a5ff',focus:.35,style:'orbit',period:5.6},
 {color:'#ffc06a',focus:.37,style:'ember',period:5.2},
 {color:'#e4c1ff',focus:.36,style:'orbit',period:6.4}
]
const TAU=Math.PI*2
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const fract=(v:number)=>v-Math.floor(v)
const seeded=(n:number)=>fract(Math.sin(n*127.1+311.7)*43758.5453)
export function portraitCell(number:number){
 const i=clamp(Math.trunc(number)-1,0,PORTRAITS.length-1)
 return {index:i,x:(i%4)*WIDTH,y:Math.floor(i/4)*HEIGHT,profile:PORTRAITS[i]}
}
// Source coordinates for each scan strip. Top/torso sway independently of
// the lower silhouette, with a slow breath and a smooth serpentine variation.
export function portraitStrip(y:number,seconds:number,number:number,strength=1){
 const {profile:p}=portraitCell(number)
 const phase=seconds/p.period*TAU
 const v=y/HEIGHT
 const upper=Math.exp(-(((v-p.focus)*2.7)**2))
 const breath=Math.sin(phase+.4)
 const sway=Math.sin(phase+.8)*upper
 const wave=p.style==='wave'?Math.sin(phase+v*9)*upper*.017:0
 const zoom=1.09+(breath*.017)*strength
 const width=WIDTH/zoom
 const center=WIDTH/2+WIDTH*strength*(.026*sway+.009*Math.sin(phase*2+v*4)*upper+wave)
 const sampleY=HEIGHT/2+(y-HEIGHT/2)/zoom+HEIGHT*strength*(.025*breath*upper+.008*Math.sin(phase*2+.3)*upper)
 return {x:clamp(center-width/2,0,WIDTH-width),y:clamp(sampleY,0,HEIGHT),width}
}
export function drawPortrait(ctx:CanvasRenderingContext2D,image:HTMLImageElement,number:number,seconds:number,weak:boolean,defeated:boolean){
 const {x,y,index,profile:p}=portraitCell(number)
 const strength=defeated?.30:weak?.67:1
 const time=seconds*(defeated?.48:weak?.76:1)
 ctx.globalAlpha=1
 ctx.globalCompositeOperation='source-over'
 // Four-pixel strips map smoothly onto changing source coordinates. Crop
 // strictly to this tile, so no frame can sample adjacent boss portraits.
 for(let row=0;row<HEIGHT;row+=4){
  const nextRow=Math.min(HEIGHT,row+4)
  const a=portraitStrip(row,time,number,strength),b=portraitStrip(nextRow,time,number,strength)
  const sy=clamp(a.y,0,HEIGHT-.1)
  const sh=clamp(b.y-sy,.1,HEIGHT-sy)
  ctx.drawImage(image,x+a.x,y+sy,a.width,sh,0,row,WIDTH,nextRow-row)
 }
 // Moving atmospheric illumination, kept gradual and local.
 const phase=time/p.period*TAU
 const glowX=WIDTH*(.53+.10*Math.sin(phase))
 const glowY=HEIGHT*(p.focus+.06*Math.cos(phase))
 const light=ctx.createRadialGradient(glowX,glowY,8,glowX,glowY,150)
 light.addColorStop(0,p.color);light.addColorStop(1,p.color+'00')
 ctx.globalCompositeOperation='screen'
 ctx.globalAlpha=(.06+.075*(.5+.5*Math.sin(phase)))*strength
 ctx.fillStyle=light;ctx.fillRect(0,0,WIDTH,HEIGHT)
 // Distinct slow snow, rising embers, sparks or orbiting motes.
 const count=p.style==='snow'?34:24
 ctx.fillStyle=p.color;ctx.strokeStyle=p.color
 for(let i=0;i<count;i++){
  const seed=i+index*61
  const speed=.7+seeded(seed+21)*.6
  const life=fract(time/(p.style==='snow'?6:4.5)*speed+seeded(seed+9))
  const fade=Math.sin(Math.PI*life)**2
  const direction=p.style==='snow'?1:-1
  let px=WIDTH*fract(seeded(seed+3)+.09*Math.sin(phase+seed)+.12*life)
  let py=HEIGHT*fract(seeded(seed+6)+direction*life*.55)
  if(p.style==='orbit'){
   const theta=phase+seeded(seed+13)*TAU
   const radius=30+seeded(seed+17)*125
   px=WIDTH*.53+Math.cos(theta)*radius;py=HEIGHT*(p.focus+.12)+Math.sin(theta)*radius*.58
  }
  const radius=(p.style==='snow'?1.3:1.0)+seeded(seed+30)*1.6
  ctx.globalAlpha=fade*(.30+seeded(seed+24)*.46)*strength
  ctx.beginPath();ctx.arc(px,py,radius,0,TAU);ctx.fill()
  if(p.style==='ember'||p.style==='metal'){
   ctx.globalAlpha*=.55;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-3,py+7);ctx.lineWidth=1;ctx.stroke()
  }
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}
