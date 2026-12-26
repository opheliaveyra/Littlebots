import {rmSync,mkdirSync,copyFileSync,cpSync} from 'node:fs'
const dir='.garden-public'
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir)
copyFileSync('index.html',dir+'/index.html')
cpSync('static',dir+'/static',{recursive:true})
