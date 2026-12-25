// No browser or network required. Test the production inline rendering code.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const script=html.split('<script>')[1].split('</script>')[0];
const cut=script.indexOf('const sample=');
const c={document:{addEventListener(){}}};vm.createContext(c);
vm.runInContext(script.slice(0,cut)+`
globalThis.testRender={safeAvatar,pixelKid,kidSprite,avatarPreview,scene,avatarChoices,avatarDefaults};`,c);
const t=c.testRender;
const defaults=JSON.parse(JSON.stringify(t.avatarDefaults));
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
console.log('PASS: all option variants, safe colors, legacy skin fallback, custom roster render');
