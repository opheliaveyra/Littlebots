const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const {CampusMap,CampusTracker,advanceCampusActor}=require('./static/campus.js'),data=require('./static/world/campus.json')
test('Tiled map has separate terrain, collision, entrance, toy and spawn data',()=>{
 const map=new CampusMap(data)
 assert.equal(data.width,64);assert.equal(data.height,44);assert.equal(data.tilewidth,16)
 for(const l of data.layers.filter(l=>l.type==='tilelayer'))assert.equal(l.data.length,data.width*data.height)
 assert.equal(map.portals.length,5);assert.deepEqual([...map.portals.map(x=>x.id)].sort(),[0,1,2,3,4])
 assert.equal(map.props.length,4)
 assert(map.walkable(map.spawn.x,map.spawn.y));assert(!map.walkable(0,0));assert(!map.walkable(5,5))
 assert(!map.walkable(30,10));assert.equal(map.portalFor({x:30,y:10}).id,0)
 assert.equal(map.route(map.spawn,{x:30,y:10}),null)
})
test('every entrance is reachable from every other entrance without crossing blocked cells',()=>{
 const m=new CampusMap(data),sources=[m.spawn,...m.portals]
 for(const from of sources)for(const to of m.portals){
  const route=m.route(from,to);assert(route,from.name+' -> '+to.name)
  let prev=from
  for(const p of route){assert(m.walkable(p.x,p.y));assert.equal(Math.abs(prev.x-p.x)+Math.abs(prev.y-p.y),1);prev=p}
  assert.equal(prev.x,to.x);assert.equal(prev.y,to.y)
 }
})
test('the tileset and all asset files are local and gids are in-range',()=>{
 for(const ts of data.tilesets)assert(fs.existsSync('static/world/'+ts.image))
 for(const l of data.layers.filter(l=>l.type==='tilelayer'))for(const id of l.data.filter(Boolean))
  assert(data.tilesets.some(t=>id>=t.firstgid&&id<t.firstgid+t.tilecount))
})

test('AI path is derived only from roster decisions and never mutates the roster',()=>{
 const m=new CampusMap(data),tracker=new CampusTracker(m),rooms=['教室','画室','操场','午睡室','点心屋']
 const roster=[{id:'1',name:'Koda',here:true,room:'教室'}]
 tracker.sync(roster,rooms)
 const actor=tracker.actors.get('1')
 assert.equal(actor.room,0);assert.equal(actor.route.length,0)
 roster[0].room='操场'
 const before=JSON.stringify(roster);tracker.sync(roster,rooms)
 assert.equal(actor.room,2);assert(actor.route.length>0)
 for(let t=0;t<10000;t+=125)advanceCampusActor(actor,t)
 assert.equal(m.at(actor.cell).id,2);assert.equal(JSON.stringify(roster),before)
 roster[0].here=false;tracker.sync(roster,rooms);assert.equal(tracker.actors.size,0)
})
test('toy interaction stops next to each prop, without crossing walls',()=>{
 const {toyRoute}=require('./static/campus.js'),map=new CampusMap(data)
 for(const p of map.props){
  const path=toyRoute(map,map.spawn,p)
  assert(path?.length)
  for(const cell of path)assert(map.walkable(cell.x,cell.y))
  assert.equal(toyRoute(map,path.at(-1),p).length,0)
 }
})
test('run speed applies at step boundary and jumping is visual only',()=>{
 const {jumpHeight}=require('./static/campus.js')
 const a={running:true,cell:{x:1,y:1},route:[{x:2,y:1}],jumped:0}
 advanceCampusActor(a,0);a.running=false;advanceCampusActor(a,75)
 assert.equal(a.cell.x,2)
 assert.deepEqual([0,240,480].map(t=>jumpHeight(a,t)),[0,12,0])
 assert.deepEqual(a.cell,{x:2,y:1})
})
