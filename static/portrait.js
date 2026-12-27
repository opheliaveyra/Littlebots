'use strict'
// Dialogue and the map use the same palette, shape IDs and compositing order.
// Preserve small outlines on diagonal edges before adding portrait-only details.
function portraitPixels(o,pose='front'){
 const layers={}
 doll(o,0,layers)
 const n=128,out=Array(n*88).fill(null)
 const tilt=pose==='curious' ? .085 : pose==='sleepy' ? -.09 : 0
 const cos=Math.cos(tilt),sin=Math.sin(tilt)
 function head(x,y){
  const dx=x-64,dy=y-62
  return [64+Math.round(dx*cos-dy*sin),62+Math.round(dx*sin+dy*cos)]
 }
 for(const [name,layer] of Object.entries(layers)){
  const lean=tilt&&!['outfit','wings'].includes(name)
  for(let y=0;y<88;y++)for(let x=0;x<n;x++){
   let u=x,v=y
   if(lean){
    const dx=x-64,dy=y-62
    u=64+Math.round(dx*cos+dy*sin);v=62+Math.round(-dx*sin+dy*cos)
   }
   if(u<0||u>=128||v<0||v>=128)continue
   const k=(v>>1)*64+(u>>1),c=layer[k]
   if(!c)continue
   let color=c
   if(name==='hairFront'||name==='hairBack'||name==='outfit'){
    const a=layer[k+(u%2?1:-1)],b=layer[k+(v%2?64:-64)]
    if(a&&b&&a===b&&a!==c)color=a
    else if(a&&a!==c&&u%2===0)color=mix(c,a,.22)
   }
   out[y*n+x]=color
  }
 }
 const dot=(x,y,c)=>{
  const [u,v]=head(x,y)
  if(u>=0&&u<n&&v>=0&&v<88)out[v*n+u]=c
 }
 const e=o.expression||0
 for(let j=0;j<2;j++){
  const x=j?75:55,iris=o.odd&&j?o.right:o.eye
  if(![1,3,8,9].includes(e)&&o.face!==3&&!(j&&o.face===4)){
   const offset=e===7?-2:0
   const y=e===2?50:49
   for(let i=-2;i<=2;i++){
    dot(x+i+offset,y,mix(iris,'281632',.64))
    dot(x+i+offset,y+1,iris)
    dot(x+i+offset,y+2,mix(iris,'ffdcb8',.25))
   }
   for(const [dx,dy] of [[-2,-1],[-1,-1],[-2,0],[-1,0],[2,2]])dot(x+dx+offset,y+dy,'fffdf6')
  }
  if(o.a!==1&&e!==5&&e!==9){
   for(const dx of [-2,1])dot(x+(j?3:-3)+dx,55,mix(o.skin,'ea5773',.62))
  }
 }
 if(o.mole)dot(79,55,'482b48')
 return out
}
function portrait(o,pose){
 const c=document.createElement('canvas');c.width=128;c.height=88
 const g=c.getContext('2d')
 portraitPixels(o,pose).forEach((v,i)=>{if(v){g.fillStyle='#'+v;g.fillRect(i%128,i>>7,1,1)}})
 return c.toDataURL()
}
function portraitImage(o,pose){
 return '<img class="bust" alt="半身像" src="'+portrait(o,pose)+'">'
}
function portraitCard(k,body){
 const o=outfit(k),sleep=k.mood==='困困'
 if(sleep)o.expression=3
 return '<div class="speaker">'+portraitImage(o,sleep?'sleepy':[1,4,7,8].includes(o.expression)?'curious':'front')+body+'</div>'
}
