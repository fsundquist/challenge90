// Public contact + publishable key only. Never accept privileged credentials.
export function isPublicSupabaseKey(key:string):boolean{
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true
 if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key))return false
 try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}
}
export function isPrivacyEmail(value:string):boolean{
 return /^[^\s@<>:;?&#/]+@[^\s@<>:;?&#/]+\.[^\s@<>:;?&#/]+$/.test(value)&&value.length<=254
}
export function validatePublicConfig(url:string,key:string,contact:string){
 // Empty or the checked-in sample configuration is the local demo, not production.
 const demo=(!url&&!key)||(url==='https://YOUR_PROJECT.supabase.co'&&key==='YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY')
 if(demo)return
 let validUrl=false
 try{const u=new URL(url);validUrl=u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&(u.pathname==='/'||u.pathname==='')}catch{}
 if(!validUrl||!isPublicSupabaseKey(key))throw new Error('Supabase kräver HTTPS och en publicerbar eller anon-nyckel. Använd aldrig en service_role- eller secret-nyckel.')
 if(!isPrivacyEmail(contact))throw new Error('Ange en offentlig kontaktadress i VITE_PRIVACY_CONTACT före publicering.')
}
