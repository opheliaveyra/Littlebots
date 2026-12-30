// Visiting a scene only changes the viewer. The server owns student locations.
;let walkBook=()=>""
;(()=>{
 const names=['小机的家','麦香面包店','树洞书店','玩具店','便利店','喷泉公园','小诊所','种植园','观察池']
 const tasks=[
 ['点亮壁炉','炉火噼啪响起来了，沙发上留着一个暖乎乎的位置。'],
 ['给面包刷蜂蜜','第一盘蜂蜜牛角包出炉了。'],
 ['翻开绘本','书签夹在第七页，小熊终于找到了春天。'],
 ['启动小火车','呜——下一站，小机幼儿园！'],
 ['挑一杯酸奶','把红枣酸奶放进了野餐篮。'],
 ['听一会儿喷泉','水珠落在石阶上，叮、叮、咚。'],
 ['给玩具熊包扎','小熊的爪子贴上了一颗星星。'],
 ['给菜苗浇水','水珠顺着菜叶滚进了泥土。'],
 ['数数小鸭子','一只、两只……桥下又游出来一只！']]
 const garden=[[17,30,1],[50,42,0],[83,30,4],[16,53,3],[83,54,2],[16,78,7],[82,78,8],[50,91,-1]]
 const street=Array.from({length:8},(_,i)=>[12.5+25*(i%4),i<4?34:84,i===7?-1:i])
 const d=document.createElement('dialog')
 d.id='atlas'
 d.setAttribute('aria-label','小机漫游地图')
 document.body.append(d)
 const css=document.createElement('style')
 css.textContent=`
 #atlas{padding:0;width:min(94vw,740px);max-width:none;max-height:94dvh;border:3px solid #52395b;border-radius:22px;background:#fff8e9;color:#493456;overflow:auto}
 #atlas::backdrop{background:#241634aa}
 #atlas header,#atlas footer,#atlas .kids{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:12px;flex-wrap:wrap}
 #atlas button{margin:0;font:bold 14px/1.3 system-ui;color:#483450;border:1.5px solid #674968;box-shadow:0 2px #674968;border-radius:13px;background:#fffdf3;min-height:34px;padding:6px 10px}
 #atlas button[aria-pressed=true],#atlas .golden{background:#ffda87}
 #atlas .view{position:relative;aspect-ratio:4/3;background-size:cover;image-rendering:pixelated}
 #atlas .pin{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;background:#fff9eaf7;font-size:clamp(11px,2.7vw,15px);padding:4px 6px;min-height:30px}
 #atlas button:hover,#atlas button:focus-visible{background:#e5d4ff;outline:2px solid #714696}
 #atlas .kids{justify-content:flex-start;padding-top:0}
 #atlas .kids img{display:inline-block;width:30px;height:30px;vertical-align:middle;image-rendering:pixelated}
 #atlas small{font-size:13px}
 #atlas .note{padding:0 14px 14px;margin:0}
 `
 document.head.append(css)
 let outside=false,scene=-1,signature=''
 const stamps=new Set()
 const keyName='littlebots.walk.v1'
 try{for(const i of JSON.parse(localStorage.getItem(keyName)||'[]'))if(tasks[i])stamps.add(i)}catch{}
 walkBook=()=>'<div class="daily"><strong>街道漫游册 · '+stamps.size+'/9</strong><p>家长在这台设备上收集的印章，和小机出勤分开记录。</p><div class="stampRow">'+names.map((name,i)=>'<span class="'+(stamps.has(i)?'got':'')+'">'+(stamps.has(i)?'✓ ':'')+name+'</span>').join('')+'</div>'+btn('campus','打开地图集章')+'</div>'
 function button(label,fn,parent,cls=''){
   const b=document.createElement('button')
   b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;parent.append(b);return b
 }
 function el(tag,parent,cls='',label=''){
   const x=document.createElement(tag);x.className=cls;x.textContent=label;parent.append(x);return x
 }
 function map(side=false){
   outside=side;scene=-1
   render()
   if(!d.open)d.showModal()
 }
 function render(){
   d.replaceChildren()
   const h=el('header',d)
   if(scene<0){
     for(const [i,label] of ['小机幼儿园','花时街道'].entries())
       button(label,()=>map(!!i),h).setAttribute('aria-pressed',String(outside===!!i))
   }else{
     button('‹ 返回地图',()=>map(outside),h)
     el('strong',h,'',names[scene])
   }
   button('回房间',()=>d.close(),h)
   const view=el('div',d,'view')
   if(scene>=0){
     view.style.backgroundImage='url(static/visits.png)'
     view.style.backgroundSize='300% 300%'
     view.style.backgroundPosition=(scene%3*50)+'% '+Math.floor(scene/3)*50+'%'
     const f=el('footer',d)
     const [action,result]=tasks[scene]
     const note=el('p',d,'note',stamps.has(scene)?result:'探索这里，收集一枚地点印章。')
     note.setAttribute('aria-live','polite')
     const b=button(action,()=>{
       stamps.add(scene);document.dispatchEvent(new Event("walkstamp"));note.textContent=result
       try{localStorage.setItem(keyName,JSON.stringify([...stamps]))}catch{}
       b.textContent='✓ 已集章';b.disabled=true
       count.textContent='本机漫游册 · '+stamps.size+'/9'
     },f,'golden')
     if(stamps.has(scene)){b.textContent='✓ 已集章';b.disabled=true}
     const count=el('small',f,'','本机漫游册 · '+stamps.size+'/9')
     return
   }
   view.style.backgroundImage='url(static/'+(outside?'street':'park')+'.png)'
   const kids=v.roster.filter(k=>k.here&&v.rooms.includes(k.room))
   for(const [x,y,i] of outside?street:garden){
     const live=!outside&&i>=0&&i<5
     const label=i<0?(outside?'回幼儿园':'去街道'):live?v.rooms[i]+' · '+kids.filter(k=>k.room===v.rooms[i]).length:names[i]+(stamps.has(i)?' ✓':'')
     const b=button(label,()=>{
       if(i<0)return map(!outside)
       if(live){d.close();go('room:'+i);return}
       scene=i;render()
     },view,'pin')
     b.style.left=x+'%';b.style.top=y+'%'
   }
   const f=el('footer',d)
   el('small',f,'',outside?'街道漫游 · 仅在本机集章':'数字为在场人数 · 点头像跟随')
   el('strong',f,'','漫游册 '+stamps.size+'/9')
   const list=el('div',d,'kids')
   for(const k of kids){
     const b=button(k.name,()=>{d.close();locate(k)},list)
     const img=new Image();img.alt='';img.src=sprite(k);b.prepend(img)
   }
   if(!demoOnly)button('旧版步行地图',()=>{d.close();openCampus()},list)
   signature=JSON.stringify(kids)
 }
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-go="campus"]')){e.stopImmediatePropagation();map()}
 },true)
 new MutationObserver(()=>{
   if(d.open&&scene<0&&signature!==JSON.stringify(v.roster.filter(k=>k.here&&v.rooms.includes(k.room))))render()
 }).observe(document.querySelector('#feed'),{childList:true})
})()
