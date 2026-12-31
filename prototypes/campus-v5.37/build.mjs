import fs from 'node:fs'
import path from 'node:path'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wav':'audio/wav','.png':'image/png','.txt':'text/plain; charset=utf-8'}
const assets={}
for(let p of fs.readdirSync('campus',{recursive:true})){
 if(!fs.statSync('campus/'+p).isFile())continue
 const mime=types[path.extname(p)]
 if(!mime)throw Error(p)
 assets['/'+p]=[mime,fs.readFileSync('campus/'+p).toString('base64')]
}
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js',fs.readFileSync('worker.mjs','utf8')+'\nconst assets='+JSON.stringify(assets))
