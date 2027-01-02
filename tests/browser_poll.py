"""Mobile demo test of the feature poll against production preview."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda dialog:dialog.accept())
    page.goto('http://127.0.0.1:4173/')
    def open_poll():
        if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
        page.get_by_role('button',name='Rösta om nästa funktion').click()
        page.get_by_role('heading',name='Omröstning',exact=True).wait_for()
    open_poll()
    picks=page.get_by_role('checkbox')
    assert picks.count()==14
    assert page.get_by_role('region',name='Omröstningsresultat').count()==0
    picks.nth(0).check();picks.nth(1).check();picks.nth(2).check()
    assert picks.nth(3).is_disabled()
    picks.nth(1).uncheck();picks.nth(3).check()
    page.get_by_role('button',name='Skicka min röst').click()
    results=page.get_by_role('region',name='Omröstningsresultat');results.wait_for()
    assert results.get_by_role('progressbar').count()==14
    assert '4 av 4' in page.get_by_text('4 av 4 deltagare har röstat').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.reload();open_poll()
    assert picks.nth(0).is_checked() and picks.nth(2).is_checked() and picks.nth(3).is_checked()
    picks.nth(3).uncheck();picks.nth(4).check()
    page.get_by_role('button',name='Spara ändringar').click()
    page.get_by_text('Din röst är sparad!',exact=True).wait_for()
    assert picks.nth(4).is_checked()
    page.get_by_role('button',name='Ta bort min röst').click()
    page.get_by_text('Din röst är borttagen.',exact=True).wait_for()
    assert results.count()==0
    page.get_by_role('button',name='Gruppen',exact=True).last.click()
    open_poll()
    assert not picks.nth(0).is_checked()
    assert not errors,errors
    print('PASS: mobile poll, 14 choices, three-choice limit, vote, results, persistence, edit, withdrawal, group navigation')
    browser.close()
