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
const expressions='自然 开心 微笑 困困 惊讶 委屈 生气'.split(' ')
const presets=[
['小葡萄',1,1,0,0,'373044','504960','9070bf','b6b9d3'],
['云朵',2,2,0,1,'a7cdee','4476aa','68abe3'],
['莓莓',3,0,2,2,'ef8995','8b4655','db475d'],
['布丁',4,3,0,3,'ac613c','643d3c','ecaa36'],
['金发女孩',5,0,3,4,'edb64c','3d82c8','f27492'],
['精灵新生',6,4,4,5,'6bc2a1','336663','44a38d']
].map(([name,h,e,a,w,hair,eye,cloth,streak])=>({name,h,e,a,w,hair,eye,cloth,streak:streak||'fff0b5',stripe:!!streak,skin:'ffcfaa',right:eye,odd:false,face:0,expression:0}))
function mix(c,d,p){return [0,2,4].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*(1-p)+parseInt(d.slice(i,i+2),16)*p).toString(16).padStart(2,'0')).join('')}
const hex=n=>n.toString(16).padStart(6,'0')
presets.forEach((p,i)=>Object.assign(p,{id:i,mole:!i,photo:false,face:i===2?4:0}))

presets.forEach((p,i)=>p.h=[13,18,3,15,5,6][i])
function doll(o,frame=0){
 const px=Array(4096).fill(null)

 const {h,e,a,w,hair:H,eye:E,skin:S,cloth:C}=o,D='4b2e45',W='fff9e9',P='f3989b',Y='ffdb72',s=mix(S,'993840',.34),B=mix(H,D,.6),L=mix(H,W,.35)
 const expression=o.expression||0
 let lift=frame===1||frame===3?1:0
 function p(x,y,c){y-=lift;if(x>=0&&x<64&&y>=0&&y<64)px[y*64+x]=c}
 function r(x,y,b,n,c){for(let i=0;i<b;i++)for(let j=0;j<n;j++)p(x+i,y+j,c)}
 function oval(x,y,b,n,c){for(let j=-n;j<=n;j++){let t=Math.round(b*Math.sqrt(1-(j/(n+.3))**2));r(x-t,y+j,2*t+1,1,c)}}
 function both(fn){fn(0);fn(1)}
 function shade(c,v){return v<133?mix(c,'310f29',Math.min(1,(133-v)/125)):mix(c,'fff5df',Math.min(1,(v-133)/140))}
 let wig=atlas['hair'+h]||[]
 function hair(back){for(let [k,c] of wig){let x=k%64,y=k>>6;if((y>29)!==back)continue
 let v=(c>>16)*.55+(c>>8&255)*.38+(c&255)*.07
 p(x,y,shade(o.stripe&&Math.abs(x-25-Math.round((16-y)*.28))<1.6&&y<23?o.streak:H,v))}}
 hair(true)
 if(e===6)both(j=>{let x=j?43:21;oval(x,36,5,4,'a1b0dd');oval(x,35,5,3,W);r(x-2,36,5,2,'e2ecff')})
 let step=frame===1||frame===3
 for(let [k,c] of atlas['body'+(w+(step?6:0))]){
 let x=k%64,y=k>>6,R=c>>16,G=c>>8&255,A=c&255,f=hex(c)
 if(G>R*1.4&&G>A*1.3&&w!==5)continue
 if(R>G+12&&G>A+4&&G>118&&A>90&&R>200&&!(w===3&&G>A+64))f=mix(f,S,.28)
 else if(C!==presets[w].cloth&&Math.max(R,G,A)-Math.min(R,G,A)>18)f=shade(C,R*.3+G*.5+A*.2)
 p(frame===3?63-x:x,y+lift,f)}
 r(30,29,4,3,s)
 if(h===19){oval(32,20,11,12,'a46158');oval(32,20,10,11,S);oval(29,13,4,1,mix(S,W,.5))}
 oval(32,22,10,10,'a75751');oval(32,22,10,9,s);oval(32,22,9,9,S);oval(32,24,8,6,mix(S,W,.29))
 if(e!==4)both(j=>{let x=j?42:22;oval(x,26,2,2,s);oval(x,25,2,1,S)})
 hair(false)
 // Draw separate silhouettes, not shared triangles. The mirrored base of each
 // head-top accessory follows that hairstyle's local contour.
 function stamp(rows,x,y,mirror,palette){
  rows.forEach((row,i)=>[...row].forEach((ch,k)=>{
   if(palette[ch])p(mirror?64-(x+k):x+k,y+i,palette[ch])
  }))
 }
 if(e===4)both(j=>stamp([
  'd',
  'sdd',
  ' sssdd',
  ' sssppdd',
  '  sspppsd',
  '   dsppssd',
  '    dssssd',
  '      dddd'
 ],13,20,j,{d:s,s:S,p:mix(S,P,.7)}))
 if(e===1||e===5)both(j=>{
  const x=j?42:22
  const top=h===19?10:Math.min(14,...wig.filter(([k])=>Math.abs(k%64-x)<=1).map(([k])=>k>>6))
  if(e===1)stamp([
   ' dd',
   'dhhd',
   'dhhhd',
   'dhpphd',
   'dhppphd',
   ' dhpplhd',
   ' dhpphlhd',
   '  dhhhlhh',
   '   hhhhhh'
  ],17,Math.max(1,top-6),j,{d:B,h:H,l:L,p:mix(P,S,.24)})
  else stamp([
   ' d',
   ' dd',
   ' dld',
   '  dld',
   '  drld',
   '   drrd',
   '   dlrrd',
   '   drrsd',
   '   dsssd',
   '    ddd'
  ],17,Math.max(1,top-5),j,{d:'55263b',r:'a84c68',l:'e1919b',s:'793650'})
 })
 both(j=>{let x=j?37:27,c=j&&o.odd?o.right:E
 r(x-2,27,4,1,mix(P,S,.75));r(x-1,27,2,1,mix(P,S,.41))
 if(frame===2||expression===3||o.face===4&&j){r(x-2,24,5,1,D);p(x-2,23,D);p(x+2,23,D);return}
 if(expression===1){r(x-1,23,3,1,D);p(x-2,24,D);p(x+2,24,D);p(x-3,25,D);p(x+3,25,D);return}
 if(expression===4){oval(x,24,2,3,D);oval(x,24,1,2,c);p(x-1,23,W);p(x,24,W);return}
 if(o.face===3){oval(x,24,1,2,D);p(x,23,W);if(expression===5||expression===6){let dir=j?-1:1;for(let i=-1;i<=1;i++)p(x+i,20+(expression===5?-dir:dir)*i,D)}return}
 r(x-2,23,5,3,W);r(x-2,22,5,1,D);r(x-2,23,5,3,mix(c,D,.3));r(x-1,23,3,4,c);r(x-1,23,3,1,mix(c,D,.66));r(x-1,26,3,1,mix(c,W,.44));p(x-1,23,W);p(x-1,24,mix(c,W,.7));p(x,24,mix(c,D,.5));p(x+1,25,mix(c,W,.82));p(x+(j?3:-3),o.face===1?21:o.face===2?24:22,D);if(expression===5||expression===6){let dir=j?-1:1;for(let i=-1;i<=1;i++)p(x+i,20+(expression===5?-dir:dir)*i,D);if(expression===5)p(x+(j?2:-2),27,'9cd1e6')}else r(x-1,21,3,1,mix(D,B,.5))
 })
 if(o.mole)p(39,27,D)
 if(expression===1){r(30,28,5,1,'985064');r(30,29,5,1,'ca6276');r(31,30,3,1,'f58e95')}
 else if(expression===2){p(29,28,'b9555f');p(35,28,'b9555f');r(30,29,5,1,'b9555f')}
 else if(expression===3){r(31,29,3,1,'b9555f')}
 else if(expression===4){oval(32,29,2,2,'a64c5d');r(31,29,3,1,'ed9098')}
 else if(expression===5||expression===6){r(31,28,3,1,'b9555f');p(30,29,'b9555f');p(34,29,'b9555f')}
 else {r(30,28,4,1,'b9555f');if(o.id===3||o.id===1){p(30,27,'a64c48');p(33,27,'a64c48');r(30,29,4,1,'f18178')};r(31,29,2,1,o.id===0||o.id===5?'b9555f':'f8898b')}
 if(e===7)both(j=>{let x=j?45:19;oval(x,24,3,5,D);oval(x,24,2,4,C);r(x,22,1,4,Y)})

 if(e===2)both(j=>{let dir=j?1:-1;for(let k=0;k<12;k++){let x=32+dir*(6+k),y=[10,7,5,4,4,5,6,7,8,9,10,10][k];oval(x,y,3,3,'ac8399')}for(let k=0;k<12;k++){let x=32+dir*(6+k),y=[10,7,5,4,4,5,6,7,8,9,10,10][k];oval(x,y,2,2,W)}for(let k=0;k<7;k++){let x=32+dir*(6+k),y=[10,8,7,6,6,7,8][k];r(x,y,1,2,'f7b9ba')}});if(e===3)both(j=>{let x=j?44:20,b=e===2?'b98699':'7d403c',f=e===2?W:'c27a45'
 oval(x,8,5,6,b);oval(x,8,4,5,f);oval(x,8,3,3,'854335');oval(x,9,3,2,'ed9a67');r(x-2,5,3,1,'ffd396')
 if(e===2){oval(x+(j?2:-2),10,5,5,'bd899c');oval(x+(j?2:-2),9,5,5,W);oval(x+(j?1:-1),7,3,4,W);r(x-(j?2:0),6,3,5,'ffbbbf');r(x-(j?2:0),10,3,1,'f391a8')}})
 if(e===6){for(let t=0;t<100;t++)p(32+Math.round(11*Math.cos(t)),4+Math.round(2*Math.sin(t)),Y)}
 if(a===1)both(j=>{let x=j?37:27;r(x-3,21,7,1,'64516a');r(x-3,27,7,1,'966e75');r(x-4,22,1,5,'705565');r(x+4,22,1,5,'705565');p(x-3,22,W);r(31,23,2,1,D)})
 if(a===2)both(j=>{let x=j?37:27;oval(x,7,5,4,'a42f54');oval(x,7,4,3,'ef4764');r(x-2,5,4,1,'ffaba2');oval(32,8,2,2,'bc335c');r(31,6,3,2,'ff7a85')})
 if(a===3&&h!==19)for(let k=-12;k<=12;k++){let y=Math.round(6+k*k*.052);r(32+k,y,1,4,'b44862');r(32+k,y,1,3,C);p(32+k,y+1,'ffc2c6')}
 if(a===3&&h===19){r(22,13,21,2,C);r(23,13,19,1,'ffb0b6')};if(a===4){r(31,4,2,6,'427641');both(j=>{let x=j?36:28;oval(x,j?3:5,4,2,'568332');oval(x,j?2:4,3,1,'b5da53')})}
 if(a===5){r(39,11,3,9,'c97747');r(36,14,9,3,Y);r(40,11,1,8,Y);r(39,14,2,2,W)}
 if(a===6)both(j=>{let x=j?43:21;r(x,27,1,3,Y);oval(x,30,1,1,W)})
 return px
}
function pic(o,frame=0){const c=document.createElement('canvas');c.width=c.height=64;let g=c.getContext('2d');doll(o,frame).forEach((v,k)=>{if(v){g.fillStyle='#'+v;g.fillRect(k%64,k>>6,1,1)}});return c}
