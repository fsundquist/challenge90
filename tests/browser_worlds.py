"""Mobile demo: visual worlds, activity forms and invariant reward totals."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def nav(text): page.get_by_role('button',name=text,exact=True).last.click()
    def choose(mode,label):
        page.get_by_role('button',name='Utseende',exact=True).click()
        page.get_by_role('button',name=label,exact=False).click()
        page.wait_for_function('(mode) => document.documentElement.dataset.appearance===mode',arg=mode)
    def xp():
        nav('Märken')
        return page.locator('.level-panel').get_by_text('XP',exact=True).evaluate('(el)=>el.previousElementSibling.textContent')
    baseline=xp()
    palettes=[]
    for mode,label in [('garden','Garden'),('fantasy','Fantasy'),('nordic','Nordic'),('rts','Sci-fi / RTS'),('retro','Retro PC'),('modern','Modern')]:
        choose(mode,label)
        assert xp()==baseline
        nav('Översikt')
        palettes.append(page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--app-page")'))
        assert page.locator('.world-progress').count()==int(mode in ['garden','fantasy'])
        if mode in ['garden','nordic']:
            assert page.locator('.boss-portrait').count()==0
            page.get_by_role('button',name='Gemensamt veckomål',exact=True).click()
            page.get_by_role('heading',name='Gemensamma veckomål').wait_for()
            nav('Översikt')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.reload()
        assert page.locator('html').get_attribute('data-appearance')==mode
    assert len(set(palettes))==6,palettes
    choose('garden','Garden');nav('Översikt')
    for kind in ['Yoga','Pilates','Dans','Rörlighet']:
        page.get_by_role('button',name='Registrera aktivitet',exact=True).click()
        dialog=page.get_by_role('dialog',name='Registrera aktivitet')
        dialog.locator('select').select_option(kind)
        assert dialog.get_by_label('Distans i km (valfritt)').count()==0
        dialog.get_by_role('button',name='Intensitet 2: Lätt').click()
        dialog.get_by_role('button',name='Spara aktivitet').click()
        dialog.wait_for(state='hidden')
        if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    nav('Kalender')
    for kind in ['Yoga','Pilates','Dans','Rörlighet']:
        assert page.get_by_text(kind+' · 30 min',exact=True).count()>0
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    print('PASS: six modes, different palettes, personal progress, calm group presentation, same XP, preference reload, four new activities, mobile layout')
    browser.close()
