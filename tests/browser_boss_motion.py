"""Run against the production preview (npm run preview). No real user data."""
import os
from playwright.sync_api import sync_playwright

BASE=os.environ.get('C90_TEST_URL','http://127.0.0.1:4173/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    ctx.add_init_script("""(() => {
      if(!localStorage.getItem('challenge90-demo-v1')){
        const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
        const start=new Date(today+'T00:00:00Z');start.setUTCDate(start.getUTCDate()-89);
        localStorage.setItem('challenge90-demo-v1',JSON.stringify({start:start.toISOString().slice(0,10),entries:[]}));
      }
    })()""")
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(BASE)
    page.get_by_role('button',name='Boss Battles',exact=True).click()
    portrait=page.locator('.boss-portrait')
    portrait.scroll_into_view_if_needed()
    video=page.locator('.boss-motion-video')
    page.wait_for_function("document.querySelector('video')?.currentTime > 0.1",timeout=15000)
    assert video.evaluate('(v)=>v.muted && v.loop && v.playsInline && !v.paused && v.videoWidth===384')
    previous=video.evaluate('(v)=>v.currentSrc')
    # Changing week loads the corresponding clip.
    page.get_by_role('button',name='Föregående boss').click()
    portrait.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('video')?.currentTime > 0.1")
    assert video.evaluate('(v)=>v.currentSrc')!=previous
    page.get_by_role('button',name='Nästa boss').click()
    portrait.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('video')?.currentTime > 0.1")
    assert video.evaluate('(v)=>v.currentSrc')==previous
    page.get_by_role('button',name='Pausa bossanimation').click()
    assert video.count()==0
    assert page.locator('.boss-art').count()==1
    assert page.evaluate("localStorage.getItem('challenge90-boss-motion')")== 'off'
    page.reload()
    page.get_by_role('button',name='Boss Battles',exact=True).click()
    portrait.scroll_into_view_if_needed()
    assert video.count()==0
    page.get_by_role('button',name='Spela bossanimation').click()
    page.wait_for_function("document.querySelector('video')?.currentTime > 0.1")
    # Verify an offline-cached byte range, required for media playback on mobile.
    page.evaluate("navigator.serviceWorker.ready")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    url=video.evaluate('(v)=>v.currentSrc')
    assert page.evaluate("""async url=>{const r=await fetch(url,{headers:{Range:'bytes=0-63'}});return r.status===206 && (await r.arrayBuffer()).byteLength===64 && r.headers.get('Content-Range').startsWith('bytes 0-63/')}""",url)
    ctx.set_offline(True)
    assert page.evaluate("""async url=>{const r=await fetch(url,{headers:{Range:'bytes=-32'}});return r.status===206 && (await r.arrayBuffer()).byteLength===32}""",url)
    ctx.set_offline(False)
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("!document.querySelector('video')")
    assert page.locator('.boss-art').count()==1
    assert not errors,errors
    print('PASS: real video playback, week switching, pause preference, offline media ranges, reduced motion')
    browser.close()
