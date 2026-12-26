import test from 'node:test'
import assert from 'node:assert/strict'
import {application,initial,web,call,tick,nextAlarm} from './game.mjs'
test('timed activities, dismissal, idle garden and new day',()=>{
 const real=Date.now
 let ms=1700000000000
 Date.now=()=>ms
 try{
  const w=initial()
  for(const name of ['A','B']){
   const ticket=name.toLowerCase().repeat(64)
   const {number}=application(w,ticket,{op:'apply',text:name})
   web(w,null,{op:'approve',id:number},'https://example.org')
   application(w,ticket,{op:'claim'},'https://example.org')
   call(w,w.kids.at(-1),'enter_garden',{name},60)
  }
  const [a,b]=w.kids
  call(w,a,'set_plan',{actions:['看书','午睡']},60)
  call(w,a,'act',{action:'换装',look:{h:3,expression:6}},60)
  assert.throws(()=>call(w,a,'act',{action:'换装',look:{expression:99}},60))
  assert.equal(nextAlarm(w),ms+60000)
  ms+=60000;tick(w,60)
  assert.equal(a.mood,'专心')
  ms+=60000;tick(w,60)
  assert.equal(a.room,'午睡室')
  assert.equal(w.phase,1)
  ms+=1260000;tick(w,60)
  assert.equal(w.phase,6)
  ms+=120000;tick(w,60)
  assert.equal(nextAlarm(w),null)
  assert.ok(!a.here&&!b.here)
  assert.equal(a.reports.length,1)
  web(w,a,{op:'drop'},'https://example.org')
  assert.equal(w.day,2)
  assert.equal(a.look.h,3)
  assert.equal(a.look.expression,6)
 }finally{Date.now=real}
})

test('revoked unreported enrollments free their numbers, including legacy counters',()=>{
 const w=initial(),url='https://example.org'
 const enroll=n=>{
  const ticket=n.toString(16).padStart(64,'0')
  const {number}=application(w,ticket,{op:'apply',text:'Test'},url)
  web(w,null,{op:'approve',id:number},url)
  return application(w,ticket,{op:'claim'},url)
 }
 const a=enroll(1),b=enroll(2)
 web(w,null,{op:'revoke',id:a.id},url)
 web(w,null,{op:'revoke',id:b.id},url)
 w.nextNumber=3
 assert.equal(web(w,null,{op:'view'},url).nextId,'1')
 const c=enroll(3)
 assert.equal(c.id,'1')
 assert.notEqual(c.agent,a.agent)
 assert.notEqual(c.parent,a.parent)
 call(w,w.kids[0],'enter_garden',{name:'First'},60)
 assert.throws(()=>web(w,null,{op:'revoke',id:'1'},url))
 assert.equal(enroll(4).id,'2')
})
