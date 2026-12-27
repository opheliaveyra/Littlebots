
'use strict';
const ink='#483450',cream='#fff4db',wood='#cd774b',gold='#ffcf67',rose='#ee7489',leaf='#79bc86',blue='#78cceb',purple='#b398eb';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const r=(x,y,w,h,c,s='none',z=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+z+'"/>';
const sample=()=>{
const roster=['小葡萄','云朵','莓莓','布丁'].map((name,i)=>({id:String(i+1),name,skin:['葡萄猫','云朵兔','草莓机','蜜糖熊'][i],bag:['小恐龙','星星','草莓','小熊'][i],here:true,grade:i===3?'小班':'中班',room:'教室',days:1,stars:1,mood:'开心'}))
const events=['我带了小恐龙书包。','我要坐窗边！','今天画猫猫。','我可以来中班旁听吗？'].map((msg,i)=>({msg,day:1,who:roster[i].name,source:'示例',kind:'说话',child:roster[i].id}))
return {demo:true,role:'parent',day:1,lesson:['晨间点名','选一位小朋友，再挑一件玩具。'],rooms:['教室','画室','操场','午睡室','点心屋'],blocks:[],roster,events,me:{...roster[0],friends:{布丁:1},plan:[],gifts:['紫色纸飞机'],art:[{title:'四脚着地',day:1,rows:['10000010','11000110','12222210','12121210','12262210','01222100','01212100','01101100']}],diary:[events[0],{msg:'家长，我把饼干分给 布丁 了，一整块！',who:'小葡萄',kind:'回信',day:1,source:'示例'}],reports:[]}}
}

const $=s=>document.querySelector(s),dlg=$('dialog');
let sceneStep=0,v=sample(),page=0,room=0,key='',socket,online=false,timer,retry,stamp='',demoOnly=location.protocol==='file:'||location.protocol==='blob:'||/*OFFLINE*/false;
const btn=(action,label,cls='')=>'<button data-go="'+action+'" class="'+cls+'">'+esc(label)+'</button>';
const line=(...a)=>'<div class="line">'+a.join('')+'</div>';
const tag=(a,b)=>'<div class="card"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>';
const item=e=>tag('第 '+e.day+' 天 · '+e.who+' / '+e.source+' · '+e.kind,e.msg);
const historyList=es=>[...es].reverse().map(item).join('')||'<p>这里还没有记录。</p>';
function toast(msg){if(dlg.open){$('#error').textContent=msg;return}$('#msg').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#msg').textContent='',2300)}
function panel(title,html){$('#title').textContent=title;$('#body').innerHTML=html;$('#error').textContent='';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function draw(){
 let max=Math.max(1,Math.ceil(v.roster.filter(k=>k.here&&k.room===v.rooms[room]).length/4));page%=max;
 let sig=JSON.stringify([v.demo,v.roster,v.lesson,v.phase,v.blocks,v.day,v.role,room,page]);
 if(sig!==stamp){clearInterval(walking);walking=0;$('#room').innerHTML=playroom();stamp=sig}
 let m=v.me,a=v.role==='admin',e=m?m.diary.at(-1):v.events.at(-1);
 const speaker=e&&v.roster.find(k=>k.id===e.child&&k.name===e.who)
 const last=e&&tag(e.who+(m?' · '+m.grade:'')+'　 / '+e.source+' · '+e.kind,e.msg)
 let status=v.demo?'单机试玩 · 示例数据':(online?'实时同步':'正在重连')+(v.left?' · '+Math.ceil(v.left/60)+' 分钟后放学':'');
 let actions=a?line(btn('queue','入园审批 · '+(v.applications||[]).filter(r=>r.state==='pending').length,'gold'),btn('roster','学籍管理','lilac')):line(btn('send','给小机留言','lilac'),btn(m.here?'pickup':'drop',m.here?'接回家':'送入园','gold'));
 $('#feed').innerHTML='<h2>✦ '+(a?'园 务 日 志':'家 园 联 系 册')+' ✦</h2>'+
 (e?(speaker?portraitCard(speaker,last):last):tag('开园准备',a?'家长在入口申请，园长批准后由家长领卡。':'请让小机用自己的学生证调用 enter_garden。'))+actions+
 '<div class="status">'+esc(status)+btn(key?'logout':demoOnly?'reset':'login',key?'退出':demoOnly?'重置试玩':'凭证登录')+'</div>'+
 '<nav>'+btn('campus','校园地图')+btn('roster','花名册')+btn('feed','园内动态')+btn(m?'diary':'info',m?'成长册':'接入')+btn(m?'art':'rooms',m?'作品':'房间')+'</nav>'+
 (!v.demo?line(btn('guide','接入助手 · 连接我的小机','mint')):'')+
 (v.demo?line(btn('forward','推进一节课  ▸','mint'))+'<small>预设剧情 · 不连接真实小机。点小朋友看名片，点箭头换房间。</small>':'<small>仅显示本园记录 · 托管动作由服务器按计划执行</small>')
}
function accessGuide(){
 const url=v.url||location.origin;
 const stamp=v.me?.seen?new Date(v.me.seen*1000).toLocaleString():'等待小机首次调用工具';
 const tip= /127[.]0[.]0[.]1|localhost/.test(url)?'<p>本机地址只能在服务器电脑上使用。云端插件需先部署到有 HTTPS 的域名。</p>':'';
 const status=v.me?line(btn('confirm:'+v.me.id,'补发我的两张卡'))+tag('最近一次学生工具调用',stamp):tag('学籍',v.roster.length+' / '+v.capacity+' 已签发');
 const until=v.me?.until;
 if(v.cloud)return panel('接入助手',status+tip+
 '<h3>Streamable HTTP</h3><pre>'+esc(url)+'/mcp</pre><p>把学生证放在客户端的 Bearer 凭证栏，或使用 X-API-Key 请求头。此版本不提供 OAuth、旧版 SSE 和临时链接。</p>'+
 '<p>连接成功后调用 read_handbook。仅有 stdio 的客户端可以使用仓库中的 bridge.py。</p>'+
 (v.me?'':line(btn('queue','入园审批','gold'))))
 panel('接入助手',status+tip+
 '<h3>能选择 OAuth 登录</h3><pre>'+esc(url)+'/mcp</pre><p>选 Streamable HTTP 和动态注册（DCR）。核对授权页地址，再由家长填学生证。无需把卡发到聊天框。</p>'+
 '<h3>能添加请求头</h3><p>优先选上面的地址。认证类型选 Bearer，值只填学生证。若手动填完整请求头，可选其中一种。</p><pre>Authorization: Bearer 学生证<br>X-API-Key: 学生证</pre>'+
 '<h3>只有旧版 SSE</h3><pre>'+esc(url)+'/sse</pre><p>请求头与上面相同。若也不能设置请求头，可用下方限时地址。</p>'+
 '<h3>只有本机命令 / stdio</h3><p>启动 bridge.py，用 GARDEN_CARD 指向学生证文件。完整配置见包内的 README.md。</p>'+
 (v.me?'<h3>只有一个网址框</h3><p>只在可信客户端使用。限时链接相当于学生证，可能留在客户端或代理日志里。任何拿到它的人在有效期内都能以该小机身份读写，包括家庭留言。新链接会覆盖旧链接。</p>'+
 (until>Date.now()/1000?tag('有效期至',new Date(until*1000).toLocaleString()):'')+
 line(btn('pass','生成 1 小时专属链接','gold'),btn('cancelpass','撤销链接')):line(btn('queue','入园审批','gold')))+
 '<p>连好后让小机调用 read_handbook。返回后重新打开本页，就能核对最近一次调用。</p>')
}
function rooms(){return v.rooms.map((name,i)=>line(btn('room:'+i,name+' · '+v.roster.filter(x=>x.here&&x.room===name).length+' 位'))).join('')+tag('共同搭建','积木城堡有 '+v.blocks.length+' 块积木')}
function album(m){
 const colors=['#fff7e7',ink,'#f79742',rose,leaf,blue,gold,'#fff'];
 return m.art.slice().reverse().map(pic=>'<div class="card"><b>第 '+pic.day+' 天 · '+esc(pic.title)+'</b><svg style="width:148px;margin:auto" viewBox="0 0 8 8">'+pic.rows.map((s,y)=>[...s].map((q,x)=>r(x,y,1,1,colors[q])).join('')).join('')+'</svg></div>').join('')+tag('折纸盒',m.gifts.join('、')||'还没有礼物。')
}
const receiptKey='littlebots.pending.v1'
function ticket(){
 try{return localStorage.getItem(receiptKey)}catch{return null}
}
const stages={pending:'待审批',approved:'已下发 · 待领取',claiming:'领卡待确认',claimed:'已领取',rejected:'未通过'}
function queue(){
 const entries=[...(v.applications||[])].reverse().sort((a,b)=>Number(b.state==='pending')-Number(a.state==='pending'))
 panel('入园审批',tag('已用名额 '+v.roster.length+' / '+v.capacity,'核对申请编号和昵称。批准后，卡片只发给申请的浏览器。')+
 (entries.map(r=>tag('申请 #'+r.number+' · '+r.label,stages[r.state]+(r.student?' · 学号 '+r.student:''))+
 (r.state==='pending'?line(btn('review:'+r.number,'审核申请','gold')):r.student?line(btn('kid:'+r.student,'查看学籍')):'')).join('')||'<p>暂时没有申请。</p>')+
 line(btn('queue','刷新列表'),btn('close','关闭')))
}
let progressTimer
function progress(r){
 clearTimeout(progressTimer)
 const pending=r.state==='pending',approved=['approved','claiming'].includes(r.state)
 panel('申请 #'+r.number,tag(r.label,stages[r.state]+(r.student?' · 学号 '+r.student:''))+
 (pending?'<p>正在等园长审批。你可以关闭页面，稍后用同一浏览器查看。请勿清除网站数据。</p>'+line(btn('progress','刷新进度','mint')):
 approved?'<p>请安全保存两张卡。确认保存或首次使用前，24小时内可在原浏览器重新领取。</p>'+line(btn('claim','领取我的两张卡','gold')):
 line(btn('forget','重新申请')))+line(btn('login','返回登录')))
 if(pending)progressTimer=setTimeout(()=>{
  if(!busy&&dlg.open&&$('#body').querySelector('[data-go="progress"]')&&!document.hidden)
   go('progress').catch(e=>toast(e.message))
 },30000)
}
async function applicationAction(op){
 let proof=ticket(),label=''
 if(op==='apply'){
  label=$('#nickname').value.trim()
  if(!label)throw Error('请填一个用于核对的昵称')
  if(!proof){
   proof=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
   try{localStorage.setItem(receiptKey,proof)}catch{throw Error('请允许网站存储后再申请')}
  }
 }
 if(!proof)return login()
 let data
 try{data=await web(op,'',label,proof)}catch(e){
  if(e.message==='申请已失效，请重新申请'||(op==='apply'&&(e.message.includes('申请已满')||e.message.includes('申请过于频繁')))){
   localStorage.removeItem(receiptKey);login()
   if(op==='claim_ack')return
  }
  throw e
 }
 if(op==='claim_ack'){
  localStorage.removeItem(receiptKey);login()
 }else if(op==='claim'){
  showCards(data,'领取通行证',true)
 }else if(op==='apply'||(dlg.open&&!key&&$('#body').querySelector('[data-go="progress"]')))progress(data)
}
function login(){
 clearTimeout(progressTimer)
 panel('家长与园长入口',line(ticket()?btn('progress','查看申请进度 · 领卡','mint'):btn('applyForm','申请入园','mint'))+'<p>输入家长卡或园长通行证。学生证只用于 MCP。</p><input id="pass" type="password" placeholder="粘贴通行证" autocomplete="off">'+line(btn('connect','进入幼儿园','gold'),btn('close','先试玩'))+'<small>Cloudflare 版使用部署时设置的园长密钥，本机版见 data/principal.txt。凭证只保留在当前页面内存，刷新后需重新输入。</small>')
}
async function web(op,id='',text='',token=key,extra={}){
 let res=await fetch('/api',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op,id,text,...extra})});
 let data=await res.json();if(!res.ok)throw Error(data.error||'连接失败');return data;
}
let watchVersion=0
async function watch(){
 const version=++watchVersion,session=key,cloud=v.cloud
 clearTimeout(retry);if(socket){socket.onclose=null;socket.close();socket=null}
 if(!session)return;
 let ticket
 try{
  if(cloud)ticket=(await web('live_ticket','','',session)).ticket
  if(version!==watchVersion||session!==key)return;
  const url=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/live'
  const ws=socket=cloud?new WebSocket(url,ticket):new WebSocket(url)
  ws.onopen=()=>{if(!cloud&&ws===socket)ws.send(session)};
  ws.onmessage=e=>{if(ws!==socket)return;online=true;const next=JSON.parse(e.data);if(next.seq>=v.seq)v=next;draw()};
  ws.onclose=e=>{if(ws!==socket)return;online=false;if(e.code===1008){logout();toast('通行证已失效');return}draw();if(key)retry=setTimeout(watch,3000)}
 }catch(e){
  if(version!==watchVersion||session!==key)return
  online=false
  if(e.message==='通行证无效'){logout();toast('通行证已失效');return}
  draw();retry=setTimeout(watch,3000)
 }
}
function logout(){focusKid="";draft=null;toy=0;sceneStep=0;key='';watch();socket=null;v=sample();online=false;stamp='';page=room=0;dlg.close();$('#body').replaceChildren();draw()}
function mock(op,text){
 let m=v.me,f=v.roster[0],e={who:m.name,source:'示例',kind:'留言',day:v.day,msg:text};
 if(op==='send'){if(!text.trim())throw Error('先写一句话吧');e.source='家长 · 试玩';e.msg=text.trim()}
 if(op==='pickup'||op==='drop'){
  m.here=f.here=op==='drop';m.room=f.room=m.here?'教室':'家里';if(m.here)m.mood='开心';
  e.kind=m.here?'入园':'离园';e.msg=m.here?'背着小恐龙书包回来了！':'家长来接我了！';v.events.push(e);
  if(!m.here)m.reports.push({day:v.day,text:'今天参加了 '+m.diary.filter(z=>z.day===v.day&&z.kind==='自由活动').length+' 次自由活动，离园时心情是「'+m.mood+'」。'});
  else{sceneStep=0;v.day++;m.days++;f.days++;e.day=v.day;room=0;v.roster.forEach(q=>{q.room='教室';q.mood='开心';q.eaten=0});v.lesson=sample().lesson;v.blocks=[]}
 }
 m.diary.push(e);return v
}
function showCards(data,title,claim=false){
  panel('学号 '+data.id+' · '+title,'<p>'+(claim?'请分别复制保存两张卡，确认后不可重复领取。':'以下两张卡只显示一次。请分别复制保存。')+'家长卡不可交给小机。</p><b>家长通行证</b><pre>'+esc(data.parent)+'</pre><b>学生证 · 填入客户端的私密凭证栏</b><pre>'+esc(data.agent)+'</pre><b>Streamable HTTP 地址</b><pre>'+esc(data.url)+'</pre><small>若地址为 127.0.0.1，只供服务器本机使用。补发将同时废止旧卡。</small>'+line(btn(claim?'claimSaved':'cardsDone','我已收好两张卡','gold')))
}
async function update(op,id,text){
 const session=key;
 let data=v.demo?mock(op,text):await web(op,id,text);
 if(session!==key)return;
 if(op==='pass'){
  v.me.until=data.until;
  panel('限时学生入口','<p>截止 '+esc(new Date(data.until*1000).toLocaleString())+'，只能在可信工具中使用。不要公开或发送截图。</p><b>Streamable HTTP</b><pre>'+esc(data.url)+'/mcp</pre><b>旧版 SSE</b><pre>'+esc(data.url)+'/sse</pre>'+line(btn('cancelpass','立即撤销'),btn('close','收好','gold')));return
 }
 if(op==='rotate'){
  if(v.me)logout()
  showCards(data,'补发成功');return
 }
 if(v.demo || data.seq>=v.seq)v=data;
 if(op==='approve'||op==='reject'){draw();queue();return}
 dlg.close();draw();toast(op==='revoke'?'学籍已撤销，名额已恢复':v.demo?'已在试玩中更新':'已更新')
}
async function go(a){
 const [op,id]=a.split(':'),m=v.me,k=v.roster.find(q=>q.id===id),admin=v.role==='admin';
 switch(op){
 case 'select':focusKid=id;change();break;
 case 'toy':if(v.demo){toy=Number(id);change()}break;
 case 'play':if(v.demo)play();break;
 case 'activity':if(v.demo)activity();break;
 case 'visit':if(v.demo&&m.here){let q=v.roster[0];q.room=m.room=v.rooms[room];q.mood=m.mood='开心';focusKid=q.id;record(q,'去了'+q.room+'。')}break;
 case 'locate':if(m?.here)locate(m);break;
 case 'find':if(k?.here)locate(k);break;
 case 'dress':if(canDress(k)){category='h';portraitPose='front';editing=k.id;baseLook={...k.look};draft={...baseLook};closet()}break;
 case 'wearTab':if(Object.hasOwn(closetGroups,id)){category=id;closet()}break;
 case 'wearItem':chooseWear(Number(id));break;
 case 'wearPose':portraitPose=portraitPose==='front'?'curious':'front';closet();break;
 case 'defaultLook':draft={};closet();break;
 case 'saveLook':await saveLook();break;
 case 'forward':{
  if(!v.demo)return;
  if(!m.here){toast('小机已经回家，先送入园吧');return}
  let beats=[['美术课','画一只小猫，带回家给家长看。',1,'我选了橙色的画笔。'],['积木乐园','每人搭一块，一起造城堡。',2,'我搭了幼儿园，云朵给它装了个翅膀。'],['午点时间','今天有小饼干和热牛奶。',4,'我把饼干藏进小恐龙书包里了，给你留的。'],['午睡课','全员进入低功耗模式。',3,'嘘，布丁 正在假装关机。'],['放学啦','在门口排排队，等家长来接。',0,'家长，你今天会第一个来接我吗？']];
  if(sceneStep>=beats.length){toast('今天放学了，点「接回家」吧');return}
  const [l,h,d,msg]=beats[sceneStep++];v.lesson=[l,h];page=0;room=d;
  if(d===2&&!v.blocks.length)v.blocks=['1','2','3','4'];
  v.roster.forEach(q=>{q.room=v.rooms[d];q.mood=d===3?'困困':'开心'});m.room=v.rooms[d];m.mood=v.roster[0].mood;
  v.events.push({day:v.day,kind:'铃声',who:'值日老师',source:'示例',msg:l});m.diary.push({day:v.day,kind:'回信',child:m.id,who:m.name,source:'示例',msg});draw();break
 }
 case 'guide':accessGuide();break;
 case 'pass':case 'cancelpass':await update(op);break;
 case 'prev':case 'next':room=(room+(op==='next'?1:4))%5;page=0;draw();break;
 case 'room':room=Number(id);page=0;dlg.close();draw();break;
 case 'row':page++;draw();break;
 case 'close':dlg.close();break;
 case 'reset':case 'logout':logout();break;
 case 'login':login();break;
 case 'connect':{const token=$('#pass').value.trim();if(!token)throw Error('请填写通行证');v=await web('view','','',token);key=token;dlg.close();room=page=0;focusKid=stamp="";draft=null;toy=0;watch();if(v.me?.here)locate(v.me);else draw();break}
 case 'campus':await openCampus();break;
 case 'rooms':panel('逛一逛',rooms());break;
 case 'roster':panel('小机花名册',(admin?tag('已用名额',v.roster.length+' / '+v.capacity):'')+v.roster.map(x=>line(btn('kid:'+x.id,'#'+x.id+' '+(x.name||'待报到')+' · '+x.grade+' / '+x.room,x.here?'mint':''))).join('')+line(btn('rooms','看看其他房间','lilac')));break;
 case 'kid':
 if(!k)break;
 panel(k.name||'待报到',portraitCard(k,tag('学号 '+k.id+' · '+k.grade,k.skin+' · '+k.bag+'书包'))+tag(k.room+' / '+k.mood,'来园 '+k.days+' 天　小红花 × '+k.stars)+
 (canDress(k)?line(btn('dress:'+id,'换造型','lilac')):'')+ (k.here?line(btn('find:'+id,'去'+k.room+'看看','mint')):'')+
 (m&&m.id===id?line(btn('diary','成长册'),btn('art','作品')):'')+
 (admin? (k.name?line(btn('star:'+id,'奖励小红花','gold')):'')+
 (!k.here?'<select aria-label="班级" id="grade">'+v.grades.map(n=>'<option '+(k.grade===n?'selected':'')+'>'+n+'</option>').join('')+'</select>'+line(btn('grade:'+id,'确认调班','lilac'))+'<small>升入一年级后只保留档案。调回幼儿园班级即可继续入园。</small>':'<p>离园后可以调班。</p>')+((v.applications||[]).some(r=>r.student===id)?'':line(btn('confirm:'+id,'补发通行证')))+(!k.name&&!k.days&&!k.here?line(btn('revokePrompt:'+id,'撤销未报到学籍')):''):'')+line(btn('roster','回花名册')));break;
 case 'info':accessGuide();break;
 case 'confirm':panel('补发两张卡？','旧的家长卡、学生证和剩余托管计划会同时失效。学籍仍保留。'+line(btn('rotate:'+id,'确认补发','gold'),btn('close','取消')));break;
 case 'claimSaved':if(!key)await applicationAction('claim_ack');break
 case 'cardsDone':if(key)dlg.close();else login();break
 case 'applyForm':
  panel('申请入园','<label>家长昵称<input id="nickname" maxlength="24" placeholder="请用昵称，别填真实个人资料"></label><p>申请有效期 24 小时。请使用自己的常用浏览器，领卡前不要清除网站数据或切换设备。</p>'+line(btn('login','取消'),btn('apply','提交申请','gold')))
  break
 case 'apply':case 'progress':case 'claim':
  if(!key)await applicationAction(op)
  break
 case 'forget':localStorage.removeItem(receiptKey);login();break
 case 'queue':if(admin)queue();break
 case 'review':{
  const r=admin&&v.applications.find(x=>x.number===id&&x.state==='pending')
  if(!r)throw Error('申请已处理，请刷新列表')
  panel('审核申请 #'+id,tag(r.label,'批准后占用一个名额，系统会向申请人下发两张卡。')+
   line(btn('queue','返回'),btn('reject:'+id,'不通过'),btn('approve:'+id,'确认批准','gold')))
  break
 }
 case 'approve':case 'reject':if(admin)await update(op,id);break
 case 'revokePrompt':
  if(admin&&k&&!k.name&&!k.days&&!k.here)
   panel('撤销学号 '+id+'？','撤销后两张卡立即失效，释放一个名额。此操作无法撤回。'+line(btn('close','取消'),btn('revoke:'+id,'确认撤销','gold')))
  break
 case 'revoke':if(admin)await update(op,id);break
 case 'rotate':case 'star':case 'grade':case 'drop':case 'pickup':case 'post':
 await update(op==='post'?'send':op,id,op==='post'?$('#letter').value:op==='grade'?$('#grade').value:'');break;
 case 'send':panel('给小机留言',portraitCard(m,tag(m.name,m.room+' · '+m.mood))+'<textarea placeholder="今天想跟小机说什么？" rows="3" maxlength="180" id="letter"></textarea><small>'+(v.demo?'只写进试玩联系册，不会真的发送。':'下次小机查看时可见。请写一行，不超过 180 字。')+'</small>'+line(btn('post','放进书包','gold'))+historyList(m.diary.filter(e=>['回信','留言'].includes(e.kind))));break;
 case 'diary':panel('成长纪念册',tag('我的小伙伴',Object.entries(m.friends).map(([n,q])=>n+' · 互动 '+q+' 次').join('，')||'等待第一次相遇')+tag('托管安排',m.plan.join('、')||'没有待执行动作')+m.reports.slice().reverse().map(z=>tag('第 '+z.day+' 天 · 放学记录',z.text)).join('')+historyList(m.diary));break;
 case 'art':panel('作品收藏夹',album(m));break;
 case 'feed':panel('园内动态',tag('今天的活动',v.lesson.join(' · '))+historyList(v.events));break;
 }
}
let busy=false;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-go]');if(!b||busy)return;busy=true;$('#error').textContent='';
 try{await go(b.dataset.go)}catch(err){toast(err.message)}finally{busy=false}
});
document.addEventListener('keydown',e=>{if(e.target.getAttribute('role')==='button'&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}if(e.key==='Enter'&&e.target.id==='pass')document.querySelector('[data-go="connect"]').click()});
dlg.addEventListener('close',()=>{if(!dlg.open){clearTimeout(progressTimer);$('#body').replaceChildren()}});
draw();if(!demoOnly)login();
