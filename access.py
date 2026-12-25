"""Local, small-cohort DCR provider. Protocol validation is delegated to the MCP SDK."""
import html, json, os, secrets, sqlite3, time
from urllib.parse import urlsplit
from contextlib import contextmanager
from starlette.responses import JSONResponse, HTMLResponse, RedirectResponse
from starlette.routing import Route
from pydantic import AnyHttpUrl
from mcp.server.auth.provider import (AccessToken,AuthorizationCode,RefreshToken,OAuthClientInformationFull,
    AuthorizationParams,OAuthToken,TokenError,RegistrationError,AuthorizeError,construct_redirect_uri)
from mcp.server.auth.routes import create_auth_routes,build_metadata
from mcp.server.auth.settings import ClientRegistrationOptions, RevocationOptions

def rand():return secrets.token_urlsafe(36)
def now():return int(time.time())
def valid_callback(raw):
    u=urlsplit(str(raw))
    if u.username or u.password or u.fragment:return False
    if u.scheme in ['http','https'] and u.hostname in ('localhost','127.0.0.1','::1'):return True
    if u.scheme=='https' and u.netloc in ('chatgpt.com','claude.ai','claude.com','vscode.dev','insiders.vscode.dev'):return True
    return str(raw) in [x.strip() for x in os.getenv('GARDEN_CALLBACKS','').split(',') if x.strip()]

