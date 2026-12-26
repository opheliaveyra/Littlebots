// Local-only integration test launcher when Wrangler's network discovery is unavailable.
// Use the same workerd runtime, DO storage and static assets as Wrangler.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {build} from 'esbuild'
import './assets.mjs'
const [port,persistence,admin]=process.argv.slice(2)
const result=await build({entryPoints:['cloud/worker.mjs'],bundle:true,write:false,format:'esm',platform:'node',external:['cloudflare:workers']})
const mf=new Miniflare(convertV4MiniflareOptions({
 host:'127.0.0.1',port:Number(port),resourcePersistencePath:persistence,logRequests:false,
 modules:[{type:'ESModule',path:'worker.mjs',contents:result.outputFiles[0].text}],
 compatibilityDate:'2026-01-01',compatibilityFlags:['nodejs_compat'],
 durableObjects:{GARDEN:{className:'Garden',useSQLite:true}},
 bindings:{GARDEN_ADMIN:admin,PLAN_SECONDS:'1'},
 assets:{directory:'.garden-public',routerConfig:{has_user_worker:true}}
}))
await mf.ready
process.on('SIGTERM',async()=>{await mf.dispose();process.exit(0)})
process.on('SIGINT',async()=>{await mf.dispose();process.exit(0)})
