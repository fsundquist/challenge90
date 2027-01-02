import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=ctx.new_page(); errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def nav(text): page.get_by_role('button',name=text,exact=True).last.click()
    def choose(mode,label):
        page.get_by_role('button',name='Utseende',exact=True).click()
        page.get_by_role('heading',name='Utseende',exact=True).wait_for()
        page.get_by_role('button',name=label,exact=False).click()
        page.wait_for_function('(mode) => document.documentElement.dataset.appearance===mode',arg=mode)
    def verify(mode,faction):
        assert page.locator('html').get_attribute('data-appearance')==mode
        assert page.locator('html').get_attribute('data-faction')==faction
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('.rts-hud').count()==int(mode=='rts')
    nav('Märken')
    xp=page.locator('section').first.get_by_text('XP',exact=True).evaluate('(el) => el.previousElementSibling.textContent')
    checks=[]
    for mode,label,faction in [('modern','Modern','iron_frontier'),('retro','Retro PC','iron_frontier'),('rts','RTS','iron_frontier'),('rts','RTS','lumen_concord'),('rts','RTS','sporeweave')]:
        choose(mode,label)
        nav('Märken')
        page.get_by_role('button',name={'iron_frontier':'Iron Frontier','lumen_concord':'Lumen Concord','sporeweave':'Sporeweave'}[faction],exact=False).click()
        verify(mode,faction)
        assert page.locator('section').first.get_by_text('XP',exact=True).evaluate('(el) => el.previousElementSibling.textContent')==xp
        nav('Översikt');verify(mode,faction)
        checks.append(page.locator('.hero-panel').evaluate('(el)=>[getComputedStyle(el).borderRadius,getComputedStyle(el).backgroundImage,getComputedStyle(document.documentElement).backgroundColor]'))
        page.screenshot(path='/tmp/c90-v15-'+mode+'-'+faction+'.png')
        page.get_by_role('button',name='Registrera aktivitet').click()
        page.get_by_role('button',name='15',exact=True).click()
        page.get_by_role('button',name='Stäng',exact=True).click()
        page.get_by_role('button',name='Veckostatistik').click();verify(mode,faction)
        for tab in ['Kalender','Gruppen','Feed','Märken']:
            nav(tab);verify(mode,faction)
        page.reload();verify(mode,faction)
    assert len(set(map(tuple,checks)))==5,checks
    # Return to modern and confirm XP is still unchanged.
    choose('modern','Modern')
    nav('Märken')
    assert page.locator('section').first.get_by_text('XP',exact=True).evaluate('(el) => el.previousElementSibling.textContent')==xp
    assert not errors,errors
    print('PASS: all five layouts, all views, theme/faction persistence, mobile fit, activity form and XP invariant')
    browser.close()
