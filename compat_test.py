import tempfile,subprocess,socket,os,sys,asyncio,httpx,json,re,base64,secrets,hashlib
from urllib.parse import urlsplit,parse_qs
from pathlib import Path
from mcp import ClientSession
from mcp.client.sse import sse_client
from mcp.client.streamable_http import streamable_http_client

def client(**kw):return httpx.AsyncClient(trust_env=False,**kw)
def bearer(t):return {'Authorization':'Bearer '+t}
async def session(io):
    async with io as (r,w,*rest),ClientSession(r,w) as ss:
        await ss.initialize()
        assert len((await ss.list_tools()).tools)==7
        res=await ss.call_tool('read_handbook',{})
        assert not res.isError,res
        assert (res.structuredContent or json.loads(res.content[0].text))['identity']['id']=='1'
async def mcp(endpoint,h):
    async with client(headers=h) as http:await session(streamable_http_client(endpoint,http_client=http))
async def legacy(endpoint,h):
    await session(sse_client(endpoint,headers=h,httpx_client_factory=client))
async def check():
    async with client(base_url=url,timeout=6) as c:
        for _ in range(100):
            try:
                if (await c.get('/health')).status_code==200:break
            except httpx.ConnectError:pass
            await asyncio.sleep(.1)
        else:raise RuntimeError('startup')
        async def post(op,token,**kw):
            res=await c.post('/api',json={'op':op,**kw},headers=bearer(token))
            assert res.is_success,res.text
            return res.json()
        admin=Path(tmp,'principal.txt').read_text().strip()
        async def enroll(token):
            form=await post('apply',token,text='test')
            await post('approve',admin,id=form['number'])
            return await post('claim',token)
        one,two=await enroll('a'*64),await enroll('b'*64)
        token=one['agent']
        origin='https://frontend.example'
        pre=await c.options('/mcp',headers={'Origin':origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'Authorization, MCP-Protocol-Version, Content-Type'})
        assert pre.headers.get('access-control-allow-origin')==origin,pre.text
        assert (await c.post('/mcp',headers={'Origin':'https://unknown.example',**bearer(token)})).status_code==403
        for version in ('2024-11-05','2025-03-26','2025-06-18','2025-11-25'):
            headers={**bearer(token),'Accept':'application/json, text/event-stream'}
            init=dict(jsonrpc='2.0',id=1,method='initialize',params=dict(protocolVersion=version,capabilities={},clientInfo=dict(name='compat',version='0.2')))
            resp=await c.post('/mcp',headers=headers,json=init)
            assert resp.json()['result']['protocolVersion']==version,resp.text
            headers['MCP-Protocol-Version']=version
            await c.post('/mcp',headers=headers,json=dict(jsonrpc='2.0',method='notifications/initialized'))
            listed=await c.post('/mcp',headers=headers,json=dict(jsonrpc='2.0',id=2,method='tools/list'))
            assert len(listed.json()['result']['tools'])==7
            call=await c.post('/mcp',headers=headers,json=dict(jsonrpc='2.0',id=3,method='tools/call',params={'name':'read_handbook','arguments':{}}))
            assert not call.json()['result']['isError']
            print('PASS protocol version handshake + list + call:',version,flush=True)
        await mcp(url+'/mcp/',{'X-API-Key':token,'Origin':origin})
        print('PASS X-API-Key & CORS',flush=True)
        await legacy(url+'/sse',bearer(token))
        print('PASS SSE',flush=True)
        link=(await post('pass',one['parent']))['url']
        await mcp(link+'/mcp',{})
        await legacy(link+'/sse',{})
        await post('cancelpass',one['parent'])
        assert (await c.post(link+'/mcp')).status_code==401
        print('PASS temporary link HTTP + SSE, revocation',flush=True)
        from mcp.client.auth import OAuthClientProvider
        from mcp.shared.auth import OAuthClientMetadata
        class Memory:
            saved=None
            info=None
            async def get_tokens(self):return self.saved
            async def get_client_info(self):return self.info
            async def set_tokens(self,tokens):self.saved=tokens
            async def set_client_info(self,client_info):self.info=client_info
        pair=[]
        async def redirect_user(address):
            assert address.startswith(url+'/authorize?')
            step=await c.get(address)
            page=await c.get(step.headers['location'])
            nonce=re.search('name="nonce" value="([^"]+)',page.text).group(1)
            result=await c.post(step.headers['location'],data=dict(nonce=nonce,choice='yes',card=token))
            q=parse_qs(urlsplit(result.headers['location']).query)
            pair[:]=[q['code'][0],q['state'][0]]
        async def returned():return tuple(pair)
        provider=OAuthClientProvider(url+'/mcp',OAuthClientMetadata(client_name='LittleBots local SDK test',redirect_uris=['http://127.0.0.1:9123/callback'],token_endpoint_auth_method='none'),Memory(),redirect_user,returned,timeout=15)
        async with client(auth=provider) as http:await session(streamable_http_client(url+'/mcp',http_client=http))
        print('PASS automatic OAuth client discovery and MCP tool call',flush=True)
        assert 'resource_metadata=' in (await c.post('/mcp')).headers['www-authenticate']
        assert (await c.get('/.well-known/oauth-protected-resource/mcp')).json()['resource']==url+'/mcp'
        meta=(await c.get('/.well-known/oauth-authorization-server')).json()
        assert meta['issuer']==url and 'none' in meta['token_endpoint_auth_methods_supported']
        bad=await c.post('/register',json={'redirect_uris':['https://other.example/return']})
        assert bad.status_code==400
        for method in ['none','client_secret_post','client_secret_basic']:
            redirect='http://127.0.0.1:9123/callback'
            reg=await c.post(meta['registration_endpoint'],json={'client_name':'Local tester','redirect_uris':[redirect],'token_endpoint_auth_method':method})
            assert reg.status_code==201,reg.text
            info=reg.json();cid=info['client_id']
            verifier=secrets.token_urlsafe(50)
            challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')
            options=dict(client_id=cid,redirect_uri=redirect,state='state',resource=url+'/mcp',response_type='code',code_challenge=challenge,code_challenge_method='S256',scope='garden')
            resp=await c.get(meta['authorization_endpoint'],params=options)
            assert resp.status_code==302,resp.text
            consent=resp.headers['location']
            page=await c.get(consent)
            nonce=re.search('name="nonce" value="([^"]+)',page.text).group(1)
            form={'nonce':nonce,'choice':'yes','card':token}
            assert (await c.post(consent,data=dict(form,card=one['parent']))).status_code==400
            result=await c.post(consent,data=form)
            assert result.status_code==303,result.text
            q=parse_qs(urlsplit(result.headers['location']).query)
            assert q['state']==['state'] and 'code' in q,q
            body=dict(client_id=cid,grant_type='authorization_code',code=q['code'][0],redirect_uri=redirect,code_verifier=verifier,resource=url+'/mcp')
            fields=dict(client_id=cid)
            auth=None
            if method=='client_secret_post':fields['client_secret']=info['client_secret']
            if method=='client_secret_basic':auth=(cid,info['client_secret'])
            async def exchange(d):return await c.post('/token',data={**d,**fields},auth=auth)
            assert (await exchange(dict(body,resource=url+'/sse'))).status_code==400
            assert (await exchange(dict(body,code_verifier='a'*60))).status_code==400
            tok=await exchange(body)
            assert tok.status_code==200,tok.text
            assert (await exchange(body)).status_code==400
            await mcp(url+'/mcp',bearer(tok.json()['access_token']))
            data=dict(refresh_token=tok.json()['refresh_token'],grant_type='refresh_token')
            refresh=await exchange(data)
            assert refresh.status_code==200,refresh.text
            assert (await exchange(data)).status_code==400
            t=refresh.json()['access_token']
            print('PASS DCR, PKCE, OAuth, refresh:',method,flush=True)
        await post('rotate',one['parent'],id='1')
        assert (await c.post('/mcp',headers=bearer(t))).status_code==401
        print('PASS invalidation after reissue')
with tempfile.TemporaryDirectory() as tmp:
    with socket.socket() as s:
        s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    url='http://127.0.0.1:'+str(port)
    p=subprocess.Popen([sys.executable,'server.py'],env={**os.environ,'PORT':str(port),'GARDEN_DATA':tmp,'GARDEN_URL':url,'GARDEN_ORIGINS':'https://frontend.example'})
    try:asyncio.run(asyncio.wait_for(check(),55))
    finally:
        p.terminate()
        try:p.wait(4)
        except subprocess.TimeoutExpired:p.kill();p.wait()
