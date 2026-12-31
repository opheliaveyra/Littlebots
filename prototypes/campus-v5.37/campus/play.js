const pixels={"horse": [2, 109, 44, 25, 48, 8], "pin": [10, 2, 12, 28, 32, 6], "bear": [10, 4, 28, 40, 48, 1], "car": [2, 71, 28, 17, 32, 1], "train": [2, 110, 44, 21, 48, 1], "blocks": [6, 3, 36, 36, 48, 1], "bot": [11, 4, 26, 40, 48, 8], "locker": [20, 10, 19, 50, 64, 6], "pen": [9, 4, 14, 26, 32, 1], "lamp": [6, 69, 20, 21, 32, 1], "water": [16, 3, 16, 40, 48, 1], "paper": [4, 68, 24, 20, 32, 1], "plant": [15, 7, 17, 36, 48, 1], "drum": [3, 34, 26, 27, 32, 1], "guitar": [22, 2, 20, 60, 64, 1], "harp": [18, 66, 27, 60, 64, 1], "trumpet": [11, 2, 10, 28, 32, 1], "violin": [16, 2, 16, 44, 48, 1], "bell": [10, 14, 44, 38, 64, 8]}
const layers=['lawn','foundation','facade','roof-blank-v520','crown0','crown1','crown2','indoor',...Object.keys(pixels)].map(n=>{let im=new Image();im.src=n+'.png';return im})
const forest=[]
for(let x=67;x<1495;x+=48)forest.push([x,125+Math.round(Math.sin(x)*7)])
for(let y=183;y<966;y+=55)for(let x of [64,1471])forest.push([x,y])
for(let x of [315,1214,192,1305,605,930])for(let y of [372,774])if(!(y===372&&[192,1305].includes(x)))forest.push([x,y])
forest.push([597,529],[922,538],[1310,560],[216,516],[635,801],[907,798],[124,965],[541,965],[853,963],[1200,962],[1387,965])
function inPool(x,y,m=0){
 x-=110;y-=120
 return [[259,495,107,75],[336,464,87,85],[364,512,81,51],[226,466,64,49],[305,531,79,55],[197,369,31,18],[449,600,25,16]].some(([u,v,a,b])=>((x-u)/(a+m))**2+((y-v)/(b+m))**2<1)
}
function openGround(u,v){
 let x=u*3,y=v*3,B=(a,b,h,k)=>x>=a&&x<=h&&y>=b&&y<=k
 if(!B(90,139,1444,958)||B(339,130,1190,356)||B(581,900,677,976)||B(712,555,824,643)||B(1230,152,1410,296)||B(114,152,304,296))return false
 if(B(248,519,366,535)||B(517,569,590,631))return true
 if(inPool(x,y,14)||B(288,484,344,570)||B(453,679,587,744))return false
 if(forest.some(([a,b])=>Math.abs(a-x)<14&&Math.abs(b-y)<8))return false
 if([206,293,460,559,916,1020,1180,1264].some(a=>B(a-8,841,a+65,860)))return false
 return ![616,875].some(a=>[480,681].some(b=>B(a-7,b,a+48,b+65)))
}
rooms[5]=[]
function yardSpot(name,x,y,w,h,u,v,act,to){let o=add(5,name,x/3,y/3,w/3,h/3,0,()=>{},act,to);o.approach=[u/3,v/3]}
yardSpot('一楼走廊',768,358,830,430,768,381,null,2)
yardSpot('幼儿园门',768,988,136,76,768,938,()=>{})
yardSpot('池塘',414,707,321,198,539,601,()=>{feed=t+7500;say('小鱼游过来了')})
yardSpot('喷泉',768,648,116,114,768,668,()=>{state.quiet=!state.quiet;say(state.quiet?'水花停了':'水花开了')})
yardSpot('种植园',210,321,170,157,210,330,null,16)
yardSpot('游乐区',1320,321,175,157,1320,330,null,17)
yardSpot('球场',1118,721,327,235,1145,626,()=>{state.kick=t;say('传球！')})
yardSpot('木桥',312,536,107,29,312,528,()=>say('听，小溪哗啦啦'))
yardSpot('门卫室',628,977,91,85,628,880,()=>say('早上好，小满！'))
for(let i of [206,293,460,559,916,1020,1180,1264])yardSpot('长椅',i+29,856,58,23,i+29,868,()=>say('坐一会儿吧'))
let fishies=Array.from({length:21},(_,i)=>({x:327+i%4*45,y:580+Math.floor(i/4)*28,a:i*2.4,wait:0,next:0,turn:0}))
let pondTime=0
function pondLife(){
 let dt=Math.min(.06,(t-pondTime)/1000);pondTime=t
 for(let [i,f] of fishies.entries()){
 let ok=(x,y)=>inPool(x,y,-13)&&x<498&&y>520&&y<686&& ![[327,567],[352,585],[315,630],[424,534],[397,675],[452,664]].some(([u,v])=>Math.hypot(x-u,y-v)<19)
 if(!ok(f.x,f.y)){f.x=402+Math.round(Math.random()*50);f.y=583+Math.round(Math.random()*42)}
 if(t>f.next){f.next=t+1350+2600*Math.random();f.wait=t+(Math.random()<.34?900*Math.random()+400:0);f.turn=f.a+Math.random()*3-1.5}
 if(feed>t&&i%3===0)f.turn=Math.atan2(597+i%4*7-f.y,484-i%5*10-f.x)
 if(!ok(f.x+13*Math.cos(f.a),f.y+13*Math.sin(f.a)))f.turn=Math.atan2(608-f.y,411-f.x)
 let da=Math.atan2(Math.sin(f.turn-f.a),Math.cos(f.turn-f.a));f.a+=Math.max(-dt*2,Math.min(dt*2,da))
 let v=t<f.wait?0:dt*(9+i%6*2),co=Math.cos(f.a),si=Math.sin(f.a)
 if(ok(f.x+v*co,f.y+v*si)){f.x+=v*co;f.y+=v*si}
 let x=Math.round(f.x),y=Math.round(f.y),tail=Math.round(Math.sin(t/(v?110:290)+i)*1.7)
 c.fillStyle='#154c642c';c.fillRect(x-1,y+3,5,1)
 let color=['#fc9b6e','#ffd176','#ed886b','#fff1c8'][i%4]
 c.globalAlpha=.74+.12*Math.sin(t/830+i)
 function flake(j,k,col){c.fillStyle=col;c.fillRect(x+Math.round(j*co-k*si),y+Math.round(j*si+k*co),1,1)}
 for(let j=-2;j<=2;j++){flake(j,0,j===0?cream:color);if(j>=-1)flake(j,-1,j===0?cream:color)}
 flake(3,0,color);flake(-3,tail*.45,color);flake(-4,tail*.66,color);flake(-4,tail*.66-1,color)
 c.globalAlpha=1;c.fillStyle='#9cdad74a';c.fillRect(x-2,y-1,4,1)
 }
 for(let i=0;i<62;i++){let x=289+i*89%207+Math.round(5*Math.sin(t/1100+i)),y=528+i*29%156;if(inPool(x,y,-7)){c.fillStyle='rgba(218,255,241,'+(.27+.22*Math.sin(t/680+i))+')';c.fillRect(x,y,5+i%9,1)}}
}
function yardView(){
 c.save();c.translate(-dx*S,-dy*S);c.scale(2,2);c.translate(0,-96);c.drawImage(layers[0],0,0)
 c.fillStyle='#34254435';c.fillRect(385,255,832,203)
 c.drawImage(layers[1],0,0);c.translate(0,96)
 for(let [x,y] of forest){c.fillStyle='#38304b32';c.beginPath();c.ellipse(x+11,y+4,29,8,0,0,7);c.fill()}
 pondLife()
 let pct=state.kick&&t>=state.kick?Math.min(1,(t-state.kick)/1700):0
 let ballX=1154-Math.round(113*Math.sin(Math.PI*pct)),ballY=620-Math.round(21*Math.abs(Math.sin(2*Math.PI*pct)))
 c.fillStyle='#46365650';c.fillRect(ballX-2,624,6,2)
 for(let [k,a] of [['#704552',3],['#fffbea',2],['#704552',1]]){c.fillStyle=k;for(let j=-a;j<=a;j++){let w=Math.floor(Math.sqrt(a*a-j*j));c.fillRect(ballX-w,ballY+j,2*w+1,1)}}
 c.restore()
}
function scenery(){
 let objects=[{y:119,draw:()=>{for(let i of [2,3])c.drawImage(layers[i],-dx*S,(-32-dy)*S,3072,2208)}},{y:214,draw:()=>{
 let x=256,y=201
 oval(x,y+4,18,11,ink);oval(x,y+3,17,10,cream);oval(x,y+1,15,8,blue);oval(x,y,14,7,'#95e1dc');box(x-3,y-12,7,14,oak);oval(x,y-11,8,3,ink);oval(x,y-12,8,3,cream);dot(x,y-15,3,gold)
 if(!state.quiet)for(let i=0;i<36;i++){let p=(t/1100+i/36)%1;r(x+Math.round((i%2?1:-1)*12*p),y-16+Math.round(17*p*p-8*Math.sin(p*Math.PI)),1,1,i%3?white:blue)}
 }}]
 for(let [i,[x,y]] of forest.entries())objects.push({y:y/3,draw:()=>{
 let u=2*x-dx*S,v=2*y-dy*S;if(u< -100||u>g.width+100||v<0||v>g.height+220)return
 c.fillStyle='#8b543f';c.fillRect(u-9,v-72,18,72)
 if(Math.abs(player.x*3-x)<51&&player.y*3<y&&player.y*3>y-100)c.globalAlpha=.46
 c.drawImage(layers[4+i%3],u-96+Math.round(Math.sin(t/680+i))*2,v-198,192,204);c.globalAlpha=1
 }})
 return objects
}
let washUntil=0
function bathFloor(){
 r(0,0,512,336,'#514257');box(5,5,502,326,cream)
 for(let x=13;x<495;x+=18)for(let y=12;y<314;y+=14)r(x,y,17,13,y<108?'#cceae3':(x+y)%4?'#e8f5ed':'#d9ede5')
 box(12,100,488,8,mint);rug(85,139,130,32,'#89cec7',cream)
 for(let x of [54,458])pot(x,300,true)
 for(let x of [110,144,178]){box(x-14,66,29,36,white);box(x-12,68,25,32,'#9ad9e1');for(let j=0;j<10;j++)r(x-8+j,83-j,2,1,white)}
 for(let i=0;i<3;i++){
 let x=274+i*71;scaleAt(x+34,120,.63,()=>{box(x,24,69,96,wood);box(x+4,28,61,88,[mint,gold,red][i]);box(x+10,35,49,27,cream);star(x+34,48,oak);dot(x+51,82,4,ink);dot(x+51,81,3,white);box(x+7,109,55,6,ink)})}
 box(82,223,60,16,oak);for(let i=0;i<4;i++)box(85+14*i,225,10,18,pal[i])
 label('毛巾',112,262)
}
for(let j=2;j<=4;j++){
 let k=11+j;rooms[k]=[];groups[k]=[];names[k]='儿童卫生间'
 rooms[j]=rooms[j].filter(o=>o.name!=='右窗')
 link(j,k,338,110,54,86,()=>{box(312,37,52,71,wood);box(315,40,46,66,'#8fd4cd');box(321,48,34,24,white);dot(338,59,6,blue);dot(352,87,3,ink);tip(338,35,'卫生间');rug(312,110,51,11,mint,white)})
 link(k,j,256,324,100,30,()=>{rug(208,294,96,30,mint,cream);label('走廊 ↓',256,313)})
 add(k,'洗手台',144,127,189,103,21,()=>{
 box(49,91,190,39,'#83c7b9');box(47,86,194,28,white)
 for(let x of [82,144,206]){
 oval(x,101,23,9,ink);oval(x,101,21,8,'#c2e4ec');box(x-3,78,7,18,white);box(x-3,78,13,6,white)
 if(t<washUntil){r(x+6,84,3,17,blue);for(let a=0;a<5;a++)dot(x-9+a*5,100+Math.round(2*Math.sin(t/130+a)),2,white)}
 }},()=>{washUntil=t+3500;state.washed=true;say('洗好手了')})
 add(k,'毛巾',112,246,107,44,26,()=>{},()=>say(state.washed?'擦干小手':'先洗手吧'))
 add(k,'隔间',378,120,210,96,16,()=>{},()=>say('轻轻关好门'))
}
function street(){
 modal('园区地图')
 let map=document.createElement('canvas');map.width=512;map.height=368;let mc=map.getContext('2d');mc.imageSmoothingEnabled=false
 for(let z of layers.slice(0,4))mc.drawImage(z,0,0,512,368)
 for(let [x,y] of forest)mc.drawImage(layers[4],x/3-16,y/3-1,32,34)
 let marker=room===5?[player.x,player.y+32]:[256,97];mc.fillStyle='#643955';mc.beginPath();mc.arc(...marker,10,0,Math.PI*2);mc.fill();mc.fillStyle='#ffd876';mc.fillRect(marker[0]-5,marker[1]-5,10,10)
 map.style.borderRadius='12px';panel.append(map)
 map.onclick=e=>{let b=map.getBoundingClientRect(),x=(e.clientX-b.left)*512/b.width,y=(e.clientY-b.top)*368/b.height-32;pop.close();full=introView=false;if(y<118&&(x<116||x>397)){place(x<116?16:17,null,5);return}if(y<118&&x>116&&x<397){place(2,null,5);return}if(room!==5)place(5,null,2);resize();command(null,x,y)}
 let el=document.createElement('section');el.className='street';panel.append(el)
 function stop(n,j,o){let b=document.createElement('button');b.textContent=n;b.onclick=()=>{pop.close();autoplay=full=introView=false;resize();if(o){if(room!==5)place(5,{x:256,y:134,dir:0});command(o)}else if(j!==room)place(j,null,j===5?2:j<2||j>5?(j>12?j-11:levels.findIndex(a=>a.includes(j))+2):null)};if(j===room&&!o)b.className='here';el.append(b)}
 for(let j=4;j>=2;j--){stop((j-1)+'F',j);for(let k of levels[j-2])stop(names[k].replace('月亮',''),k);stop('洗手间',j+11)}
 stop('户外',5);for(let n of ['池塘','喷泉','球场','种植园','游乐区','木桥','幼儿园门'])stop(n,5,getObj(5,n))
}
function diary(){
 modal('小满的日记')
 let book=document.createElement('article');book.className='paper'
 let p=state.part
 book.innerHTML='<b>第一天　池塘里的朋友</b><p>'+['背上小书包，今天我来幼儿园啦。','木桥下面有小鱼。它一甩尾巴，就钻进水纹里了。','我把小鱼画在了纸上。','我的小鱼住进了班里的作品墙！','放学啦。我带了一张小鱼纪念卡回家。'][p]+'</p>'+(state.washed?'画画的小手也洗干净了。':'')
 panel.append(book);if(p>=2)book.append(artView(state.gallery||state.draft))
 if(p===4)btn('纪念卡',card)
}
function profile(){
 modal('学生证')
 let a=document.createElement('section');a.className='badge';panel.append(a)
 let m=document.createElement('canvas');m.width=m.height=64;m.getContext('2d').drawImage(pics[player.id],64,0,64,64,0,0,64,64);a.append(m)
 a.insertAdjacentHTML('beforeend','<div><b>小满　·　向日葵班</b><br>'+names[room]+'　'+(sitting?'坐着':player.path.length?'行走中':'休息中')+'</div>')
 panel.insertAdjacentHTML('beforeend','<p>今日课表</p>'+['自然观察','创意绘画','作品分享','放学'].map((n,i)=>'<div class="course">'+(i<state.part?'✓　':state.part===i?'◆　':'○　')+n+'</div>').join(''))
}

