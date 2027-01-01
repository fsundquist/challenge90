"""Authenticated UI test against a synthetic Supabase API; no actual accounts.
Build with VITE_SUPABASE_URL=https://test-project.supabase.co,
VITE_SUPABASE_ANON_KEY=sb_publishable_test, VITE_PRIVACY_CONTACT=privacy@example.org.
"""
import base64,json,os,time
from playwright.sync_api import sync_playwright
ORIGIN='https://test-project.supabase.co'
UID='00000000-0000-0000-0000-000000000001'
def b64(obj):return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip('=')
now=int(time.time())
user={'id':UID,'aud':'authenticated','role':'authenticated','email':'synthetic@example.org','created_at':'2027-01-01T10:00:00Z','app_metadata':{'provider':'email'},'user_metadata':{}}
token=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':UID,'role':'authenticated','exp':now+3600,'iat':now,'aud':'authenticated'})+'.test'
session={'access_token':token,'refresh_token':'synthetic','expires_in':3600,'token_type':'bearer','user':user}
state={'request':None,'calls':[]}
def mock(route):
    req=route.request;path=req.url.split('?')[0];body=req.post_data_json if req.method=='POST' and req.post_data else None
    headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer,accept-profile,content-profile','content-type':'application/json'}
    if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
    if path.endswith('/auth/v1/token'):data=session
    elif path.endswith('/auth/v1/user'):data=user
    elif path.endswith('/auth/v1/logout'):return route.fulfill(status=204,headers=headers)
    elif path.endswith('/rpc/challenge_dashboard'):data=None
    elif path.endswith('/rpc/get_my_deletion_request'):data=state['request']
    elif path.endswith('/rpc/set_my_deletion_request'):
        assert set(body)=={'p_requested'},body
        state['calls'].append(body['p_requested'])
        state['request']='2027-01-01T12:00:00Z' if body['p_requested'] else None
        data=state['request']
    else: raise AssertionError('Unexpected URL '+path)
    route.fulfill(status=200,headers=headers,body=json.dumps(data))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block')
    ctx.route(ORIGIN+'/**',mock)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(os.environ.get('C90_TEST_URL','http://127.0.0.1:4173/'))
    page.get_by_role('button',name='Skapa konto',exact=True).click()
    page.get_by_role('button',name='integritetspolicyn',exact=True).click()
    dialog=page.get_by_role('dialog');dialog.wait_for()
    assert dialog.get_by_text('privacy@example.org',exact=True).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    dialog.get_by_role('button',name='Stäng integritet').click()
    page.get_by_role('button',name='Tillbaka till inloggning').click()
    page.get_by_label('E-post').fill('synthetic@example.org')
    page.get_by_label('Lösenord').fill('SyntheticPassword123!')
    page.get_by_role('button',name='Logga in',exact=True).click()
    page.get_by_role('heading',name='Gå med i gruppen').wait_for()
    page.get_by_role('button',name='Kontointegritet').click()
    request=dialog.get_by_role('button',name='Begär radering av konto')
    request.wait_for()
    assert request.is_disabled()
    dialog.get_by_role('checkbox').check()
    request.click()
    dialog.get_by_text('Begäran mottagen – väntar på administratör.').wait_for()
    assert state['calls']==[True]
    dialog.get_by_role('button',name='Stäng integritet').click()
    page.reload()
    page.get_by_role('button',name='Kontointegritet').click()
    dialog.get_by_text('Begäran mottagen – väntar på administratör.').wait_for()
    dialog.get_by_role('button',name='Ångra raderingsbegäran').click()
    request.wait_for()
    assert state['calls']==[True,False]
    assert request.is_disabled()
    assert not errors,errors
    print('PASS: signup policy, mobile modal, authenticated pre-group account, confirmation, pending status after reload, cancellation, no client-provided user ID')
    browser.close()
