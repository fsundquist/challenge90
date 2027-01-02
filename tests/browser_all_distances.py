"""Mobile demo regression: optional distances and correct units for activity types."""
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
    def open_form():
        page.get_by_role('button',name='Registrera aktivitet',exact=True).click()
        return page.get_by_role('dialog',name='Registrera aktivitet')
    def save(dialog):
        dialog.get_by_role('button',name='Spara aktivitet').click()
        dialog.wait_for(state='hidden')
        if page.get_by_role('button',name='Stäng firande').count():page.get_by_role('button',name='Stäng firande').click()
    dialog=open_form()
    for kind,unit in [('Promenad','km'),('Cykling','km'),('Skidor','km'),('Övrigt','km'),('Rodd','m'),('Simning','m')]:
        dialog.locator('select').select_option(kind)
        assert dialog.get_by_label(f'Distans i {unit} (valfritt)').is_visible()
    dialog.locator('select').select_option('Rodd')
    dialog.get_by_label('Minuter',exact=True).fill('10')
    dialog.get_by_label('Distans i m (valfritt)').fill('6000')
    save(dialog)
    assert page.get_by_text('Dagens mål är uppnått!',exact=True).count()==0
    assert page.get_by_role('progressbar',name='Dagens löpsträcka').get_attribute('aria-valuenow')=='0'
    dialog=open_form()
    dialog.locator('select').select_option('Cykling')
    dialog.get_by_label('Minuter',exact=True).fill('10')
    dialog.get_by_label('Distans i km (valfritt)').fill('12,5')
    save(dialog)
    assert page.get_by_text('Dagens mål är uppnått!',exact=True).count()==0
    assert page.get_by_text('10 min · 12,5 km',exact=True).is_visible()
    page.get_by_role('button',name='Kalender',exact=True).last.click()
    row=page.locator('div.flex.items-center.gap-3.border-t').filter(has_text='Rodd')
    row.get_by_role('button',name='Redigera').click()
    dialog=page.get_by_role('dialog',name='Registrera aktivitet')
    assert dialog.get_by_label('Distans i m (valfritt)').input_value()=='6000'
    dialog.locator('select').select_option('Cykling')
    assert dialog.get_by_label('Distans i km (valfritt)').input_value()=='6'
    dialog.locator('select').select_option('Styrketräning')
    assert dialog.get_by_label('Distans i km (valfritt)').count()==0
    save(dialog)
    assert page.get_by_text('Styrketräning · 10 min',exact=True).is_visible()
    page.reload()
    entries=page.evaluate("JSON.parse(localStorage.getItem('challenge90-demo-v1')).entries")
    assert any(e['kind']=='Styrketräning' and e['distance_m'] is None for e in entries)
    assert any(e['kind']=='Cykling' and e['distance_m']==12500 for e in entries)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    print('PASS: supported activities, m/km, conversion on type change, no distance for strength, persistence, no non-running goal credit, mobile')
    browser.close()
