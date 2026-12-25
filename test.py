import asyncio,httpx,time,subprocess,sys,os,tempfile,socket,json,websockets
from mcp.client.streamable_http import streamable_http_client
from mcp import ClientSession
from contextlib import asynccontextmanager
from pathlib import Path
s=socket.socket();s.bind(('127.0.0.1',0));port=s.getsockname()[1];s.close()
url='http://127.0.0.1:'+str(port)
def hdr(key):return {'Authorization':'Bearer '+key}
@asynccontextmanager
async def agent(key):
    async with httpx.AsyncClient(trust_env=False,headers=hdr(key)) as c,streamable_http_client(url+'/mcp',http_client=c) as (r,w,_),ClientSession(r,w) as sess:
        await sess.initialize()
        print([t.name for t in (await sess.list_tools()).tools])
        async def call(toolname,**kw):
            result=await sess.call_tool(toolname,kw)
            if result.isError:raise ValueError(result.content[0].text)
            return result.structuredContent or json.loads(result.content[0].text)
        yield call
async def test():
    global p
    async with httpx.AsyncClient(trust_env=False,base_url=url,timeout=8) as c:
        async def boot():
            global p
            p=subprocess.Popen([sys.executable,'server.py'],env={**os.environ,'PORT':str(port),'GARDEN_URL':url,'GARDEN_DATA':tmp,'PLAN_SECONDS':'1'})
            for _ in range(150):
                try:
                    if (await c.get('/')).status_code==200:return
                except httpx.ConnectError:pass
                await asyncio.sleep(.1)
            raise RuntimeError('startup')
        await boot()
        admin=Path(tmp,'principal.txt').read_text().strip()
        async def web(key,op='view',**kw):
            r=await c.post('/api',headers=hdr(key),json=dict(op=op,**kw))
            return r.json()
        a,b=await web(admin,'issue'),await web(admin,'issue')
        assert 'error' in await web(a['agent'])
        assert 'error' in await web(a['parent'],'issue')
        assert (await c.post('/mcp',headers=hdr(a['parent']))).status_code==401
        async with agent(a['agent']) as x,agent(b['agent']) as y,websockets.connect(url.replace('http:','ws:')+'/live',proxy=None,origin=url) as ws:
            await ws.send(a['parent']);await ws.recv()
            handbook=await x('read_handbook')
            assert '人类' in handbook['avatar_options']['choices']['species']
            assert '贝雷帽' in handbook['avatar_options']['choices']['accessory']
            assert '制服' in handbook['avatar_options']['choices']['outfit']
            av=(await web(a['parent'],'avatar',text={'species':'恶魔','hair':'狼尾','hair_color':'#202020','accessory':'眼镜'}))['me']['avatar']
            assert av['species']=='恶魔' and av['hair_color']=='#202020'
            assert 'error' in await web(a['parent'],'avatar',text={'skin_color':'<svg>'})
            assert 'error' in await web(b['agent'],'avatar',text={'species':'兔兔'})
            await x('enter_garden',name='Grape',home_name='家长')
            await y('enter_garden',name='布丁',skin='蜜糖熊',appearance={'species':'兔兔','hair':'双马尾','hair_color':'#f2e6d5'})
            assert (await x('perceive'))['me']['avatar']==av
            assert (await y('perceive'))['me']['avatar']['hair_color']=='#F2E6D5'
            assert (await x('enter_garden',name='Other',appearance={'species':'天使'}))['avatar']==av
            for bad in ({'species':'<script>'},{'eye_color':'url(https://example.org)'},{'unknown':'a'}):
                try:await x('set_appearance',appearance=bad)
                except ValueError:pass
                else:raise AssertionError('invalid appearance accepted')
            assert (await x('perceive'))['me']['avatar']==av
            assert (await y('set_appearance',appearance={}))['avatar'] is None
            assert (await x('perceive'))['me']['avatar']==av
            # A parent may never change another student's avatar, even with an id.
            parent_update=await web(a['parent'],'avatar',id='2',text={'species':'猫咪','eyes':'狭长眼'})
            assert parent_update['me']['avatar']['species']=='猫咪'
            assert (await y('perceive'))['me']['avatar'] is None
            av=(await x('set_appearance',appearance={'species':'恶魔','accessory':'贝雷帽','hair':'长发','outfit':'制服'}))['avatar']
            assert av['accessory']=='贝雷帽' and av['outfit']=='制服'
            print('PASS: avatar initial enrollment, parent editor, MCP editing, validation, identity isolation and reset')
            assert len((await x('perceive'))['roster'])==2
            await x('act',action='分享',target='2')
            assert (await y('perceive'))['me']['snack']==3
            await web(a['parent'],'send',text='privateMessage')
            assert 'privateMessage' in str(await x('perceive')) and 'privateMessage' not in str(await y('perceive'))
            await x('act',action='回信',text='privateReply')
            await x('make_art',title='猫',rows=['12345670']*8)
            await web(admin,'star',id='1')
            assert 'privateReply' not in str(await web(admin))
            await x('set_plan',actions=['搭积木','午睡','看书','吃点心'])
            for _ in range(10):
                d=json.loads(await asyncio.wait_for(ws.recv(),5))
                if d['blocks']:break
            assert d['blocks']==['1'] and d['me']['art'] and d['me']['stars']==1
            assert any(e['source']=='托管' for e in d['events'])
            assert not (await web(a['parent'],'pickup'))['me']['plan']
            assert not (await x('enter_garden'))['here']
            await web(admin,'grade',id='1',text='一年级')
            assert 'error' in await web(a['parent'],'drop')
            await y('leave_garden')
            print('PASS: two MCP clients, privacy, friendship, parent, art, WebSocket, plan, pickup, graduation')
        from mcp import StdioServerParameters
        from mcp.client.stdio import stdio_client
        card=Path(tmp,'student.txt')
        card.write_text(a['agent'])
        args=StdioServerParameters(command=sys.executable,args=[str(Path('bridge.py').resolve())],env={'GARDEN_CARD':str(card),'GARDEN_MCP':url+'/mcp'})
        async with stdio_client(args) as (r,w),ClientSession(r,w) as st:
            await st.initialize()
            assert len((await st.list_tools()).tools)==8
            check=await st.call_tool('perceive',{})
            assert not check.isError and 'Grape' in str(check.content)
            print('PASS: stdio adapter')
        p.terminate();p.wait(8);await boot()
        assert (await web(a['parent']))['me']['friends']['布丁']==1
        assert (await web(a['parent']))['me']['avatar']['species']=='恶魔'
        assert (await web(a['parent']))['me']['avatar']['outfit']=='制服'
        assert (await web(b['parent']))['me']['avatar'] is None
        print('PASS: avatar and legacy preset persistent after restart')
        await web(admin,'rotate',id='1')
        assert 'error' in await web(a['parent'])
        assert (await c.post('/mcp',headers=hdr(a['agent']))).status_code==401
        print('PASS: persistence and card rotation')
with tempfile.TemporaryDirectory() as tmp:
    p=None
    try:asyncio.run(test())
    finally:
        if p and p.poll() is None:p.terminate();p.wait(8)
