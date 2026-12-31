// LittleBots • the morning post
(()=>{
const cover=document.getElementById('arrival'),sky=document.getElementById('arrivalSky'),q=sky.getContext('2d')
const skip=document.getElementById('fast'),enter=document.getElementById('enterGarden'),again=document.getElementById('again')
const main=document.querySelector('main'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let start=null,ending=null,frame,done=false,active=false
let first=Math.floor(Math.random()*8),second=(first+3)%8
const round=Math.round,clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>(n=clamp(n),n*n*(3-2*n))
function block(x,y,w,h,color){q.fillStyle=color;q.fillRect(round(x),round(y),round(w),round(h))}
function disc(x,y,a,b,color){
 for(let j=-b;j<=b;j++){let d=round(a*Math.sqrt(1-j*j/b/b));block(x-d,y+j,d*2+1,1,color)}
}
const plum='#604158',paper='#fff9df',rose='#e77857',dark='#a55744'
const font={L:[16,16,16,16,16,16,31],i:[4,0,12,4,4,4,14],t:[0,8,30,8,8,9,6],l:[12,4,4,4,4,4,14],e:[0,0,14,17,31,16,15],B:[30,17,17,30,17,17,30],o:[0,0,14,17,17,17,14],s:[0,0,15,16,14,1,30]}
function brand(x,y,z){
 let glyphs=[],w=0
 for(let c of 'LittleBots'){
  let narrow='il'.includes(c)
  font[c].forEach((r,j)=>{for(let i=0;i<5;i++)if(r&(16>>i))glyphs.push([w+i-(narrow?1:0),j])})
  w+=narrow?4:6
 }
 for(let [b,d,color] of [[2,3,plum],[2,0,plum],[0,0,paper]]){
  for(let [i,j] of glyphs)block(x+(i-(w-1)/2)*z-b,y+j*z+d-b,z+2*b,z+2*b,color)
 }
 for(let [i,j] of glyphs)if(j===6)block(x+(i-(w-1)/2)*z,y+j*z+z-1,z,1,'#ffce8a')
}
function plane(x,y,a){
 q.save();q.translate(round(x),round(y));q.rotate(a);q.scale(1.5,1.5)
 const pix=['                     11','                 111121','             111122221','         111122222231','     111122222222331',' 111122222222233341','12222222223334441',' 111222333444441','    11143344441','       1433441','       143131','       131 1','       11']
 pix.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!==' ')block(i-11,j-6,1,1,['',plum,'#fffef3','#ffbe8a','#f28263'][+row[i]])})
 q.restore()
}
// Composite each backpack with the original back-facing frame before scaling.
const walker=document.createElement('canvas')
walker.width=walker.height=64
const brush=walker.getContext('2d',{willReadFrequently:true})
const minis=new Map()
function crisp(key,size){
 if(size>=56)return walker
 if(minis.has(key))return minis.get(key)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d'),data=brush.getImageData(0,0,64,64).data,img=ctx.createImageData(size,size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let colors=new Map(),score=0,best=-1
 for(let v=Math.round(y*64/size);v<Math.round((y+1)*64/size);v++)for(let u=Math.round(x*64/size);u<Math.round((x+1)*64/size);u++){
 let i=(v*64+u)*4;if(!data[i+3])continue
 let rgb=data[i]*65536+data[i+1]*256+data[i+2],n=(colors.get(rgb)||0)+(data[i]+data[i+1]+data[i+2]<290?1.25:1)
 colors.set(rgb,n);if(n>score){best=i;score=n}
 }
 if(best>=0)img.data.set(data.subarray(best,best+4),(y*size+x)*4)
 }
 ctx.putImageData(img,0,0);minis.set(key,canvas);return canvas
}
function paint(t,leave=0){
 let W=sky.width,H=sky.height,X=round(W/2),T=round(H*.61),G=round(H*.765)
 let z=Math.min(.465,H*(W>H?.000765:.000788)),cam=round(H*1.11*(1-smooth((t-.95)/2.25)))
 q.imageSmoothingEnabled=false
 let colors=['#79c6e8','#8cd2ed','#a0dff1','#b7e8f1','#d8f3eb','#fff5d3']
 colors.forEach((k,i)=>block(0,i*H*.097+cam*.29-H*.035,W,H+1,k))
 block(0,0,W,cam*.29,'#79c6e8')
 let sunX=round(X+Math.min(W*.34,164)),sunY=round(H*.24+cam*.25)
 disc(sunX,sunY,22,22,'#ffefb9');disc(sunX,sunY,18,18,'#ffdb81')
 for(let j=-2;j<3;j++)for(let i=0;i<Math.ceil(W/132)+2;i++){
  let u=(i*147+71*j+W+160+t*(j+2))%(W+160)-80,v=round(H*(.095+j*.14)+Math.sin(72*i+j)*17+cam*.35)
  for(let [off,c] of [[3,'#c4e5ec'],[0,'#fffcdf']]){
   for(let [r,k] of [[-19,9],[-7,15],[6,13],[19,7]])disc(u+r,v+off,k,k,c)
   block(u-33,v+off,66,6,c);block(u-39,v+off+4,80,3,c)
  }
 }
 for(let i=0;i<4;i++){
  let u=(t*34+40+i*16)%(W+140)-60,v=H*.32-i*4+Math.sin(i+t*2)*4+cam*.43
  for(let k=-3;k<=3;k++)block(u+k,v+Math.round(Math.abs(k)*Math.sin(t*9+i)*.67),1,1,'#53647b')
 }
 q.save();q.translate(X,H*.59+cam);q.scale(1+leave*.65,1+leave*.65);q.translate(-X,-H*.59)
 for(let i=-40;i<W+60;i+=36)disc(i,T-8,43,round(47+15*Math.sin(i)),'#82bd94')
 block(0,T-13,W,H,'#a8d874')
 const path=y=>round(30+Math.max(0,y-T)*.47)
 for(let y=T-12;y<H;y++){let r=path(y);block(X-r-4,y,2*r+8,1,'#f6ba78');block(X-r,y,2*r,1,'#ffe1a1')}
 for(let i=1;i<2*W;i++){
  let x=i*137.37%W,y=round(T+((i*39.413)%(H-T)))
  if(Math.abs(x-X)<path(y))block(x,y,4,1,i%2?'#f8c887':'#fff0bf')
  else {block(x,y,3,1,'#80bd64');if(i%6===0){block(x,y-3,1,4,'#428756');disc(x,y-4,2,2,i%12?paper:'#ff9470');block(x,y-4,1,1,'#fca54f')}}
 }
 let w=round(1536*z),h=round(1104*z),x=X-round(w/2),y=T-round(445*z)
 for(let i of [2,3])q.drawImage(layers[i],x,y,w,h)
 updateClock();q.drawImage(dial,x+round(w*708/1536),y+round(h*64/1104),round(w*120/1536),round(h*120/1104))
 function tree(u,v,a,i){
  block(u-5,v-a*.5,10,a*.5,'#975638');block(u-3,v-a*.5,4,a*.5,'#cb8051')
  q.drawImage(layers[4+i%3],round(u-a/2+Math.sin(t*1.6+i)*1.4),round(v-a),a,a)
 }
 for(let h of [-1,1]){
  for(let i=0;i<W/2;i+=53)tree(X+h*(Math.min(155,W*.39)+i),T+18+Math.sin(i)*6,round(H*.23),i+1)
  for(let i=0;i<W/2;i+=10){
   let u=X+h*(64+i)
   disc(u,G-12,11,14,'#4c9556');disc(u,G-16,10,12,'#74bb58');disc(u-2,G-21,7,6,'#a9d959');block(u-2,G-22,3,3,i%3?'#ffaf74':paper)
  }
 }
 function fence(left,right,gate){
  let h=gate?31:25
  for(let v of [G-19,G-6]){block(left,v,right-left,5,dark);block(left,v,right-left,3,'#edaf73')}
  for(let u=left;u<right-4;u+=8){
   block(u,G-h,7,h,dark);block(u+1,G-h-1,5,h,gate?'#e78b5f':paper);block(u+2,G-h-2,3,2,paper);block(u+1,G-h+1,2,h-3,gate?'#ffbc70':'#ffe5ae')
  }
 }
 fence(X-Math.ceil(W/16)*8,X-53,false);fence(X+55,X+W/2,false)
 let shift=round(54*smooth((t-2.55)/.75))
 fence(X-56-shift,X-shift,true);fence(X+shift,X+shift+56,true)
 for(let h of [-1,1]){
  let u=X+54*h
  block(u-9,G-39,18,42,dark);block(u-7,G-37,14,38,'#ffd294')
  for(let i=0;i<5;i++)block(u-7,G-i*7-2,14,1,'#e89362')
  block(u-12,G-43,24,7,dark);block(u-11,G-42,22,4,rose);disc(u,G-48,5,5,dark);disc(u,G-49,4,4,'#fff8c0')
 }
 for(let i of [0,1]){
  const f=clamp((t-2.73-i*.24)/1.95),v=round(G+72-f*(G+72-T-20-i*11))
  // Project both children onto the path at their own foot positions.
  const depth=path(v)/path(G+72),size=round(68*Math.pow(depth,.80))
  const u=X+(i?1:-1)*round(path(v)*.38),k=f===1?1:Math.floor(t*1000/180)%4
  disc(u,v,round(13*depth),Math.max(1,round(2*depth)),'#ae705949')
  brush.clearRect(0,0,64,64)
  brush.drawImage(pics[i?second:first],64*k,192,64,64,0,0,64,64)
  const b=43+(k%2)
  brush.fillStyle=plum;brush.fillRect(26,b,12,11)
  brush.fillStyle=i?'#80c1dc':'#e98052';brush.fillRect(27,b+1,10,9)
  brush.fillStyle=paper;brush.fillRect(28,b+2,8,2)
  brush.fillStyle='#ffe885';brush.fillRect(31,b+5,2,2)
  q.drawImage(crisp([i,k,size].join("-"),size),u-round(size/2),v-round(63*size/64),size,size)
 }
 for(let h of [-1,1])tree(X+round(h*(W*.49+8)),H+26,round(H*.27),1+h)
 q.restore()
 // A straight approach and departure share the same tangent at the bottom
 // of a full circle. Keep its centre fixed while the plane travels around it.
 const radius=Math.min(W*.223,H*.177),slope=-.32
 const cx=W*.48,cy=H*.385,tx=Math.cos(slope),ty=Math.sin(slope)
 const bx=cx-radius*ty,by=cy+radius*tx
 const before=(bx+22)/tx,lap=Math.PI*2*radius,after=(W+22-bx)/tx
 function flight(d){
  if(d<0||d>lap){
   let u=d<0?d:d-lap
   return [bx+tx*u,by+ty*u,slope]
  }
  const a=slope-d/radius
  return [cx-radius*Math.sin(a),cy+radius*Math.cos(a),a]
 }
 const d=t<.86?before*(t/.86-1):t<2.46?lap*(t-.86)/1.6:lap+after*(t-2.46)/.77
 if(t<3.8){
  const spacing=Math.max(7,round(radius/6))
  for(let k=Math.floor(Math.min(d-9,lap+after)/spacing);k*spacing>Math.max(-before,d-lap*1.15);k--){
   let [x,y]=flight(k*spacing)
   q.globalAlpha=clamp((3.8-t)*1.9)*clamp((lap*1.15-d+k*spacing)/40)
   block(x-1,y,4,2,'#6c96af');block(x-1,y-1,4,2,paper)
  }
  q.globalAlpha=1
  let [x,y,a]=flight(d)
  plane(x,y,a+.46)
 }
 let title=smooth((t-3.15)/.65)
 if(title>0){
  q.globalAlpha=title*(1-leave)
  let size=Math.max(2,Math.min(5,Math.floor((W-18)/55),Math.floor(H/97)))
  brand(X,round(H*(W>H?.074:.104)-(1-title)*14),size)
  q.globalAlpha=1
 }
}
function fit(){
 let H=innerWidth<innerHeight?Math.max(462,Math.round(205*innerHeight/innerWidth)):352
 sky.height=H;sky.width=Math.round(innerWidth*H/innerHeight)
}
function finish(){
 cancelAnimationFrame(frame);active=false;cover.hidden=true;main.inert=false;document.body.classList.remove('arriving')
 try{localStorage.setItem('littlebots.arrival.1','seen')}catch{}
 resize();last=performance.now();requestAnimationFrame(loop)
}
function render(now){
 if(start===null)start=now
 let t=(now-start)/1000,leave=ending===null?0:smooth((now-ending)/480)
 if(leave===1){finish();return}
 paint(reduced?5.2:t,leave)
 cover.classList.toggle('named',t>=3.5||reduced)
 if(!done&&(t>=4.78||reduced)){
  done=true;skip.hidden=true;enter.hidden=again.hidden=false
 }
 if(!reduced||ending!==null)frame=requestAnimationFrame(render)
}
function replay(){
 cancelAnimationFrame(frame);done=false;start=ending=null;enter.hidden=again.hidden=true;skip.hidden=false
 cover.classList.remove('named','leaving');frame=requestAnimationFrame(render)
}
skip.onclick=finish;again.onclick=replay
enter.onclick=()=>{if(reduced)return finish();if(ending===null){ending=performance.now();cover.classList.add('leaving')}}
window.addEventListener('resize',()=>{if(active){fit();if(reduced)paint(5.2)}})
window.beginArrival=()=>{
 let seen=false
 try{seen=localStorage.getItem('littlebots.arrival.1')==='seen'}catch{}
 if((location.hash||seen)&&!new URLSearchParams(location.search).has('opening')){requestAnimationFrame(loop);return}
 active=true;main.inert=true;document.body.classList.add('arriving');cover.hidden=false;fit();replay()
}
})()
