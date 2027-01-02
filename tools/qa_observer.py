"""Run against a fresh local Worker only, never production.
Start Wrangler with --local --persist-to a new temporary directory and a synthetic
admin key; set LITTLEBOTS_QA_ADMIN to that key. Needs Python Playwright + Chromium.
"""
from playwright.sync_api import sync_playwright
import time, json, urllib.request, secrets, os
from pathlib import Path
PORT=int(os.environ.get('LITTLEBOTS_QA_PORT','8792'))
if not 1<=PORT<=65535:raise SystemExit('Invalid local port.')
BASE=f'http://127.0.0.1:{PORT}'
ADMIN=os.environ['LITTLEBOTS_QA_ADMIN']
OUT=Path(os.environ.get('LITTLEBOTS_QA_OUTPUT','/tmp/littlebots-qa-output'))
if not ADMIN.startswith('local-only-synthetic-') or len(ADMIN)<32:
 raise SystemExit('Use a fresh synthetic local QA admin key.')
OUT.mkdir(parents=True,exist_ok=True)

def req(path,token,data):
 body=json.dumps(data).encode()
 r=urllib.request.Request(BASE+path,body,{'Authorization':'Bearer '+token,'Content-Type':'application/json'},method='POST')
 with urllib.request.urlopen(r,timeout=10) as p: return json.load(p)
def api(token,op,**kwargs):return req('/api',token,{'op':op,**kwargs})
def mcp(token,name,args):
 r=req('/mcp',token,{'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':name,'arguments':args}})
 assert not r.get('result',{}).get('isError'),r
 return r
def enroll(name):
 key=secrets.token_hex(32)
 app=api(key,'apply',text=name)
 api(ADMIN,'approve',id=app['number'])
 cards=api(key,'claim')
 mcp(cards['agent'],'enter_garden',{'name':name})
 return cards
def wait_health():
 for i in range(65):
  try:
   with urllib.request.urlopen(BASE+'/health',timeout=1) as r:
    if json.load(r)['configured']: return
  except Exception: time.sleep(.25)
 raise RuntimeError('isolated Worker unavailable')
