// Node 18+ smoke test for the browser scripts, with a minimal DOM and a manual clock.
const fs=require('node:fs'), vm=require('node:vm')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>read(m[1]))
const checks=`
class El{constructor(){this.children=[]}append(...args){this.children.push(...args)}replaceChildren(...args){this.children=args}getContext(){return {fillRect(){}}}style={};toDataURL(){return 'data:'}click(){this.onclick?.()}}
let els={},document={querySelector:k=>els[k]??=new El,createElement:()=>new El},localStorage={getItem(){return this.data},removeItem(){this.data=null},setItem(k,v){this.data=v}}
const location={protocol:'file:',host:'localhost'}
class WebSocket{constructor(url,protocol){this.url=url;this.protocol=protocol;this.messages=[]}send(m){this.messages.push(m)}close(){this.closed=true}}
let intervals=[]
function setInterval(fn){intervals.push(fn);return intervals.length}
function clearInterval(){}
El.prototype.addEventListener=document.addEventListener=()=>{}
El.prototype.close=function(){this.open=false}
El.prototype.showModal=function(){this.open=true}
El.prototype.isConnected=true
El.prototype.querySelector=function(){return new El}
El.prototype.classList={add(){},remove(){}}
`
const scenarios=`
;(async()=>{
 const assert=require('assert')
 assert($('#room').innerHTML.includes('kid4'))
 for(let i=1;i<=4;i++){
 await go('select:'+i);await go('dress:'+i);await go('defaultLook');await go('saveLook');await go('kid:'+i);await go('close')
 }
 for(let i=0;i<9;i++){await go('toy:'+i);await go('play');for(let j=0;j<19;j++)intervals.at(-1)()}
 assert.equal(v.events.length,13)
 for(let i=0;i<5;i++)await go('next')
 for(let i=0;i<4;i++)await go('forward')
 await go('pickup');assert(!v.me.here);await go('drop');assert(v.me.here);assert.equal(v.day,2)
 await go('reset')
for(let i=1;i<5;i++){
 await go('room:'+i);await go('visit');await go('activity')
 assert(v.me.room===v.rooms[i]);assert($('#room').innerHTML.includes("static/room"+i+".png"))
 if(i===1){assert.equal(v.me.art.length,2);await go('close')}
 if(i===2)assert.equal(v.blocks.length,1)
 if(i===3)assert.equal(v.me.mood,'困困')
 if(i===4){await go('activity');await go('activity');assert.equal(v.roster[0].eaten,2)}
}
await go('pickup');await go('drop');assert.equal(v.roster[0].eaten,0)
for(let i of [1,2,4,3,0]){await go('forward');assert.equal(room,i)}
await go('reset');assert.equal(v.day,1);assert.equal(room,0)
// Every species and expression uses a distinct, bounded 64px avatar.
// Exercise wardrobe selection, saving and resetting separately from eye type.
const base={...presets[4],h:5,e:0,a:0,face:0};
assert.equal(new Set(ears.map((_,e)=>JSON.stringify(doll({...base,e})))).size,ears.length);
assert.equal(new Set(fields.face[1].map((_,face)=>JSON.stringify(doll({...base,face})))).size,5);
assert.equal(ears[outfit({skin:'草莓机'}).e],'机械');
assert.equal(new Set(expressions.map((_,expression)=>JSON.stringify(doll({...base,expression})))).size,expressions.length);
for(let h=0;h<styles.length;h++)for(let e=0;e<ears.length;e++)for(let frame=0;frame<4;frame++)assert.equal(doll({...base,h,e},frame).length,4096);
for(const e of [0,1,6,7]){
 const combinations=new Set()
 for(const halo of [false,true])for(const wings of [false,true]){
  const layers={},pixels=doll({...base,e,halo,wings},0,layers)
  assert.equal(!!layers.halo,halo)
  assert.equal(!!layers.wings,wings)
  assert(pixels.every((color,i)=>color===Object.values(layers).reduce((v,l)=>l[i]||v,null)))
  combinations.add(JSON.stringify(pixels))
 }
 assert.equal(combinations.size,4)
}
assert.equal(JSON.stringify(doll({...base,e:6})),JSON.stringify(doll({...base,e:6,halo:true,wings:true})))
await go('dress:1')
for(const field of ['expression','halo','wings'])assert($('#body').innerHTML.includes('data-field="'+field+'"'))
draft.halo=true;draft.wings=false
draft.expression=9; draft.face=2;
await go('saveLook')
assert.equal(v.roster[0].look.expression,9)
assert.equal(v.roster[0].look.halo,true);assert.equal(v.roster[0].look.wings,false)
assert.equal(v.roster[0].look.face,2)
await go('dress:1');await go('defaultLook');await go('saveLook')
assert.equal(outfit(v.roster[0]).expression,0)

v.demo=false
v.roster.push({...v.me,id:'37',name:'<37>',look:{h:6}})
v.me={...v.roster.at(-1)}
await go('locate')
assert.equal(page,1)
assert.equal(focusKid,'37')
assert($('#room').innerHTML.includes('&lt;37&gt;'))
assert(!$('#room').innerHTML.includes('data-go="play"'))
assert(!canDress(v.roster[0]))
await go('dress:37')
assert.equal(draft.h,6)
assert.equal(outfit(v.roster.at(-1)).h,6)
await go('close')
await go('row')
assert.equal(page,0)
assert(!$('#room').innerHTML.includes('data-go="dress:'))
v.me=null
v.role='admin'
await go('find:37')
assert.equal(page,1)
assert(!canDress(v.roster.at(-1)))
v.nextId='38';v.capacity=48;v.grades=['中班'];v.seq=1
const calls=[]
v.applications=[{number:'7',state:'pending',label:'<test>'}]
web=async(op,id)=>{
 calls.push([op,id])
 if(op==='approve')return {...v,nextId:'39',seq:2,applications:[{number:'7',state:'approved',label:'<test>',student:'38'}],roster:v.roster.concat({...v.roster[0],id:'38',name:'',days:0,here:false})}
 if(op==='revoke')return {...v,seq:3,roster:v.roster.filter(x=>x.id!==id)}
 if(op==='apply')return {state:'pending',number:'8',label:'parent'}
 if(op==='progress')return {state:'approved',student:'39',number:'8',label:'parent'}
 if(op==='claim')return {id:'39',agent:'testAgent',parent:'testParent',url:'test'}
 if(op==='claim_ack')return {state:'claimed',student:'39',number:'8',label:'parent'}
 throw Error('unexpected request')
}
await go('queue')
assert($('#body').innerHTML.includes('&lt;test&gt;'))
await go('review:7')
await go('close')
assert.equal(calls.length,0)
await go('review:7')
await go('approve:7')
assert.deepEqual(calls[0],['approve','7'])
assert(!$('#body').innerHTML.includes('家长通行证'))
await go('kid:37')
assert(!$('#body').innerHTML.includes('revokePrompt'))
await go('kid:38')
assert($('#body').innerHTML.includes('revokePrompt:38'))
await go('revokePrompt:38')
await go('close')
assert.equal(calls.length,1)
await go('revokePrompt:38')
await go('revoke:38')
assert(!v.roster.some(x=>x.id==='38'))
await go('logout')
await go('login')
await go('applyForm')
$('#nickname').value='parent'
await go('apply')
assert.equal(ticket().length,64)
await go('close')
await go('login')
assert($('#body').innerHTML.includes('查看申请进度'))
await go('progress')
assert($('#body').innerHTML.includes('领取我的两张卡'))
await go('claim')
assert(ticket()&&$('#body').innerHTML.includes('testAgent'))
await go('close');await go('login');await go('progress');await go('claim')
assert(ticket()&&$('#body').innerHTML.includes('testAgent'))
await go('claimSaved')
assert(!ticket())
const shortTicket='lb.'+'a'.repeat(64)
v={...sample(),demo:false,cloud:true,seq:10};key='parent-token';web=async (op,id,t,token)=>{assert.equal(op,'live_ticket');assert.equal(token,'parent-token');return {ticket:shortTicket}}
await watch();assert.equal(socket.protocol,shortTicket);socket.onopen();assert.equal(socket.messages.length,0)
// The observer snapshot is a read-only allowlist. Never forward account cards,
 // private diary, admissions receipts, or unnamed application placeholders.
 v.roster[0].parent='parent-secret';v.roster[0].agent='student-secret';
 v.roster[0].diary=[{msg:'private diary'}];v.roster.push({id:'99',name:''});
 v.applications=[{proof:'private receipt'}]
 const snap=officialSnapshot(),serialized=JSON.stringify(snap)
 assert.equal(snap.own,String(v.me.id));assert.equal(snap.pupils.length,4)
 assert(!serialized.includes('secret'));assert(!serialized.includes('private'))
 assert.equal(snap.pupils[0].name,v.roster[0].name)
 const oldSocket=socket;logout();assert(oldSocket.closed)
 assert.equal(officialSnapshot(),null)
 console.log('PASS: observer receives only public roster information')
console.log('PASS: cloud realtime uses a short-lived ticket rather than a parent card')
console.log('PASS: request, approve, revoke, reopen and claim')
console.log('PASS: rooms, toys, wardrobe, schedule, pagination and roles')
})()
`
vm.runInNewContext([checks,...scripts,scenarios].join('\n;\n'),{
 require,atob,crypto:require("node:crypto").webcrypto,console,setTimeout(){},clearTimeout(){}
}).catch(err=>{console.error(err.message);process.exitCode=1})
