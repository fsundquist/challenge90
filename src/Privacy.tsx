import {useEffect,useRef,useState} from 'react'
import {Shield,Trash2,X} from 'lucide-react'
import {supabase} from './supabase'
import {isPrivacyEmail} from './privacyConfig'

const contact=(import.meta.env.VITE_PRIVACY_CONTACT||'').trim()
function Contact(){return isPrivacyEmail(contact)?<a className="underline break-all" href={'mailto:'+contact}>{contact}</a>:<span>Kontaktadress konfigureras före publicering. I demoläget finns inget serverkonto.</span>}

export function PrivacyPolicy(){return <div className="space-y-4 text-sm leading-relaxed">
 <p className="muted">Challenge90 · version 1.17 · 2 januari 2027</p>
 <section><h3 className="font-bold mb-1">Vem ansvarar för dina uppgifter?</h3><p>Fredrik Sundquist, administratör för Challenge90. Kontakt för integritetsfrågor: <Contact/>.</p></section>
 <section><h3 className="font-bold mb-1">Vilka uppgifter behandlas och varför?</h3><p>Vid registrering behandlas e-postadress, konto-ID och lösenord via Supabase Auth. Appen lagrar visningsnamn, grupptillhörighet, aktivitetsdatum, typ, minuter, valfri distans, valfri intensitet och privata anteckningar, delningsval, gilla-markeringar, privata spelvärlds- och designval samt frivilliga röster om appens utveckling. Uppgifterna behövs för att tillhandahålla kontot, registrera aktiviteter och beräkna gruppresultat, XP och utmaningar, inklusive sparat XP-saldo och datum för tidigare krediterade dagsmål. Om du väljer frivillig paus sparas endast dina pausdatum för att skydda personlig streak och kontinuitet. Ingen anledning eller diagnos efterfrågas. Valfri delning av pass kan stängas av. Vi ber dig inte lämna journaluppgifter, diagnoser eller andra känsliga uppgifter i namn eller anteckningar.</p></section>
 <section><h3 className="font-bold mb-1">Rättslig grund och frivillighet</h3><p>När GDPR är tillämplig är grunden för nödvändiga konto- och aktivitetsuppgifter att tillhandahålla den tjänst du valt (artikel 6.1 b). Den frivilliga feed-delningen bygger på samtycke (artikel 6.1 a), som du kan återkalla i feeden. Säker drift bygger på ett berättigat intresse av att skydda tjänsten (artikel 6.1 f). Rättighetsbegäranden hanteras för att uppfylla tillämpliga rättsliga skyldigheter (artikel 6.1 c). Deltagandet är frivilligt.</p></section>
 <section><h3 className="font-bold mb-1">Vad ser andra?</h3><p>Inloggade medlemmar i samma grupp ser visningsnamn, dagliga minutantal, uppnådda dagsmål (inklusive löpmålet), resultat, XP och gruppstatistik. Om du aktiverar delning i feeden ser de även tidigare och nya pass med typ, datum, minuter, eventuell intensitet och gilla-antal. Omröstningen visar bara sammanräknade gruppresultat efter egen röst; du kan ändra eller återkalla din röst. Enskilda röster visas inte, men i små grupper kan val ibland härledas från resultatet. Dina pausdatum, din exakta träningsdistans, dina privata anteckningar och din inloggningsadress ingår inte i gruppens API-svar. Använd ett visningsnamn som inte är en e-postadress. Administratören kan hantera uppgifter i Supabase.</p></section>
 <section><h3 className="font-bold mb-1">Lagring och leverantörer</h3><p>Supabase hanterar inloggning och databasen (projektets valda region Stockholm, Sverige). GitHub Pages levererar appens publika kod och filer, inte träningsdatabasen. Leverantörerna kan behandla tekniska uppgifter som IP-adresser och loggar och kan ha verksamhet utanför EU/EES; se <a className="underline" href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">Supabase</a> och <a className="underline" href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub</a>. På enheten sparas inloggningssession och appinställningar; appens statiska resurser kan sparas för offlinebruk. Demoläget sparar exempeldata lokalt.</p></section>
 <section><h3 className="font-bold mb-1">Hur länge sparas uppgifterna?</h3><p>Kontot och historiken sparas medan de behövs för deltagandet och uppföljningen. Administratören ska bedöma behovet efter avslutad challenge och radera uppgifter som inte längre behövs. Du kan begära radering när som helst. Säkerhetskopior och leverantörernas tekniska loggar kan finnas kvar under respektive gallringsperiod; de är inte del av gruppens aktiva data.</p></section>
 <section><h3 className="font-bold mb-1">Dina rättigheter</h3><p>Kontakta administratören för att begära tillgång, rättelse, radering, begränsning, dataportabilitet eller invända när det är tillämpligt. Inloggad kan du också skicka en raderingsbegäran via Kontointegritet. Du kan ändra eller ta bort enskilda aktiviteter själv. Du kan lämna klagomål till <a className="underline" href="https://www.imy.se/" target="_blank" rel="noopener noreferrer">Integritetsskyddsmyndigheten (IMY)</a>. Om du inte kan logga in använder du kontaktadressen ovan.</p></section>
 </div>}

