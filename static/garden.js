'use strict'
const toys=['小熊','小火车','彩虹塔','皮球','垂耳兔','小黄鸭','积木','小汽车','木琴']
const skins=['葡萄猫','云朵兔','草莓机','蜜糖熊']
const positions=[15,38,61,84]
const fields={h:['发型',styles],e:['种族',ears],w:['衣服',wear],a:['配饰',acc],face:['眼睛',['杏眼','猫眼','下垂眼','豆豆眼','眨眼']],expression:['表情',expressions]}
const colors={hair:'发色',cloth:'衣服',skin:'肤色',eye:'瞳色',right:'另一眼',streak:'挑染色'}
const flags={halo:'头饰 · 光环',wings:'背部配饰 · 翅膀',odd:'异瞳',stripe:'挑染',mole:'泪痣'}
let focusKid='',toy=0,walking=0,draft,editing,baseLook
function outfit(k){
 const i=Math.max(0,skins.indexOf(k.skin))
 const o={...presets[i],...k.look}
 return {...o,...angelParts(o)}
}
function sprite(k){return pic(outfit(k),k.mood==='困困'?2:0).toDataURL()}
function canDress(k){return k?.name && (v.demo||v.me?.id===k.id)}
function toyIcon(n){return '<i aria-hidden="true" style="background-position:'+(-32*n)+'px 0"></i>'}
function child(k,i){
 const n=toys.indexOf(k.toy)
 return '<button class="child" id="kid'+k.id+'" style="left:'+positions[i]+'%" data-go="select:'+k.id+'">'+
 '<img alt="" src="'+sprite(k)+'"><span class="'+(k.id===focusKid?'sel':'')+'">'+esc(k.name)+'</span>'+
 (n<0?'':toyIcon(n))+'</button>'
}
function playroom(){
 const here=v.roster.filter(k=>k.here&&k.room===v.rooms[room])
 const visible=here.slice(page*4,page*4+4)
 const k=visible.find(k=>k.id===focusKid)||visible[0]
 focusKid=k?.id||''
 const title=v.rooms[room]+' · '+here.length+' 位'
 const heading='<div class="brand"><b>小机幼儿园</b><small>第 '+v.day+' 天　·　'+
 (v.demo?'试玩':v.me?'家长端':'园长端')+'</small></div>'+
 '<div class="bar">'+btn('prev','‹')+btn('rooms',title,'flat')+btn('next','›')+'</div>'
 const showToys=v.demo&&k&&room===0
 const floor='<div class="floor" style="background-image:url(static/room'+room+'.png)">'+
 visible.map(child).join('')+(showToys?'<div id="chosen">'+toyIcon(toy)+'</div>':'')+'</div>'
 let actions=here.length>4?line(btn('row','换排 '+(page+1)+' / '+Math.ceil(here.length/4))):''
 if(k){
  const act=room?btn('activity',['','画张小画','添块积木',k.mood==='困困'?'睡醒了':'歇一会儿','吃块饼干'][room],'gold'):btn('play','去玩'+toys[toy],'gold')
  actions+='<div class="bar">'+btn('kid:'+k.id,k.name+' 的名片','flat')+
   (canDress(k)?btn('dress:'+k.id,'换造型','lilac'):'')+(v.demo?act:'')+'</div>'
  if(k.toy)actions+='<p class="task">'+esc(k.name+'正在玩'+k.toy)+'</p>'
 }else actions+='<p class="task">这里暂时没有小朋友。</p>'
 if(showToys)actions+='<div class="shelf">'+toys.map((name,i)=>
  '<button class="'+(i===toy?'sel':'')+'" data-go="toy:'+i+'" aria-label="'+name+'">'+toyIcon(i)+'</button>').join('')+'</div>'
 if(room===2)actions+='<p class="task">积木城堡 · '+v.blocks.length+' / 36</p>'
 if(v.me?.here && (v.me.room!==v.rooms[room]||!visible.some(x=>x.id===v.me.id))){
  actions+=line(v.demo?btn('visit','带'+v.me.name+'来'+v.rooms[room],'mint'):btn('locate','找到'+v.me.name,'mint'))
 }
 return heading+floor+actions+'<p class="task">'+esc(v.lesson.join(' · '))+'</p>'
}
function locate(k){
 room=v.rooms.indexOf(k.room)
 if(room<0)room=0
 const here=v.roster.filter(q=>q.here&&q.room===v.rooms[room])
 page=Math.max(0,Math.floor(here.findIndex(q=>q.id===k.id)/4))
 focusKid=k.id
 dlg.close()
 change()
}
function change(){stamp='';draw()}
const closetGroups={h:'发型',face:'眼型',expression:'表情',w:'服装',e:'种族',a:'配饰',palette:'配色'}
let category='h',portraitPose='front'
function previewLook(){
 const k=v.roster.find(k=>k.id===editing)
 return canDress(k)&&draft?outfit({...k,look:draft}):null
}
function mirror(o){
 return '<img class="model64" alt="地图造型" id="model" src="'+pic(o).toDataURL()+'">'+portraitImage(o,portraitPose)
}
function closet(){
 const k=v.roster.find(k=>k.id===editing),o=previewLook()
 if(!o)return
 const tabs=Object.entries(closetGroups).map(([id,label])=>'<button data-go="wearTab:'+id+'" aria-pressed="'+(category===id)+'">'+label+'</button>').join('')
 const chips=fields[category]?.[1].map((name,i)=>{
  const opt={...o,[category]:i}
  return '<button data-go="wearItem:'+i+'" aria-pressed="'+(o[category]===i)+'"><img alt="" src="'+pic(opt).toDataURL()+'">'+name+'</button>'
 }).join('')||''
 const swatches=Object.entries(colors).map(([key,label])=>'<label>'+label+'<input type="color" data-field="'+key+'" value="#'+o[key]+'"></label>').join('')
 const checks=Object.entries(flags).map(([key,label])=>'<label><input type="checkbox" data-field="'+key+'" '+(o[key]?'checked':'')+'>'+label+'</label>').join('')
 const pose=portraitPose==='front'?'正面':'歪头'
 panel(k.name+' 的衣柜','<div class="atelier"><div id="lookMirror">'+mirror(o)+'</div>'+
 '<button data-go="wearPose">姿态 · '+pose+'</button><div class="wearTabs">'+tabs+'</div>'+
 '<div class="wearGrid">'+chips+'</div><div class="fields">'+(category==='palette'?swatches:'')+checks+'</div>'+
 line(btn('defaultLook','恢复默认'),btn('saveLook','穿好啦','gold'))+'</div>')
}
function chooseWear(index){
 if(!previewLook()||!Number.isInteger(index)||!fields[category]?.[1][index])return
 if(category==='e')Object.assign(draft,angelParts(draft))
 draft[category]=index
 const scroll=$('.wearGrid').scrollTop
 closet()
 $('.wearGrid').scrollTop=scroll
}
document.addEventListener('input',ev=>{
 const el=ev.target,key=el.dataset.field
 if(!key||!draft||!previewLook())return
 if(Object.hasOwn(colors,key))draft[key]=el.value.slice(1)
 else if(Object.hasOwn(flags,key))draft[key]=el.checked
 else return
 $('#lookMirror').innerHTML=mirror(previewLook())
})
async function saveLook(){
 const k=v.roster.find(k=>k.id===editing)
 if(!canDress(k))return
 if(v.demo){
  k.look={...draft}
  if(k.id===v.me.id)v.me.look=k.look
  dlg.close();change();return
 }
 const session=key
 const data=await web('dress',k.id,'',session,{look:draft,previous:baseLook})
 if(key!==session)return
 if(data.seq>=v.seq)v=data
 dlg.close();change()
}
function record(k,msg){
 const event={who:k.name,msg,day:v.day,source:'试玩',kind:'自由活动',child:k.id}
 v.events.push(event);if(k.id===v.me.id)v.me.diary.push(event)
 toast(k.name+msg);change()
}
function activity(){
 const k=v.roster.find(x=>x.id===focusKid&&x.here&&x.room===v.rooms[room])
 if(!k||!room)return
 let msg
 if(room===1){
  const rows=['01000010','12111121','12222221','12122121','12233221','01222210','00111100','01000010']
  const pic={title:k.name+'的小猫',day:v.day,rows}
  if(k.id===v.me.id)v.me.art.push(pic)
  panel('美术课',album({art:[pic],gifts:[]}).split('<div class="card"><b>折纸盒')[0])
  msg='画了一只小猫。'
 }
 if(room===2){if(v.blocks.length>=36)return toast('城堡已经搭好了！');v.blocks.push(k.id);msg='搭上第 '+v.blocks.length+' 块积木。'}
 if(room===3){k.mood=k.mood==='困困'?'开心':'困困';msg=k.mood==='困困'?'闭上眼睛休息了。':'睡醒啦！'}
 if(room===4){if((k.eaten||0)>=2)return toast('今天的两块饼干都吃完啦');k.eaten=(k.eaten||0)+1;k.mood='满足';msg='吃了一块饼干。'}
 if(k.id===v.me.id)v.me.mood=k.mood
 record(k,msg)
}
function play(){
 let k=v.roster.find(q=>q.id===focusKid&&q.here&&q.room==='教室'),el=$('#kid'+focusKid)
 if(!k||!el||walking)return
 let start=positions[k.id-1],step=0,chosen=toy,im=el.querySelector('img')
 el.style.zIndex=3
 walking=setInterval(()=>{
 if(!el.isConnected){clearInterval(walking);walking=0;return}
 step++;let u=step<=7?step/7:step<=12?1:(19-step)/7
 el.style.left=(start+(50-start)*u)+'%';el.style.bottom=10-u*5+'%'
 im.src=pic(outfit(k),step>=7&&step<=12?0:[1,0,3,0][step%4]).toDataURL()
 if(step===7)$('#chosen').classList.add('hop')
 if(step===19){clearInterval(walking);walking=0;im.src=sprite(k);el.style.zIndex='';$('#chosen').classList.remove('hop')
 let msg=['抱了抱小熊，给它留了个座位。','让小火车绕地毯开了一圈。','把彩虹塔按大小排好了。','轻轻拍了三下皮球。','把兔耳朵捋顺了。','让小黄鸭在地毯上游泳。','搭了一座有两扇门的小屋。','把小汽车停在窗边。','敲了三下木琴，等着同学接下一句。'][chosen]
 let event={who:k.name,msg,day:v.day,source:'试玩',kind:'自由活动',child:k.id};v.events.push(event);if(k.id===v.me.id)v.me.diary.push(event);toast(k.name+msg);draw()}
 },105)
}
