import {readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync,cpSync} from 'node:fs'
const dir='.garden-public'
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir)
copyFileSync('index.html',dir+'/index.html')
cpSync('static',dir+'/static',{recursive:true})

const campus=dir+'/campus'
cpSync('prototypes/campus-v5.37/campus',campus,{
 recursive:true,filter:path=>!path.endsWith('seat-replay.html')
})
const page=campus+'/index.html'
const html=readFileSync(page,'utf8').replace('<html ','<html data-school ')
if(!html.includes('<html data-school ')||/resetDay|重新开始/.test(html))throw Error('Invalid public campus build')
writeFileSync(page,html)


// The public trial stays unchanged. The official page shares the same current
// assets, but disables prototype storage and its autonomous demo simulation.
// Fail the build if a future prototype changes the adapter's hook points.
let observer=html
function replaceRequired(from,to){
 if(observer.split(from).length!==2)throw Error('Official campus adapter hook changed: '+from.slice(0,80))
 observer=observer.replace(from,to)
}
replaceRequired('<html data-school ','<html data-school data-official ')
replaceRequired('<script src="opening.js"></script>','<script src="opening.js"></script><script src="observer.js"></script>')
replaceRequired('<a id="tryQuiz" href="quiz.html">入园小测</a>','')
replaceRequired('<title>小机幼儿园 · 小满的第一幅画</title>','<title>小机幼儿园 · 校园观察</title>')
replaceRequired("try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}",'')
replaceRequired("function save(){if(review533||location.hash==='#family'||location.hash.startsWith('#watch'))return;try{localStorage.setItem(key,JSON.stringify(state))}catch{saved=false}}",'function save(){}')
replaceRequired("const family536=location.hash==='#family'||!!spectator537","const family536=true")
replaceRequired("document.fonts.load('12px latin')]).then(()=>{if(slot537){","document.fonts.load('12px latin')]).then(()=>{startOfficialObserver();return;if(slot537){")
replaceRequired('arrivalStory();if(a){flash=t+360;', 'if(a){flash=t+360;')
replaceRequired('<link rel="stylesheet" href="porcelain.css">','<link rel="stylesheet" href="porcelain.css"><link rel="stylesheet" href="observer.css">')
copyFileSync('cloud/campus/observer.js',campus+'/observer.js')
copyFileSync('cloud/campus/observer.css',campus+'/observer.css')
writeFileSync(campus+'/observe.html',observer)
