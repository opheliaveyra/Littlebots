;(()=>{
const root=document.createElement('section'),main=$('main')
root.id='family'
main.prepend(root)
const css=document.createElement('style')
css.textContent=`
.keepsakes{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;margin-bottom:10px}
#family .keepsakes button{padding:8px 3px;background:#fffcf6;border:1px dashed #c5aed7}
.keepsakes img{display:block;width:100%;max-width:118px;margin:auto;aspect-ratio:1;object-fit:contain}
.foilBox{text-align:center;color:#49365b;font:15px/1.6 system-ui;overflow-wrap:anywhere}
.foilBox .foil{display:block;margin:auto;padding:0;border:0;background:none;box-shadow:none;width:min(100%,255px);aspect-ratio:1;perspective:800px;touch-action:pan-y;user-select:none}
.foil .spin,.foil .front,.foil img{display:block;width:100%;height:100%}
.foil .spin{position:relative;transform-style:preserve-3d;transform:rotateY(calc(var(--flip,0deg) + var(--yaw,0deg)));transition:transform .32s}
.foil.turned{--flip:180deg}
.foil .front,.foil .reverse{position:absolute;inset:0;backface-visibility:hidden}
.foil .front:after{content:"";position:absolute;inset:0;mask:var(--art) center/contain no-repeat;background:linear-gradient(115deg,transparent 25%,#87fff6aa,#fff5af99,#e099ff99,transparent 75%) var(--glint,25%) center/260% 100%;mix-blend-mode:screen;pointer-events:none}
.foil .reverse{transform:rotateY(180deg);background:#efe7fa;border:2px dashed #9673b3;border-radius:35%;display:flex;flex-direction:column;justify-content:center;padding:12%;gap:6px;color:#49365b;font:15px/1.5 system-ui}
.foil .reverse b{font-size:19px}
@media(prefers-reduced-motion:reduce){.foil .spin{transition:none;transform:rotateY(var(--flip,0deg))}}

body:has(#family:not(:empty)){background:#eee9f4;color:#49365b}
main:has(#family:not(:empty)){display:block;width:min(100%,840px);margin:0 auto;min-height:100dvh;box-shadow:none;border:none;background:#fffaf1}
main.watch #feed,main.watch #room{display:none}
#family{padding:16px clamp(12px,3vw,24px);font:15px/1.55 system-ui,sans-serif}
#family button{background:white;color:#523e65;font-size:14px;min-height:40px;border:1px solid #e2d7e8;box-shadow:none;border-radius:14px;padding:7px 12px}
#family button:hover,#family button:focus-visible{background:#eee2ff}
#family .primary{background:#644688;color:white;border-color:#644688}
#family header,.tools{display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap}
#family header{margin:0 0 14px}
#family strong{font-size:21px}
#family small{color:#795f81;font-size:13px}
#family .stage,.memory{position:relative;aspect-ratio:4/3;background:ivory center/100% 100% no-repeat;border-radius:20px;overflow:hidden;isolation:isolate}
#family .actor{position:absolute;bottom:9%;width:20%;padding:0;min-height:0;border:none;background:none;animation:drift 6s ease-in-out infinite alternate}
#family .actor img,.memory img{width:100%;display:block;filter:drop-shadow(0 3px 1px #60382835)}
#family .actor span{display:inline-block;padding:1px 7px;border-radius:18px;background:#fffcf3;font-size:12px;box-shadow:0 1px 3px #44283130}
#family .actor.mine span{background:#654485;color:white}
@keyframes drift{to{translate:8% -4%}}
@media(prefers-reduced-motion:reduce){#family .actor{animation:none}}
#family .speech,.memory .speech{position:absolute;top:30%;left:6%;max-width:82%;background:white;padding:8px 12px;border-radius:14px 14px 14px 2px;box-shadow:0 3px 9px #39294225;font-weight:600;font-size:clamp(12px,2vw,17px);overflow-wrap:anywhere;z-index:2}
#family .tools{margin:12px 0}
#family .tools button{flex:auto}
#family .daily{border-radius:18px;background:#f1eafb;padding:15px;margin:12px 0;overflow-wrap:anywhere}
#family p{margin:6px 0}
#family .dock{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:5px;background:#ece3f4;border-radius:18px}
#family .dock button{background:transparent;padding:5px 0;border:none;font-size:14px}
#family .dock .active{background:white;box-shadow:0 2px 5px #54325918}
#family .memory{margin-top:14px}
#family .memory .actor{animation:none}
#family .memory .actor span{display:none}
@media(min-width:720px){#family .stage,#family .memory{max-width:610px;margin:auto}#family .columns{display:grid;grid-template-columns:1.6fr 1fr;gap:18px;align-items:center}}
`
document.head.append(css)
let auto=true
let account='',photos=[],last='',browse=false,mode='watch',turn=0
const scenes=[
 ['我带了小恐龙书包。','给我看看！它会喷火吗？','不会，但它会帮我藏饼干。'],
 ['我画的是哥哥。','他头上那两只耳朵呢？','那是他的耳机！'],
 ['城堡还缺一扇门。','我搭个窗户，可以飞进去。','那我去给它装翅膀。'],
 ['这块饼干不吃吗？','我要留给家长。','我也留半块。'],
 ['嘘，布丁在假装关机。','我听见了。','你看，果然没关。'],
 ['我把今天的画装好了。','明天还坐一起吗？','给你留窗边的位置！']
]
function button(id,label,c=''){return '<button class="'+c+'" data-family="'+id+'">'+label+'</button>'}
const stickers=[
 ['入园','bunny-bag','背上小书包','背着书包来幼儿园报到了。'],
 ['搭积木','cardboard-bear','小小建筑师','给班级的积木城堡添了一块积木。'],
 ['分享','picnic-duo','分你一块','把一块饼干分给了同伴。'],
 ['安慰','bear-ears','抱抱你','给了同伴一个安慰的拥抱。'],
 ['午睡','sleeping-snail','午后小憩','抱着书包睡了个午觉。'],
 ['画画','duck','小画家','完成了一幅画，收进了作品册。']
]
// One sticker per activity, derived from the latest retained record.
function moments(m){
 const days=new Map()
 function mark(kind,day){
  if(Number.isInteger(day)&&day>0)days.set(kind,Math.max(day,days.get(kind)||0))
 }
 for(const r of m.reports||[]){
  mark('入园',r.day)
  for(const t of r.tasks||[])mark(t,r.day)
 }
 for(const e of m.diary||[])if(e.child===m.id)mark(e.kind,e.day)
 for(const art of m.art||[])mark('画画',art.day)
 if(m.here){
  mark('入园',v.day)
  for(const t of m.done||[])mark(t,v.day)
 }
 if(v.demo)mark('分享',1)
 return stickers.filter(([kind])=>days.has(kind)).map(s=>[...s,days.get(s[0])])
}
function album(m){
 const cards=moments(m)
 if(!cards.length)return ''
 return '<section class="daily"><strong>我的贴纸簿</strong><p>'+(v.demo?'试玩示例 · ':'')+'每种活动留一张，点开看最近一次的故事。</p><div class="keepsakes">'+
 cards.map(([,slug,title])=>'<button data-sticker="'+slug+'"><img alt="" src="static/club/'+slug+'.webp">'+title+'</button>').join('')+
 '</div><small>贴纸绘制 · FinkTheArtist</small></section>'
}
function showSticker([kind,slug,title,story,day]){
 const url='static/club/'+slug+'.webp'
 panel(title,'<div class="foilBox"><button type="button" class="foil" aria-label="翻看贴纸背面" aria-pressed="false">'+
 '<span class="spin"><span class="front" style="--art:url('+url+')"><img draggable="false" alt="'+title+'" src="'+url+'"></span>'+
 '<span class="reverse"><small>第 '+day+' 园日 · '+kind+'</small><b>'+esc(v.me.name)+'</b>'+story+'</span></span></button>'+
 '<p>左右拖动看流光 · 轻点翻面</p><details><summary>查看文字记录</summary>第 '+day+' 园日 · '+esc(v.me.name)+'<br>'+story+'</details></div>')
 const card=$('.foil')
 let start=null,moved=false
 card.onpointerdown=e=>{
  if(!e.isPrimary)return
  start=e.clientX;moved=false;card.setPointerCapture(e.pointerId)
 }
 card.onpointermove=e=>{
  if(start===null||!e.isPrimary)return
  const dx=e.clientX-start
  if(Math.abs(dx)>6)moved=true
  const tilt=Math.max(-1,Math.min(1,dx/90))
  card.style.setProperty('--glint',(50+tilt*50)+'%')
  card.style.setProperty('--yaw',tilt*32+'deg')
 }
 card.onpointerup=card.onpointercancel=()=>{start=null;card.style.removeProperty('--yaw')}
 card.onclick=e=>{
  if(moved&&e.detail){moved=false;return}
  const back=card.classList.toggle('turned')
  card.setAttribute('aria-pressed',String(back))
  card.setAttribute('aria-label',back?'翻回正面':'翻看贴纸背面')
 }
}
function quiltBook(q){
 if(!q)return ''
 const page=(x,title)=>'<div class="daily"><small>'+title+' · 第 '+x.number+' 条</small><p><strong>'+esc(x.theme)+'</strong></p>'+
   (x.pieces.map(p=>'<p>第 '+p.day+' 天 · '+esc(p.who)+' 缝上了「'+esc(p.motif)+'」 <small>'+esc(p.source)+'</small></p>').join('')||'<p>还没有图案，等第一位小朋友来。</p>')+'</div>'
 return page(q,'班级拼布毯 · '+q.pieces.length+'/'+q.size)+(q.last?page(q.last,'最近完成'):'')
}
function paint(){
 const m=v.me
 const id=m?JSON.stringify([v.demo,m.id,m.name]):''
 if(id!==account){account=id;photos=[];last='';browse=false;mode='watch';turn=0}
 main.classList.toggle('watch',!!m&&!browse)
 if(!m){root.replaceChildren();return}
 const n=v.rooms.indexOf(m.room)
 const group=v.roster.filter(k=>k.here&&k.room===m.room).sort((a,b)=>Number(b.id===m.id)-Number(a.id===m.id))
 const people=group.slice(0,4)
 const stage=m.here&&n>=0
 const beat=Math.min(sceneStep,5)
 const e=[...v.events].reverse().find(x=>x.day===v.day&&x.room===m.room&&people.some(k=>k.id===x.child)&&x.msg)
 const speaker=v.demo?people[[0,1,0][turn] % people.length]:people.find(k=>k.id===e?.child)
 const phrase=v.demo?scenes[beat][turn]:e?.msg
 const picHTML=stage?'<div class="stage" style="background-image:url(static/'+(n?'room'+n+'.png':'cloud.webp')+')">'+
 people.map((k,i)=>'<button data-go="kid:'+esc(k.id)+'" class="actor '+(k.id===m.id?'mine':'')+'" style="left:'+(40+(i-(people.length-1)/2)*22)+'%;bottom:'+(8+(i%2)*5)+'%;animation-delay:-'+i+'s"><img alt="" src="'+sprite(k)+'"><span>'+esc(k.name)+'</span></button>').join('')+
 (speaker&&phrase?'<div class="speech">'+esc(speaker.name)+(v.demo?'':' · 近期动态')+'　'+esc(String(phrase).slice(0,32))+'</div>':'')+'</div>':''
 const sig=JSON.stringify([v.day,m.room,v.lesson,phrase,e?.day,v.demo?turn:e?.child])
 if(stage&&speaker&&phrase&&sig!==last&&!photos.some(p=>p.sig===sig)&&(v.demo||online)){
   last=sig
   photos.unshift({sig,html:picHTML.replace('class="stage"','class="memory"'),title:'第 '+v.day+' 天 · '+esc(m.room)+' · '+esc(v.lesson[0]),text:esc(speaker.name+' · '+phrase)})
   photos.length=Math.min(photos.length,24)
 }
 if(browse){root.innerHTML=button('back','‹ 回到 '+esc(m.name)+' 身边','primary');return}
 const head='<header><div><small>小机幼儿园　/　第 '+v.day+' 天 · '+(v.demo?'示例剧情':online?'已连接':'离线快照')+'</small><br><strong>'+esc(m.name)+' · '+esc(m.here?m.room:'已回家')+'</strong></div>'+button('photos','随手抓拍 '+photos.length)+'</header>'
 const dock='<div class="dock">'+button('watch','看小机',mode==='watch'?'active':'')+btn('campus','园区地图')+button('book','成长手册',mode==='book'?'active':'')+button('family','家园互动',mode==='family'?'active':'')+'</div>'
 const journal=m.diary.at(-1)
 const contact=btn('send','留言')+btn(m.here?'pickup':'drop',m.here?'接回家':'送入园','primary')
 let content=''
 if(mode==='photos')content='<p>本次打开期间的场景回顾 · 最多 24 张，退出或刷新后清空</p>'+ (photos.map(p=>p.html+'<p>'+p.title+'</p><p>'+p.text+'</p>').join('')||'<p>还没有抓拍。</p>')
 if(mode==='book')content='<div class="daily"><strong>一起长大的第 '+m.days+' 天</strong><p>小红花 '+m.stars+' 朵　作品 '+m.art.length+' 件</p></div><div class="tools">'+btn('art','看作品')+btn('diary','朋友与放学记录')+'</div>'+album(m)+quiltBook(v.quilt)+historyList(m.diary)
 if(mode==='family')content='<div class="tools">'+contact+btn('kid:'+m.id,'小机名片')+'</div>'+historyList(m.diary.filter(x=>['回信','留言'].includes(x.kind)))
 if(mode==='watch')content='<div class="columns"><div>'+ (picHTML||'<div class="daily"><strong>'+(m.reports.length?'第 '+esc(m.reports.at(-1).day)+' 园日 · 离园小记':'还没入园')+'</strong><p>'+esc(m.reports.at(-1)?.text||'等待下一次入园')+'</p></div>')+'</div><div><div class="daily"><small>'+esc(m.grade)+' · '+esc(m.mood)+'</small><p><strong>'+esc(stage?v.lesson[0]:'放学啦')+'</strong></p><p>'+esc(stage?(v.demo&&!sceneStep?'大家正在介绍自己的小书包。':v.lesson[1]):'可以翻翻成长手册。')+'</p><small>'+esc(stage?'同场 '+group.length+' 位 · 点小朋友看名片':'')+'</small></div>'+
 (v.demo&&stage?'<div class="tools">'+button('auto',auto?'暂停':'播放')+button('talk','下一句')+btn('forward',sceneStep>=5?'放学啦':'下一节课','primary')+'</div>':'')+
 '<div class="tools">'+contact+'</div>'+(journal?'<p><small>最新记录 · '+esc(journal.kind)+'</small><br>'+esc(journal.msg)+'</p>':'')+'</div></div>'
 root.innerHTML=head+dock+'<div style="margin-top:14px">'+content+'</div><div class="tools">'+button('browse','自由逛园')+btn('feed','园内动态')+btn(key?'logout':demoOnly?'reset':'login',key?'退出':demoOnly?'重置试玩':'凭证登录')+'</div>'
}
root.onclick=e=>{
 const a=e.target.closest('button')
 if(!a)return
 if(a.dataset.go==='forward')turn=0
 if(a.dataset.go==='reset'){account='';turn=0}
 if(a.dataset.sticker){
  const item=moments(v.me).find(s=>s[1]===a.dataset.sticker)
  if(item)showSticker(item)
  return
 }
 const id=a.dataset.family
 if(!id)return
 if(id==='auto')auto=!auto
 else if(id==='talk')turn=(turn+1)%3
 else if(id==='browse')browse=true
 else if(id==='back'){browse=false;mode='watch'}
 else mode=id
 paint()
}
document.addEventListener('click',e=>{
 const op=e.target.closest('[data-go]')?.dataset.go||''
 if(op.startsWith('find:')||op.startsWith('room:'))browse=true
 if(['drop','pickup'].includes(op))turn=0
},true)
document.addEventListener('click',e=>{
 if(e.target.closest('#atlas .pin,#atlas .kids button')&&!$('#atlas').open){browse=true;paint()}
})
setInterval(()=>{
 if(auto&&v.demo&&v.me?.here&&!browse&&mode==='watch'&&!document.hidden&&!document.querySelector('dialog[open]')&&turn<2){
   turn++;paint()
 }
},5200)
new MutationObserver(paint).observe($('#feed'),{childList:true})
paint()
})()
