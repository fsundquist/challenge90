import {readdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const files=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(x=>x.parentPath.replace(/^dist\/?/,'')+(x.parentPath==='dist'?'':'/')+x.name).filter(x=>x!=='sw.js').sort()
const hash=createHash('sha256');for(const f of files)hash.update(await readFile('dist/'+f))
await writeFile('dist/sw.js',`const CACHE='challenge90-${hash.digest('hex').slice(0,12)}';
const ASSETS=${JSON.stringify(['./',...files.map(x=>'./'+x)])};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('challenge90-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.href.startsWith(scope.href))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html', {ignoreSearch:true}))));return;}
 if(ASSETS.some(x=>new URL(x,scope).href===u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true}).then(r=>r||fetch(e.request))));
});`)
