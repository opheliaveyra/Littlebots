import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Script} from 'node:vm'
import test from 'node:test'
test('public V5.42 trial and authenticated observer are separate',()=>{
 execFileSync(process.execPath,['cloud/assets.mjs'])
 const prefix='.garden-public/campus/'
 const trial=readFileSync(prefix+'index.html','utf8'),observer=readFileSync(prefix+'observe.html','utf8')
 const source=readFileSync('prototypes/campus-v5.37/campus/index.html','utf8')
 assert.equal(trial,source.replace('<html ','<html data-school '))
 assert(!trial.includes('src="observer.js"'))
 assert(match(observer,'<html data-school data-official '))
 assert.match(observer,/startOfficialObserver\(\);return;/)
 assert.match(observer,/const slot537=publicCampus\?null:/)
 assert.match(observer,/const spectator537=publicCampus\?null:/)
 assert.match(observer,/const family536=true/)
 assert.match(observer,/function save\(\)\{\}/)
 assert(!observer.includes("Object.assign(state,JSON.parse(localStorage.getItem(key)"))
 assert(!existsSync(prefix+'seat-replay.html'))
 assert(existsSync(prefix+'quiz.html'))
 assert(!existsSync(prefix+'worker.mjs'))
 for(const html of [trial,observer])for(const m of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
  new Script(m[1]?readFileSync(prefix+m[1],'utf8'):m[2])
 }
})
function match(text,fragment){return text.includes(fragment)}
