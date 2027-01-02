"""Verify actual rendered pixel movement, no media autoplay, offline and accessible controls."""
import os, io
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

BASE=os.environ.get('C90_TEST_URL','http://127.0.0.1:4173/')
SEED="""(() => {
  // Simulate iOS-style denied media autoplay: the new engine must never call play().
  window.playCalls=0;
  HTMLMediaElement.prototype.play=function(){window.playCalls++;return Promise.reject(new Error('Autoplay blocked'))}
  if(location.origin==='null')return;
  if(!localStorage.getItem('challenge90-demo-v1')){
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const start=new Date(today+'T00:00:00Z');start.setUTCDate(start.getUTCDate()-89);
    const entries=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);return {id:'m'+i,activity_date:d.toISOString().slice(0,10),kind:'Promenad',minutes:30,note:''}});
    localStorage.setItem('challenge90-demo-v1',JSON.stringify({start:start.toISOString().slice(0,10),entries}));
  }
})()"""
def difference(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(Image.open(io.BytesIO(a)).convert('RGB'),Image.open(io.BytesIO(b)).convert('RGB'))).mean)/3

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    ctx.add_init_script(SEED)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    def open_boss():
        page.get_by_role('button',name='Boss Battles',exact=True).click()
        portrait=page.locator('.boss-portrait')
        portrait.scroll_into_view_if_needed()
        return portrait
    def changed_pixels(portrait):
        layer=portrait.locator('.boss-motion-layer')
        page.wait_for_function("document.querySelector('.boss-motion-layer')?.dataset.motion==='live'")
        canvas=layer.locator('canvas')
        # Compare actual rendered portrait pixels, not a playback timestamp.
        a=canvas.evaluate('c=>c.toDataURL()')
        before=portrait.screenshot()
        page.wait_for_timeout(750)
        b=canvas.evaluate('c=>c.toDataURL()')
        after=portrait.screenshot()
        assert a!=b
        delta=difference(before,after)
        assert delta>0.6,delta
        return delta
    page.goto(BASE)
    portrait=open_boss()
    deltas=[]
    for i in reversed(range(13)):
        portrait.scroll_into_view_if_needed()
        deltas.append(changed_pixels(portrait))
        assert page.evaluate('window.playCalls===0 && !document.querySelector("video")')
        if i>0: page.get_by_role('button',name='Föregående boss').click()
    print('Actual portrait pixel differences across all 13:',[round(v,2) for v in deltas])
    assert portrait.locator('.boss-defeated,.boss-status-won').count()>0 or portrait.evaluate("el=>el.classList.contains('boss-defeated')")
    page.get_by_role('button',name='Pausa bossanimation').click()
    assert portrait.locator('canvas').count()==0
    assert page.evaluate("localStorage.getItem('challenge90-boss-motion')")== 'off'
    page.reload()
    portrait=open_boss()
    assert portrait.locator('canvas').count()==0
    page.get_by_role('button',name='Spela bossanimation').click()
    changed_pixels(portrait)
    # The atlas is a core cached asset: new animation works after offline reload.
    page.evaluate("navigator.serviceWorker.ready")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    ctx.set_offline(True)
    page.reload()
    portrait=open_boss()
    changed_pixels(portrait)
    ctx.set_offline(False)
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("document.querySelector('.boss-motion-layer')?.dataset.motion==='paused'")
    assert portrait.locator('canvas').count()==0
    page.get_by_role('button',name='Spela bossanimation').click()
    changed_pixels(portrait)
    page.get_by_role('button',name='Pausa bossanimation').click()
    assert not errors,errors
    ctx.close()
    browser.close()
    # Independent fallback: no Canvas context and no video playback permitted.
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    ctx.add_init_script(SEED)
    ctx.add_init_script("HTMLCanvasElement.prototype.getContext=function(){return null}")
    page=ctx.new_page()
    page.goto(BASE);portrait=open_boss()
    fallback=portrait.locator('.boss-motion-fallback')
    page.wait_for_function("document.querySelector('.boss-motion-layer')?.dataset.motion==='fallback' && !document.querySelector('.boss-motion-canvas')")
    before=portrait.screenshot()
    a=fallback.evaluate('el=>getComputedStyle(el).transform')
    page.wait_for_timeout(900)
    b=fallback.evaluate('el=>getComputedStyle(el).transform')
    after=portrait.screenshot()
    assert a!=b
    assert difference(before,after)>0.6
    page.get_by_role('button',name='Pausa bossanimation').click()
    assert fallback.count()==0
    ctx.close()
    print('PASS: 13 visibly moving portraits including defeated bosses, autoplay denied, pause/reload, offline, reduced motion and CSS fallback')
    browser.close()
