import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Script} from 'node:vm'
import test from 'node:test'
test('production assets contain formal campus, not prototype service',()=>{
 execFileSync(process.execPath,['cloud/assets.mjs'])
 const html=readFileSync('.garden-public/campus/index.html','utf8')
 assert.match(html,/startOfficialObserver\(\);return;/)
 assert.match(html,/const slot537=null/)
 assert.match(html,/const spectator537=null/)
 assert.match(html,/const family536=true/)
 assert.match(html,/function save\(\)\{\}/)
 assert(!existsSync('.garden-public/campus/seat-replay.html'))
 assert(!existsSync('.garden-public/campus/quiz.html'))
 assert(!existsSync('.garden-public/campus/worker.mjs'))
 for(const m of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
  new Script(m[1]?readFileSync('.garden-public/campus/'+m[1],'utf8'):m[2])
 }
})