// New independent outdoor areas. Coordinates are foot positions, not sprite centres.
let sitting=null,splashEnd=0,swingEnd=0
function scaleAt(x,y,f,draw){
 let q=zoomFactor,u=originX,v=originY;zoomFactor=q*f;originX+=q*(1-f)*x;originY+=q*(1-f)*y
 try{draw()}finally{zoomFactor=q;originX=u;originY=v}
}
function scaled(j,name,f){
 let o=getObj(j,name);if(!o)throw Error(name)
 adjust(o,f)
}
for(let j of [0,1,6,7,8,9,10,11,12])for(let o of rooms[j]){
 if(o.name.endsWith('的床位'))adjust(o,.59,o.x<256?146:366)
 else if(o.to==null&&o.d&&o.y>110){
 let f=({'小钢琴':j===0?.57:.35,'点歌台':.31,'随机一首':.29,'心愿箱':.29,'休息床':.37,'用餐':.48,'今日菜单':.48,'回收':.47,'打饭':.53,'选餐':.56,'画画桌':.54,'拼图桌':.54,'拼色游戏':.52,'阅读桌':.53,'玩具厨房':.53,'小熊玩偶':.38,'故事书':.52,'蜡笔画':.47,'画展':.47,'左颜料柜':.51,'右颜料柜':.51,'园务安排':.47,'小印章':.5,'心情卡':.49,'医药箱':.35,'健康贴纸':.48,'小鱼缸':.55,'软垫':.65,'积木城堡':.55,'搭高高':.51,'彩色球':.66,'小花园':.5})[o.name]??.61
 if(/小椅子|餐椅/.test(o.name))f=.78
 adjust(o,f);o.approach=[o.x,Math.min(312,o.y+6)]
 }
}
function moveItem(o,x,y){
 let old=o.draw,ax=x-o.x,ay=y-o.y
 o.draw=()=>{originX+=ax*zoomFactor;originY+=ay*zoomFactor;old();originX-=ax*zoomFactor;originY-=ay*zoomFactor}
 Object.assign(o,{x,y,approach:[x,Math.min(312,y+7)]})
}
for(let j of [0,6]){
 let seats=rooms[j].filter(o=>/餐椅|小椅子/.test(o.name))
 seats.forEach((o,i)=>{
 let x=j===0?(i<4?210:302)+(i%4<2?-13:13):111+(i%2?14:-14)
 let y=j===0?(i%2?224:179):(i<2?254:296)
 moveItem(o,x,y)
 o.action=()=>{seatHere(o);say('坐下啦')}
 o.approach=[x,y+7]
 })
}
getObj(0,'画画桌').approach=[210,206]
getObj(0,'拼图桌').approach=[302,206]
for(let j of [0,10]){
 let o=getObj(j,'小钢琴');o.approach=[o.x,o.y+6]
 let old=o.action;o.action=()=>{seatHere(o,o.x,o.y+7,3);old()}
}
let lunch=getObj(6,'用餐'),serveLunch=lunch.action
lunch.action=()=>{if(state.stage===2)seatHere(lunch,97,254);serveLunch()}
for(let j of [2,3,4]){
 for(let o of rooms[j]){
 if(o.to===5){o.draw=()=>{box(211,267,90,57,wood);for(let x of [215,257]){box(x,270,40,51,'#80cdd5');r(x+5,276,4,28,white);r(x+28,279,2,21,cream)}tip(256,289,'出门 ↓')};o.w=90;o.h=57;o.d=49;o.approach=[256,258]}
 else if(o.to!=null&&o.y===108){adjust(o,.76);o.approach=[o.x,116]}
 else if(o.to!=null&&o.y===110){adjust(o,.75);o.approach=[o.x,116]}
 else if(o.to!=null&&o.y===277){o.draw=()=>steps(o.x,277,o.to>j);o.d=58;o.h=58;o.approach=[o.x,210]}
 }
}
function steps(x,y,up){
 box(x-44,y-58,89,59,wood);box(x-41,y-55,83,16,cream)
 for(let i=0;i<8;i++){let v=y-40+i*5;box(x-39,v,79,6,up?oak:'#cd9268');r(x-37,v+1,75,2,cream)}
 for(let a of [-40,40]){for(let n=0;n<4;n++)box(x+a-2,y-53+n*13,5,15,wood);r(x+a-1,y-53,2,50,gold);dot(x+a,y-52,3,ink);dot(x+a,y-52,2,oak)}
 tip(x,y-42,up?'上楼 ↑':'下楼 ↓',up?'#cbefd4':'#ffddac')
}
for(let j=13;j<=15;j++){
 let sink=getObj(j,'洗手台');adjust(sink,.55);sink.d=12;sink.approach=[144,133]
 let towel=getObj(j,'毛巾');towel.w=60;towel.d=10
}
for(let j=16;j<=17;j++){
 names[j]=j===16?'种植园':'游乐区';rooms[j]=[];groups[j]=[]
 let exit=link(j,5,256,330,82,25,()=>{rug(219,306,74,22,oak,cream);label('回校园 ↓',256,321,ink,10)})
 exit.approach=[256,296]
}
function fieldBase(){
 seed=210
 r(0,0,512,336,'#98ce74')
 for(let i=0;i<1450;i++)r(rand(512),rand(336),rand(4)+1,1,i%2?'#acd978':'#87c16c')
 for(let i=0;i<19;i++){let x=6+i*28;c.drawImage(layers[4+i%3],x-25,-8,52,55)}
 for(let [x,n] of [[0,52]])fence(x,54,n)
 for(let x of [3,501])for(let y=54;y<332;y+=10)box(x,y,8,12,oak)
 for(let x of [4,297])fence(x,330,21)
 let paths=room===16?[[18,140,475,37],[232,47,47,281],[19,265,470,24],[124,50,29,234],[367,50,28,234]]:[[18,158,476,38],[230,45,52,281],[26,280,462,21]]
 for(let pad of [2,0])for(let [x,y,w,h] of paths)r(x-pad,y-pad,w+pad*2,h+pad*2,pad?'#c79c6b':'#f2d59b')
 for(let [x,y,w,h] of paths)for(let i=0;i<w*h/115;i++)r(x+rand(w),y+rand(h),3,1,'#ffe7b3')
 for(let x=20;x<500;x+=15)if(Math.abs(x-256)>45){bush(x,314,x%2?white:gold);if(x%3)flower(x,305,red)}
 tip(256,48,names[room])
 if(room===17){
 oval(390,240,76,33,'#d18e56');oval(390,239,74,31,'#ffdd93')
 for(let i=0;i<180;i++)r(333+rand(114),221+rand(34),2,1,oak)
 for(let x of [115,390]){oval(x,115,79,38,'#6dad6a');oval(x,113,77,37,x===115?'#a6dbc4':'#f6d288')}
 }
}
let crops=['番茄','胡萝卜','白菜','草莓','萝卜','南瓜']
function plot(x,y,i){
 let wet=state['wet'+i]
 foot(x,y,73,47,wood);foot(x,y-4,69,40,wet?'#87533f':'#b5764d')
 for(let j=0;j<3;j++){let v=y-9-j*12;r(x-31,v,62,2,'#764739')
 for(let a=-24;a<=24;a+=12){
 let u=x+a;oval(u,v-2,5,3,pine);oval(u-2,v-4,3,2,lime);oval(u+2,v-5,2,3,green)
 if(wet||j!==1){dot(u,v-2,i===5?4:3,ink);dot(u,v-2,i===5?3:2,[red,'#f3963c',mint,'#d94d5e',cream,oak][i]);r(u-1,v-4,2,1,white)}
 }}
 box(x-13,y-59,26,12,cream);label(crops[i],x,y-50,ink,8)
}
for(let [i,[x,y]] of [[77,126],[190,126],[321,126],[435,126],[77,244],[435,244]].entries()){
 add(16,crops[i],x,y,73,59,45,()=>plot(x,y,i),()=>{
 if(!state.can)return say('先去工具架拿水壶')
 if(!state.waterLeft)return say('去水龙头接水吧')
 state.waterLeft--;state['wet'+i]=true;splashEnd=t+1300;state.lastCrop=i;say(crops[i]+'喝到水啦')
 })
}
add(16,'工具架',189,242,64,51,16,()=>{
 foot(189,242,62,43,wood);foot(189,238,55,36,'#ae6851')
 for(let x of [170,184,198]){box(x,207,3,22,oak);box(x-2,224,7,8,cream)}
 box(154,196,70,7,red);box(154,230,70,5,oak)
 if(!state.can){box(205,222,10,8,blue);r(212,218,3,8,skyBlue)}
},()=>{state.can=true;say('拿到水壶啦')})
const skyBlue='#b1edfa'
add(16,'接水台',320,241,61,41,19,()=>{
 foot(320,241,56,21,wood);oval(320,221,27,8,ink);oval(320,221,24,6,blue)
 box(306,198,6,24,cream);box(306,197,16,6,cream)
 if(t<splashEnd&&state.lastCrop===-1)r(319,202,2,20,skyBlue)
},()=>{if(!state.can)return say('先拿水壶吧');state.waterLeft=6;splashEnd=t+1600;state.lastCrop=-1;say('接满一壶水')})
function swingOffset(i){return Math.round(Math.sin(t/(t<swingEnd?315:590)+i)*(t<swingEnd?11:3))}
for(let i=0;i<2;i++){
 let x=84+i*58
 let o=add(17,'秋千 '+(i+1),x,135,53,64,17,()=>{
 for(let a of [-25,25]){box(x+a-2,78,5,57,wood);box(x+a-3,129,7,6,red)}
 box(x-29,72,58,8,oak)
 let z=swingOffset(i)
 for(let a of [-10,10])for(let k=0;k<40;k++)r(x+a+Math.round(z*k/40),80+k,1,2,ink)
 box(x-12+z,120,25,5,i?red:blue)
 },()=>{swingEnd=t+6700;seatHere(o);sitting.swing=i})
}
add(17,'滑梯',389,138,104,85,54,()=>{
 for(let a of [372,400])box(a,69,6,65,wood)
 for(let i=0;i<7;i++)box(374,86+i*7,30,5,oak)
 box(367,62,43,26,cream);for(let i=0;i<18;i++)r(386-i*2,47+i,4*i+3,1,red)
 for(let j=0;j<53;j++){let x=401+Math.floor(j*.62);r(x,86+j,26,1,ink);r(x+2,86+j,22,1,blue);r(x+4,86+j,3,1,skyBlue)}
},()=>{rideStart=t;say('咻！')})
let rideStart=-5000
add(17,'沙坑',389,267,133,54,0,()=>{
 box(347,231,12,11,blue);box(345,228,16,4,cream)
 if(state.castle){for(let x of [378,406,392]){let y=x===392?227:235;box(x-8,y,17,16,oak);box(x-9,y-2,19,5,cream)}r(392,210,2,16,wood);r(394,211,9,5,red)}
},()=>{state.castle=!state.castle;say(state.castle?'沙堡完成啦':'铺平沙子')}).approach=[369,249]
add(17,'跷跷板',118,253,114,38,16,()=>{
 let z=state.tilt?1:-1
 for(let i=0;i<13;i++)r(118-i,238+i,i*2+1,1,wood)
 for(let i=-52;i<=52;i++)r(118+i,232+Math.round(i/5)*z,1,5,oak)
 for(let i of [-1,1])box(112+45*i,230+9*i*z,16,6,i>0?red:blue)
},()=>{state.tilt=!state.tilt;say('一上一下')})
for(let [id,x,y] of [[8,204,163],[9,303,208],[1,439,178]])groups[17].push({id,x,y,name:['米粒','小葵','果果'][id===1?0:id-7],dir:0,next:1200+id*540,path:[],status:'',frame:1})
// Chair positions and approach points kept independent from the collision bounds.
for(let j of [0,6]){
 let seats=rooms[j].filter(o=>/餐椅|小椅子/.test(o.name))
 seats.forEach((o,i)=>{
 let back=j===0?i%2===0:i<2, left=j===0?i%4<2:i===0
 let x=o.x,y=j===0?(back?178:220):(back?253:294)
 moveItem(o,x,y);o.approach=back?[x+(left?-17:17),y+3]:[x,y+6]
 o.draw=()=>{for(let a of [-6,5])box(x+a,y-6,3,7,wood);box(x-7,y-14,14,8,j?red:gold);r(x-5,y-12,10,1,cream);box(x-8,y-8,16,5,j?red:gold);r(x-6,y-7,12,1,cream)}
 o.action=()=>{seatHere(o,x,y+1);say('坐下啦')}
 })
}
for(let j of [0,10]){
 let o=getObj(j,'小钢琴'),x=o.x,y=o.y
 o.action=()=>{seatHere(o,x,y+4,3);jukebox()}
 o.draw=()=>{
 let w=j?60:52
 foot(x,y,w,31,wine);foot(x,y-16,w-4,13,plum);foot(x,y-29,w+3,4,wood)
 r(x-w/2+4,y-15,w-8,1,oak)
 for(let i=0;i<14;i++){
 let a=x-21+i*3
 r(a,y-13,3,7,ink);r(a,y-12,2,5,white)
 if(i%7!==2&&i%7!==6)r(a+2,y-13,2,4,plum)
 }
 scaleAt(x,y-22,.45,()=>book(x,y-22))
 for(let a of [-10,8])box(x+a,y+2,3,6,wood)
 box(x-12,y-4,24,6,wood);r(x-10,y-3,20,2,red)
 if(!song.paused)label('♪',x+18,y-35,ink)
 }
 o.w=j?60:52;o.h=34;o.d=16;o.approach=[x,y+6]
}
for(let [name,x,y] of [['作品墙',51,120],['照片墙',460,124],['窗户',384,120]])getObj(0,name).approach=[x,y]
for(let i=0;i<3;i++){
 let k=13+i
 getObj(k,'隔间').h=61
 getObj(k,'洗手台').approach=[144,134]
}
for(let o of rooms[5].filter(o=>o.name==='长椅'))o.action=()=>{seatHere(o,o.x,o.y-1);say('歇一会儿')}
for(let i=0;i<2;i++){
 let x=215+78*i
 let o=add(6,'小餐桌 '+(i+1),x,272,48,25,18,()=>{
  scaleAt(x,272,.5,()=>{seatTable(x,272);dish(x-24,245,i);dish(x+24,245,i+1);mug(x,246,mint)})
 },()=>say('午餐时间'))
 for(let a of [-13,13]){
 let b=add(6,'座位 '+(2*i+(a<0?1:2)),x+a,294,16,15,7,()=>{scaleAt(x+a,294,.69,()=>chair(x+a,294,mint))},()=>seatHere(b))
 }
}
let sprout=getObj(16,'接水台')
sprout.draw=()=>{
 foot(320,241,40,11,wood);oval(320,230,20,5,ink);oval(320,230,18,4,blue)
 box(311,216,4,15,cream);box(311,215,12,4,cream)
 if(t<splashEnd&&state.lastCrop===-1)r(320,218,2,12,skyBlue)
}
sprout.d=11;sprout.w=42;sprout.approach=[320,246]
getObj(16,'工具架').approach=[202,248]
for(let o of rooms[16].filter(o=>crops.includes(o.name)))o.approach=[o.x,o.y+6]
for(let o of rooms[17].filter(o=>o.name.startsWith('秋千')))o.approach=[o.x,o.y+6]
function stairFloor(){
 r(0,0,512,336,'#493b51')
 box(11,9,490,318,wood);box(17,15,478,307,'#ffe3b9')
 for(let x=26;x<490;x+=23)r(x,16,2,95,'#f7ce9d')
 for(let x of [64,213,362])windowArt(x,false)
 box(18,92,476,8,oak)
 for(let x=21;x<490;x+=26)for(let y=101;y<316;y+=18){r(x,y,26,18,'#c39466');r(x,y,25,17,'#f2cb96')}
 rug(85,106,344,41,room===18?mint:vio,white)
 for(let x of [100,170,240,310,380])star(x,127,cream)
 for(let x of [170,341]){
 for(let i=0;i<12;i++){
 let y=154+10*i;box(x-58,y,116,12,wood);r(x-56,y+1,112,7,x===170?'#efb780':'#ffe2a6');r(x-56,y+1,112,2,cream)
 }
 for(let a of [-60,60]){
 for(let y=152;y<285;y+=16){box(x+a-3,y-12,7,22,cream);dot(x+a,y-12,4,wood)}
 box(x+a-2,138,5,141,oak)
 }}
 for(let x of [57,455]){pot(x,124,true);pot(x,292,true)}
 box(246,162,20,117,oak);box(248,164,16,112,cream)
 for(let y=177;y<274;y+=24)flower(256,y,red)
}
for(let j=2;j<=3;j++){
 let k=16+j
 names[k]=(j-1)+'–'+j+'F 楼梯间';rooms[k]=[];groups[k]=[]
 for(let [id,to] of [[j,j+1],[j+1,j]]){
 let o=rooms[id].find(a=>a.to===to);o.to=k;o.name=id===j?'上楼':'下楼'
 o.draw=()=>steps(o.x,277,id===j)
 }
 for(let [to,x] of [[j,170],[j+1,341]]){
 let o=link(k,to,x,317,112,43,()=>{rug(x-53,278,106,40,to===j?mint:vio,white);label((to-1)+'F 走廊',x,302,ink)})
 o.approach=[x,272];o.layer=0
 }
}
function stepsValid(x,y){return x>118&&x<392&&y>=106&&y<312&&(y<=140||x<=219||x>=292)}