function DeletionRequest({userId}:{userId:string}){
 const [timestamp,setTimestamp]=useState<string|null>(null)
 const [loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false),[error,setError]=useState('')
 const generation=useRef(0)
 async function load(){
  const serial=++generation.current;setLoaded(false);setError('')
  try{
   const {data,error:e}=await supabase!.rpc('get_my_deletion_request')
   if(e)throw e
   if(serial===generation.current){setTimestamp(data as string|null);setLoaded(true)}
  }catch{if(serial===generation.current)setError('Kunde inte läsa status. Anslut till internet eller kontakta administratören.')}
 }
 useEffect(()=>{void load();return()=>{generation.current++}},[userId])
 async function change(requested:boolean){
  if(busy||!loaded||(requested&&!confirmed))return
  const serial=++generation.current
  setBusy(true);setError('')
  try{
   // Supabase RPC uses the current authenticated identity, never a supplied user ID.
   const {data,error:e}=await supabase!.rpc('set_my_deletion_request',{p_requested:requested})
   if(e)throw e
   if(serial===generation.current){setTimestamp(data as string|null);setConfirmed(false)}
  }catch{if(serial===generation.current){setError('Kunde inte säkerställa att begäran sparades. Kontrollera status igen eller kontakta administratören.');setLoaded(false)}}
  finally{if(serial===generation.current)setBusy(false)}
 }
 return <div className="space-y-4 text-sm">
  <p>Här kan du begära att ditt konto, grupptillhörighet, träningshistorik, inställningar, omröstningsval och gilla-markeringar raderas. När administratören genomför raderingen försvinner dina uppgifter från den aktiva databasen. Dina pausdatum och ditt sparade XP-saldo raderas också; gruppens nya XP och bossresultat kan räknas om.</p>
  <p>Begäran är inte en omedelbar radering. Administratören behandlar den och kan vid behov kontakta dig. Du kan ångra begäran medan den ännu inte är genomförd. Du kan också kontakta <Contact/>.</p>
  {error&&<p role="alert" className="rounded-xl bg-red-50 text-red-800 p-3">{error}</p>}
  {!loaded?<button type="button" className="secondary w-full" disabled={busy} onClick={()=>void load()}>Kontrollera status</button>:timestamp?<div className="space-y-3"><p role="status" className="rounded-xl bg-app-tint text-app-ink p-3"><b>Begäran mottagen – väntar på administratör.</b><br/>{new Date(timestamp).toLocaleString('sv-SE',{timeZone:'Europe/Stockholm'})}</p><button type="button" className="secondary w-full" disabled={busy} onClick={()=>void change(false)}>Ångra raderingsbegäran</button></div>:<><label className="flex items-start gap-3"><input type="checkbox" className="mt-1 shrink-0" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Jag förstår att kontot och träningshistoriken raderas permanent när begäran behandlas.</span></label><button type="button" className="secondary danger-action w-full" disabled={busy||!confirmed} onClick={()=>void change(true)}><Trash2 size={17}/> Begär radering av konto</button></>}
 </div>
}

export type PrivacyView='policy'|'account'|null
export function PrivacyFooter({view,onChange,userId}:{view:PrivacyView;onChange:(v:PrivacyView)=>void;userId?:string}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=dialog.current;if(!el)return;if(view&&!el.open)el.showModal();if(!view&&el.open)el.close()},[view])
 return <>
  <footer className="py-6 px-4 text-center text-sm text-app-muted flex flex-wrap justify-center gap-x-5 gap-y-2">
   <button type="button" className="underline underline-offset-2" onClick={()=>onChange('policy')}>Integritetspolicy</button>
   {userId&&supabase&&<button type="button" className="underline underline-offset-2" onClick={()=>onChange('account')}>Kontointegritet</button>}
  </footer>
  <dialog ref={dialog} onClose={()=>onChange(null)} aria-labelledby="privacy-title" className="privacy-dialog bg-app-surface text-app-ink border border-app-border rounded-2xl p-0 w-[calc(100%-2rem)] max-w-xl max-h-[85dvh] overflow-y-auto">
   {view&&<div className="p-5 space-y-4"><div className="flex items-start justify-between gap-4"><h2 id="privacy-title" className="text-xl font-black flex items-center gap-2"><Shield size={22}/>{view==='policy'?'Integritetspolicy':'Kontointegritet'}</h2><button type="button" autoFocus aria-label="Stäng integritet" onClick={()=>onChange(null)} className="p-2"><X size={20}/></button></div>
    {view==='policy'?<PrivacyPolicy/>:userId&&supabase?<DeletionRequest key={userId} userId={userId}/>:<p className="text-sm">Logga in för att hantera ditt konto.</p>}
   </div>}
  </dialog>
 </>
}
