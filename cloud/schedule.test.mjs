import test from 'node:test'
import assert from 'node:assert/strict'
import {application,initial,web,call,tick,nextAlarm,RateLimit} from './game.mjs'
test('free play, return visits, privacy, day boundary and shared quilt',()=>{
 const real=Date.now
 let ms=1700000000000
 Date.now=()=>ms
 try{
  const w=initial()
  for(const name of ['A','B']){
   const ticket=name.toLowerCase().repeat(64)
   const {number}=application(w,ticket,{op:'apply',text:name},'https://example.org','test-secret')
   web(w,null,{op:'approve',id:number},'https://example.org')
   application(w,ticket,{op:'claim'},'https://example.org','test-secret')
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
  ms+=1500000;tick(w,60)
  assert.ok(a.here&&b.here)
  const act=(action,target)=>call(w,a,'act',{action,target},60)
  act('看书')
  act('搭积木')
  call(w,a,'act',{action:'回信',text:'secret'},60)
  assert.equal(w.pieces.length,2)
  assert.ok(!JSON.stringify(call(w,b,'perceive',{},60).quilt).includes('secret'))
  web(w,a,{op:'pickup'})
  web(w,b,{op:'pickup'})
  assert.equal(nextAlarm(w),null)
  web(w,a,{op:'drop'})
  assert.equal(w.day,1)
  assert.equal(a.days,1)
  assert.equal(w.blocks.length,1)
  act('吃点心')
  web(w,a,{op:'pickup'})
  web(w,a,{op:'drop'})
  assert.equal(a.snack,1)
  assert.equal(a.reports.length,1);assert.ok(a.reports[0].tasks.includes('吃点心'))
  assert.equal(nextAlarm(w),Date.UTC(2023,10,15,20))
  ms=nextAlarm(w);tick(w,60)
  assert.ok(!a.here)
  assert.equal(nextAlarm(w),null)
  web(w,a,{op:'drop'})
  assert.equal(w.day,2)
  assert.equal(w.blocks.length,0)
  assert.equal(w.pieces.length,2)
  act('看书')
  web(w,b,{op:'drop'})
  call(w,b,'act',{action:'招呼',target:a.id},60)
  const q=call(w,a,'perceive',{},60).quilt
  assert.equal(q.last.pieces.length,4)
  assert.equal(q.number,2)
  assert.equal(q.pieces.length,0)
  assert.equal(q.last.pieces[0].source,'托管')
  assert.equal(a.look.h,3)
  assert.equal(a.look.expression,6)
 }finally{Date.now=real}
})

test('revoked unreported enrollments free their numbers, including legacy counters',()=>{
 const w=initial(),url='https://example.org'
 const enroll=n=>{
  const ticket=n.toString(16).padStart(64,'0')
  const {number}=application(w,ticket,{op:'apply',text:'Test'},url,'test-secret')
  web(w,null,{op:'approve',id:number},url)
  return application(w,ticket,{op:'claim'},url,'test-secret')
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


test('claim retries recover identical cards; confirmation and first use retire receipt',()=>{
 const w=initial(),url='https://example.org',secret='test-secret'
 const receipt=n=>n.toString(16).padStart(64,'0')
 const op=(n,op,text='test')=>application(w,receipt(n),{op,text},url,secret,'client-a')
 function approve(n){const {number}=op(n,'apply');web(w,null,{op:'approve',id:number},url)}
 approve(1)
 const cards=op(1,'claim')
 assert.equal(op(1,'progress').state,'claiming')
 assert.deepEqual(op(1,'claim'),cards)
 assert.throws(()=>op(2,'claim'))
 assert.ok(!JSON.stringify(w).includes(cards.parent))
 assert.equal(op(1,'claim_ack').state,'claimed')
 assert.throws(()=>op(1,'claim'))
 approve(2);op(2,'claim')
 web(w,w.kids[1],{op:'view'},url)
 assert.throws(()=>op(2,'claim'))
 approve(3);op(3,'claim');call(w,w.kids[2],'read_handbook',{},60)
 assert.throws(()=>op(3,'claim'))
})

test('application limit counts new receipts only and expires; distinct sources remain independent',()=>{
 const original=Date.now;let time=1700000000000;Date.now=()=>time
 try{
  const w=initial(),url='https://example.org',secret='test-secret'
  const apply=(n,source='client-a')=>application(w,n.toString(16).padStart(64,'0'),{op:'apply',text:'test'},url,secret,source)
  for(let i=1;i<=8;i++)apply(i)
  assert.equal(apply(8).number,'8')
  assert.throws(()=>apply(9),RateLimit)
  assert.equal(apply(9,'client-b').number,'9')
  time+=600000
  assert.equal(apply(10).number,'10')
 }finally{Date.now=original}
})

test('resume paged mail, reject invalid actions and replay a missed cutoff once',()=>{
 const real=Date.now
 let ms=1700000000000
 Date.now=()=>ms
 try{
  const w=initial(),url='https://example.org'
  for(const name of ['A','B']){
   const ticket=name.toLowerCase().repeat(64)
   const {number}=application(w,ticket,{op:'apply',text:name},url,'test-secret')
   web(w,null,{op:'approve',id:number},url)
   application(w,ticket,{op:'claim'},url,'test-secret')
   call(w,w.kids.at(-1),'enter_garden',{name},60)
  }
  const [a,b]=w.kids
  const read=(k,after)=>call(w,k,'perceive',{after},60)
  let cursor=w.seq
  const letters=Array.from({length:43},(_,i)=>'信'+i)
  for(const text of letters)web(w,a,{op:'send',text})
  assert.deepEqual(read(b,cursor).events,[])
  const seen=[]
  for(const size of [20,20,3]){
   const page=read(a,cursor)
   assert.equal(page.events.length,size)
   assert.equal(page.has_more,size===20)
   seen.push(...page.mail.map(e=>e.msg))
   cursor=page.seq
  }
  assert.deepEqual(seen,letters)
  assert.equal(cursor,w.seq)
  const end=nextAlarm(w)
  ms=end-150000
  call(w,b,'set_plan',{actions:['搭积木','吃点心','午睡']},60)
  ms=end-120000
  call(w,a,'set_plan',{actions:['看书','午睡']},60)
  assert.throws(()=>call(w,a,'act',{action:'走动',text:'不存在'},60))
  assert.deepEqual(a.plan,['看书','午睡'])
  ms=end+3600000
  tick(w,60)
  assert.deepEqual(w.events.filter(e=>e.source==='托管').map(e=>[e.kind,e.ts,e.room]),
    [['搭积木',end/1000-90,'操场'],['看书',end/1000-60,'教室'],['吃点心',end/1000-30,'点心屋']])
  const seq=w.seq
  tick(w,60)
  web(w,a,{op:'pickup'})
  assert.equal(call(w,a,'leave_garden',{},60).ts,end/1000)
  assert.equal(w.seq,seq)
  assert.equal(a.reports.length,1)
 }finally{Date.now=real}
})
