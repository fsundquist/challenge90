import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def nav(text): page.get_by_role('button',name=text,exact=True).last.click()
    def boss():
        page.get_by_role('button',name='Boss Battles',exact=True).click()
        page.get_by_role('heading',name='Boss Battles').wait_for()
        return int(page.get_by_text('Fredrik',exact=True).last.locator('..').inner_text().split('\n')[-1].replace(' dagsmål','').replace('\xa0','').replace(' ',''))
    before=boss()
    page.get_by_role('button',name='Föregående boss').click()
    page.get_by_role('button',name='Nästa boss').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nav('Översikt')
    for _ in range(2):
        page.get_by_role('button',name='Registrera aktivitet').click()
        page.get_by_role('button',name='15',exact=True).click()
        page.get_by_role('button',name='Intensitet 1: Mycket lätt').click()
        page.get_by_role('button',name='Spara aktivitet').click()
    page.get_by_text('Dagens mål är uppnått!',exact=True).first.wait_for()
    if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    assert boss()==before+1
    page.screenshot(path='/tmp/c90-v16-boss.png')
    nav('Översikt')
    page.get_by_role('button',name='Träningsbalans',exact=True).click()
    page.get_by_role('heading',name='Träningsbalans',exact=True).wait_for()
    assert page.get_by_role('progressbar',name='Lugna aktivitetsdagar',exact=True).get_attribute('aria-valuenow')=='1'
    page.screenshot(path='/tmp/c90-v16-balance.png')
    page.get_by_role('button',name='Föregående balansvecka').click()
    page.get_by_role('button',name='Nästa balansvecka').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nav('Översikt')
    page.get_by_role('button',name='Registrera aktivitet').click()
    page.get_by_role('button',name='60',exact=True).click()
    page.get_by_role('button',name='Intensitet 5: Mycket ansträngande').click()
    page.get_by_role('button',name='Spara aktivitet').click()
    if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    assert boss()==before+1
    nav('Översikt')
    page.get_by_role('button',name='Träningsbalans',exact=True).click()
    assert page.get_by_role('progressbar',name='Kondition',exact=True).get_attribute('aria-valuenow')=='15'
    assert page.get_by_role('progressbar',name='Lugna aktivitetsdagar',exact=True).get_attribute('aria-valuenow')=='0'
    page.reload()
    assert boss()==before+1
    nav('Gruppen')
    journey=page.get_by_role('region',name='Lagets säsongsresa')
    assert journey.is_visible()
    assert journey.locator('[aria-label^="Vecka "]').count()==13
    assert journey.get_by_text('uppnådda dagsmål tillsammans',exact=False).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    journey.get_by_role('button',name='Heja på laget i flödet').click()
    page.get_by_role('heading',name='Aktivitetsfeed').wait_for()
    assert not errors,errors
    print('PASS: equal boss contributions capped, balanced weekly progress, history navigation, mobile layout and reload')
    browser.close()
