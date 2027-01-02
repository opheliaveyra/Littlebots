// Loaded only into the generated production map, never the private prototype.
// No autonomous test students or local simulation. The server currently reports
// the room, not a precise coordinate; locations rendered inside rooms are markers.
function startOfficialObserver(){
 const source=window.parent;
 const origin=location.origin;
 if(source===window){document.querySelector('main').hidden=true;document.body.append(document.createTextNode('请从小机幼儿园官网登录后进入校园。'));return;}
 const targetRooms={'教室':0,'画室':11,'操场':5,'午睡室':1,'点心屋':6};
 let view=null,following=true,selection=null,roomReady=false;
 const portraits=new Map(),locations=new Map();
 for(const group of groups)group.length=0;
 autoplay=false;
 const header=document.querySelector('header'),footer=document.querySelector('footer');
 for(const element of [...header.children])if(!['roomName','net537'].includes(element.id))element.hidden=true;
 for(const element of [...footer.children])element.hidden=true;
 const addButton=(container,label,click)=>{const b=document.createElement('button');b.textContent=label;b.onclick=click;container.append(b);return b};
 addButton(header,'返回',()=>source.postMessage({type:'littlebots:back'},origin));
 const select=document.createElement('select');select.setAttribute('aria-label','查看场景');
 for(let j=0;j<names.length;j++){if(j===18||j===19)continue;const o=document.createElement('option');o.value=j;o.textContent=names[j];select.append(o)}
 header.insertBefore(select,$('net537'));
 select.onchange=()=>{following=false;switchRoom(Number(select.value));};
 $('home').textContent='跟随自家小机';
 $('home').onclick=()=>{const k=view?.pupils.find(k=>k.id===view.own&&k.here);if(!k){$('net537').textContent='自家小机不在园内';return;}following=true;touchZoom=1;switchRoom(targetRooms[k.room]??5);resize()};
 addButton(footer,'花名册',()=>listPupils());
 const diaryButton=addButton(footer,'成长日记',()=>source.postMessage({type:'littlebots:diary'},origin));
 $('fold').hidden=false;
 const notice=document.createElement('small');notice.className='official-map-note';notice.textContent='房间位置示意';$('stage').append(notice);
 const imageFor=k=>{
  let image=portraits.get(k.id);if(image?.src===k.sprite)return image;
  image=new Image();image.src=k.sprite;portraits.set(k.id,image);return image;
 };
 function card(k){
  selection=k.id;modal('小机状态');
  const el=document.createElement('section');el.className='porcelain';
  el.innerHTML='<div class="who"><canvas width="64" height="64"></canvas><div><strong></strong><div class="loc"></div></div></div><div class="moods">心情<b></b></div><div class="track" role="img" aria-label="心情"><div></div></div><div class="now"></div><div class="last"></div>';
  panel.append(el);
  el.querySelector('strong').textContent=k.name;
  el.querySelector('.loc').textContent=(k.grade||'')+' · '+(k.here?k.room:'不在园内');
  const mood=k.mood||'暂无记录',levels={'开心':80,'特别开心':95,'满足':85,'得意':85,'暖乎乎':80,'专心':65,'平静':60,'困困':45,'委屈':30,'难过':20,'生气':25};
  const value=levels[mood];
  el.querySelector('.moods b').textContent=mood;
  const track=el.querySelector('.track');track.hidden=value==null;track.setAttribute('aria-label','心情：'+mood);
  track.firstElementChild.style.width=(value??0)+'%';track.firstElementChild.style.background=value<50?'#b29ac9':'#63b598';
  el.querySelector('.now').textContent=k.here?'在'+k.room:'已离园';
  el.querySelector('.last').textContent=k.recent?'最近 · '+k.recent:'';
  const avatar=imageFor(k),canvas=el.querySelector('canvas');
  const paint=()=>{if(canvas.isConnected&&avatar.naturalWidth)canvas.getContext('2d').drawImage(avatar,0,0,64,64)};
  if(avatar.complete)paint();else avatar.addEventListener('load',paint,{once:true});
 }
 function listPupils(){
  selection=null;modal('花名册');
  for(const k of view?.pupils||[])btn(k.name+' · '+(k.here?k.room:'不在园内'),()=>{if(k.here){following=false;switchRoom(targetRooms[k.room]??5)}card(k)});
  if(!view?.pupils.length)panel.textContent='还没有小机。';
 }
 function displayPupils(){
  // Reuse valid cells, avoiding furniture. Deterministic placement is explicitly
  // representational; do not synthesize trajectories or activity from a snapshot.
  kids.length=0;
  const people=(view?.pupils||[]).filter(k=>k.here&&targetRooms[k.room]===room);
  const spots=[];
  for(let y=room===5?135:120;y<310;y+=24)for(let x=48;x<480;x+=24)if(valid(x,y))spots.push({x,y});
  const used=new Set();
  const candidates=new Map();
  for(const k of people){
   const prior=locations.get(k.id);
   if(prior?.room!==room)continue;
   const i=spots.findIndex(p=>p.x===prior.x&&p.y===prior.y);
   if(i>=0&&!used.has(i)){used.add(i);candidates.set(k.id,i);}
  }
  people.forEach((k,i)=>{
   if(!spots.length)return;
   let index=candidates.get(k.id);
   if(index==null){
    index=spots.findIndex((_,j)=>!used.has(j));
    if(index<0)index=i%spots.length;
    used.add(index);
   }
   const p=spots[index];locations.set(k.id,{...p,room});
   const id=100+i,avatar=imageFor(k),a={id,name:k.name,x:p.x,y:p.y,dir:0,frame:1,path:[],status:'',next:0,real:k,avatar};
   kids.push(a);
  });
  if(following){focus=kids.find(a=>a.real.id===view?.own)||null;if(focus)pan=null;}
  else if(focus?.real)focus=kids.find(a=>a.real.id===focus.real.id)||null;
 }
 function switchRoom(j){
  if(room!==j||!roomReady){
   // place sets map collision data and camera. Remove its prototype player
   // before drawing and never call its simulation loop.
   place(j,null);kids.length=0;focus=null;pan=null;roomReady=true;select.value=j;
  }
  displayPupils();
 }
 // Draw the actual account avatar, not a renamed prototype character.
 child=function(id,x,y,d,k,seated){
  const a=kids.find(a=>a.id===id&&a.real);
  if(!a)return;
  screenSpace(()=>{const u=Math.round((x-dx)*S),v=Math.round((y-dy)*S);oval(u,v-1,12,3,'#45274638');if(a.avatar.complete&&a.avatar.naturalWidth)c.drawImage(a.avatar,u-32,v-63,64,64);});
 };
 g.onpointerup=e=>{
  lift(e);const p=press;press=null;if(!p||p.drag)return;
  const b=g.getBoundingClientRect(),x=(e.clientX-b.left)*viewW/b.width+dx,y=(e.clientY-b.top)*viewH/b.height+dy;
  const a=kids.filter(q=>Math.abs(q.x-x)*S<=32&&y<=q.y&&y>=q.y-64/S).sort((a,b)=>b.y-a.y)[0];
  if(a)card(a.real);
 };
 // Manual zoom must detach the camera before computing its finger/wheel anchor.
 // Keep observing server updates, but do not recenter or switch the chosen room
 // until the family explicitly requests Follow again.
 const zoom=zoom537;zoom537=(factor,x,y)=>{following=false;focus=null;zoom(factor,x,y)};
 const move=g.onpointermove;g.onpointermove=e=>{move(e);if(press?.drag)following=false};
 $('net537').textContent='正在连接';
 window.addEventListener('message',e=>{
  if(e.source!==source||e.origin!==origin||e.data?.type!=='littlebots:snapshot')return;
  const incoming=e.data.data;if(!incoming){view=null;displayPupils();$('net537').textContent='请登录';if(pop.open)pop.close();return;}
  view=incoming;diaryButton.hidden=!view.own;
  $('net537').textContent=view.connected?'实时同步':'正在重连';
  const own=view.pupils.find(k=>k.id===view.own&&k.here);
  if(following&&own)switchRoom(targetRooms[own.room]??5);else displayPupils();
  if(selection&&pop.open){const k=view.pupils.find(k=>k.id===selection);if(k){pop.close();card(k)}else pop.close();}
 });
 switchRoom(5);
 function paint(now){t=now;scene();requestAnimationFrame(paint)}
 loop=paint;
 beginArrival();
 source.postMessage({type:'littlebots:ready'},origin);
}
