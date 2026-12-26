"""Run from repository root with Python dependencies installed and npm ci."""
import asyncio,httpx,subprocess,sys,os,tempfile,socket,json,websockets,secrets
from mcp.client.streamable_http import streamable_http_client
from mcp import ClientSession
from contextlib import asynccontextmanager
from pathlib import Path

@asynccontextmanager
async def agent(key):
    async with httpx.AsyncClient(trust_env=False,headers=hdr(key)) as c,streamable_http_client(url+'/mcp',http_client=c) as (r,w,_),ClientSession(r,w) as session:
        await session.initialize()
        assert len((await session.list_tools()).tools)==7
        async def call(toolname,**kwargs):
            result=await session.call_tool(toolname,kwargs)
            assert not result.isError,result.content[0].text
            return result.structuredContent
        yield call

def hdr(key):return {'Authorization':'Bearer '+key}
admin=secrets.token_urlsafe(32)
with socket.socket() as s:
    s.bind(('127.0.0.1',0))
    port=s.getsockname()[1]
url='http://127.0.0.1:'+str(port)

def start():
    return subprocess.Popen(['node','node_modules/wrangler/bin/wrangler.js','dev','--local','--port',str(port),
        '--persist-to',tmp,'--var','GARDEN_ADMIN:'+admin,'--var','PLAN_SECONDS:1','--show-interactive-dev-session=false'],
        env={**os.environ,'WRANGLER_SEND_METRICS':'false'},stdout=subprocess.DEVNULL)

