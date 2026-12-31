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