const pixIndex=Object.keys(pixels)
function prop(n,x,y,h,f=0){
 let [sx,sy,w,v,step,count]=pixels[n],height=Math.round(h*S),width=Math.round(height*w/v)
 c.drawImage(layers[8+pixIndex.indexOf(n)],sx+step*(Math.floor(f)%count),sy,w,v,Math.round(originX+x*S-width/2),Math.round(originY+y*S-height),width,height)
}
function tile6(i,j,x,y,w=12){
 let size=Math.round(w*S)
 c.drawImage(layers[7],i*17,j*17,16,16,Math.round(originX+x*S-size/2),Math.round(originY+y*S-size),size,size)
}
function fixture(j,name,x,y,w,h,d,fn,on,approach){
 let o=add(j,name,x,y,w,h,d,()=>fn(x,y),on);o.approach=approach||[x,y+7];o.extra=true;return o
}
function roomDetails(){
 if(room===12){
 for(let x of [154,358]){oval(x,220,41,21,'#558e85');oval(x,218,41,21,'#ffedc8');oval(x,218,38,19,x===154?'#ebae85':'#b9c9ee')}
 }
 if(room===10){
 for(let x of [167,345]){rug(x-39,164,78,27,'#aa5765',oak);rug(x-39,236,78,26,'#ae6170',oak)}
 for(let i=0;i<8;i++){let x=122+i*38;star(x,135+(i%2)*5,i%2?gold:cream)}
 }
 if(room===9){
 for(let i=0;i<2;i++){
 let y=229+i*8;r(143,y,57,2,cream);for(let x=146;x<200;x+=8)r(x,y-1,2,4,wood)
 }
 for(let i=0;i<7;i++)r(310+i*9,234,5,2,cream)
 }
 if(room===11){
 for(let a of [173,339]){r(a-22,103,44,2,br6);for(let j=-1;j<2;j++){let u=a+15*j;box(u-6,104,13,16,white);flower(u,112,pal[(j+1+(a===339?2:0))%5]);r(u-1,102,2,4,wood)}}
 }
}
const br6='#7f4e4a'
function smallSeat(j,n,x,y,k){
 let o=fixture(j,n,x,y,16,15,7,()=>{for(let a of [-6,4])box(x+a,y-6,3,7,wood);box(x-7,y-14,14,8,k);r(x-5,y-12,10,1,white);box(x-8,y-8,16,5,k);r(x-6,y-7,12,1,cream)},()=>{seatHere(o,x,y+1);say(j===12?'坐下来读一会儿':'坐好了')})
}
function lowShelf(x,y,id){
 let name=id?'动物小书架':'自然小书架'
 fixture(12,name,x,y,45,29,12,()=>{
 foot(x,y,46,24,wood);for(let j of [0,1])for(let i=-1;i<=1;i++)tile6(46+i+id,12+j*2,x+i*14,y-11+j*11,14)
 foot(x,y-22,48,4,oak);prop(id?'plant':'bear',x-11,y-25,12)
 },()=>{modal(name);for(let [title,line] of (id?[['小兔的长耳朵','风吹过来，耳朵里装满了草叶的声音。'],['小熊借书','小熊把最喜欢的这一页，读给窗边的蜜蜂听。']]:[['种子醒了','一场雨后，小种子从泥土里探出了脑袋。'],['小鱼的伞','荷叶底下，小鱼等一滴雨落进池塘。']]))btn(title,()=>{state.read6=title;remember();modal(title,line)})})
}
lowShelf(53,220,0);lowShelf(459,220,1)
for(let x of [154,358]){
 let left=x===154
 for(let a of [-14,14])smallSeat(12,'阅读椅 '+(left?'左':'右')+(a<0?'一':'二'),x+a,231,left?red:blue)
 fixture(12,left?'小兔阅读桌':'小熊阅读桌',x,208,46,26,15,()=>{
 scaleAt(x,208,.48,()=>seatTable(x,208));scaleAt(x-6,197,.49,()=>book(x-6,193));prop('lamp',x+13,196,16)
 if(state['lamp'+x])oval(x+8,195,8,3,'#fff8a47d')
 },()=>{state['lamp'+x]=!state['lamp'+x];say(state['lamp'+x]?'阅读灯亮了':'关灯啦')})
}
for(let a of [-1,1])smallSeat(12,'窗边阅读椅 '+(a<0?'左':'右'),256+14*a,286,mint)
for(let a of [-1,1]){
 let x=256+a*64,id=a<0?0:1
 fixture(11,id?'水彩画架':'素描画架',x,192,43,43,14,()=>{
 scaleAt(x,192,.47,()=>easel(x,192,true))
 if(!state.art.some(Boolean)){r(x-13,156,27,20,id?'#ffc895':'#cdf0e4');dot(x+6,162,3,id?cream:gold);for(let i=0;i<10;i++)r(x-11+i,167+i,15,1,id?red:teal)}
 },paint)
 fixture(11,id?'画纸柜':'画笔柜',x+9*a,277,45,34,14,(x,y)=>{
 cupboard(x,y,44,24,id?mint:oak,3);prop(id?'paper':'pen',x-11,y-24,id?8:13);prop(id?'pen':'paper',x+10,y-24,id?13:8)
 for(let i=-1;i<=1;i++)r(x+i*13-3,y-15,7,4,pal[i+2+id])
 },()=>{state.supply=id?'水彩纸':'彩色笔';say('拿好了'+state.supply)})
 let u=a<0?52:460
 fixture(11,id?'蓝色储物柜':'黄色储物柜',u,155,27,40,12,(x,y)=>{for(let v of [-7,7])prop('locker',x+v,y,39,state['cab'+x]?3:0);r(x-10,y-27,5,3,id?blue:gold)},()=>{state['cab'+u]=!state['cab'+u];say(state['cab'+u]?'找到围裙了':'关好柜门')})
}
let sound6=null,sounding='',ringUntil=0
function unlockKeys(){try{sound6??=new AudioContext();if(sound6.state==='suspended')sound6.resume()}catch{}}
function hit(n,f,kind){
 sounding=n;ringUntil=t+900;unlockKeys()
 if(!sound6)return say('轻轻试了一下'+n)
 let ac=sound6,now=ac.currentTime,duration=n==='小鼓'?.24:n==='手铃'?1.45:.72
 for(let m of [1,2,3]){
 let tone=ac.createOscillator(),gain=ac.createGain();tone.type=kind;tone.frequency.value=f*(n==='手铃'?[1,2.73,4.02][m-1]:m)
 if(n==='小鼓')tone.frequency.exponentialRampToValueAtTime(62*m,now+.16)
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.105/(m*m),now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
 tone.connect(gain);gain.connect(ac.destination);tone.start(now);tone.stop(now+duration+.01)
 }
}
for(let [n,img,x,y,h,f,kind] of [['小鼓','drum',150,181,13,188,'sine'],['木吉他','guitar',187,181,32,220,'triangle'],['小竖琴','harp',326,181,28,440,'sine'],['小提琴','violin',364,181,25,392,'triangle'],['手铃','bell',166,251,15,660,'sine'],['小号','trumpet',345,251,21,294,'sawtooth']]){
 fixture(10,n,x,y,26,Math.max(26,h+6),12,()=>{
 let on=sounding===n&&ringUntil>t
 let z=h<=21?10:3
 foot(x,y,25,z,wood);foot(x,y-z+3,27,4,oak)
 prop(img,x,y-z-(on?1:0),h,on?t/95:0)
 if(on){star(x+8,y-z-h-5,gold);star(x-7,y-z-h-2,cream)}
 },()=>hit(n,f,kind))
}
for(let x of [113,400])smallSeat(10,x<200?'听众席一':'听众席二',x,250,x<200?mint:gold)
for(let [i,x] of [184,330].entries()){
 fixture(6,'午餐桌 '+(i+1),x,174,46,24,16,()=>{
 scaleAt(x,174,.49,()=>{seatTable(x,174);dish(x-24,147,i+1);dish(x+24,147,i);mug(x,150,blue)})
 for(let u of [-17,17]){r(x+u,158,1,7,ink);r(x+u-1,157,3,3,white)}
 },()=>{if(state.stage===2){seatHere(null,x-13,195);serve(2)}else say('来这里吃午餐吧')})
 for(let a of [-13,13])smallSeat(6,'午餐椅 '+(i*2+(a<0?1:2)),x+a,196,i?mint:gold)
}
fixture(6,'餐具架',52,233,33,32,13,(x,y)=>{
 cupboard(x,y,32,20,oak);for(let j of [-9,1,10])tile6(j===10?54:55,15,x+j,y-20,11)
 for(let a of [-10,0,10]){oval(x+a,y-7,4,2,cream);r(x+a-3,y-8,7,1,blue)}
},()=>{state.cutlery=!state.cutlery;say(state.cutlery?'拿好小勺和碗':'放回餐具')})
fixture(6,'饮水机',452,228,23,36,12,(x,y)=>prop('water',x,y,34),()=>say('喝了几口温水'))
let startToy={},activeToy=''
for(let [n,img,x,y,h,w] of [['摇摇马','horse',166,179,22,37],['小火车','train',170,234,12,55],['玩具车','car',338,234,10,58],['小熊','bear',309,163,17,21],['彩色积木','blocks',253,147,15,22],['风车','pin',65,146,21,18],['发条机器人','bot',357,164,18,19]]){
 fixture(9,n,x,y,w,h+5,Math.min(h,10),()=>{
 let time=t-(startToy[n]??-9000),on=time<3200,driving=img==='car'||img==='train'
 let u=driving&&on?Math.round(16*Math.sin(time*Math.PI/1600)):0
 if(!driving)oval(x,y,Math.floor(w*.49),3,'#603d4d2f')
 prop(img,x+u,y-(on&&['bear','blocks'].includes(img)?Math.round(3*Math.abs(Math.sin(time/170))):0),h,on?time/118:img==='pin'?t/380:0)
 },()=>{startToy[n]=t;say(({小熊:'抱抱小熊',小火车:'呜——出发！',发条机器人:'咔哒，发条上好了',风车:'呼！',玩具车:'小车开动啦',彩色积木:'再搭一块',摇摇马:'摇呀摇'})[n])})
}
for(let x of [164,350]){
 fixture(9,x<200?'玩具收纳架':'积木收纳架',x,282,40,30,12,()=>{
 cupboard(x,282,40,20,x<200?red:mint);prop(x<200?'bear':'blocks',x-9,262,11);prop(x<200?'car':'bot',x+8,262,9)
 },()=>say('玩具放好啦'))
}
moveItem(getObj(6,'今日菜单'),256,146)
for(let [j,x,y] of [[10,46,152],[10,466,152],[12,182,140],[12,330,140],[11,139,130],[11,373,130]]){
 fixture(j,(x<256?'左':'右')+'窗下盆栽',x,y,14,23,6,()=>{
 prop('plant',x,y,21)
 if(state[j+'盆栽'+x])flower(x-1,y-21,red)
 },()=>{state[j+'盆栽'+x]=!state[j+'盆栽'+x];say(state[j+'盆栽'+x]?'开了一朵小花':'浇好水啦')})
}
for(let [n,side] of [['小鼓',-1],['木吉他',1],['小竖琴',-1],['小提琴',1],['手铃',1],['小号',-1]]){
 let o=getObj(10,n);o.approach=[o.x+side*19,o.y+3]
}
let pony6=getObj(9,'摇摇马')
pony6.action=()=>{startToy['摇摇马']=t;seatHere(pony6,pony6.x+2,pony6.y-2,1);say('摇呀摇')}

