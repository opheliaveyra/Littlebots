'use strict'
// The map is Tiled JSON. Rendering and pathfinding are independent of the garden
// server; a parent's visitor never modifies a child's actual room or school record.
class CampusMap {
 constructor(data){
  this.data=data;this.w=data.width;this.h=data.height;this.t=data.tilewidth
  const layer=name=>data.layers.find(l=>l.name===name)?.objects||[]
  this.blocked=new Uint8Array(this.w*this.h)
  for(const o of layer('Collision')){
   for(let y=Math.floor(o.y/this.t);y<Math.ceil((o.y+o.height)/this.t);y++)
    for(let x=Math.floor(o.x/this.t);x<Math.ceil((o.x+o.width)/this.t);x++)
     if(x>=0&&x<this.w&&y>=0&&y<this.h)this.blocked[y*this.w+x]=1
  }
  const prop=(o,name)=>o.properties?.find(p=>p.name===name)?.value
  this.portals=layer('Portals').map(o=>({id:prop(o,'room'),name:o.name,x:o.x/this.t,y:o.y/this.t,bounds:prop(o,'building')?.split(',').map(Number)}))
  const spawn=layer('Spawn')[0];this.spawn={x:spawn.x/this.t,y:spawn.y/this.t}
  this.props=layer('Props')
 }
 walkable(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<this.w&&y>=0&&y<this.h&&!this.blocked[y*this.w+x]}
 at(p){return this.portals.find(o=>o.x===p.x&&o.y===p.y)}
 portalFor(p){return this.at(p)||this.portals.find(o=>o.bounds&&p.x>=o.bounds[0]&&p.x<o.bounds[0]+o.bounds[2]&&p.y>=o.bounds[1]&&p.y<o.bounds[1]+o.bounds[3])}
 route(from,to){
  if(!this.walkable(from.x,from.y)||!this.walkable(to.x,to.y))return null
  const start=from.y*this.w+from.x,end=to.y*this.w+to.x,prev=new Int32Array(this.w*this.h).fill(-1)
  const queue=[start];prev[start]=start
  for(let i=0;i<queue.length&&prev[end]===-1;i++){
   const n=queue[i],x=n%this.w,y=Math.floor(n/this.w)
   for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
    const xx=x+dx,yy=y+dy,idx=yy*this.w+xx
    if(this.walkable(xx,yy)&&prev[idx]===-1){prev[idx]=n;queue.push(idx)}
   }
  }
  if(prev[end]===-1)return null
  const result=[]
  for(let n=end;n!==start;n=prev[n])result.unshift({x:n%this.w,y:Math.floor(n/this.w)})
  return result
 }
}
// Tracks server room decisions as a visual route between entrances; never writes
// to the server or mutates the roster. Indoor positions are not simulated here.
class CampusTracker {
 constructor(map){this.map=map;this.actors=new Map();this.ready=false}
 sync(roster,rooms){
  const active=new Set()
  for(const kid of roster){
   const room=rooms.indexOf(kid.room),dest=this.map.portals.find(o=>o.id===room)
   if(!kid.here||!kid.name||!dest)continue
   active.add(kid.id)
   let a=this.actors.get(kid.id)
   if(!a){
    const start=this.ready?this.map.spawn:dest
    a={kid,room,cell:{x:start.x,y:start.y},shown:{x:start.x,y:start.y},route:this.ready?(this.map.route(start,dest)||[]):[],motion:null,flip:false}
    this.actors.set(kid.id,a)
   }else{
    a.kid=kid
    if(room!==a.room){
     a.room=room;a.route=this.map.route(a.motion?a.motion.to:a.cell,dest)||[]
    }
   }
  }
  for(const id of this.actors.keys())if(!active.has(id))this.actors.delete(id)
  this.ready=true
 }
}
// Tiled object coordinates use the bottom left of a prop. Stand beside it.
function toyRoute(map,from,prop){
 const x=prop.x/map.t,y=prop.y/map.t,w=prop.width/map.t,h=prop.height/map.t
 const edges=[]
 for(let i=0;i<w;i++)edges.push({x:x+i,y},{x:x+i,y:y-h-1})
 for(let i=0;i<h;i++)edges.push({x:x-1,y:y-i-1},{x:x+w,y:y-i-1})
 return edges.map(p=>map.route(from,p)).filter(Boolean).sort((a,b)=>a.length-b.length)[0]
}
function jumpHeight(a,t){
 if(a.jumped==null)return 0
 const f=Math.max(0,Math.min(1,(t-a.jumped)/480))
 return Math.round(48*f*(1-f))
}
function advanceCampusActor(a,t){
 if(!a.motion&&a.route.length){
  const next=a.route.shift();a.motion={from:{...a.cell},to:next,start:t,duration:a.running?75:125};a.flip=next.x<a.cell.x?true:next.x>a.cell.x?false:a.flip
 }
 if(!a.motion)return
 const m=a.motion,f=Math.min(1,(t-m.start)/m.duration)
 a.shown={x:m.from.x+(m.to.x-m.from.x)*f,y:m.from.y+(m.to.y-m.from.y)*f}
 if(f===1){a.cell={...m.to};a.shown={...a.cell};a.motion=null}
}
if(typeof module!=='undefined')module.exports={CampusMap,CampusTracker,advanceCampusActor,toyRoute,jumpHeight}