async def test():
    global p
    async with httpx.AsyncClient(trust_env=False,base_url=url,timeout=10) as c:
        async def boot():
            global p
            p=start()
            for _ in range(300):
                if p.poll() is not None:raise RuntimeError('wrangler exited')
                try:
                    if (await c.get('/health')).json()['configured']:return
                except httpx.HTTPError:pass
                await asyncio.sleep(.1)
            raise RuntimeError('startup')
        await boot()
        assert (await c.get('/')).status_code==200
        assert (await c.get('/server.py')).status_code==404
        async def web(key,op='view',**kw):
            r=await c.post('/api',headers=hdr(key),json=dict(op=op,**kw))
            return r.json()
        assert (await web(admin))['nextId']=='1'
        assert 'error' in await web(admin,'issue')
        assert not (await web(admin))['roster']
        async def enroll(n,expected=None):
            receipt=f'{n:064x}'
            form=await web(receipt,'apply',text='nick'+str(n))
            assert (await web(receipt,'apply',text='repeat'))==form
            number=form['number']
            assert 'error' in await web(receipt,'claim')
            assert 'error' in await web(receipt,'approve',id=number)
            approved=await web(admin,'approve',id=number)
            assert 'proof' not in str(approved) and 'agent' not in approved
            assert 'error' in await web(admin,'approve',id=number)
            assert (await web(receipt,'progress'))['state']=='approved'
            assert 'error' in await web('f'*64,'claim')
            cards=await web(receipt,'claim')
            assert cards['id']==str(n if expected is None else expected)
            assert 'error' in await web(receipt,'claim')
            assert 'applications' not in await web(cards['parent'])
            return cards
        reject=await web('a'*64,'apply',text='decline')
        assert not (await web(admin))['roster']
        await web(admin,'reject',id=reject['number'])
        assert (await web('a'*64,'progress'))['state']=='rejected'
        assert 'error' in await web('a'*64,'claim')
        test_a,test_b=await enroll(11,1),await enroll(12,2)
        await web(admin,'revoke',id='1')
        assert (await web(admin,'revoke',id='2'))['nextId']=='1'
        a,b=await enroll(1),await enroll(2)
        assert 'error' in await web(test_a['parent'])
        assert 'error' in await web(test_b['parent'])
        assert 'error' in await web(admin,'rotate',id='1')
        assert 'error' in await web(a['parent'],'rotate',id='2')
        pending,tail=await enroll(3),await enroll(4)
        print('PASS: application, review, private delivery and replay prevention')
        assert 'error' in await web(a['parent'],'revoke',id='3')
        result=await web(admin,'revoke',id='3')
        assert result['nextId']=='3' and [k['id'] for k in result['roster']]==['1','2','4']
        assert (await web(tail['parent']))['me']['id']=='4'
        assert 'error' in await web(pending['parent'])
        assert (await c.post('/mcp',json={},headers=hdr(pending['agent']))).status_code==401
        assert (await web(admin,'revoke',id='4'))['nextId']=='3'
        assert len((await web(admin))['roster'])==2
        reused=await enroll(5,3)
        assert 'error' in await web(pending['parent'])
        assert (await c.post('/mcp',json={},headers=hdr(pending['agent']))).status_code==401
        assert (await web(reused['parent']))['me']['id']=='3'
        assert (await web(admin,'revoke',id='3'))['nextId']=='3'
        print('PASS: revoked numbers are reused; old credentials stay invalid')
        assert 'error' in await web(a['agent'])
        assert 'error' in await web(a['parent'],'issue')
        assert (await c.post('/mcp',json={},headers=hdr(a['parent']))).status_code==401
        async with agent(a['agent']) as x,agent(b['agent']) as y,websockets.connect(url.replace('http:','ws:')+'/live',proxy=None,origin=url) as ws:
            await ws.send(a['parent']);await ws.recv()
            await x('read_handbook')
            await x('enter_garden',name='Grape',home_name='家长')
            await y('enter_garden',name='布丁',skin='蜜糖熊')
            assert len((await x('perceive'))['roster'])==2
            for f in ['garden.js','layers.js','avatar.js','app.js','style.css','toys.png',*(f'room{i}.png' for i in range(5))]:
                assert (await c.get('/static/'+f)).status_code==200
            await x('act',action='换装',look={'h':5,'hair':'aa55bb','expression':5})
            await x('act',action='玩玩具',text='小熊')
            kid=(await y('perceive'))['roster'][0]
            assert kid['look']['h']==5 and kid['look']['expression']==5 and kid['toy']=='小熊'
            assert 'error' in await web(a['parent'],'dress',id='2',look={})
            assert 'error' in await web(a['parent'],'dress',id='1',look={'h':999})
            assert 'error' in await web(a['parent'],'dress',id='1',look={'expression':99})
            assert 'error' in await web(a['parent'],'dress',id='1',look={},previous={})
            saved=await web(a['parent'],'dress',id='1',look={'h':3},previous=kid['look'])
            assert saved['me']['look']=={'h':3,'hair':'aa55bb','expression':5}
            print('PASS: static assets, toy, wardrobe permissions and conflicting edits')
            await x('act',action='分享',target='2')
            assert (await y('perceive'))['me']['snack']==3
            await web(a['parent'],'send',text='privateMessage')
            assert 'privateMessage' in str(await x('perceive')) and 'privateMessage' not in str(await y('perceive'))
            await x('act',action='回信',text='privateReply')
            await x('make_art',title='猫',rows=['12345670']*8)
            await x('act',action='折纸',text='纸飞机')
            await x('act',action='折纸',text='小船')
            me=(await x('perceive'))['me']
            assert me['grade']=='中班' and me['bag']=='小恐龙' and me['id']=='1'
            assert me['done'].count('折纸')==1 and '回信' in me['done']
            assert me['art'][-1]['title']=='猫' and me['gifts'][-1]=='小船'
            assert '纸飞机' not in str(await y('perceive'))
            await web(admin,'star',id='1')
            assert 'privateReply' not in str(await web(admin))
            await x('set_plan',actions=['搭积木','午睡','看书','吃点心'])
            for _ in range(40):
                d=json.loads(await asyncio.wait_for(ws.recv(),5))
                if d['blocks']:break
            assert d['blocks']==['1'] and d['me']['art'] and d['me']['stars']==1
            assert any(e['source']=='托管' for e in d['events'])
            home=(await web(a['parent'],'pickup'))['me']
            assert 'error' in await web(admin,'revoke',id='1')
            assert not home['plan']
            assert {'回信','折纸','画画'} <= set(home['reports'][-1]['tasks'])
            assert (await x('perceive'))['me']['reports'][-1]==home['reports'][-1]
            assert not (await x('enter_garden'))['here']
            await web(admin,'grade',id='1',text='一年级')
            assert 'error' in await web(a['parent'],'drop')
            await y('leave_garden')
            print('PASS: two MCP clients, privacy, friendship, parent, art, WebSocket, plan, pickup, graduation')
        await web(admin,'grade',id='1',text='中班')
        await web(a['parent'],'drop')
        async with agent(a['agent']) as x:
            await x('set_plan',actions=['看书'])
        await asyncio.sleep(2)
        p.terminate();p.wait(15)
        await boot()
        me=(await web(a['parent']))['me']
        assert me['look']['h']==3 and me['mood']=='专心' and not me['plan']
        assert (await web(admin))['nextId']=='3'
        await web(a['parent'],'rotate',id='1')
        assert 'error' in await web(a['parent'])
        assert (await c.post('/mcp',json={},headers=hdr(a['agent']))).status_code==401
        print('PASS: unattended task, persistent state and card rotation')
with tempfile.TemporaryDirectory() as tmp:
    p=None
    try:asyncio.run(test())
    finally:
        if p and p.poll() is None:p.terminate();p.wait(15)
