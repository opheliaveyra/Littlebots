"""Optional real browser acceptance: pip install playwright; playwright install chromium. Run from repository root."""
import http.server,socketserver,threading,os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
screenshot_dir=Path(os.environ['CAMPUS_SCREENSHOTS']) if os.getenv('CAMPUS_SCREENSHOTS') else None
if screenshot_dir:screenshot_dir.mkdir(parents=True,exist_ok=True)
with socketserver.TCPServer(('127.0.0.1',0),Quiet) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/'
    with sync_playwright() as p:
        for name,viewport in [('desktop',dict(width=1440,height=900)),('mobile',dict(width=390,height=844))]:
            opts={'executable_path':os.environ['BROWSER_EXECUTABLE']} if os.getenv('BROWSER_EXECUTABLE') else {}
            browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']+(['--single-process'] if opts else []),**opts)
            page=browser.new_page(viewport=viewport,device_scale_factor=1,is_mobile=name=='mobile',has_touch=name=='mobile')
            errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
            page.goto(url,wait_until='networkidle')
            page.get_by_role('button',name='先试玩',exact=True).click()
            assert page.locator('main').evaluate('(e)=>getComputedStyle(e).display')==('grid' if name=='desktop' else 'block')
            page.get_by_role('button',name='校园地图',exact=True).click()
            page.locator('.campus-canvas').wait_for()
            page.wait_for_function("document.querySelector('.campus-location')?.textContent.includes('正在 教室')")
            assert not page.get_by_role('button',name='向上',exact=True).is_visible()
            before=page.evaluate("JSON.stringify(v.roster)")
            page.get_by_role('button',name='全景地图',exact=True).click()
            if screenshot_dir:page.screenshot(path=str(screenshot_dir/f'littlebots-campus-{name}.png'))
            if name=='mobile':
                box=page.locator('.campus-canvas').bounding_box()
                x=box['x']+box['width']/2;y=box['y']+box['height']/2
                cdp=page.context.new_cdp_session(page)
                def touch(kind,points):
                    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':xx,'y':yy,'id':i} for i,(xx,yy) in enumerate(points)]})
                touch('touchStart',[(x-25,y),(x+25,y)])
                touch('touchMove',[(x-50,y),(x+50,y)])
                touch('touchEnd',[])
                page.wait_for_function("document.querySelector('.campus-canvas').width < 1024")
                assert page.evaluate("JSON.stringify(v.roster)")==before
                page.get_by_role('button',name='全景地图',exact=True).click()
            page.get_by_role('button',name='积木操场',exact=True).click()
            assert page.evaluate("JSON.stringify(v.roster)")==before
            assert '不改变小机位置' in page.locator('.campus-location').inner_text()
            page.get_by_role('button',name='跟随自家小机',exact=True).click()
            assert page.locator('.campus-canvas').evaluate('(c)=>c.width')==384
            # Human can control only the local tour avatar; server/demo children are untouched.
            page.get_by_role('button',name='人类路线试玩',exact=True).click()
            page.wait_for_function("document.querySelector('.campus-location')?.textContent.includes('31，41')")
            if name=='desktop':
                page.locator('.campus-canvas').focus();page.keyboard.press('ArrowUp')
            else:
                page.get_by_role('button',name='向上',exact=True).click()
            page.wait_for_function("document.querySelector('.campus-location')?.textContent.includes('31，40')")
            page.get_by_role('button',name='积木操场',exact=True).click()
            page.wait_for_function("document.querySelector('.campus-location')?.textContent.includes('已到积木操场门口')",timeout=20000)
            if screenshot_dir:page.screenshot(path=str(screenshot_dir/f'littlebots-campus-follow-{name}.png'))
            assert page.evaluate("JSON.stringify(v.roster)")==before
            page.get_by_role('button',name='查看积木操场',exact=True).click()
            page.wait_for_function("!document.querySelector('dialog').open")
            assert '操场' in page.locator('#room .bar').first.inner_text()
            assert not errors,errors
            print('PASS',name,'layout, map, observer control isolation, human pathfinding and room entrance')
            page.close()
            browser.close()
    server.shutdown()
