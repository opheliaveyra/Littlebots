import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {application,initial,web,call,view} from './game.mjs'

const js=readFileSync(new URL('./campus/observer.js',import.meta.url),'utf8')
function createObserver(parent=true){
 class Element{
  constructor(id=''){this.id=id;this.children=[];this.style={};this.attrs={};this.bySelector=new Map();this.hidden=false;this.isConnected=true}
  append(...xs){this.children.push(...xs)}
  insertBefore(x,y){this.children.splice(this.children.indexOf(y),0,x)}
  replaceChildren(...xs){this.children=xs}
  setAttribute(k,v){this.attrs[k]=v}
  querySelector(s){if(!this.bySelector.has(s))this.bySelector.set(s,new Element());return this.bySelector.get(s)}
  get firstElementChild(){return this.querySelector('first')}
  getContext(){return {drawImage(){}}}
  showModal(){this.open=true}
  close(){this.open=false}
 }
 class Image{constructor(){this.complete=true;this.naturalWidth=64}}
 const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new Element(id));return ids.get(id)}
 const header=new Element(),footer=new Element(),body=new Element(),panel=new Element(),pop=new Element()
 header.append(get('roomName'),get('net537'),get('help'));footer.append(get('auto'),get('hint'))
 const root={querySelector:s=>s==='header'?header:footer,createElement:()=>new Element(),createTextNode:s=>s,body}
 const msgs=[],listeners={},win={addEventListener:(k,fn)=>listeners[k]=fn}
 const source={postMessage:(data,origin)=>msgs.push({data,origin})};win.parent=parent?source:win
 const sandbox={window:win,document:root,location:{origin:'https://school.example'},Image,$:get,
  groups:Array.from({length:23},()=>[{name:'prototype child'}]),names:Array.from({length:23},(_,i)=>'room'+i),
  room:0,kids:[],autoplay:true,panel,pop,focus:null,pan:null,touchZoom:3,resize(){},child:()=>{},g:{onpointermove(){}},
  zoom537(factor,x,y){sandbox.zoomed={factor,x,y,focused:sandbox.focus};sandbox.pan={x,y}},
  valid:()=>true,place(j){sandbox.room=j;sandbox.kids=sandbox.groups[j];sandbox.kids.push({name:'demo'})},
  modal(name){pop.showModal();panel.replaceChildren();pop.title=name},
  btn(name,fn){const b=new Element();b.textContent=name;b.onclick=fn;panel.append(b)},
  beginArrival(){sandbox.started=true},requestAnimationFrame(){},scene(){},loop(){},press:null
 }
 runInNewContext(js+'\nstartOfficialObserver();',sandbox)
 const send=(data,origin=sandbox.location.origin,from=source)=>listeners.message({origin,source:from,data:{type:'littlebots:snapshot',data}})
 return {sandbox,msgs,send,get,header,footer,panel,pop,body}
}
test('official observer follows real room changes and refuses fake snapshots',()=>{
 const w=initial(),url='https://school.example'
 function enroll(n,name){
  const receipt=n.toString(16).padStart(64,'0')
  const req=application(w,receipt,{op:'apply',text:name},url,'secret')
  web(w,null,{op:'approve',id:req.number},url)
  application(w,receipt,{op:'claim'},url,'secret')
  const k=w.kids.at(-1);call(w,k,'enter_garden',{name},60);return k
 }
 const a=enroll(1,'Synthetic A'),b=enroll(2,'Synthetic B'),o=createObserver()
 const snapshot=()=>{const v=view(w,a,url);return {own:a.id,connected:true,pupils:v.roster.map(k=>({...k,sprite:'data:image/png;base64,AA=='}))}}
 assert.equal(o.msgs[0].data.type,'littlebots:ready')
 assert.equal(o.sandbox.started,true)
 assert.equal(o.sandbox.kids.length,0)
 o.send(snapshot(),'https://untrusted.example');assert.equal(o.sandbox.kids.length,0)
 o.send(snapshot(),url,{});assert.equal(o.sandbox.kids.length,0)
 o.send(snapshot())
 assert.equal(o.sandbox.room,0)
 assert.equal(o.sandbox.kids.length,2)
 assert.equal(o.sandbox.focus.real.id,a.id)
 const point=o.sandbox.focus.x
 call(w,b,'act',{action:'午睡'},60);o.send(snapshot())
 assert.equal(o.sandbox.kids.length,1)
 assert.equal(o.sandbox.focus.x,point)
 o.sandbox.zoom537(2,300,100);
 assert.equal(o.sandbox.zoomed.focused,null);
 assert.equal(o.sandbox.pan.x,300);
 call(w,a,'act',{action:'搭积木'},60);o.send(snapshot())
 assert.equal(o.sandbox.room,0);
 assert.equal(o.sandbox.focus,null);
 assert.equal(o.sandbox.pan.x,300);
 o.get('home').onclick();
 assert.equal(o.sandbox.room,5);
 assert.equal(o.sandbox.touchZoom,1)
 assert.equal(o.sandbox.focus.real.id,a.id)
 const select=o.header.children.find(e=>e.attrs['aria-label']==='查看场景')
 select.value=1;select.onchange();assert.equal(o.sandbox.room,1);assert.equal(o.sandbox.kids[0].real.id,b.id)
 o.send(snapshot());assert.equal(o.sandbox.room,1)
 o.get('home').onclick();assert.equal(o.sandbox.room,5)
 o.footer.children.find(e=>e.textContent==='花名册').onclick()
 o.panel.children.find(e=>e.textContent.startsWith('Synthetic B')).onclick()
 const card=o.panel.children[0]
 assert.equal(card.querySelector('strong').textContent,'Synthetic B')
 assert.equal(card.querySelector('.moods b').textContent,'困困')
 o.send(null);assert.equal(o.sandbox.kids.length,0)
})
test('direct observer page does not display any roster',()=>{
 const o=createObserver(false);assert.equal(o.msgs.length,0)
 assert.match(o.body.children[0],/官网/)
})
