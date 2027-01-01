import {readdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const files=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(x=>x.parentPath.replace(/^dist\/?/,'')+(x.parentPath==='dist'?'':'/')+x.name).filter(x=>x!=='sw.js').sort()
const hash=createHash('sha256');for(const f of files)hash.update(await readFile('dist/'+f))
await writeFile('dist/sw.js',`const CACHE='challenge90-${hash.digest('hex').slice(0,12)}';
const ASSETS=${JSON.stringify(['./',...files.map(x=>'./'+x)])};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.filter(x=>!x.endsWith('.mp4'))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('challenge90-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Cache whole clips on demand; Safari and other media engines may request partial bytes.
async function motion(req,u){
 const cache=await caches.open(CACHE);
 let r=await cache.match(u.href);
 if(!r){
  r=await fetch(u.href);
  if(r.status===200){try{await cache.put(u.href,r.clone())}catch{}}
 }
 const range=req.headers.get('range');
 if(!range||r.status!==200)return r;
 const bytes=await r.arrayBuffer(),n=bytes.byteLength,m=/^bytes=([0-9]*)-([0-9]*)$/.exec(range);
 let start=0,end=n-1;
 const invalid=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
 if(!m||(!m[1]&&!m[2]))return invalid();
 if(!m[1]){
  const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return invalid();
  start=Math.max(0,n-suffix);
 }else{
  start=Number(m[1]);if(m[2])end=Number(m[2]);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end))return invalid();
  end=Math.min(end,n-1);
 }
 if(start>=n||start>end)return invalid();
 return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'video/mp4','Content-Range':'bytes '+start+'-'+end+'/'+n,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.href.startsWith(scope.href))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html', {ignoreSearch:true}))));return;}
 if(u.pathname.endsWith('.mp4')&&ASSETS.some(x=>new URL(x,scope).href===u.href)){e.respondWith(motion(e.request,u));return;}
 if(ASSETS.some(x=>new URL(x,scope).href===u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true}).then(r=>r||fetch(e.request))));
});`)
