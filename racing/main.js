'use strict';
const cv=document.getElementById('pit'),c=cv.getContext('2d'),dyHost=window.dy;
const dy=dyHost;
const signalReady=dy&&typeof dy.deferFeedReady==='function'?dy.deferFeedReady():null;
const sound=makeSound(src=>{
 if(dyHost&&dyHost.createInnerAudioContext){const a=dyHost.createInnerAudioContext();a.src=src;return a}
 return typeof Audio==='function'?new Audio(src):null;
});
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const nav='#101c34',blue='#213856',milk='#fff6da',white='#fffefd',accent='#ffcf38',verm='#ff512d',aqua='#64f5dd';
const colors=[milk,'#ffbb1c','#28efdb','#ff4477'];
const plate=['art/route0.jpg','art/route1.jpg','art/route2.jpg','art/route3.jpg'];
const ground=['art/wild0.jpg','art/wild1.jpg','art/wild2.jpg','art/wild3.jpg'];
const images={},core={bay:'art/bay.jpg',hero:'art/coupe.png',title:'art/letter.png',cars:'art/racers.png'};
let W,H,D,L,T,B,R,X,Y,sw,sh,u,portrait,unit,layoutData,ready=false,hidden=false,feed=!!dyHost;
let scene='menu',pick=0,trial=false,course=-1,loading=-1,error='',race=null,silent=false;
let stamp=0,bank=0,clock=0,pop=0,notice='',until=0,recordSet=false;
let keyboard=false;
let buttons=[],touches={},keys={},trails=[],sparks=[],startSignal='',ttl=0,cam=null,garageFrom='menu';
const held=id=>Object.values(keys).includes(id)||Object.values(touches).some(p=>p.action===id);
const profile={gateBest:Array(512).fill(0),points:Array(512).fill(0),last:-1,splits:[null,null,null,null],up:[0,0,0],cash:90,best:[0,0,0,0],wins:[false,false,false,false],replays:[null,null,null,null]};
let saveState='本次有效',storeDB=null,saveReady=false,loadingSave=false,dirty=false,writing=false,saveAt=0;
// A delayed garage quote must never be accepted at another price. Invalidate
// only the garage controls, leaving a driver and any held steering untouched.
let readAttempt=0,readUntil=0;
const localBuys=[];
function garageSync(){
 if(scene==='garage'){release();until=0}
}
function loadProgress(data){
 let skipped=false;
 if(data!=null){
  const q=typeof data==='string'?JSON.parse(data):data;
  if(!q||!Array.isArray(q.up)||q.up.length!==3||!q.up.every(n=>Number.isInteger(n)&&n>=0&&n<=3)||
     !Number.isSafeInteger(q.cash)||q.cash<0||!Array.isArray(q.wins)||q.wins.length!==4||
     !Array.isArray(q.best)||q.best.length!==4||!q.best.every(n=>Number.isFinite(n)&&n>=0))return false;
  // Session-only purchases made after an offline start are requests for
  // specific levels. Reconcile in tap order with real earnings, once.
  const pending=localBuys.filter(b=>profile.up[b.i]>b.level);
  let cash=q.cash+(profile.cash-90)+pending.reduce((sum,b)=>sum+cost[b.level],0);
  const up=q.up.slice();
  if(!Number.isSafeInteger(cash)||cash<0)return false;
  for(const {i,level} of pending){
   if(up[i]>level)continue;
   if(up[i]!==level||cash<cost[level]){skipped=true;continue}
   up[i]++;cash-=cost[level]
  }
  profile.cash=cash;profile.up=up;mergeTour(q);
  for(let i=0;i<4;i++){
   if(q.wins[i])profile.wins[i]=true;
   if(q.best[i]&&(!profile.best[i]||q.best[i]<profile.best[i])){
    profile.best[i]=q.best[i];
    const marks=q.splits&&q.splits[i];
    profile.splits[i]=validSplits(marks,q.best[i])?marks.slice():null;
    const g=q.replays&&q.replays[i];
    profile.replays[i]=Array.isArray(g)&&g.length<=2400&&g.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))?g:null;
   }
  }
 }
 localBuys.length=0;saveReady=true;loadingSave=false;saveState=dyHost?'云存档':'本机存档';
 garageSync();
 if(skipped&&scene!=='run'&&scene!=='review')notify('余额不足，部分临时改装已撤回');
 persist();return true
}
function readFailed(){
 if(!loadingSave)return;
 loadingSave=false;saveState='本次有效';garageSync()
}
function initSave(){
 if(loadingSave||saveReady)return;
 const attempt=++readAttempt;
 loadingSave=true;readUntil=clock+6;saveState='读取中';garageSync();
 const active=()=>loadingSave&&readAttempt===attempt;
 const fail=()=>{if(active())readFailed()};
 const loaded=data=>{
  if(!active())return;
  try{if(!loadProgress(data))fail()}catch(e){fail()}
 };
 try{
  if(dyHost&&dyHost.loadArchive&&dyHost.saveArchive){
   Promise.resolve(dyHost.loadArchive()).then(v=>{
    if(v&&v.ok&&v.exist===false)loaded(null);
    else if(v&&v.ok&&v.exist&&v.archive)loaded(v.archive);
    else fail()
   }).catch(fail)
  }else if(!dyHost&&window.indexedDB){
   const o=window.indexedDB.open('apex-07',1);
   o.onerror=o.onblocked=fail;
   o.onupgradeneeded=()=>o.result.createObjectStore('pit');
   o.onsuccess=()=>{
    if(!active()){if(o.result.close)o.result.close();return}
    try{
     storeDB=o.result;
     const a=storeDB.transaction('pit').objectStore('pit').get(1);
     a.onerror=fail;a.onsuccess=()=>loaded(a.result)
    }catch(e){fail()}
   }
  }else fail()
 }catch(e){fail()}
}
function persist(change=false){
 if(change)dirty=true;
 if(!saveReady||!dirty||writing||profile.cash<0||!Number.isSafeInteger(profile.cash))return;
 if(clock<saveAt)return;
 dirty=false;writing=true;
 function done(ok){
  writing=false;if(!ok){dirty=true;saveState='暂存中';saveAt=clock+5}
  else saveState=dyHost?'云存档':'本机存档';
 }
 try{
  if(dyHost){saveAt=clock+3.1;Promise.resolve(dyHost.saveArchive(JSON.stringify(profile))).then(r=>{if(r&&!r.ok)console.warn('云存档写入失败',r.code,r.logid);done(r&&r.ok)}).catch(()=>done(false))}
  else {const w=storeDB.transaction('pit','readwrite');w.objectStore('pit').put(profile,1);w.oncomplete=()=>done(true);w.onabort=()=>done(false)}
 }catch(e){done(false)}
}
function loadAsset(k,file,index,attempt){
 attempt=attempt||0;
 const asset=new Image();
 asset.onload=()=>{
  if(k==='road'){if(loading!==index)return;course=index;loading=-1}
  images[k]=asset;if(error===file)error=''
 };
 asset.onerror=()=>{
  // Subpackage assets may not be downloaded yet when src is first set.
  // Retry until the package arrives instead of failing permanently.
  if(attempt<20){setTimeout(()=>{if(k!=='road'||loading===index)loadAsset(k,file,index,attempt+1)},700);return}
  if(k!=='road'||loading===index){error=file;loading=-1}
 };
 asset.src=file
}
function essentials(){
 error='';for(const k in core)if(!images[k])loadAsset(k,core[k])
}
function plateId(){return pick+(tour.active?4:0)}
function loadCourse(){
 error='';
 if(course===plateId()||loading===plateId())return;
 images.road=null;course=-1;loading=plateId();loadAsset('road',(tour.active?ground:plate)[pick],loading)
}
function release(){keys={};touches={};buttons=[]}
function layout(){
 const oldSize=W&&H?[W,H]:null;
 W=window.innerWidth;H=window.innerHeight;if(!W||!H)return;
 D=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3200000/(W*H)));
 cv.width=Math.round(W*D);cv.height=Math.round(H*D);
 L=T=0;R=W;B=H;
 if(dyHost){
  const a=layoutData&&layoutData.safeArea;
  L=a?a.left:W*.05;T=a?a.top:H*.11;R=a?a.right:W*.9;B=a?a.bottom:H*(feed?.76:.87);
  if(!feed)R=Math.min(W-44,R);
  for(const q of layoutData&&layoutData.avoidAreas||[]){
   if(q.bottom<=T||q.top>=B)continue;
   if(q.left>W*.65)R=Math.min(R,q.left-5);
   else if(q.right<W*.35)L=Math.max(L,q.right+5);
   else if(q.top>H*.5)B=Math.min(B,q.top-6);
   else T=Math.max(T,q.bottom+6)
  }
  T+=5;B-=8
 }else if(window.getComputedStyle){
  const s=window.getComputedStyle(cv),pad=i=>parseFloat(s.getPropertyValue('--'+i))||0;
  T+=pad('t');B-=pad('b');L+=pad('l');R-=pad('r')
 }
 sw=Math.max(1,R-L);sh=Math.max(1,B-T);X=L+sw/2;Y=T+sh/2;
 portrait=sw/sh<1.17;
 u=portrait?Math.min(sw/390,sh/656):Math.min(sw/1030,sh/602);
 unit=Math.min(sw/380,sh/540,1.6);
 const big=oldSize&&(Math.abs(W/oldSize[0]-1)>.21||Math.abs(H/oldSize[1]-1)>.21||((oldSize[0]>oldSize[1])!==(W>H)));
 if(scene==='run'&&!big){
  buttons=[];
  for(let k of Object.keys(touches))if(!touches[k].hold)delete touches[k]
 }else if(scene==='run')pause();
 else release();
}
function page(p){
 const continuing=p==='pause'||(scene==='pause'&&p==='run');
 scene=p;release();pop=clock;
 if(!continuing)bank=0
}
function notify(s){notice=s;until=clock+1.4}
function pause(){
 if(scene==='run')page('pause');
 if(scene==='review')film.playing=false;
 sound.stop();release();stamp=0
}
function visibility(v){
 hidden=v;if(v)pause();else {stamp=0;if(!feed&&['menu','tour','help','garage'].includes(scene))sound.scene(-1);initSave()}
}
function eventSound(type){
 if(type==='split')return;
 if(type==='win'||type==='lose'){
  sound.stop();sound.fx(type);recordSet=false;
  profile.cash+=race.prize;
  if(race.tour)tourFinish(race);
  else if(race.trial&&race.engaged){
   const prevBest=profile.best[pick];
   if(!prevBest||centis(race.elapsed)<centis(prevBest)){
    profile.best[pick]=race.elapsed;profile.splits[pick]=race.sectors.slice();recordSet=true;
    profile.replays[pick]=race.record.slice(0,2400).map(q=>[Math.round(q[0]*10)/10,Math.round(q[1]*10)/10,Math.round(q[2]*1000)/1000]);
   }
  }else if(!race.trial&&race.engaged&&race.won)profile.wins[pick]=true;
  persist(true);page('result');return
 }
 if(type!=='ice')sound.fx(type==='bump'?'hit':type);
 if(type==='go'||type==='lap'){
  startSignal=type;ttl=clock+(type==='lap'?1.18:.7)
 }
 if(type==='hit'||type==='bump'){
  race.railHit=type==='hit'&&!!race.wallSide;
  race.strike=type;race.contactText=type==='hit'?'擦墙减速':'追尾减速'
 }
}
function startRace(quick=false){
 if(tour.active&&!coursePreview)return;
 sound.stop();
 race=new Race(pick,trial,profile.up,eventSound,tour.active?coursePreview:null,tour.active?tour.car:0,tour.active&&tour.slalom);
 if(quick){race.count=0;race.clock=360}
 tape=[];incidents=[];film=null;
 if(trial){paceOnGrid(race);follow(race,0);recordSample(race,0,false)}
 bank=0;cam=null;ttl=0;until=0;sparks=[];trails=[];loadCourse();page('run');sound.scene(pick);if(quick)eventSound('go');else sound.fx('tick')
}
function act(id){
 if(feed){if(id==='enter'&&dyHost.enterDetail)dyHost.enterDetail();return}
 if(id==='retryLoad'){essentials();if(scene==='run'||scene==='pause')loadCourse();return}
 if(id==='mute'){silent=!silent;sound.mute(silent);if(!silent)sound.fx('tap');return}
 if(scene==='review'){replayAct(id);sound.fx(id==='close'?'back':'tap');return}
 if(id==='review'&&scene==='result'&&trial){sound.stop();watch(0);sound.fx('tap');return}
 if(id==='pause'){pause();return}
 if(id==='resume'){if(course!==plateId())loadCourse();page('run');sound.scene(pick);return}
 if(tour.active&&id==='menu')id='tour';
 if(tourAction(id))return;
 if(id==='go'||id==='again'){startRace(id==='again');return}
 if(id==='garage'){sound.stop();garageFrom=scene;page('garage');sound.scene(-1)}
 else if(id==='back'){
  page(scene==='garage'?garageFrom:'menu');sound.scene(-1);sound.fx('back');until=0;return
 }
 else if(id==='menu'){sound.stop();page('menu');sound.scene(-1);error='';race=null;tape=[];incidents=[];film=null;return}
 else if(id==='help')page('help');
 else if(id==='next'||id==='prev'){pick=(pick+(id==='next'?1:3))%4;pop=clock}
 else if(id==='race'||id==='trial')trial=id==='trial';
 else if(id.startsWith('up')){
  if(loadingSave)return;
  const i=Number(id[2]),level=profile.up[i],price=cost[level];
  if(!price||profile.cash<price){notify(price?'还差 '+(price-profile.cash)+' 赛币，完赛即可赚取':'已升至满级');sound.fx('deny');return}
  if(!saveReady)localBuys.push({i,level});
  profile.up[i]++;profile.cash-=price;persist(true);sound.fx('buy');notify(gear[i]+'升至 Lv.'+profile.up[i]);release();return
 }
 sound.fx('tap')
}
function findButton(e){
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 return buttons.find(b=>Math.abs(b.x-x)<b.w/2&&Math.abs(b.y-y)<b.h/2)
}
const control=k=>['left','right','drift'].includes(k);
cv.addEventListener('pointerdown',e=>{
 if(e.preventDefault)e.preventDefault();
 if(hidden||e.button>0)return;
 const b=findButton(e);if(!b)return;
 keyboard=false;if(!feed)sound.unlock();
 if(cv.setPointerCapture)try{cv.setPointerCapture(e.pointerId)}catch(e){/* unsupported adapter */}
 if(b.id==='seek')scrub(e);
 touches[e.pointerId]={action:b.id,hold:control(b.id),start:b.id}
});
cv.addEventListener('pointermove',e=>{
 if(e.preventDefault)e.preventDefault();
 const b=findButton(e),p=touches[e.pointerId];
 if(cv.style)cv.style.cursor=b?'pointer':'default';
 if(p&&p.start==='seek'){scrub(e);return}
 if(p&&p.hold)p.action=b&&control(b.id)?b.id:'';
 if(p&&!p.hold)p.action=b&&b.id===p.start?p.start:''
});
cv.addEventListener('pointerup',e=>{
 const p=touches[e.pointerId];delete touches[e.pointerId];
 if(!p||hidden||p.hold)return;
 if(p.start==='seek'){scrub(e);return}
 const b=findButton(e);
 if(b&&b.id===p.start&&b.id===p.action)act(b.id);
});
function cancel(e){
 if(e.pointerId===undefined||e.clientX===undefined&&!(e.pointerId in touches))touches={};
 else delete touches[e.pointerId]
}
for(let n of ['pointercancel','lostpointercapture','pointerleave'])cv.addEventListener(n,cancel);
cv.addEventListener('touchstart',e=>{if(e.preventDefault)e.preventDefault()},{passive:false});
cv.addEventListener('touchmove',e=>{if(e.preventDefault)e.preventDefault()},{passive:false});
cv.addEventListener('touchcancel',e=>{if(!e.touches||!e.touches.length)touches={}});
const arrows={a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'drift',shift:'drift'};
window.addEventListener('keydown',e=>{
 if(hidden||feed||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase(),cmd=arrows[k];
 if((cmd||k==='enter')&&e.preventDefault)e.preventDefault();
 if(e.repeat)return;keyboard=true;
 sound.unlock();
 if(error){act('retryLoad');return}
 // Resuming and small resizes discard hit regions until the next paint.
 // Physical steering keys have no dependency on the Canvas hit regions.
 if(scene==='run'&&cmd){keys[e.code||k]=cmd;return}
 if(!ready||!buttons.length)return;
 if(k==='m'){act('mute');return}
 if(scene==='tour'){tourKeys(k);return}
 if(scene==='run'&&race.tour&&k==='b'){act('collect');return}
 if(scene==='review'){
  if(k==='escape')act('close');
  if(k==='enter'||k===' ')act('play');
  if(k==='s')act('speed');
  if(k==='arrowleft'||k==='arrowright')seek(film.t+(k==='arrowleft'?-1:1)/30);
  if(/^[1-3]$/.test(k))act('sct'+(+k-1))
 }else if(scene==='run'){
  if(k==='p'||k==='escape')act('pause')
 }else if(scene==='pause'){
  if(['p','escape','enter'].includes(k))act('resume');
  if(k==='r')act('again')
 }else if(scene==='menu'){
  if(k==='enter'||k===' ')act('go');
  if(cmd==='left'||cmd==='right')act(cmd==='left'?'prev':'next');
  if(k==='c')act('tour');
  if(k==='t')act(trial?'race':'trial');
  if(k==='g')act('garage');
  if(k==='h'||k==='?')act('help')
 }else if(scene==='result'){
  if(k==='n'&&tour.active)act('continueCup');
  if(k==='v'&&trial)act('review');
  if(k==='enter'||k==='r')act('again');if(k==='g')act('garage');if(k==='escape')act('menu')
 }else if(k==='escape')act('back');
 else if(scene==='garage'&&/^[1-3]$/.test(k))act('up'+(+k-1));
});
window.addEventListener('keyup',e=>{delete keys[e.code||e.key.toLowerCase()]});
window.addEventListener('blur',pause);
window.addEventListener('focus',()=>{if(['menu','tour','help','garage'].includes(scene)&&!feed&&!hidden)sound.scene(-1)});
document.addEventListener('visibilitychange',()=>visibility(document.hidden));
window.addEventListener('resize',layout);
if(dyHost){
 if(dyHost.watchSafeArea)dyHost.watchSafeArea(s=>{layoutData=s;layout()});
 if(dyHost.onLifecycleChange)dyHost.onLifecycleChange(e=>{
  if(e.type==='hide')return visibility(true);
  if(e.type==='show')return visibility(false);
  if(e.scene==='feed')pause();
  feed=e.scene!=='detail';layout();visibility(e.visible===false);
 })
}
layout();essentials();initSave();
function loop(ms){
 const dt=stamp?clamp((ms-stamp)/1000,0,.12):0;stamp=ms;
 if(!hidden&&W&&H){
  clock+=dt;buttons=[];if(loadingSave&&clock>=readUntil)readFailed();persist();
  c.setTransform(D,0,0,D,0,0);c.lineJoin='round';c.lineCap='round';c.globalAlpha=1;
  if(!ready)ready=Object.keys(core).every(k=>images[k]);
  if(!ready||(!feed&&scene==='run'&&course!==plateId())){
   rect(0,0,W,H,nav);
   label(error?'载入失败 · 点此重试':'正在驶入弯道…',X,Y,22*unit,milk,sw*.9);
   if(error)hit('retryLoad',X,Y,sw,sh)
  }else{
   if(feed||scene==='menu')home();
   else if(scene==='tour')tourBoard();
   else if(scene==='help'||scene==='garage')panel();
   else if(scene==='review')showReplay(dt);
   else{
    if(scene==='run'){
     const s=(held('right')?1:0)-(held('left')?1:0),a=held('drift');
     bank+=dt;
     while(bank+1e-8>=STEP&&scene==='run'){
      bank-=STEP;race.advance(STEP,s,a);effects();
      if(trial&&race.elapsed>0)recordSample(race,s,!!a);
     }
     if(scene==='run')sound.drive(race.player.v/390,race.skid)
    }
    if(course===plateId())landscape(dt,betweenTicks(race,bank));else rect(0,0,W,H,nav);
    if(scene==='run')hud();else if(scene==='result'&&race.tour)podium();else panel()
   }
   if(!loop.signalled){loop.signalled=true;if(signalReady)signalReady()}
   if(clock<until&&!feed)toast()
  }
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
