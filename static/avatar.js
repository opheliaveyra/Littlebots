'use strict';
const atlas = {}
for (const [key,data] of Object.entries(packedLayers)) {
 const bytes=Uint8Array.from(atob(data), ch=>ch.charCodeAt(0))
 const view=new DataView(bytes.buffer)
 atlas[key]=[]
 for(let i=0;i<bytes.length;i+=5) atlas[key].push([view.getUint16(i),view.getUint32(i+1)&0xffffff])
}
const styles='碎发 狼尾 云朵卷 双丸子 短卷发 长直发 波波头 双马尾 高马尾 低双辫 公主切 侧麻花 丸子头 耳下短发 长卷发 小平头 刺猬头 侧马尾 蘑菇头 无发'.split(' ')
const ears='人类 猫耳 兔耳 熊耳 精灵 恶魔 天使 机械'.split(' '),acc='无 细框眼镜 蝴蝶结 发箍 小芽 星星夹 耳钉'.split(' '),wear='背带裤 水手服 画画围裙 连帽衫 蓬蓬裙 森林斗篷'.split(' ')
const expressions='自然 开心 微笑 困困 惊讶 委屈 生气 害羞 得意 哭泣'.split(' ')
const presets=[
['小葡萄',1,1,0,0,'373044','504960','9070bf','b6b9d3'],
['云朵',2,2,0,1,'a7cdee','4476aa','68abe3'],
['莓莓',3,7,2,2,'ef8995','8b4655','db475d'],
['布丁',4,3,0,3,'ac613c','643d3c','ecaa36'],
['金发女孩',5,0,3,4,'edb64c','3d82c8','f27492'],
['精灵新生',6,4,4,5,'6bc2a1','336663','44a38d']
].map(([name,h,e,a,w,hair,eye,cloth,streak])=>({name,h,e,a,w,hair,eye,cloth,streak:streak||'fff0b5',stripe:!!streak,skin:'ffcfaa',right:eye,odd:false,face:0,expression:0}))
function mix(c,d,p){return [0,2,4].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*(1-p)+parseInt(d.slice(i,i+2),16)*p).toString(16).padStart(2,'0')).join('')}
const hex=n=>n.toString(16).padStart(6,'0')
presets.forEach((p,i)=>Object.assign(p,{id:i,mole:!i,photo:false,face:i===2?4:0}))

