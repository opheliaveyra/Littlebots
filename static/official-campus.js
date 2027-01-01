'use strict';
// The authenticated page owns the existing API and WebSocket session. The
// landscape renderer receives only the information the parent can already see.
var officialFrame=null,officialReady=false,officialSignature='';
function officialClose(){
 officialFrame=null;officialReady=false;officialSignature='';
}
function officialSnapshot(){
 if(!key||v.demo)return null;
 const pupils=v.roster.filter(k=>k.name).map(k=>{
  const recent=[...v.events].reverse().find(e=>e.child===k.id);
  return {id:String(k.id),name:k.name,grade:k.grade,here:!!k.here,room:k.room,mood:k.mood,toy:k.toy||'',recent:recent?.msg||'',sprite:pic(outfit(k),0).toDataURL()};
 });
 return {pupils,own:v.me?String(v.me.id):null,connected:online};
}
function officialUpdate(){
 if(!officialFrame?.isConnected||!officialReady)return;
 const data=officialSnapshot();
 const signature=JSON.stringify(data);
 if(signature===officialSignature)return;
 officialSignature=signature;
 officialFrame.contentWindow.postMessage({type:'littlebots:snapshot',data},location.origin);
}
function openOfficialCampus(){
 if(!key||v.demo||!v.cloud)return openCampus();
 officialClose();
 panel('校园','<iframe id="official-campus" title="校园实时观察" src="/campus/observe.html" referrerpolicy="no-referrer"></iframe>');
 officialFrame=$('#official-campus');
}
if(typeof window!=='undefined')window.addEventListener('message',e=>{
 if(e.origin!==location.origin||!officialFrame?.isConnected||e.source!==officialFrame.contentWindow||!key||v.demo)return;
 if(e.data?.type==='littlebots:ready'){officialReady=true;officialSignature='';officialUpdate()}
 if(e.data?.type==='littlebots:back')dlg.close();
 if(e.data?.type==='littlebots:diary'&&v.me){officialClose();go('diary')}
});
dlg.addEventListener('close',officialClose);