function seatHere(o,x=o.x,y=o.y,dir=0){
 let seat=o||items.find(v=>Math.abs(v.x-x)<2&&Math.abs(v.y-y)<2&&/椅|座位/.test(v.name))
 if(!seat||seat.name==='用餐')seat=items.find(v=>Math.abs(v.x-x)<2&&Math.abs(v.y-y)<2&&/椅|座位/.test(v.name))||o
 let n=seat?.name||'',lip=(seat?.y??y)-6
 if(n==='长椅')lip=seat.y-5
 if(n==='小钢琴')lip=seat.y-3
 if(n==='摇摇马')lip=seat.y-9
 if(n.startsWith('秋千'))lip=seat.y-14
 if(seat?.side){dir=seat.side;x=seat.x}
 if(n.includes('沙发'))lip=seat.y-7
 sitting={seat,x,y:lip,dir,start:t}
 player.dir=dir;player.frame=1;player.next=0;player.path=[];autoplay=false
 $('auto').textContent='起身'
}
function standUp(){
 if(sitting&&!sitting.rise){sitting.rise=t;sitting.from=restPos();$('auto').textContent='漫游'}
}
function restPos(){
 let a=sitting,{x,y,swing}=a
 if(swing!=null)x+=swingOffset(swing)
 if(a.seat===pony6&&t-startToy['摇摇马']<3200)y+=Math.round(Math.sin((t-startToy['摇摇马'])*Math.PI/472))
 let mix=a.rise?1-Math.min(1,(t-a.rise)/300):Math.min(1,(t-a.start)/330)
 if(a.from){x=a.from.x;y=a.from.y}
 let f=mix*mix*(3-2*mix)
 return {x:player.x+(x-player.x)*f,y:player.y+(y-player.y)*f,blend:mix}
}
function restSprite(){
 let a=sitting,p=restPos(),n=a.seat?.name||''
 return {y:Math.max(p.y,a.seat?.y||a.y)+.2,draw:()=>{
 let x=Math.round((p.x-dx)*S),y=Math.round((p.y-dy)*S),d=a.dir
 screenSpace(()=>{
 let f=p.blend
 if(f<.4){
 let lift=Math.round(f*20)
 c.drawImage(pics[player.id],64,d*64,64,64,x-32,y-63+lift,64,64)
 }else{
 let k=d===3||a.seat===pony6?0:[0,1,1,0,2,2][Math.floor((t-a.start)/180)%6]
 let v=y+Math.round(2*Math.sin((1-f)*Math.PI*2))
 oval(x+2,v+2,9,2,'#41243340')
 c.drawImage(restArt,64*k,64*d,64,64,x-32,v-56,64,64)
 if(d===3&&n==='小钢琴'){box(x-17,v-1,34,6,wood);r(x-15,v,30,2,red)}
 if(n.includes('阅读椅')&&d!==0){
 let u=x+(d===1?-10:10)
 box(u-7,v-12,15,8,wood);r(u-6,v-11,5,5,white);r(u+1,v-11,5,5,white);r(u-5,v-9,3,1,oak);r(u+2,v-9,3,1,oak)
 }
 }
 })
 }}
}
function turnedChair(o,d,k){
 o.side=d
 let x=o.x,y=o.y,b=x+(d===2?-7:6)
 o.draw=()=>{
 for(let z of (d===2?[-6,1]:[-4,3]))box(x+z,y-7,3,8,wood)
 box(b,y-19,3,18,wood);box(b-1,y-18,5,9,k);r(b,y-16,3,1,cream)
 let edge=x+(d===2?-7:-4);box(edge,y-8,11,4,wood);r(edge+1,y-7,9,2,k)
 }
}
const restArt=new Image();restArt.src='seated.png'
for(let j of [0,6,10,12]){
 let seats=rooms[j].filter(o=>/椅|座位|听众席/.test(o.name))
 for(let [i,o] of seats.entries()){
 if(j===0&&i%2===0||j===6&&o.name.includes('上'))continue
 let side=j===0?(i%4===1?2:1):j===10?(i?1:2):i%2?1:2
 turnedChair(o,side,j===12?(i<2?red:mint):j===0?gold:j===10?blue:mint)
 }
}
for(let o of rooms[12].filter(o=>o.name==='左边绘本'||o.name==='右边绘本')){
 let read=o.action
 o.action=()=>{seatHere(o,o.x-13,o.y,0);sitting.y=o.y-8;read()}
}

