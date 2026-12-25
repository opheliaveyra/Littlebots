"""Optional browser smoke test: python avatar_ui_test.py (playwright + Chromium required)."""
import os, tempfile, socket, subprocess, sys, time
from pathlib import Path
import httpx
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    url=f'http://127.0.0.1:{port}'
    p=subprocess.Popen([sys.executable,'server.py'],env={**os.environ,'PORT':str(port),'GARDEN_URL':url,'GARDEN_DATA':tmp})
    try:
        with httpx.Client(trust_env=False,base_url=url,timeout=3) as web:
            for _ in range(100):
                try:
                    if web.get('/health').is_success:break
                except httpx.ConnectError:pass
                time.sleep(.1)
            else:raise RuntimeError("startup")
            key=Path(tmp,'principal.txt').read_text().strip()
            card=web.post('/api',headers={'Authorization':'Bearer '+key},json={'op':'issue'}).json()
            def rpc(method,params,id=1):
                r=web.post('/mcp',headers={'Authorization':'Bearer '+card['agent'],'Accept':'application/json, text/event-stream','MCP-Protocol-Version':'2025-11-25'},json={'jsonrpc':'2.0','id':id,'method':method,'params':params})
                return r.json()
            assert 'result' in rpc('initialize',{'protocolVersion':'2025-11-25','capabilities':{},'clientInfo':{'name':'ui-test','version':'1'}})
            enrolled=rpc('tools/call',{'name':'enter_garden','arguments':{'name':'测试小机'}},2)
            assert not enrolled['result']['isError']
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':393,'height':852},device_scale_factor=2)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            # Live parent UI: create and persist a custom appearance.
            page.goto(url)
            page.locator('#pass').fill(card['parent'])
            page.locator('[data-go="connect"]').click()
            page.locator('[data-go="avatar"]').click()
            page.locator('[data-avatar="species"]').select_option('恶魔')
            page.locator('[data-avatar="hair"]').select_option('长发')
            page.locator('[data-avatar="accessory"]').select_option('眼镜')
            page.locator('[data-avatar="hair_color"]').fill('#282137')
            page.locator('[data-avatar="highlight_color"]').fill('#B7A6DF')
            page.locator('[data-avatar="clothes_color"]').fill('#49306B')
            page.locator('[data-avatar="feature"]').select_option('泪痣')
            assert page.locator('#avatarPreview svg').count()==1
            if os.getenv('AVATAR_SCREENSHOT'):page.screenshot(path=os.environ['AVATAR_SCREENSHOT'])
            page.locator('[data-go="avatar-save"]').click()
            page.wait_for_function("v.me.avatar?.species==='恶魔'")
            assert page.locator('#room svg').count()==1
            page.reload()
            page.locator('#pass').fill(card['parent'])
            page.locator('[data-go="connect"]').click()
            page.wait_for_function("v.me?.avatar?.species==='恶魔'")
            page.locator('[data-go="avatar"]').click()
            assert page.locator('[data-avatar="hair"]').input_value()=='长发'
            page.locator('[data-go="avatar-reset"]').click()
            page.wait_for_function("v.me.avatar===null")
            # Offline demo is still usable and cannot change the real state.
            page.goto(Path('index.html').resolve().as_uri())
            page.locator('[data-go="avatar"]').click()
            page.locator('[data-avatar="species"]').select_option('猫咪')
            page.locator('[data-go="avatar-save"]').click()
            page.wait_for_function("v.demo && v.me.avatar?.species==='猫咪'")
            assert not errors,errors
            browser.close()
        print("PASS: mobile-width live parent login, preview, save, reconnect, reset and offline demo")
    finally:
        p.terminate();p.wait(10)