presets.forEach((p,i)=>p.h=[13,18,3,15,5,6][i])
// Optional layer capture uses the same draw order as the game canvas.
function angelParts(o){
 // Existing angel saves predate separate equipment slots.
 return {halo:o.halo??(o.e===6),wings:o.wings??(o.e===6)}
}
function doll(o,frame=0,layers=null){
 const {halo,wings}=angelParts(o)
 let layer='hairBack'

 const px=Array(4096).fill(null)

 const {h,e,a,w,hair:H,eye:E,skin:S,cloth:C}=o,D='4b2e45',W='fff9e9',P='f3989b',Y='ffdb72',s=mix(S,'993840',.34),B=mix(H,D,.6),L=mix(H,W,.35)
 const expression=o.expression||0
 let lift=frame===1||frame===3?1:0
 function p(x,y,c){y-=lift;if(x>=0&&x<64&&y>=0&&y<64){
  px[y*64+x]=c
  if(layers)(layers[layer]??=Array(4096).fill(null))[y*64+x]=c
 }}
 function r(x,y,b,n,c){for(let i=0;i<b;i++)for(let j=0;j<n;j++)p(x+i,y+j,c)}
 function oval(x,y,b,n,c){for(let j=-n;j<=n;j++){let t=Math.round(b*Math.sqrt(1-(j/(n+.3))**2));r(x-t,y+j,2*t+1,1,c)}}
 function both(fn){fn(0);fn(1)}
 function shade(c,v){return v<133?mix(c,'310f29',Math.min(1,(133-v)/125)):mix(c,'fff5df',Math.min(1,(v-133)/140))}
 let wig=atlas['hair'+h]||[]
 function hair(back){for(let [k,c] of wig){let x=k%64,y=k>>6;if((y>29)!==back)continue
 let v=(c>>16)*.55+(c>>8&255)*.38+(c&255)*.07
 // Bend the highlight band and streak along each hairstyle.
 const lock=[-3,-2,1,-1,2,0,-2,1,2,-1,0,-3,2,1,-2,0,3,-2,1][h]
 const strand=x-25-lock-Math.round((16-y)*.28+Math.sin(y*.38))
 const lit=o.stripe&&y<23&&v>48&&(Math.abs(strand)<2||strand===3&&y<15)
 const band=y-Math.round(10+lock*.5+(x-32)**2*.024)
 const shine=band>=0&&band<2&&v>118&&x%6<4
 const tone=shade(lit?o.streak:H,v)
 p(x,y,shine?mix(tone,W,.29):mix(tone,v<100?'381d45':'ffcfaa',v<100 ? .14 : .055))}}
 hair(true)
 layer='wings'
 if(wings)both(j=>tile(13,32,
  'ddddd/dwwwwdddd/ dwwwwwwwddd/  dllwwwwwwwdd/  dwwllwwwwwwd/   dwwwllwwwld/    ddwwwllld/     dwwwwld/      ddwld/        dd',
  {d:'b185a4',l:'e4dffc',w:W},j))
 layer='outfit'
 let step=frame===1||frame===3
 for(let [k,c] of atlas['body'+(w+(step?6:0))]){
 let x=k%64,y=k>>6,R=c>>16,G=c>>8&255,A=c&255,f=hex(c)
 if(G>R*1.4&&G>A*1.3&&w!==5)continue
 if(R>G+12&&G>A+4&&G>118&&A>90&&R>200&&!(w===3&&G>A+64))f=mix(f,S,.28)
 else if(C!==presets[w].cloth&&Math.max(R,G,A)-Math.min(R,G,A)>18)f=shade(C,R*.3+G*.5+A*.2)
 p(frame===3?63-x:x,y+lift,f)}
 // Stitching and badges sit on the torso in both steps.
 const trim={d:mix(C,D,.68),h:mix(C,W,.58),w:W,y:Y,p:'f78788',c:C}
 const badges=[
  ' y     y / d     d /  ddddd  /  dhchd  /  dcwcd  /  dcccd  /   ddd   ',
  'ww     ww/ hw   wh /  hwywh  /  ddpdd  /   dpd   /   d d   ',
  ' w     w /  w   w  /   www   /         /  ddddd  /  dypwd  /  dcccd  /   ddd   ',
  ' wd   dw /  ddddd  /  dwwwd  / dwdwdwd / dwwpwwd /  dwwwd  /   ddd   ',
  'hww   wwh/  ww ww  /  hhphh  /   w w   /  w   w  / h  w  h /   h h   ',
  'hw     wh/ dh   hd /  dwywd  /   dyd   /    w    /   hdh   /  h d h  ']
 tile(28,33,badges[w],trim)
 layer='head'
 r(30,29,4,3,s)
 if(h===19){oval(32,20,11,12,'a46158');oval(32,20,10,11,S);oval(29,13,4,1,mix(S,W,.5))}
 oval(32,22,10,10,'a75751');oval(32,22,10,9,s);oval(32,22,9,9,S);oval(32,24,8,6,mix(S,W,.29))
 // The hair atlas is centered at 31.5. Bridge the cheek to its inner outline.
 for(let y=23;y<=31;y++){
  const edge=32-Math.round(10*Math.sqrt(1-((y-22)/10.3)**2))
  p(edge-1,y,y<28?s:'a75751')
 }
 layer='hairFront'
 hair(false)
 layer='ears'
 // The ear roots track the crown on each side independently.
 function tile(x,y,rows,palette,flip=false){
  rows.split('/').forEach((row,i)=>[...row].forEach((key,k)=>{
   if(palette[key])p(flip?64-x-k:x+k,y+i,palette[key])
  }))
 }
 const crown=x=>Math.min(12,...wig.filter(([k])=>Math.abs(k%64-x)<2).map(([k])=>k>>6))
 const shy=expression===7, smug=expression===8,cry=expression===9
 const blush=mix(S,'ff687c',.56),lip=mix(S,'882442',.75)
 const tired=frame===2||expression===3, sad=expression===5||cry, mad=expression===6
 const soft=tired||sad
 const fur={d:B,h:H,l:L,w:mix(H,W,.85),b:mix(H,B,.53),p:'ee8993',i:'ffc5b8',s:'ab5267'}
 both(j=>{
  const root=crown(j?42:22)
  function pair(x,y,rows,pal=fur){tile(x,y,rows,pal,j)}
  if(e===0||e===5||e===6)pair(19,23,' dd /dsss/dspp/dsps/ dss/  dd',{d:mix(s,D,.37),s:S,p:blush})
  if(e===1){
   const y=Math.max(1,root-4)
   if(soft)pair(11,y+4,'       ddddd/    dddllhhhh/  ddlwhhhhhh/ dlhhhbbhhhh/dhhbbsswwhh/dhbppiiwwb/dbpiiwwwb/ dbiwwbd/  dddd')
   else pair(12,y+1,
    '     ddddd/ ddddlllhhddd/dllwwwwllhhhhh/dhsspppsshhhhh/ dhpiiiiwwwbhh/ dhhpiwwwwbhh/  dhpiiiwwbh/   dhpiwwbh/    dhhwwbh/      dbbh/        hh')
  }
  if(e===2)pair(10,Math.max(1,root-5),
   '          dddd/        ddwwwwdd/       dwwllwwwld/      dwwwwwwllsb/     dwwwwlllbbd/     dwwwwllbd/    dwwwwllsd/   dwwwwillsd/   dwwwiiilsd/  dwwwiiiilsd/  dwwiiiilsd/ dwwwiiiilsd/ dwwiiiillsd/dwwwiiillsd/dwwiiiillsd/dwwiiillsd/dlwiiillsd/ dllillssd/  dllssdd/   dddd',
   {d:'965779',w:'fffcec',l:'ffeadb',i:'ffcabe',s:'e99caa',b:'c27a90'})
  if(e===3)pair(14,Math.max(1,root-6),
   '    ddddd/  ddhlllhdd/ dhllhhhhhhd/ dlhhbbbbhhd/dhhbbssssbhhd/dhhbpiiipbhhd/dhhbpiiipbhhd/dhhbppipbbhhd/ dhhbbbbhhhhd/ dhhhhhhhlhh/  dbbhhhhhh/    dbbbh',
   {...fur,h:mix(H,'ad633e',.38),b:mix(B,'783940',.45),l:mix(L,'ffcb88',.5)})
  if(e===4)pair(11,20,'dd/ ddddd/  dwwsdddd/   dsswwwssdd/    dpppppsss/     dsiiipps/      dssiiis/       ddssss/         ddd',
   {d:mix(s,D,.45),s:S,w:mix(S,W,.56),p:blush,i:mix(s,lip,.35)})
  if(e===5)pair(11,Math.max(1,root-2),
   '      ddddd/    ddlhhbhdd/   dlhhblhhbhd/  dhhbbhhbhbbd/  dhbhhbbhbbbd/ dhhbbddddbbd/ dbhbdd  ddd/dhbbd/ dbbd  d/ dbhhddbd/  dbbbbd/    ddd',
   {d:'3d203f',l:'efacc2',h:'a25685',b:'673460'})
  if(e===7)pair(13,14,
   ' d/ dl/ dl    dd/  db  dbd/  db dbbd/  ddddddd/ dbllllbbd/dblbbbbbld/dlbbaaaabd/dlbawwwabd/dlbabbaabd/dlbabbaabd/dlbawwwabd/dbbbaaaabd/ dbbbbbbd/  dddddd',
   {d:D,b:'55476d',a:'43dbee',l:mix(C,W,.5),w:'dcffff'})
 })
 layer='halo'
 if(halo){
  const y=Math.max(1,crown(32)-6)
  tile(21,y,'     ddddddddddddd/  dddwwwwyyyyywwwyddd/ dyyd             dyyd/dwy                 ywd/ dyyd             dyyd/  dddyyyywwwwyyywyddd/     ddddddddddddd',{d:'bd7136',y:Y,w:W})
  both(j=>tile(15,7,'  y/ ywy/yywyy/ ywy/  y',{y:Y,w:W},j))
 }
 layer='expression'
 // Eyes use local coordinates from the outside corner towards the nose.
 const smile=expression===2,joy=expression===1,wow=expression===4
 both(j=>{
  let x=j?37:27,c=j&&o.odd?o.right:E,dir=j?-1:1
  const dot=(i,y,v=D)=>p(x+i*dir,y,v)
  const line=(a,b,y,v)=>{for(let i=a;i<=b;i++)dot(i,y,v)}
  const cheek=joy||mad||smile||shy?blush:mix(S,blush,.68)
  line(-3,0,27,cheek);line(-2,-1,28,cheek)
  dot(-2,27,mix(cheek,W,.55))
  const brow=mix(B,s,.42)
  if(sad||mad){
   for(let i=-2;i<=2;i++)dot(i,20+(mad?1:-1)*Math.sign(i),brow)
  }else if(wow||joy||smile){
   line(-1,1,19,brow);dot(-2,20,brow);dot(2,20,brow)
  }else line(-1,1,20,brow)
  if(shy){line(-3,1,28,cheek);dot(-2,28,lip);dot(0,28,lip)}
  if(cry){
   line(-2,2,24);dot(-2,23);dot(2,23)
   for(let y=25;y<=29;y++){dot(-1,y,'79bfec');dot(-2,y,'cef7ff')}
   return
  }
  if(tired||joy||o.face===4&&j){
   let y=tired?25:23,dy=tired?-1:1
   line(-1,1,y);dot(-2,y+dy);dot(2,y+dy);dot(-3,y+dy)
   if(joy)line(-1,1,y+1)
   return
  }
  if(smug){line(-2,2,23);dot(-3,22);line(-1,1,24,c);dot(0,25,mix(c,D,.6));return}
  if(shy)x--
  if(o.face===3){
   line(-1,1,23);line(-1,1,24);line(-1,1,25,mix(c,D,.4));dot(-1,23,W)
   if(wow)dot(0,22)
  }else{
   const top=wow?21:smile?23:22
   const edge=mix(c,D,.75)
   line(-1,1,top);dot(-2,top+1);dot(2,top+1)
   for(let y=top+1;y<=25;y++){
    line(-2,2,y,edge);line(-1,1,y,c)
   }
   line(-1,1,26,mix(c,W,.38))
   dot(0,24,edge);dot(-1,top+1,W);dot(0,top+1,edge);dot(1,25,mix(c,W,.85))
   if(wow){dot(0,22,W);dot(-2,22);dot(2,22)}
   else if(mad){line(-2,-1,22);line(0,1,23);dot(2,24);dot(-3,21)}
   else if(sad){dot(-2,23);dot(-3,24);dot(2,22);dot(1,23,W)}
   else {
    line(-2,2,top)
    if(o.face===1){dot(-3,top-1);dot(-2,top-1);dot(-3,top)}
    else if(o.face===2){dot(-2,top,mix(S,W,.3));dot(-3,top+2);dot(-2,top+1)}
    else dot(-3,top)
   }
  }
  if(sad){line(-2,0,26,'86bedf');dot(-1,26,W);dot(-2,27,'95d8f6');dot(-2,28,'589fc9');dot(-2,29,'b9efff')}
 })
 const mouths=['     / ddd ','ddddd/drrrd/ ppp ','d   d/ ddd ','  d  / dpd /  d  ',' ddd / dwd / drd ',' d d /d d d',' d d /  d  / d d ','     /  d  ','    d/ ddd ',' ddd /drrrd/ddddd']
 tile(30,28,mouths[tired?3:expression]||mouths[0],{d:lip,r:'ca485c',p:'fb8886',w:'9b4250'})
 if(o.mole)p(39,27,D)
 layer='accessory'
 const gold={d:'ac5e37',y:Y,w:W}
 if(a===1)both(j=>tile(22,21,'  bbbbbbb/ b       b/ bw      b/ b       bb/ b       b/ b       b/  l     l/   lllll',{b:'67506b',l:'bb7880',w:W},j))
 if(a===2)both(j=>tile(25,halo?8:Math.max(3,crown(32)-1),
  ' dd/ dppdd/dplllpdd/dpprrrpp/dppppprr/drrpprpp/ drrddrr/  dd  rd/     drd',{d:'882649',p:'f95c77',r:'bd3152',l:'ffbaa0'},j))
 if(a===3){
  for(let i=-12;i<=12;i++){
   let y=Math.max(halo?8:4,crown(32)+1)+Math.round(i*i*.05)
   r(32+i,y,1,4,B);r(32+i,y+1,1,2,C);if(i%4===0)p(32+i,y+1,W)
  }
 }
 if(a===4)tile(26,halo?7:Math.max(1,crown(32)-5),'         dddd/        dllhd/ dddd  dllhhd/ dlwhhd dhhd/ dhllhdhd/  dhhhdh/     dh/     dh/     dh/     dd',{d:'426556',l:'cce974',h:'70ae57',w:W})
 if(a===5)tile(36,12,'   d/  dyd/dddwyddd/dywwyyyd/ dyyyyd/ dyyyyd/dyydyyd/dd  dd',gold)
 if(a===6)both(j=>tile(e===7?16:20,e===7?29:27,' d /dyd/ d /dwd/ y ',gold,j))
 return px
}
function pic(o,frame=0){const c=document.createElement('canvas');c.width=c.height=64;let g=c.getContext('2d');doll(o,frame).forEach((v,k)=>{if(v){g.fillStyle='#'+v;g.fillRect(k%64,k>>6,1,1)}});return c}
