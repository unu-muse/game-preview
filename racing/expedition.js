'use strict';
// A course is independent of lap, car and clock. Only the current cup is resident.
const cupNames=['潮汐','三叉','折线','半月','风轮','回声','折扇','花火','断崖','棱镜','波峰','北斗','六翼','极昼','盘龙','冠冕'];
const regionNames=['晴海','赤枫','霓港','雪岭'];
const teams=[
 ['白隼','跟车蓄速','贴近前车，借尾流加速',0],
 ['青岚','冰上起漂','冰上可蓄力，直道稍慢',2],
 ['赤电','喷射护盾','加速中碰撞，消耗喷射护车',3]
];
const sets=['长弧','洄游','折返','飞桥','背风','上弦','峰回','极线'];
const tour={slalom:false,cup:0,stage:0,car:0,group:-1,data:null,serial:0,waiting:false,fault:'',active:false};
const tourSlot=()=>pick*128+tour.cup*8+tour.stage;
const ptsFor=[0,10,6,3,1];
function cupPoints(i){
 let total=0;
 for(let j=i-i%8;j<i-i%8+8;j++)total+=profile.points[j]||0;
 return total
}
function mergeTour(q){
 if(Array.isArray(q.points)&&q.points.length===512){
  q.points.forEach((v,i)=>{
   if(ptsFor.includes(v))profile.points[i]=Math.max(profile.points[i],v)
  })
 }
 if(profile.gateBest&&Array.isArray(q.gateBest)&&q.gateBest.length===512){
  q.gateBest.forEach((v,i)=>{
   if(Number.isInteger(v)&&v>=0&&v<=8)profile.gateBest[i]=Math.max(profile.gateBest[i],v)
  })
 }
 if(!tour.active&&!race&&Number.isInteger(q.last)&&q.last>=0&&q.last<512)profile.last=q.last;
}
function tourFinish(g){
 const i=tourSlot(),old=profile.points[i],previous=cupPoints(i);
 if(g.gates){
  g.previousGates=profile.gateBest[i];
  g.newGateBest=g.engaged&&g.hitsOnGate>g.previousGates;
  if(g.newGateBest)profile.gateBest[i]=g.hitsOnGate
 }
 const score=g.engaged?ptsFor[g.rank()]:0;
 profile.points[i]=Math.max(old,score);
 g.gain=profile.points[i]-old;g.cupScore=cupPoints(i);
 // No additional currency on a duplicate trophy, even with an archive arriving late.
 g.trophy=previous<60&&g.cupScore>=60;
 g.gapMeters=Math.ceil((g.goal-g.rivals.reduce((s,r)=>Math.max(s,r.s),0))/9);
 if(g.rank()>1)g.gapTime=g.elapsed-Math.min(...g.rivals.map(r=>r.finish??Infinity));
 profile.last=g.engaged&&tour.stage<7?i+1:i;
}
function readCup(buffer,region,cup){
 const src=new DataView(buffer);
 if(src.getUint32(0)!==0x42415932)throw Error('format');
 const spans=[];let off=4;
 for(let j=0;j<8;j++){
  const n=src.getUint32(off,true);off+=4;
  if(n<1600||n>4200||off+n*20>src.byteLength)throw Error('distance');
  spans.push(new Float32Array(buffer,off,n*5));off+=n*20
 }
 if(off!==src.byteLength)throw Error('length');
 const cache=[];
 return j=>{
  if(cache[j])return cache[j];
  const r=spans[j],pts=[];
  for(let i=0;i<r.length;i+=5){
   const x=r[i],y=r[i+1],a=r[i+2],k=r[i+3],grade=r[i+4];
   if(!Number.isFinite(x+y+a+k+grade)||Math.abs(grade)>.14||Math.abs(k)>.005)throw Error('surface');
   pts.push({x,y,a,k,grade})
  }
  const len=pts.length*5,wet=region===2||j===2||j===6;
  const frost=region===3||j===7;
  const iceBands=region===3?[[.15,.25],[.42,.57],[.75,.87]]:frost?[[.54,.675]]:[];
  const weather=frost?'蓝冰':wet?'阵雨':region===1?'山风':'晴空';
  const hint=frost?'蓝冰前收漂，青岚可冰漂':'切进金色双箭头，抢内线加速';
  const track=roadModel({name:regionNames[region]+' · '+sets[j],hint,weather,wet,iceBands,
   half:134-4*region-Math.floor(cup*.6),tour:true,stage:j,cup},region,pts,len);
  track.radius=Math.max(...pts.map(p=>Math.hypot(p.x-2048,p.y-2048)));
  // Inside lines are optional. Never put a ramp in an ice patch or on the starting grid.
  track.pads=[];
  for(const b of track.corners){
   const s=(b.start+b.end)*.5;
   if(s<680||s>len-510||track.ice(s)||track.ice(s-120)||track.ice(s+120))continue;
   if(track.pads.length&&s-track.pads[track.pads.length-1].s<1260)continue;
   track.pads.push({s,d:b.dir*(track.half-62)})
  }
  track.slalom=makeGates(track);
  return cache[j]=track
 }
}
function selectStage(){
 const group=pick*16+tour.cup;
 const serial=++tour.serial;
 tour.fault='';tour.waiting=true;coursePreview=null;pop=clock;
 function fail(){
  if(tour.serial!==serial)return;
  tour.waiting=false;tour.group=-1;tour.data=null;
  tour.fault=window.location?.protocol==='file:'?'请用网页服务打开远征':'线路载入失败 · 点此重试'
 }
 function show(){
  if(serial!==tour.serial)return;
  try{coursePreview=tour.data(tour.stage);tour.waiting=false;pop=clock}catch{fail()}
 }
 if(tour.group===group&&tour.data)return show();
 const region=pick,cup=tour.cup;
 const file='circuits/'+region+'-'+cup+'.bin';
 const timer=setTimeout(()=>{if(tour.waiting&&serial===tour.serial){fail();tour.serial++}},9000);
 try{
  window.fetch(file).then(res=>{
   if(res.ok===false)throw Error('load');
   return res.arrayBuffer()
  }).then(buf=>{
   if(serial!==tour.serial)return;
   tour.data=readCup(buf,region,cup);tour.group=group;show()
  }).catch(fail).finally(()=>clearTimeout(timer))
 }catch{clearTimeout(timer);fail()}
}
let coursePreview=null;
function tourAction(id){
 if(id==='tour'){
  if(!tour.active){
   const i=profile.last;
   if(i>=0){pick=i>>7;tour.cup=i>>3&15;tour.stage=i%8}
  }
  trial=false;tour.active=true;page('tour');sound.stop();sound.scene(-1);selectStage()
 }else if(id==='exitTour'){
  tour.serial++;tour.active=false;race=null;page('menu')
 }else if(id==='continueCup'){
  if(tour.stage===7){tour.cup=(tour.cup+1)%16;if(!tour.cup)pick=(pick+1)%4}
  tour.stage=(tour.stage+1)%8;tourAction('tour');return true
 }else if(id==='collect'){
  if(scene==='run'&&race.pot>0){race.bankPot();sound.fx('buy')}
  return true
 }else if(scene==='tour'&&id!=='go'&&id!=='garage'){
  if(id==='slalom'||id==='sprint'){
   tour.slalom=id==='slalom';sound.fx('tap');pop=clock;return true
  }
  if(id.startsWith('zone')){pick=+id.slice(4);tour.stage=0}
  if(id==='cupPrev'||id==='cupNext'){
   tour.cup=(tour.cup+(id==='cupPrev'?15:1))%16;tour.stage=0
  }
  if(id.startsWith('stage'))tour.stage=+id.slice(5);
  if(id.startsWith('car')){tour.car=+id.slice(3);sound.fx('tap');pop=clock;return true}
  selectStage()
 }else return false;
 sound.fx(id==='exitTour'?'back':'tap');return true
}
function tourKeys(k){
 const fixed={x:tour.slalom?'sprint':'slalom',escape:'exitTour',enter:'go',' ':'go',g:'garage',arrowup:'cupPrev',arrowdown:'cupNext',t:'zone'+(pick+1)%4};
 const cmd=fixed[k]||({arrowleft:'stage'+(tour.stage+7)%8,arrowright:'stage'+(tour.stage+1)%8})[k]||
  (/^[1-3]$/.test(k)?'car'+(Number(k)-1):null);
 if(cmd)act(cmd)
}
// Four scoring lines on forgiving road, away from yellow boost pads. The
// return lap swaps shoulders. The same geometry drives the board and paint.
const gateHalf=32,gateTarget=6;
function makeGates(t){
 const layout=[];
 for(let i=0;i<4;i++){
  const aim=t.len*(.14+.235*i);
  let s=aim,low=Infinity;
  for(let j=-14;j<=14;j++){
   const x=aim+j*30;
   const curve=Math.max(...[-120,0,90].map(d=>Math.abs(t.point(x+d).k)));
   const cost=curve*1000+Math.abs(j)*.044+(t.pads.some(p=>Math.abs(p.s-x)<280)?10:0);
   if(cost<low){low=cost;s=x}
  }
  const side=(i+t.stage+t.id+t.cup)%2?1:-1;
  // The narrowest rail stops the centre at 83. Keep both posts in bounds.
  layout.push({s,d:side*49})
 }
 return layout.concat(layout.map(q=>({s:q.s+t.len,d:-q.d})))
}
