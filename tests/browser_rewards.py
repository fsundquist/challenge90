import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
 pg=ctx.new_page(); errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.goto('http://127.0.0.1:4173/')
 pg.get_by_text('Contender',exact=True).wait_for()
 assert pg.get_by_text('1 100',exact=True).count() or pg.get_by_text('1\xa0100',exact=True).count()
 pg.get_by_role('button',name='Märken').last.click()
 pg.get_by_text('Din utveckling').wait_for()
 assert pg.get_by_text('Upplåst',exact=True).count()==2
 assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
 pg.get_by_role('button',name='Översikt').last.click()
 for i in range(2):
  pg.get_by_role('button',name='Registrera aktivitet').click()
  pg.get_by_role('button',name='15',exact=True).click()
  pg.get_by_role('button',name='Spara aktivitet').click()
 pg.get_by_text('Dagens mål är uppnått!').wait_for()
 assert pg.get_by_text('1\xa0200',exact=True).count()
 pg.get_by_role('button',name='Kalender',exact=True).last.click()
 pg.once('dialog',lambda dialog:dialog.accept())
 pg.get_by_role('button',name='Ta bort').last.click()
 pg.get_by_text('15 / 30 min').wait_for()
 pg.get_by_role('button',name='Gruppen',exact=True).last.click()
 assert pg.get_by_text('Nivå 2 · Contender · 1\xa0100 XP').count() >= 1
 pg.reload()
 pg.get_by_text('Contender',exact=True).wait_for()
 assert pg.get_by_text('1\xa0100',exact=True).count()
 pg.evaluate('navigator.serviceWorker.ready')
 pg.wait_for_function('!!navigator.serviceWorker.controller')
 ctx.set_offline(True)
 pg.reload()
 pg.get_by_text('Contender',exact=True).wait_for()
 assert not errors,errors
 print('PASS: retroactive XP/badges, mobile view, register ×2, delete, group XP, reload and offline')
 b.close()
