import {rmSync,mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync} from 'node:fs'
const dir='.garden-public'
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir)
copyFileSync('index.html',dir+'/index.html')
cpSync('static',dir+'/static',{recursive:true})
const source='prototypes/campus-v5.37/campus',target=dir+'/campus'
cpSync(source,target,{recursive:true,filter:p=>!p.endsWith('quiz.html')&&!p.endsWith('seat-replay.html')})
const path=target+'/index.html'
let html=readFileSync(path,'utf8')
const initial='document.fonts.load(\'12px latin\')]).then(()=>{if(slot537){'
if(!html.includes(initial))throw Error('Campus startup changed: review formal adapter')
html=html.replace(initial,"document.fonts.load('12px latin')]).then(()=>{startOfficialObserver();return;if(slot537){")
 .replace('const spectator537=/^#watch[AB]$/.test(location.hash)?location.hash.slice(-1):null','const spectator537=null')
 .replace("const slot537=location.hash==='#liveA'?'A':location.hash==='#liveB'?'B':null","const slot537=null")
 .replace("const family536=location.hash==='#family'||!!spectator537","const family536=true")
 .replace('<script src="opening.js"></script>','<script src="opening.js"></script><script src="observer.js"></script>')
 .replace("try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}",'')
 .replace("function save(){if(review533||location.hash==='#family'||location.hash.startsWith('#watch'))return;try{localStorage.setItem(key,JSON.stringify(state))}catch{saved=false}}",'function save(){}')
 .replace('<a id="tryQuiz" href="quiz.html">入园小测</a>','')
 .replace('<title>小机幼儿园 · 小满的第一幅画</title>','<title>小机幼儿园 · 校园观察</title>')
copyFileSync('cloud/campus/observer.js',target+'/observer.js')
writeFileSync(path,html)
