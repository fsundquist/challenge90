"""Mobile demo: continuity, XP, recovery cap, length/intensity invariant."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def nav(text): page.get_by_role('button',name=text,exact=True).last.click()
    def xp():
        nav('Märken')
        return int(''.join(filter(str.isdigit,page.locator('.level-panel').get_by_text('XP',exact=True).evaluate('(el)=>el.previousElementSibling.textContent'))))
    def add(minutes,intensity):
        nav('Översikt')
        page.get_by_role('button',name='Registrera aktivitet',exact=True).click()
        dialog=page.get_by_role('dialog',name='Registrera aktivitet')
        dialog.get_by_role('button',name=str(minutes),exact=True).click()
        dialog.get_by_role('button',name=intensity).click()
        dialog.get_by_role('button',name='Spara aktivitet').click()
        dialog.wait_for(state='hidden')
        if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    start=xp()
    assert page.get_by_text('Tidigare intjänad XP',exact=True).is_visible()
    add(30,'Intensitet 2: Lätt')
    first=xp()
    assert first>=start+130
    add(60,'Intensitet 5: Mycket ansträngande')
    # No extra XP for extra minutes or intensity; easy-day bonus is lost.
    assert xp()==first-30
    nav('Översikt')
    assert page.get_by_role('progressbar',name='Kontinuitet').get_attribute('aria-valuenow')=='12'
    page.get_by_role('button',name='Träningsbalans',exact=True).click()
    assert page.get_by_role('progressbar',name='Lugna aktivitetsdagar').get_attribute('aria-valuenow')=='0'
    assert page.get_by_role('progressbar',name='Kondition').get_attribute('aria-valuenow')=='15'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nav('Gruppen')
    assert page.get_by_text('Resultattavla').is_visible()
    page.get_by_role('button',name='XP',exact=True).click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.reload()
    assert xp()==first-30
    assert not errors,errors
    browser.close()
    print('PASS: continuity, recovery bonus, no extra length/intensity XP, ranking, persistence, mobile fit')
