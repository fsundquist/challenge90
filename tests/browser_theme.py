import os
from playwright.sync_api import sync_playwright

PALETTES = {
    'iron_frontier': ('#eaf1f9', '#102b4c', '#9ccaff'),
    'lumen_concord': ('#f8efd9', '#3e2d15', '#ffdc81'),
    'sporeweave': ('#f1eafa', '#331d47', '#d9b3ff'),
}

def rgb(hex_color):
    return 'rgb(' + ', '.join(str(int(hex_color[i:i+2],16)) for i in (1,3,5)) + ')'

def bg(locator):
    return locator.evaluate('(el) => getComputedStyle(el).backgroundColor')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx = browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    def nav(text):
        page.get_by_role('button',name=text,exact=True).last.click()
    def theme_check(faction):
        page.wait_for_function('(f) => document.documentElement.dataset.faction === f',arg=faction)
        background, dark, accent = PALETTES[faction]
        assert bg(page.locator('html')) == rgb(background)
        assert page.locator('meta[name=theme-color]').get_attribute('content') == dark
        assert bg(page.locator('header')) == rgb(dark)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nav('Märken')
    xp = page.locator('section').first.get_by_text('XP',exact=True).evaluate('(el) => el.previousElementSibling.textContent')
    for faction in PALETTES:
        nav('Märken')
        page.get_by_role('button',name={'iron_frontier':'Iron Frontier','lumen_concord':'Lumen Concord','sporeweave':'Sporeweave'}[faction],exact=False).click()
        theme_check(faction)
        assert page.locator('section').first.get_by_text('XP',exact=True).evaluate('(el) => el.previousElementSibling.textContent') == xp
        nav('Översikt')
        theme_check(faction)
        assert bg(page.get_by_role('button',name='Registrera aktivitet')) == rgb(PALETTES[faction][2])
        page.screenshot(path='/tmp/challenge90-theme-'+faction+'.png')
        page.get_by_role('button',name='Registrera aktivitet').click()
        assert bg(page.get_by_role('button',name='Spara aktivitet')) == rgb(PALETTES[faction][2])
        page.get_by_role('button',name='Stäng',exact=True).click()
        page.get_by_role('button',name='Veckostatistik').click()
        theme_check(faction)
        for tab in ['Kalender','Gruppen','Feed']:
            nav(tab)
            theme_check(faction)
        nav('Märken')
        theme_check(faction)
        page.reload()
        theme_check(faction)
    assert not errors, errors
    print('PASS: all three palettes, all views, buttons, browser theme, mobile layout, XP unchanged, persistence')
    browser.close()