let campusLoad,campusHumanPosition,campusStop=()=>{}
async function loadCampus(){
 if(!campusLoad){
  campusLoad=(async()=>{
   const base=new URL('static/world/campus.json',location.href),res=await fetch(base)
   if(!res.ok)throw Error('校园地图暂时无法加载')
   const data=await res.json(),model=new CampusMap(data)
   const atlases=await Promise.all(data.tilesets.map(t=>new Promise((resolve,reject)=>{
    const image=new Image();image.onload=()=>resolve({...t,image});image.onerror=()=>reject(Error('地图素材加载失败'));image.src=new URL(t.image,base)
   })))
   return {model,atlases}
  })().catch(e=>{campusLoad=null;throw e})
 }
 return campusLoad
}
function campusButton(text,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;return b
}
async function openCampus(){
 campusStop()
 panel('小机校园 · 世界地图','<div id="campus-view"><p class="campus-hint">地图加载中…</p></div>')
 const root=$('#campus-view')
 let model,atlases
 try{({model,atlases}=await loadCampus())}catch(e){if(root.isConnected)root.textContent=e.message;return}
 if(!root.isConnected||!dlg.open)return
 root.replaceChildren()
 const tip=document.createElement('p');tip.className='campus-hint'
 const canvas=document.createElement('canvas');canvas.className='campus-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label','校园地图，拖动查看，双指移动或缩放')
 const status=document.createElement('p');status.className='campus-location';status.setAttribute('aria-live','polite')
 const toolbar=document.createElement('div');toolbar.className='campus-toolbar'
 const modeBtn=campusButton('人类路线试玩','lilac'),zoom=campusButton('全景地图'),follow=campusButton('跟随自家小机','mint'),enter=campusButton('查看房间','gold')
 enter.disabled=true;toolbar.append(modeBtn,zoom,follow,enter)
 const controls=document.createElement('div');controls.className='campus-directions'
 for(const [label,dx,dy] of [['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]]){
  const b=campusButton(label);b.setAttribute('aria-label',({'↑':'向上','←':'向左','↓':'向下','→':'向右'})[label]);b.addEventListener('click',()=>humanStep(dx,dy));controls.append(b)
 }
 const run=campusButton('跑步'),jump=campusButton('跳跃'),react=campusButton('表情')
 controls.append(run,jump,react)
 const places=document.createElement('div');places.className='campus-places'
 for(const p of model.portals.sort((a,b)=>a.id-b.id)){
  const b=campusButton(p.name);b.addEventListener('click',()=>selectPlace(p));places.append(b)
 }
 const selector=document.createElement('select');selector.className='campus-student';selector.setAttribute('aria-label','选择跟随的小机')
 const credit=document.createElement('small');credit.textContent='地块：Kenney CC0 · AI 由 MCP 自主行动；人类路线试玩不产生正式学籍'
 root.append(tip,canvas,toolbar,controls,selector,status,places,credit)
 const ctx=canvas.getContext('2d'),T=model.t,W=model.w*T,H=model.h*T
 const backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H
 const bg=backdrop.getContext('2d');bg.imageSmoothingEnabled=false
 const foreground=[]
 function art(gid,w=T,h=T){
  const raw=gid>>>0,g=raw&0x1fffffff,ts=[...atlases].reverse().find(a=>g>=a.firstgid)
  if(!ts||g>=ts.firstgid+ts.tilecount)return null
  const n=g-ts.firstgid,sw=ts.tilewidth,sh=ts.tileheight,sp=ts.spacing||0,m=ts.margin||0
  return {image:ts.image,sx:m+(n%ts.columns)*(sw+sp),sy:m+Math.floor(n/ts.columns)*(sh+sp),sw,sh,w,h,flipX:!!(raw&0x80000000),flipY:!!(raw&0x40000000)}
 }
 function paint(c,s,x,y){
  if(!s)return
  if(s.flipX||s.flipY){c.save();c.translate(x+(s.flipX?s.w:0),y+(s.flipY?s.h:0));c.scale(s.flipX?-1:1,s.flipY?-1:1);c.drawImage(s.image,s.sx,s.sy,s.sw,s.sh,0,0,s.w,s.h);c.restore()}
  else c.drawImage(s.image,s.sx,s.sy,s.sw,s.sh,x,y,s.w,s.h)
 }
 for(const layer of model.data.layers.filter(l=>l.type==='tilelayer'&&l.visible)){
  for(const [i,g] of layer.data.entries()){
   if(!g)continue
   const s=art(g),x=(i%model.w)*T,y=Math.floor(i/model.w)*T
   if(layer.name==='Above')foreground.push({s,x,y,depth:y+T})
   else paint(bg,s,x,y)
  }
 }
 for(const o of model.props){const s=art(o.gid,o.width,o.height);foreground.push({s,x:o.x,y:o.y-o.height,depth:o.y})}
 foreground.sort((a,b)=>a.depth-b.depth)
 const tracker=new CampusTracker(model),cache=new Map()
 tracker.sync(v.roster,v.rooms)
 const start=campusHumanPosition&&model.walkable(campusHumanPosition.x,campusHumanPosition.y)?campusHumanPosition:model.spawn
 const human={kid:{...(v.me||sample().me),name:'人类试玩'},cell:{...start},shown:{...start},route:[],motion:null,flip:false}
 let mode='observe',following=v.me?.here?v.me.id:null,selected=null,camera={x:0,y:0},closed=false,raf=0,syncTimer=0,width=W
 const now=()=>performance.now()
 function pop(a,text,time=1350){a.bubble=text;a.until=now()+time;wake()}
 function hop(){
  if(mode!=='human'||now()<(human.jumped??-500)+480)return
  human.jumped=now();wake()
 }
 let reaction=0
 run.setAttribute('aria-pressed','false')
 run.onclick=()=>{
  human.running=!human.running
  run.setAttribute('aria-pressed',String(human.running))
  run.textContent=human.running?'走路':'跑步'
  pop(human,human.running?'快跑！':'慢走')
 }
 jump.onclick=hop
 react.onclick=()=>pop(human,['开心','好奇','惊讶','困困'][reaction++%4])
 function arrive(){
  if(human.toy){human.toy=null;hop();pop(human,'好玩！');updateStatus('摸了摸玩具，开心地跳了起来。')}
  else {const door=model.at(human.cell);if(door)pop(human,'到了！');updateStatus()}
 }
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
 function setWidth(w){
  width=Math.round(clamp(w,Math.min(256,W),W))
  canvas.width=width;canvas.height=width===W?H:Math.min(H,Math.round(width*(window.matchMedia('(max-width:600px)').matches?1.12:H/W)))
  ctx.imageSmoothingEnabled=false
  camera.x=clamp(camera.x,0,W-canvas.width);camera.y=clamp(camera.y,0,H-canvas.height)
 }
 function centerOn(p){
  camera.x=clamp(Math.round((p.x+.5)*T-canvas.width/2),0,W-canvas.width)
  camera.y=clamp(Math.round((p.y+.5)*T-canvas.height/2),0,H-canvas.height)
 }
 function getFollow(){return mode==='human'?human:tracker.actors.get(following)}
 function sprite(a,t){
  const k=a.kid,signature=JSON.stringify([k.skin,k.look])
  let frames=cache.get(signature)
  if(!frames){frames=[0,1,2,3].map(frame=>pic(outfit(k),frame));cache.set(signature,frames)}
  return frames[jumpHeight(a,t)>3?1:a.motion?[1,0,3,0][Math.floor(t/(a.running?60:90))%4]:0]
 }
 function moving(a){return !!(a.motion||a.route.length)}
 function drawMap(t=now()){
  const target=getFollow()
  if(following&&target&&width<W)centerOn(target.shown)
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false
  ctx.drawImage(backdrop,camera.x,camera.y,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
  const bubbles=[]
  const chars=[...tracker.actors.values()].filter(a=>moving(a))
  if(mode==='human')chars.push(human)
  const pieces=foreground.filter(q=>q.s&&q.x+q.s.w>=camera.x&&q.y+q.s.h>=camera.y&&q.x<camera.x+canvas.width&&q.y<camera.y+canvas.height).map(q=>({...q,kind:'tile'}))
  for(const a of chars){
   const x=(a.shown.x+.5)*T,y=(a.shown.y+1)*T
   if(x>=camera.x-40&&x<=camera.x+canvas.width+40&&y>=camera.y-40&&y<=camera.y+canvas.height+40)
    pieces.push({kind:'actor',a,x,y,depth:y})
  }
  pieces.sort((a,b)=>a.depth-b.depth)
  for(const q of pieces){
   if(q.kind==='tile'){paint(ctx,q.s,q.x-camera.x,q.y-camera.y);continue}
   const a=q.a,sx=Math.round(q.x-camera.x),sy=Math.round(q.y-camera.y)
   ctx.fillStyle='#3c583c66';ctx.beginPath();ctx.ellipse(sx,sy-2,7,3,0,0,Math.PI*2);ctx.fill()
   const lift=jumpHeight(a,t)+(a.motion&&a.running?Math.abs(Math.round(2*Math.sin(t/74))):0)
   if(a.until>t)bubbles.push({x:sx,y:sy-lift-45,text:a.bubble})
   ctx.save();ctx.translate(sx,sy-lift);if(a.flip)ctx.scale(-1,1);ctx.drawImage(sprite(a,t),-18,-34,36,36);ctx.restore()
   if(a===target){ctx.strokeStyle='#7047a7';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy-15,12,0,Math.PI*2);ctx.stroke()}
  }
  const font=width>700?24:width>450?18:12
  ctx.font='bold '+font+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  for(const o of model.portals){
   const xx=(o.x+.5)*T-camera.x,yy=(o.y+.5)*T-camera.y+(width>700?22:10)
   if(xx<0||yy<0||xx>canvas.width||yy>canvas.height)continue
   const count=[...tracker.actors.values()].filter(a=>a.room===o.id&&!moving(a)).length
   const label=o.name+(count?' · '+count:'')
   const tw=Math.ceil(ctx.measureText(label).width)+font
   ctx.fillStyle=selected?.id===o.id?'#ffe7a5':'#fff5de';ctx.strokeStyle='#765b48';ctx.lineWidth=width>700?2:1
   ctx.fillRect(xx-tw/2,yy-font/2-3,tw,font+6);ctx.strokeRect(xx-tw/2,yy-font/2-3,tw,font+6)
   ctx.fillStyle='#483450';ctx.fillText(label,xx,yy)
  }
  for(const b of bubbles){
   ctx.font='bold 11px sans-serif'
   const w=Math.ceil(ctx.measureText(b.text).width)+12,x=clamp(b.x,w/2+1,canvas.width-w/2-1),y=Math.max(11,b.y)
   ctx.fillStyle='#fffaee';ctx.fillRect(x-w/2,y-9,w,18)
   ctx.lineWidth=1;ctx.strokeStyle='#543450';ctx.strokeRect(x-w/2,y-9,w,18)
   ctx.fillStyle='#543450';ctx.fillText(b.text,x,y)
  }
 }
 function updateStatus(message){
  const a=getFollow(),atHuman=mode==='human'&&!moving(human)?model.at(human.cell):null
  const chosen=mode==='human'?atHuman:selected||(!a||moving(a)?null:model.portals.find(p=>p.id===a.room))
  enter.disabled=!chosen;enter.textContent=chosen?'查看'+chosen.name:'查看房间'
  if(mode==='human')status.textContent=message||(atHuman?'已到'+atHuman.name+'门口，可以进入。':'试玩位置 '+human.cell.x+'，'+human.cell.y)
  else status.textContent=message||(selected?'查看'+selected.name+' · 不改变小机位置':a?(moving(a)?a.kid.name+' 自主前往 '+v.rooms[a.room]:a.kid.name+' 正在 '+v.rooms[a.room]):'校园全景 · 你可以拖动视角或查看房间')
 }
 let selectorSignature=''
 function syncStudents(){
  tracker.sync(v.roster,v.rooms)
  for(const a of tracker.actors.values()){
   if(moving(a)&&!a.inTransit)pop(a,String(a.kid.mood||'出发').slice(0,5))
   a.inTransit=moving(a)
  }
  const list=[...tracker.actors.values()].map(a=>[a.kid.id,a.kid.name]),sig=JSON.stringify(list)
  if(sig!==selectorSignature){
   selectorSignature=sig;selector.replaceChildren()
   const empty=document.createElement('option');empty.value='';empty.textContent='选择在园小机';selector.append(empty)
   for(const [id,name] of list){const o=document.createElement('option');o.value=id;o.textContent=name;selector.append(o)}
   selector.value=following||''
  }
  const own=v.me?.id
  follow.disabled=mode==='observe'&&(!own||!tracker.actors.has(own))&&!(v.role==='admin'&&selector.value)
  if(mode==='observe'&&following&&!tracker.actors.has(following)){following=null;selector.value=''}
  if(mode==='observe')updateStatus()
 }
 function wake(){if(!raf)raf=requestAnimationFrame(tick)}
 function tick(t){
  raf=0;if(closed||!root.isConnected||!dlg.open){stop();return}
  let active=false
  for(const a of tracker.actors.values()){const was=moving(a);advanceCampusActor(a,t);active ||= moving(a)||a.until>t;if(was&&!moving(a)&&a.kid.id===following)updateStatus()}
  if(mode==='human'){
   const was=moving(human);advanceCampusActor(human,t);active ||= moving(human)||human.until>t||t<(human.jumped??-500)+480
   campusHumanPosition={...human.cell};if(was&&!moving(human))arrive()
  }
  drawMap(t);if(active)wake()
 }
 function stop(){closed=true;if(raf)cancelAnimationFrame(raf);raf=0;clearInterval(syncTimer)}
 function setMode(next){
  mode=next;selected=null
  if(next==='human'){
   modeBtn.textContent='返回 AI 旁观';tip.textContent='人类路线试玩 · 点击地面自动寻路，点玩具互动，空格跳跃'
   following='human';controls.hidden=false;selector.hidden=true;follow.disabled=false;follow.textContent='跟随试玩角色';setWidth(384);centerOn(human.shown)
  }else{
   human.toy=null;human.until=0;human.jumped=null;human.route=[];human.motion=null;human.shown={...human.cell}
   modeBtn.textContent='人类路线试玩';tip.textContent='AI 旁观 · 拖动或双指平移缩放；点击建筑查看，不能指挥小机'
   following=v.me?.here?v.me.id:null;controls.hidden=true;selector.hidden=v.role!=='admin'
   follow.textContent='跟随自家小机';setWidth(following?384:W);if(following&&getFollow())centerOn(getFollow().shown)
  }
  syncStudents();selector.value=following||'';updateStatus();drawMap();wake()
 }
 function humanNavigate(goal){
  if(mode!=='human')return
  const from=human.motion?human.motion.to:human.cell,portal=model.portalFor(goal),next=model.route(from,portal||goal)
  if(!next){updateStatus('那里走不过去，换个目标吧。');return}
  human.toy=null;human.route=next;if(!next.length&&!human.motion){updateStatus();return}
  following='human';if(width===W)setWidth(384)
  updateStatus('试玩角色正在前往'+(portal?portal.name:'目标位置')+'…');wake()
 }
 function humanStep(dx,dy){
  if(mode!=='human')return
  const from=human.motion?human.motion.to:human.cell;human.toy=null;human.route=[]
  const to={x:from.x+dx,y:from.y+dy}
  if(!model.walkable(to.x,to.y)){updateStatus('这里不能走。');return}
  human.route=[to];following='human';updateStatus();wake()
 }
 function selectPlace(place){
  if(mode==='human'){humanNavigate(place);return}
  selected=place;following=null;setWidth(384);centerOn(place);updateStatus();drawMap()
 }
 function inspect(goal){
  if(mode==='human'){
   const toy=model.props.find(p=>goal.x*T>=p.x&&goal.x*T<p.x+p.width&&goal.y*T>=p.y-p.height&&goal.y*T<p.y)
   if(!toy){humanNavigate(goal);return}
   const path=toyRoute(model,human.motion?.to||human.cell,toy)
   if(!path){updateStatus('玩具旁边没有可走的路。');return}
   human.route=path;human.toy=toy;following='human';setWidth(384)
   if(!moving(human))arrive()
   else updateStatus('正在去玩具旁边…')
   wake();return
  }
  const place=model.portalFor(goal)
  if(place)selectPlace(place)
  else{following=null;selected=null;updateStatus('只移动镜头，不改变小机行动。');drawMap()}
 }
 function enterRoom(){
  const target=getFollow()
  const o=mode==='human'?(!moving(human)&&model.at(human.cell)):selected||(!target||moving(target)?null:model.portals.find(p=>p.id===target.room))
  if(!o)return;campusStop();go('room:'+o.id)
 }
 function screenToWorld(clientX,clientY){
  const b=canvas.getBoundingClientRect(),scale=Math.min(b.width/canvas.width,b.height/canvas.height)
  return {x:(clientX-b.left-(b.width-canvas.width*scale)/2)/scale+camera.x,y:(clientY-b.top-(b.height-canvas.height*scale)/2)/scale+camera.y,scale}
 }
 function manualPan(dx,dy){
  following=null;selected=null
  camera.x=clamp(camera.x-dx,0,W-canvas.width);camera.y=clamp(camera.y-dy,0,H-canvas.height)
  updateStatus();drawMap()
 }
 function manualZoom(factor){
  following=null
  const center={x:(camera.x+canvas.width/2)/T-.5,y:(camera.y+canvas.height/2)/T-.5}
  setWidth(width*factor);centerOn(center);updateStatus();drawMap()
 }
 const pointers=new Map();let dragged=false
 canvas.addEventListener('pointerdown',e=>{if(!pointers.size)dragged=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);if(pointers.size>1)dragged=true})
 canvas.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return
  const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1]
  const dx=e.clientX-old.x,dy=e.clientY-old.y
  if(other){
   const prev=Math.hypot(old.x-other.x,old.y-other.y),now=Math.hypot(e.clientX-other.x,e.clientY-other.y)
   if(prev>8&&now>8)manualZoom(prev/now)
   const {scale}=screenToWorld(e.clientX,e.clientY);manualPan(dx/scale/2,dy/scale/2);dragged=true
  }else if(dragged||Math.hypot(dx,dy)>3){
   const {scale}=screenToWorld(e.clientX,e.clientY);manualPan(dx/scale,dy/scale);dragged=true
  }
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 })
 canvas.addEventListener('pointerup',e=>{
  if(!pointers.has(e.pointerId))return
  pointers.delete(e.pointerId)
  if(!dragged&&!pointers.size){
   const {x,y}=screenToWorld(e.clientX,e.clientY),font=width>700?24:width>450?18:12
   const label=model.portals.find(o=>Math.abs(x-(o.x+.5)*T)<font*(o.name.length+1)/2&&Math.abs(y-(o.y+.5)*T-(width>700?22:10))<font/2+4)
   inspect(label||{x:Math.floor(x/T),y:Math.floor(y/T)});canvas.focus({preventScroll:true})
  }
 })
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);dragged=true})
 canvas.addEventListener('wheel',e=>{e.preventDefault();manualZoom(e.deltaY>0?1.15:.87)},{passive:false})
 canvas.addEventListener('keydown',e=>{
  const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}
  if(e.code==='Space'&&mode==='human'){e.preventDefault();hop()}
  else if(directions[e.key]){e.preventDefault();const [dx,dy]=directions[e.key];if(mode==='human')humanStep(dx,dy);else manualPan(-dx*32,-dy*32)}
  else if(e.key==='Enter'){e.preventDefault();enterRoom()}
  else if(e.key==='+'||e.key==='='){e.preventDefault();manualZoom(.8)}
  else if(e.key==='-'){e.preventDefault();manualZoom(1.25)}
 })
 modeBtn.addEventListener('click',()=>setMode(mode==='human'?'observe':'human'))
 zoom.addEventListener('click',()=>{following=null;selected=null;setWidth(W);updateStatus();drawMap()})
 follow.addEventListener('click',()=>{
  following=mode==='human'?'human':v.me?.here?v.me.id:selector.value||null;selected=null
  if(getFollow()){setWidth(384);centerOn(getFollow().shown);selector.value=following;updateStatus();drawMap()}
 })
 selector.addEventListener('change',()=>{if(mode==='observe'&&v.role==='admin'&&tracker.actors.has(selector.value)){following=selector.value;selected=null;setWidth(384);centerOn(getFollow().shown);updateStatus();drawMap()}})
 enter.addEventListener('click',enterRoom)
 campusStop=stop;dlg.addEventListener('close',stop,{once:true})
 syncTimer=setInterval(()=>{if(!root.isConnected||!dlg.open){stop();return}syncStudents();wake()},300)
 setMode('observe')
}
