const json=v=>Response.json(v,{headers:{'cache-control':'no-store'}})
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname
 const watch=/^\/observe\/([AB])$/.exec(path)
 if(watch&&request.method==='GET'){
  async function read(id){const f=await env.BUCKET.get('garden537/'+id);if(!f)return null;const data=await f.json();return Date.now()-data.at<8000?data:null}
  const [self,other]=await Promise.all([read(watch[1]),read(watch[1]==='A'?'B':'A')])
  return json({self,other:self&&other?.room===self.room?other:null})
 }
 const match=/^\/presence\/([AB])$/.exec(path)
 if(match){
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json')return new Response(null,{status:403})
  if(Number(request.headers.get('content-length')??9999)>512)return new Response(null,{status:413})
  let value=await request.json().catch(()=>null)
  if(!value||![['room',-1,22],['x',0,512],['y',0,336],['dir',0,3],['mood',0,100],['action',0,3],['wave',0,Number.MAX_SAFE_INTEGER]].every(([k,min,max])=>Number.isSafeInteger(value[k])&&value[k]>=min&&value[k]<=max))return new Response(null,{status:400})
  const {room,x,y,dir,mood,action,wave}=value
  const me='garden537/'+match[1],other='garden537/'+(match[1]==='A'?'B':'A')
  if([-1,1,7,13,14,15,18,19,20].includes(room)){await env.BUCKET.delete(me);return json(null)}
  const now=Date.now()
  const [,file]=await Promise.all([env.BUCKET.put(me,JSON.stringify({room,x,y,dir,mood,action,wave,at:now})),env.BUCKET.get(other)])
  if(!file)return json(null)
  const peer=await file.json()
  return json(now-peer.at<8000?peer:null)
 }
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
 const asset=assets[path==='/'?'/index.html':path]
 if(!Array.isArray(asset))return new Response('Not found',{status:404})
 const [mime,data]=asset
 const raw=atob(data),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':mime,'cache-control':'private, no-cache','x-content-type-options':'nosniff'}})
}}
