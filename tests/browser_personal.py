"""Mobile demo: pause dates never grant XP or delete activities."""
import os
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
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
    def streak():
        nav('Översikt')
        return page.get_by_text('Streak',exact=True).last.evaluate('(el)=>el.previousElementSibling.textContent')
    # A previous missed day: preserve the remaining history unchanged.
    page.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('challenge90-demo-v1'));d.entries.pop();localStorage.setItem('challenge90-demo-v1',JSON.stringify(d))}""")
    page.reload()
    baseline=xp()
    before=page.evaluate("JSON.parse(localStorage.getItem('challenge90-demo-v1')).entries")
    assert streak()=='0 d'
    page.get_by_role('button',name='Pausa idag',exact=True).click()
    page.get_by_role('heading',name='Vila i din egen takt.').wait_for()
    assert xp()==baseline
    nav('Översikt')
    page.get_by_role('button',name='Hantera pausdagar',exact=True).click()
    today=datetime.now(ZoneInfo('Europe/Stockholm')).date()
    yesterday=(today-timedelta(days=1)).isoformat()
    end=(today+timedelta(days=2)).isoformat()
    page.get_by_label('Från och med').fill(yesterday)
    page.get_by_label('Till och med').fill(end)
    page.get_by_role('button',name='Spara paus',exact=True).click()
    page.get_by_text('Pausdagarna är sparade.',exact=True).wait_for()
    assert streak()=='10 d'
    assert xp()==baseline
    nav('Översikt')
    page.get_by_role('button',name='Min utveckling',exact=False).click()
    page.get_by_role('heading',name='Min utveckling',exact=True).wait_for()
    page.get_by_text('Föregående*',exact=True).wait_for()
    page.get_by_role('button',name='Föregående utvecklingsvecka').click()
    page.get_by_role('heading',name='Vecka 1',exact=True).wait_for()
    page.get_by_role('button',name='Nästa utvecklingsvecka').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nav('Kalender')
    assert page.get_by_role('button',name='Dag 11,',exact=False).get_attribute('aria-label').endswith('paus')
    page.reload()
    assert streak()=='10 d'
    assert xp()==baseline
    assert page.evaluate("JSON.parse(localStorage.getItem('challenge90-demo-v1')).entries")==before
    nav('Översikt')
    page.get_by_role('button',name='Hantera pausdagar',exact=True).click()
    page.get_by_role('button',name='Avsluta paus från idag och framåt').click()
    page.get_by_text('Pausdagarna har tagits bort.',exact=True).wait_for()
    nav('Översikt')
    assert page.get_by_role('button',name='Pausa idag',exact=True).is_visible()
    assert streak()=='10 d'
    assert xp()==baseline
    assert not errors,errors
    browser.close()
    print('PASS: mobile pause today, range, streak bridge, private personal comparisons, calendar, reload, resume, exact XP and activity history')
