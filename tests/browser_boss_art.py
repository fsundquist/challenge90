import os
from playwright.sync_api import sync_playwright

EXPECTED=['Void Titan','Frost Warden','Iron Sentinel','Storm Hydra','Ember Colossus','Crystal Revenant','Obsidian Maw','Neon Leviathan','Rift Serpent','Gravity Forge','Nebula Guardian','Eclipse Beast','The Final Singularity']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    # A full demo timeline, so every boss can be viewed without altering real records.
    ctx.add_init_script("""(() => {
      if(!localStorage.getItem('challenge90-demo-v1')){
        const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
        const start=new Date(today+'T00:00:00Z');start.setUTCDate(start.getUTCDate()-89);
        localStorage.setItem('challenge90-demo-v1',JSON.stringify({start:start.toISOString().slice(0,10),entries:[]}));
      }
    })()""")
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    page.get_by_role('button',name='Boss Battles',exact=True).click()
    positions=set()
    for i in reversed(range(13)):
        name=EXPECTED[i]
        portrait=page.get_by_role('img',name=f'Illustration av {name}',exact=True)
        portrait.wait_for()
        pos=portrait.evaluate('(el)=>getComputedStyle(el).backgroundPosition')
        positions.add(pos)
        assert page.get_by_role('progressbar',name='Bossens återstående hälsa').count()==1
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if i in (0,12): page.screenshot(path=f'/tmp/c90-v17-boss-{i+1}.png')
        if i>0: page.get_by_role('button',name='Föregående boss').click()
    assert len(positions)==13
    # Ensure local atlas is decoded successfully and has the intended exact layout.
    dimensions=page.locator('.boss-art').evaluate(r"""async(el)=>{
      const url=getComputedStyle(el).backgroundImage.match(/url\("(.*)"\)/)[1];
      const img=new Image();img.src=url;await img.decode();
      return [img.naturalWidth,img.naturalHeight];
    }""")
    assert dimensions==[1536,1024],dimensions
    assert not errors,errors
    print('PASS: all 13 portraits, unique sprite coordinates, local image decode, HP controls and mobile layout')
    browser.close()
