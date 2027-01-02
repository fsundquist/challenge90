"""Mobile demo regression against production preview; no real user data."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    ctx.add_init_script("""(() => {if(!localStorage.getItem('challenge90-demo-v1')){
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      localStorage.setItem('challenge90-demo-v1',JSON.stringify({start:day,entries:[]}));
    }})()""")
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def register(km,minutes):
        page.get_by_role('button',name='Registrera löpning (5 km-mål)').click()
        dialog=page.get_by_role('dialog',name='Registrera aktivitet')
        assert dialog.locator('select').input_value()=='Löpning'
        dialog.get_by_label('Minuter',exact=True).fill(str(minutes))
        dialog.get_by_label('Löpsträcka i km (valfritt)').fill(km)
        dialog.get_by_role('button',name='Spara aktivitet').click()
        dialog.wait_for(state='hidden')
        if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    register('2,5',12)
    assert page.get_by_text('Dagens mål är uppnått!',exact=True).count()==0
    register('2.5',12)
    page.get_by_text('Dagens mål är uppnått!',exact=True).first.wait_for()
    assert page.get_by_role('progressbar',name='Dagens löpsträcka').get_attribute('aria-valuenow')=='5'
    assert page.get_by_text('24',exact=True).count()>0
    page.get_by_role('button',name='Kalender',exact=True).last.click()
    assert page.get_by_role('button',name='Redigera').count()==2
    page.get_by_role('button',name='Redigera').first.click()
    dialog=page.get_by_role('dialog',name='Registrera aktivitet')
    assert dialog.get_by_label('Löpsträcka i km (valfritt)').input_value()=='2.5'
    dialog.get_by_label('Löpsträcka i km (valfritt)').fill('2,499')
    dialog.get_by_role('button',name='Spara aktivitet').click()
    dialog.wait_for(state='hidden')
    page.get_by_role('button',name='Översikt',exact=True).last.click()
    assert page.get_by_text('Dagens mål är uppnått!',exact=True).count()==0
    assert page.get_by_role('progressbar',name='Dagens löpsträcka').get_attribute('aria-valuenow')=='4.999'
    page.reload()
    assert page.get_by_role('progressbar',name='Dagens löpsträcka').get_attribute('aria-valuenow')=='4.999'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    print('PASS: mobile run shortcut, comma/dot input, same-day aggregation, actual minutes, edit, reload, no horizontal overflow')
    browser.close()
