import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
 pg=ctx.new_page(); errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.goto('http://127.0.0.1:4173/')
 pg.get_by_role('button',name='Feed',exact=True).last.click()
 pg.get_by_role('heading',name='Aktivitetsfeed').wait_for()
 assert pg.get_by_role('switch').get_attribute('aria-checked')=='false'
 assert pg.get_by_text('Fredrik (du)',exact=True).count()==0
 button=pg.get_by_role('button',name='Gilla pass').first
 button.click()
 assert pg.get_by_role('button',name='Ta bort gilla').count()==1
 pg.get_by_role('button',name='Ta bort gilla').click()
 assert pg.get_by_role('button',name='Ta bort gilla').count()==0
 pg.once('dialog',lambda dialog:dialog.accept())
 pg.get_by_role('switch').click()
 assert pg.get_by_role('switch').get_attribute('aria-checked')=='true'
 assert pg.get_by_text('Fredrik (du)',exact=True).count()==11
 assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
 pg.get_by_role('switch').click()
 assert pg.get_by_text('Fredrik (du)',exact=True).count()==0
 pg.get_by_role('button',name='Översikt').last.click()
 pg.get_by_role('button',name='Registrera aktivitet').click()
 pg.get_by_role('button',name='Intensitet 3: Medel').click()
 pg.get_by_role('button',name='Spara aktivitet').click()
 pg.get_by_text('Dagens mål är uppnått!').first.wait_for()
 pg.get_by_text('Intensitet 3/5',exact=True).wait_for()
 pg.get_by_role('button',name='Gruppen',exact=True).last.click()
 pg.get_by_role('button',name='XP',exact=True).click()
 pg.get_by_role('button',name='Märken').last.click()
 pg.get_by_text('Din utveckling').wait_for()
 pg.get_by_text('Tidigare intensitetsbonus',exact=True).wait_for()
 assert pg.get_by_text('Tidigare intensitetsbonus',exact=True).locator('../..').get_by_text('+0 XP',exact=True).count()==1
 pg.get_by_text('Träningsbalans',exact=True).wait_for()
 assert not errors,errors
 print('PASS: mobile feed, like/unlike, opt-in and opt-out, no direct intensity XP')
 b.close()
