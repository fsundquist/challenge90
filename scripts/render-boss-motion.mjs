// Offline authoring tool: render the existing original artwork as a 6 s,
// 20 fps seamless 2.5D moving portrait. Requires Playwright + Chromium and
// ffmpeg on the authoring machine. Runtime uses only the resulting MP4s.
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
import {readFile,mkdir} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const out=root+'src/assets/boss-motion/'
await mkdir(out,{recursive:true})
const atlas='data:image/webp;base64,'+(await readFile(root+'src/assets/boss-atlas.webp')).toString('base64')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:384,height:256}})
await page.setContent('<canvas id="art" width="384" height="256"></canvas>')
await page.evaluate(async url=>{
 const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl',{preserveDrawingBuffer:true,alpha:false,antialias:false})
 if(!gl)throw new Error('WebGL unavailable')
 const vert='attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'
 const frag=`
 precision highp float;
 uniform sampler2D uArt;
 uniform float uTime;
 uniform float uBoss;
 uniform vec2 uCell;
 uniform vec3 uColor;
 uniform vec2 uFocus;
 uniform float uStyle;
 const float TAU=6.28318530718;
 float hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
 float pulse(float p){return .5+.5*sin(p);}
 void main(){
   vec2 uv=vec2(gl_FragCoord.x/384.0,1.0-gl_FragCoord.y/256.0);
   float phase=uTime*TAU;
   vec2 q=(uv-.5)/(1.022+.009*pulse(phase))+.5;
   // Local, continuous displacement: torso rises/falls; upper-body/head
   // drifts independently while the corners remain relatively stationary.
   vec2 r=uv-uFocus;
   float body=exp(-dot(r*vec2(2.0,1.45),r*vec2(2.0,1.45))*2.5);
   float head=exp(-dot(r*vec2(3.2,3.8),r*vec2(3.2,3.8))*3.0);
   float upper=1.0-smoothstep(.16,.88,uv.y);
   q.x+=body*(.009*sin(phase+.8)+.004*sin(phase*2.0+uv.y*5.0));
   q.y+=body*.011*sin(phase+.35)+head*.004*sin(phase*2.0+.2);
   q.x+=head*(uv.y-uFocus.y)*.055*sin(phase+.5);
   // Serpentine bosses undulate; heavy machines move more slowly.
   if(uStyle==3.0)q.x+=body*upper*.012*sin(uv.y*8.0+phase);
   if(uStyle==4.0)q.y+=body*.007*sin(uv.x*10.0+phase);
   if(uStyle==5.0)q.x+=head*.006*sin(phase);
   q=clamp(q,vec2(.002,.003),vec2(.998,.997));
   vec3 col=texture2D(uArt,(uCell+q)/4.0).rgb;
   float luminance=dot(col,vec3(.2126,.7152,.0722));
   float affinity=max(0.0,dot(normalize(col+vec3(.04)),normalize(uColor))-.68);
   float shimmer=pulse(phase+.7+uv.y*1.6);
   // Animate the existing bright energy rather than wash out dark detail.
   col+=uColor*affinity*smoothstep(.26,.64,luminance)*(.018+.11*shimmer);
   float mist=sin(uv.x*9.0+uv.y*12.0+phase)+sin(uv.x*17.0-uv.y*8.0-phase);
   float haze=smoothstep(.5,1.7,mist)*(.024+.018*pulse(phase+uv.x*4.0));
   col+=uColor*haze*(1.0-luminance)*(.6+body*.45);
   // Each mote has a smooth lifespan. Position wraps only when opacity is zero.
   // Snow, embers, electric sparks, crystal motes and nebula dust have
   // independent directions, colors and size/velocity profiles.
   for(int i=0;i<34;i++){
     float fi=float(i)+uBoss*43.0;
     float life=fract(uTime+hash(fi+91.3));
     float alpha=sin(life*3.14159265);
     alpha=alpha*alpha;
     float x=hash(fi+4.0);
     float y=hash(fi+11.0);
     float direction=uStyle==1.0?1.0:-1.0;
     float drift=(hash(fi+13.0)-.5)*.24;
     vec2 pos=vec2(fract(x+drift*life+.012*sin(phase+fi)),fract(y+direction*(.12+hash(fi+32.0)*.20)*life));
     vec2 delta=uv-pos;delta.x*=1.5;
     float radius=(.0015+hash(fi+41.0)*.0035)*(uStyle==1.0?1.3:1.0);
     float core=exp(-dot(delta,delta)/(radius*radius));
     float glow=exp(-dot(delta,delta)/(radius*radius*8.0));
     float strength=(.25+hash(fi+22.0)*.55)*alpha;
     if(uStyle==5.0)strength*=.55;
     if(uStyle==2.0)strength*=1.18;
     vec3 tint=uStyle==1.0?mix(uColor,vec3(1.0),.55):uColor;
     col+=tint*(core*.62+glow*.13)*strength;
   }
   // Slow localized arcs / energy sweep keyed to the encounter, without flashes.
   if(uStyle==3.0||uStyle==4.0){
      float ring=length((uv-uFocus)*vec2(1.5,1.0));
      float arc=exp(-pow((ring-.24-.008*sin(phase))*75.0,2.0));
      float angle=atan((uv.y-uFocus.y),(uv.x-uFocus.x)*1.5);
      float sweep=pow(max(0.0,cos(angle-phase)),7.0);
      col+=uColor*arc*sweep*.105;
   }
   gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
 }`
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW)
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
 const image=new Image();image.src=url;await image.decode()
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.viewport(0,0,384,256)
 const uniforms=Object.fromEntries(['uTime','uBoss','uCell','uColor','uFocus','uStyle','uArt'].map(k=>[k,gl.getUniformLocation(program,k)]))
 gl.uniform1i(uniforms.uArt,0)
 // Palette and focal point correspond to the existing atlas, row-major.
 const config=[
  [[.66,.25,1],[.61,.39],0], // Void Titan: violet energy
  [[.45,.82,1],[.52,.40],1], // Frost Warden: snowfall
  [[1,.43,.20],[.59,.41],5], // Iron Sentinel: machinery
  [[.35,.76,1],[.49,.38],3], // Storm Hydra: serpentine waves
  [[1,.32,.045],[.55,.47],2], // Ember Colossus: embers
  [[.18,.97,.85],[.51,.40],0], // Crystal Revenant: crystal motes
  [[1,.16,.34],[.56,.40],0], // Obsidian Maw: dark red sparks
  [[.22,.91,1],[.58,.40],3], // Neon Leviathan: swimming motion
  [[.67,.31,1],[.45,.45],3], // Rift Serpent
  [[1,.68,.20],[.50,.43],4], // Gravity Forge: orbital sweep
  [[.64,.42,1],[.55,.40],4], // Nebula Guardian
  [[1,.59,.22],[.72,.42],2], // Eclipse Beast
  [[.87,.55,1],[.51,.40],4]  // Final Singularity
 ]
 window.renderBossFrames=(boss,start,count,total)=>{
  const [col,focus,style]=config[boss]
  gl.uniform1f(uniforms.uBoss,boss);gl.uniform2f(uniforms.uCell,boss%4,Math.floor(boss/4));gl.uniform3fv(uniforms.uColor,col);gl.uniform2fv(uniforms.uFocus,focus);gl.uniform1f(uniforms.uStyle,style)
  const frames=[]
  for(let f=start;f<start+count;f++){gl.uniform1f(uniforms.uTime,f/total);gl.drawArrays(gl.TRIANGLES,0,6);frames.push(canvas.toDataURL('image/jpeg',.95).split(',')[1])}
  return frames
 }
},atlas)
const fps=20,frames=fps*6
const only=process.argv[2]===undefined?null:Number(process.argv[2])-1
try{
 for(let boss=0;boss<13;boss++){
  if(only!==null&&boss!==only)continue
  const path=out+`boss-${String(boss+1).padStart(2,'0')}.mp4`
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',path],{stdio:['pipe','ignore','inherit']})
  const done=once(ff,'close')
  for(let i=0;i<frames;i+=10){
   const data=await page.evaluate(({boss,i,frames})=>window.renderBossFrames(boss,i,Math.min(10,frames-i),frames),{boss,i,frames})
   for(const f of data)if(!ff.stdin.write(Buffer.from(f,'base64')))await once(ff.stdin,'drain')
  }
  ff.stdin.end()
  const [status]=await done;if(status!==0)throw new Error('ffmpeg failed '+status)
  console.log('Rendered',path)
 }
}finally{await browser.close()}