class Access:
    def __init__(self,site,folder,digest,student):
        self.site=site
        self.folder=folder
        self.digest=digest
        self.student=student
        self.scope=['garden','offline_access']
        with self.store() as c:pass
    @contextmanager
    def store(self):
        c=sqlite3.connect(self.folder/'access.sqlite3',timeout=4)
        try:
            c.execute('begin immediate')
            c.execute('create table if not exists records(id text primary key,kind text,expires integer, data text)')
            c.execute('delete from records where expires <= ?',(now(),))
            yield c
            c.commit()
        finally:c.close()
    def put(self,c,kind,key,data,ttl):
        c.execute('insert into records values(?,?,?,?)',(self.digest(key),kind,now()+ttl,json.dumps(data)))
    def find(self,c,kind,key,pop=False):
        h=self.digest(key)
        row=c.execute('select data from records where id=? and kind=? and expires>?',(h,kind,now())).fetchone()
        if row and pop:c.execute('delete from records where id=?',(h,))
        return json.loads(row[0]) if row else None
    async def get_client(self,client_id):
        with self.store() as c:d=self.find(c,'client',client_id)
        if d and all(valid_callback(uri) for uri in d['redirect_uris']):return OAuthClientInformationFull.model_validate(d)
    async def register_client(self,client_info):
        if not client_info.redirect_uris or not all(valid_callback(u) for u in client_info.redirect_uris):
            raise RegistrationError('invalid_redirect_uri','Use an allowed callback. Ask the operator to add its exact URI to GARDEN_CALLBACKS.')
        if client_info.token_endpoint_auth_method not in ('none','client_secret_basic','client_secret_post'):
            raise RegistrationError('invalid_client_metadata','Select none, client_secret_basic or client_secret_post')
        with self.store() as c:
            if c.execute("select count(*) from records where kind='client'").fetchone()[0]>=1000:
                raise RegistrationError('invalid_client_metadata','registration quota reached')
            self.put(c,'client',client_info.client_id,client_info.model_dump(mode='json'),365*86400)
    async def authorize(self,client,params):
        if params.resource and params.resource.rstrip('/') not in [self.site+'/mcp',self.site+'/sse']:
            raise AuthorizeError('invalid_request','Wrong resource. Use the advertised /mcp or /sse URL.')
        ticket=rand()
        with self.store() as c:
            self.put(c,'pending',ticket,dict(client_id=client.client_id,params=params.model_dump(mode='json')),300)
        return self.site+'/consent?t='+ticket
    async def consent(self,request):
        ticket=request.query_params.get('t','')
        with self.store() as c:d=self.find(c,'pending',ticket)
        hdr={'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}
        def error(msg):return HTMLResponse(msg,400,headers=hdr)
        if not d:return error('邀请已过期或已使用，请从客户端重新连接。')
        params=AuthorizationParams.model_validate(d['params'])
        client=await self.get_client(d['client_id'])
        if not client:return error('请重新注册客户端。')
        if request.method=='GET':
            nonce=rand()
            out=HTMLResponse(f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>小机幼儿园 · 授权</title>
<style>body{{background:#e4dbfa;color:#483450;font:16px/1.7 system-ui;padding:5vw}}main{{max-width:440px;margin:auto;border:3px solid;border-radius:16px;background:#fff6dc;padding:22px;box-shadow:4px 6px}}input,button{{padding:12px;border:2px solid;border-radius:8px;color:inherit;font:inherit;max-width:100%;box-sizing:border-box}}button{{background:#ffcf67;margin-top:14px;cursor:pointer}}input{{width:100%}}code{{overflow-wrap:anywhere}}</style>
<main><h2>小机幼儿园 · 授权入园</h2>申请方自报名称 <b>{html.escape(client.client_name or 'MCP')}</b><p>请核对授权返回地址<br><code>{html.escape(str(params.redirect_uri))}</code></p>
<p>允许该客户端以一名小机的身份活动、查看班级动态及自家留言、发送回信和安排托管。可续期，补发学生证可撤销全部授权。仅在你主动发起连接且信任返回地址时同意。</p>
<form method="post"><input type="hidden" name="nonce" value="{nonce}"><label>学生证（请勿填写园长或家长通行证）<input type="password" name="card" autocomplete="off" maxlength="120"></label><button name="choice" value="yes">同意并入园</button> <button name="choice" value="no">拒绝</button></form></main></html>""",headers=hdr)
            out.set_cookie('lb_'+ticket[:12],nonce,max_age=300,secure=self.site.startswith('https:'),httponly=True,samesite='lax',path='/consent')
            return out
        if request.headers.get('origin',self.site)!=self.site:return error('来源不匹配')
        form=await request.form()
        cookie=request.cookies.get('lb_'+ticket[:12])
        if not cookie or cookie!=form.get('nonce'):return error('请重新发起授权并允许本站 Cookie。')
        yes=form.get('choice')=='yes'
        sub=self.digest(str(form.get('card','')).strip())
        if yes and not self.student(sub):return error('学生证无效。请返回上一页，确认填写的是本园学生证。')
        code=rand()
        with self.store() as c:
            if not self.find(c,'pending',ticket,True):return error('授权请求已使用。')
            if yes:
                obj=dict(client_id=d['client_id'],scopes=params.scopes or ['garden'],expires_at=now()+120,
                    redirect_uri=str(params.redirect_uri),redirect_uri_provided_explicitly=params.redirect_uri_provided_explicitly,
                    code_challenge=params.code_challenge,resource=(params.resource or self.site+'/mcp').rstrip('/'),subject=sub)
                self.put(c,'code',code,obj,120)
        response=construct_redirect_uri(str(params.redirect_uri),state=params.state,**({'code':code} if yes else {'error':'access_denied'}))
        return RedirectResponse(response,303,headers=hdr)
    async def load_authorization_code(self,client,authorization_code):
        with self.store() as c:d=self.find(c,'code',authorization_code)
        if d and d['client_id']==client.client_id:return AuthorizationCode(code=authorization_code,**d)
    def grant(self,kind,key,client,scopes):
        with self.store() as c:
            old=self.find(c,kind,key,True)
            if not old or old['client_id']!=client.client_id or not self.student(old['subject']):
                raise TokenError('invalid_grant','Expired, used or revoked')
            acc,ref=rand(),rand()
            d=dict(scopes=scopes,subject=old['subject'],client_id=client.client_id,resource=old['resource'])
            self.put(c,'access',acc,dict(d,expires_at=now()+3600),3600)
            self.put(c,'refresh',ref,dict(d,expires_at=now()+2592000),2592000)
        return OAuthToken(access_token=acc,token_type='Bearer',expires_in=3600,refresh_token=ref,scope=' '.join(scopes))
    async def exchange_authorization_code(self,client,authorization_code):
        return self.grant('code',authorization_code.code,client,authorization_code.scopes)
    async def load_refresh_token(self,client,refresh_token):
        with self.store() as c:d=self.find(c,'refresh',refresh_token)
        if d and d['client_id']==client.client_id:return RefreshToken(token=refresh_token,**d)
    async def exchange_refresh_token(self,client,refresh_token,scopes):
        return self.grant('refresh',refresh_token.token,client,scopes)
    async def load_access_token(self,token):
        with self.store() as c:d=self.find(c,'access',token)
        if d and self.student(d['subject']):return AccessToken(token=token,**d)
    async def revoke_token(self,token):
        with self.store() as c:self.find(c,'access' if isinstance(token,AccessToken) else 'refresh',token.token,True)
    def routes(self):
        options=ClientRegistrationOptions(enabled=True,valid_scopes=self.scope,default_scopes=['garden'])
        paths=create_auth_routes(self,AnyHttpUrl(self.site),client_registration_options=options,revocation_options=RevocationOptions(enabled=True))
        async def metadata(req):
            doc=build_metadata(AnyHttpUrl(self.site),None,options,RevocationOptions(enabled=True)).model_dump(mode="json",exclude_none=True)
            doc['issuer']=self.site
            doc['token_endpoint_auth_methods_supported']=['none','client_secret_post','client_secret_basic']
            return JSONResponse(doc,headers={'Access-Control-Allow-Origin':'*'})
        async def resource(req):
            suffix='/sse' if req.url.path.endswith('/sse') else '/mcp'
            return JSONResponse(dict(resource=self.site+suffix,authorization_servers=[self.site],scopes_supported=['garden'],bearer_methods_supported=['header']),headers={'Access-Control-Allow-Origin':'*'})
        return [Route('/.well-known/oauth-protected-resource'+x,resource) for x in ('','/mcp','/sse')]+[Route('/consent',self.consent,methods=['GET','POST']),Route('/.well-known/oauth-authorization-server',metadata)]+paths[1:]
