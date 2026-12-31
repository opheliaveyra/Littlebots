import assert from 'node:assert/strict'
import fs from 'node:fs'
const {default:app}=await import('./dist/server/index.js')
const store=new Map(),env={BUCKET:{put:(k,v)=>store.set(k,v),get:k=>store.has(k)?Response.json(JSON.parse(store.get(k))):null,delete:k=>store.delete(k)}}
const origin='https://school.test'
let send=async(s,data)=>app.fetch(new Request(origin+'/presence/'+s,{method:'POST',headers:{origin,'content-type':'application/json','content-length':String(JSON.stringify(data).length)},body:JSON.stringify(data)}),env)
let a={room:21,x:244,y:224,dir:1,mood:75,action:1,wave:0,letters:'private'}
let b={...a,x:304,mood:83,wave:Date.now()}
assert.equal(await (await send('A',a)).json(),null)
const first=await (await send('B',b)).json()
assert.equal(first.x,244);assert.equal(first.letters,undefined)
const next=await (await send('A',a)).json()
assert.equal(next.wave,b.wave);assert.equal(next.mood,83)
await send('B',{...b,room:13})
assert.equal(await (await send('A',a)).json(),null)
assert.equal((await send('B',{...b,x:-100})).status,400)
for(let path of fs.readdirSync('campus',{recursive:true})){
 if(!fs.statSync('campus/'+path).isFile())continue
 const res=await app.fetch(new Request(origin+'/'+path),env)
 assert.ok(Buffer.from(await res.arrayBuffer()).equals(fs.readFileSync('campus/'+path)))
}
console.log('public snapshot, wave, privacy, bounds and all assets OK')

// Check authored content by field. Do not count keys, titles of props or generated combinations.
const {runInNewContext}=await import('node:vm')
const source=fs.readFileSync('campus/campus-stories.js','utf8')
const {air,objects,thoughts,conversations,sports}=runInNewContext(source+'\ncampusStories')
const phrases=new Set()
function countCopy(lines,n){
 assert.equal(lines.length,n)
 assert.equal(new Set(lines).size,n)
 for(const line of lines){assert.ok(line.trim());phrases.add(line)}
}
assert.equal(air.length,23)
for(const row of air)countCopy(row,8)
assert.equal(objects.length,172)
assert.equal(thoughts.size,149)
assert.equal(conversations.size,198)
assert.equal(sports.size,26)
for(const [key,...items] of objects){
 assert.ok(conversations.has(key))
 countCopy(items,3)
 if(thoughts.has(key))countCopy([items[0],...thoughts.get(key)],8)
}
for(const [key,lines] of sports){
 assert.ok(conversations.has('运动·'+key))
 countCopy(lines,17)
}
for(const lines of conversations.values())countCopy(lines,4)
const han=[...phrases].join('').match(/\p{Script=Han}/gu).length
assert.ok(han>=50000)
console.log(phrases.size,'unique text fields,',han,'Han characters')