def test_run():
 a,b=enroll('测试甲'),enroll('测试乙')
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('LITTLEBOTS_QA_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'],headless=True)
  page=br.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/',wait_until='domcontentloaded')
  page.locator('#pass').fill(a['parent'])
  page.get_by_role('button',name='进入幼儿园',exact=True).click()
  page.get_by_role('button',name='校园地图',exact=True).click()
  fl=page.frame_locator('#official-campus')
  fl.locator('#net537').wait_for(timeout=20000)
  fl.get_by_text('实时同步',exact=True).wait_for(timeout=20000)
  if fl.locator('#fast').is_visible():fl.locator('#fast').click()
  elif fl.locator('#enterGarden').is_visible():fl.locator('#enterGarden').click()
  fl.get_by_role('button',name='跟随自家小机',exact=True).wait_for(timeout=15000)
  fr=page.frame_locator('#official-campus')
  frame=page.frame(url=lambda u:'/campus/observe' in u)
  assert frame
  frame.wait_for_function('kids.length === 2 && focus && room===0')
  print('INITIAL',frame.evaluate('({room,ids:kids.map(v=>v.real.id),follow:focus?.real?.id,viewW,viewH})'),flush=True)
  stage=fl.locator('#game').bounding_box()
  assert stage and stage['width']>0 and stage['height']>0
  page.screenshot(path=OUT/'portrait.png')
  # Pinch away from the child, anchored at a visible edge.
  cdp=page.context.new_cdp_session(page)
  px=stage['x']+stage['width']*.76;py=stage['y']+stage['height']*.30
  def touch(typ,points):cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(points)]})
  touch('touchStart',[(px-14,py),(px+14,py)])
  touch('touchMove',[(px-48,py),(px+48,py)])
  touch('touchEnd',[])
  page.wait_for_timeout(250)
  print('AFTER PINCH',frame.evaluate('({room,focus:focus?.real?.id||null,pan,viewW,viewH})'),flush=True)
  # Drag as well as pinch to exercise both manual paths.
  touch('touchStart',[(px,py)])
  touch('touchMove',[(px+32,py+25)])
  touch('touchEnd',[])
  page.wait_for_timeout(150)
  pan_before=frame.evaluate('pan')
  mcp(a['agent'],'act',{'action':'搭积木'})
  page.wait_for_timeout(950)
  print('AFTER MCP',frame.evaluate('({room,ids:kids.map(v=>v.real.id),focus:focus?.real?.id||null,pan})'),flush=True)
  assert frame.evaluate('room')==0,'manual zoom was interrupted by incoming room change'
  assert frame.evaluate('focus===null'),'pinch did not leave Follow'
  assert frame.evaluate('pan')==pan_before,'MCP update moved manual camera'
  assert frame.evaluate('kids.some(v=>v.real.name==="测试乙")')
  # Zoom out around the viewport center until the entire room fits.
  page.mouse.move(stage['x']+stage['width']/2,stage['y']+stage['height']/2)
  for i in range(12):page.mouse.wheel(0,240)
  page.wait_for_timeout(200)
  point=frame.evaluate('''(()=>{const k=kids.find(q=>q.real.name==='测试乙'),r=g.getBoundingClientRect();return {x:r.left+(k.x-dx)*r.width/viewW,y:r.top+(k.y-dy-32/S)*r.height/viewH}})()''')
  ib=page.locator('#official-campus').bounding_box()
  page.touchscreen.tap(ib['x']+point['x'],ib['y']+point['y'])
  fl.locator('.porcelain strong').wait_for(timeout=5000)
  assert fl.locator('.porcelain strong').inner_text()=='测试乙'
  fl.get_by_role('button',name='收起',exact=True).click()
  # Check roster entry independently.
  fl.get_by_role('button',name='花名册',exact=True).click()
  fl.get_by_text('测试乙 · 教室',exact=True).click()
  fl.locator('.porcelain strong').wait_for(timeout=5000)
  assert fl.locator('.porcelain strong').inner_text()=='测试乙'
  assert fl.locator('.moods b').inner_text()=='开心'
  page.screenshot(path=OUT/'card.png')
  fl.get_by_role('button',name='收起',exact=True).click()
  fl.get_by_role('button',name='跟随自家小机',exact=True).click()
  frame.wait_for_function('room===5 && focus?.real?.name==="测试甲"')
  page.set_viewport_size({'width':844,'height':390})
  page.wait_for_timeout(350)
  page.screenshot(path=OUT/'landscape.png')
  assert fl.locator('.official-map-note').is_visible()
  assert fl.locator('#fold').is_visible()
  fl.locator('#fold').click()
  assert fl.get_by_role('button',name='返回',exact=True).is_visible()
  assert fl.get_by_role('button',name='花名册',exact=True).is_visible()
  page.screenshot(path=OUT/'landscape-expanded.png')
  fl.locator('#fold').click()
  print('LANDSCAPE',frame.evaluate('({width:g.clientWidth,height:g.clientHeight,room,focus:focus?.real?.name})'),flush=True)
  print('PAGE ERRORS',errors,flush=True)
  assert not errors,errors
  br.close()
  # A separate desktop browser and another parent card see the same garden.
  br=pw.chromium.launch(executable_path=os.environ.get('LITTLEBOTS_QA_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'],headless=True)
  desktop=br.new_page(viewport={'width':1280,'height':800})
  errors=[];desktop.on('pageerror',lambda e:errors.append(str(e)))
  desktop.goto(BASE+'/campus/observe.html',wait_until='domcontentloaded')
  desktop.get_by_text('请从小机幼儿园官网登录后进入校园。').wait_for(timeout=18000)
  desktop.goto(BASE+'/',wait_until='domcontentloaded')
  desktop.locator('#pass').fill(b['parent'])
  desktop.get_by_role('button',name='进入幼儿园',exact=True).click()
  desktop.get_by_role('button',name='校园地图',exact=True).click()
  fl=desktop.frame_locator('#official-campus')
  fl.get_by_text('实时同步',exact=True).wait_for(timeout=20000)
  if fl.locator('#fast').is_visible():fl.locator('#fast').click()
  elif fl.locator('#enterGarden').is_visible():fl.locator('#enterGarden').click()
  frame=desktop.frame(url=lambda u:'/campus/observe' in u)
  frame.wait_for_function('room===0 && kids.length===1 && focus?.real?.name==="测试乙"')
  desktop.screenshot(path=OUT/'desktop.png')
  print('DESKTOP',frame.evaluate('({room,focus:focus?.real?.name})'),flush=True)
  assert not errors,errors
  br.close()
if __name__=='__main__':
 wait_health()
 test_run()
