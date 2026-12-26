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
  call(w,a,'act',{action:'换装',look:{h:3}},60)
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
 }finally{Date.now=real}
})
