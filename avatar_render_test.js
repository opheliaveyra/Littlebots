// No browser or network required. Test the production inline rendering code.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const script=html.split('<script>')[1].split('</script>')[0];
const cut=script.indexOf('const sample=');
const handlers={}, fields={}, preview={innerHTML:''};
const c={document:{
 addEventListener(name,fn){handlers[name]=fn},
 querySelector(selector){const match=selector.match(/data-avatar="([^"]+)"/);return match?fields[match[1]]:null},
 querySelectorAll(){return Object.values(fields)}
},v:{me:{avatar:null}},$:()=>preview,btn:()=>'',line:()=>'',panel:(title,body)=>{c.panelBody=body}};
vm.createContext(c);
vm.runInContext(script.slice(0,cut)+`
globalThis.testRender={safeAvatar,pixelKid,kidSprite,avatarPreview,scene,avatarChoices,avatarDefaults,avatarEditor};`,c);
const t=c.testRender;
const defaults=JSON.parse(JSON.stringify(t.avatarDefaults));
for(const [key,value] of Object.entries(defaults))fields[key]={dataset:{avatar:key},value};
t.avatarEditor();
assert(c.panelBody.includes('小机')&&c.panelBody.includes('data-avatar-cycle="hair:1"'));
assert(c.panelBody.includes('data-avatar-color="clothes_color:#49306B"'));
const click=(selector,data)=>handlers.click({target:{closest:query=>query===selector?{dataset:data}:null}});
click('[data-avatar-cycle]',{avatarCycle:'hair:1'});
assert.equal(fields.hair.value,'长发');
assert(preview.innerHTML.includes('<svg'));
click('[data-avatar-color]',{avatarColor:'clothes_color:#C48DA3'});
assert.equal(fields.clothes_color.value,'#C48DA3');
assert(preview.innerHTML.toLowerCase().includes('#c48da3'));
let a=t.safeAvatar({species:'恶魔',hair:'狼尾',hair_color:'#282137',eye_color:'url(javascript:evil)',accessory:'<svg onload=evil>'});
assert.equal(a.eye_color,defaults.eye_color);
assert.equal(a.accessory,'无');
assert(!t.pixelKid(a).includes('javascript:'));
assert(!t.pixelKid(a).includes('onload='));
for(const [field,options] of Object.entries(t.avatarChoices)){
 const sprites=options.map(value=>t.pixelKid({...defaults,[field]:value}));
 assert.equal(new Set(sprites).size,options.length,field+' variants must be distinct');
}
const legacy={name:'测试',id:'1',skin:'云朵兔',here:true,room:'教室',stars:0};
assert(t.kidSprite(legacy).includes('#392e50'));
assert(!t.kidSprite({...legacy,avatar:a}).includes('#392e50'));
const state={day:1,lesson:['美术课','画画'],rooms:['教室','画室','操场','午睡室','点心屋'],blocks:[],roster:[legacy,{...legacy,id:'2',name:'小机甲',avatar:a}]};
const svg=t.scene(state);
assert(svg.includes('小机甲'));
assert(svg.includes('测试'));
assert(svg.includes('#282137'));
if(process.env.AVATAR_SVG)fs.writeFileSync(process.env.AVATAR_SVG,
 '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="440" viewBox="0 0 270 220"><rect width="270" height="220" fill="#fff7e7"/>'+
 ['人类','精灵','猫咪','兔兔','恶魔','天使'].map((sp,i)=>'<g transform="translate('+(45+i%3*90)+' '+(32+Math.floor(i/3)*110)+')">'+t.pixelKid({...defaults,species:sp,hair:['碎发','长发','短发','双马尾','狼尾','长发'][i],outfit:['背带裤','连衣裙','卫衣'][i%3],accessory:['眼镜','蝴蝶结','耳机','无','耳饰','眼镜'][i],hair_color:['#282137','#D9B3A0','#403364','#F0D9CF','#302637','#F1E9D9'][i],clothes_color:['#49306B','#A9E5CD','#FFCF67','#FE9CB2','#B398EB','#91D9F4'][i],highlight_color:'#B7A6DF'})+'</g>').join('')+'</svg>');
if(process.env.OUTFIT_SVG){
 const common={...defaults,species:'人类',hair:'长发',hair_color:'#50333D',eye_color:'#2374CD',highlight_color:'#B57E96',skin_color:'#FFD2B1',eyes:'圆眼'};
 const samples=[
  {outfit:'制服',accessory:'贝雷帽',clothes_color:'#354D78'},
  {outfit:'连衣裙',accessory:'蝴蝶结',clothes_color:'#C73650'},
  {outfit:'卫衣',accessory:'发卡',clothes_color:'#9562BD'},
  {outfit:'背带裙',accessory:'蝴蝶结',clothes_color:'#E07EAB'},
  {outfit:'背带裤',accessory:'无',clothes_color:'#3164C3'},
  {outfit:'针织衫',accessory:'蝴蝶结',clothes_color:'#77BEC4'}
 ];
 let cells=samples.map((a,i)=>{
  const x=(i%3)*120,y=Math.floor(i/3)*136;
  return '<g transform="translate('+x+' '+y+')"><rect x="7" y="7" width="106" height="122" rx="9" fill="'+['#e8e5ff','#f8e6eb','#eee4fb','#f9e3ec','#e4eaff','#e5f5f0'][i]+'"/><ellipse cx="60" cy="106" rx="21" ry="4" fill="#8a759d" opacity=".25"/><g transform="translate(60 32) scale(1.05)">'+t.pixelKid({...common,...a})+'</g></g>';
 }).join('');
 fs.writeFileSync(process.env.OUTFIT_SVG,'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="816" viewBox="0 0 360 272"><rect width="360" height="272" fill="#fff8ed"/>'+cells+'</svg>');
}
const stepSet=[0,1,2,3].map(frame=>t.pixelKid(defaults,false,frame));
assert.equal(stepSet[0],stepSet[2]);
assert.notEqual(stepSet[0],stepSet[1]);
assert.notEqual(stepSet[1],stepSet[3]);
assert(t.avatarPreview(defaults).includes('repeatCount="indefinite"'));
if(process.env.WALK_SVG){
 const colors=['#874323','#46306D','#4476B9','#D08A28','#C76449','#7544AA'];
 const a={...defaults,species:'人类',hair:'碎发',outfit:'背带裤',accessory:'无',clothes_color:'#7487AB',eye_color:'#27806A',skin_color:'#FFD8C2'};
 const samples=colors.map((hair_color,i)=>[0,1,2,3].map((frame,j)=>'<g transform="translate('+(45+78*(j+4*(i%2)))+' '+(26+Math.floor(i/2)*101)+') scale(1.06)">'+t.pixelKid({...a,hair_color,highlight_color:hair_color,eye_color:['#29744C','#4077A6','#308B78'][i%3]},false,frame)+'</g>').join('')).join('');
 fs.writeFileSync(process.env.WALK_SVG,'<svg xmlns="http://www.w3.org/2000/svg" width="1248" height="606" viewBox="0 0 624 303"><rect width="624" height="303" fill="#f4eee8"/>'+samples+'</svg>');
}
console.log('PASS: all option variants, safe colors, real editor arrow/color controls, legacy skin fallback, custom roster render');
