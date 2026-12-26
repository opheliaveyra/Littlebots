// Node 18+ smoke test for the browser scripts, with a minimal DOM and a manual clock.
const fs=require('node:fs'), vm=require('node:vm')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const scripts=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>read(m[1]))
const checks=`
class El{constructor(){this.children=[]}append(...args){this.children.push(...args)}replaceChildren(...args){this.children=args}getContext(){return {fillRect(){}}}style={};toDataURL(){return 'data:'}click(){this.onclick?.()}}
let els={},document={querySelector:k=>els[k]??=new El,createElement:()=>new El},localStorage={getItem(){return null},setItem(k,v){this.data=v}}
const location={protocol:'file:'}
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
web=async(op,id)=>{
 calls.push([op,id])
 if(op==='issue')return {id,agent:'test',parent:'test',url:'test'}
 if(op==='view')return {...v,nextId:'39',seq:2,roster:v.roster.concat({...v.roster[0],id:'38',name:'',days:0,here:false})}
 if(op==='revoke')return {...v,seq:3,roster:v.roster.filter(x=>x.id!==id)}
 throw Error('unexpected request')
}
await go('issue')
assert($('#body').innerHTML.includes('saveIssue:38'))
await go('close')
assert.equal(calls.length,0)
await go('issue')
await go('saveIssue:38')
assert.deepEqual(calls[0],['issue','38'])
await go('kid:37')
assert(!$('#body').innerHTML.includes('revokePrompt'))
await go('kid:38')
assert($('#body').innerHTML.includes('revokePrompt:38'))
await go('revokePrompt:38')
await go('close')
assert.equal(calls.length,2)
await go('revokePrompt:38')
await go('revoke:38')
assert(!v.roster.some(x=>x.id==='38'))
console.log('PASS: preview, cancel, save and revoke')
console.log('PASS: rooms, toys, wardrobe, schedule, pagination and roles')
})()
`
vm.runInNewContext([checks,...scripts,scenarios].join('\n;\n'),{
 require,atob,console,setTimeout(){},clearTimeout(){}
}).catch(err=>{console.error(err.message);process.exitCode=1})
