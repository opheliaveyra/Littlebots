// Only called after an interaction succeeds. Records live in the current save.
const fieldBook=(()=>{
 const places={
  池塘:[
   ['胭脂尾','红尾巴扫了扫水，连我的倒影也长出一条尾巴。',4,12,'厘米'],
   ['荷叶伞','小鱼躲在叶子底下，只肯露出一只眼睛。',6,25,'秒'],
   ['金线鱼','它转弯的时候，水里才亮起一根金线。',3,9,'厘米']],
  木桥:[
   ['叶子船','我在这头放手，它从另一头钻出来了。',3,13,'厘米'],
   ['水黾','六只细脚，在水上按出六个小酒窝。',2,8,'次跳跃'],
   ['蓝蜻蜓','翅膀是透明的，影子却是蓝的。',2,9,'秒停留']],
  沙坑:[
   ['花纹石','手心搓一搓，石头上露出一圈圈年轮。',2,7,'圈'],
   ['小贝壳','放到耳边，只听见沙子往下掉。',5,28,'毫米'],
   ['云母片','斜着看才闪，正着看又不见了。',2,12,'毫米']],
  滑梯:[
   ['追风叶','叶子先出发，我在下面等了它好久。',2,9,'秒'],
   ['小瓢虫','它不肯往下滑，偏要往上爬。',2,14,'颗斑点'],
   ['彩虹光斑','转个头，袖口就接住了一小段彩虹。',1,6,'秒']],
  积木城堡:[
   ['木头眼睛','这块木头有只眼睛，一直偷偷看我。',2,10,'毫米'],
   ['城门日光','光从门洞里钻进来，在地上铺了条小路。',3,18,'厘米'],
   ['袖珍访客','小蚂蚁从城门走进去，又原路退了出来。',3,15,'步']],
  小鱼缸:[
   ['泡泡火车','我数到最后一节，火车就开出水面了。',3,14,'个泡泡'],
   ['透明虾','先看见两只黑眼睛，才找到它的身子。',5,23,'毫米'],
   ['倒立螺','它贴在水面底下，倒着走了一小段。',2,11,'毫米']]
 }
 const trail=[
  ['池塘','半张船票','水边有张湿纸片，画着一座木桥。','去木桥下找找'],
  ['木桥','折纸船','桥脚卡着一只纸船，船底画了插红旗的沙堡。','去沙坑堆座城堡'],
  ['沙坑','回航信','沙堡下藏着另一半船票。拼起来写着「船长，欢迎回家！」','']
 ]
 const ranks=['常见','少见','稀有']
 function visit(book,k,castle,random=Math.random){
  const pool=places[k]
  if(!pool)return
  const logs=book.logs??={}, runs=book.runs??={}
  const n=runs[k]=(runs[k]||0)+1
  const step=book.step||0, clue=trail[step]
  if(clue&&k===clue[0]&&(step!==0||n>=2)&&(step!==2||castle)){
   book.step=step+1
   return {title:clue[1],text:clue[2],badge:'纸船来信 · '+book.step+'/3',hint:clue[3],story:true}
  }
  let roll=random()
  let i=n===1?0:roll<.09?2:roll<.39?1:0
  // A dry spell ends with an undiscovered observation.
  if(n%6===0){const missing=pool.findIndex(([id])=>!logs[id]);if(missing>=0)i=missing}
  const [title,text,min,max,unit]=pool[i]
  const size=min+Math.floor(random()*(max-min+1))
  const entry=logs[title]??={count:0,best:0}
  const fresh=!entry.count,record=!fresh&&size>entry.best
  entry.count++;entry.best=Math.max(size,entry.best)
  return {title,text,badge:fresh?'新发现':record?'新纪录':'第 '+entry.count+' 次',detail:ranks[i]+' · '+size+' '+unit,fresh,record}
 }
 return {places,trail,ranks,visit,total:Object.values(places).flat().length}
})()
