// All controls, focus rings, panels and hit areas use the same canvas transform.
function say(s,t=1.65){notice=s;until=now+t}
function deselect(){card=select=-1;spell=false;pendingBuild=heldAction=null}
function zone(id,x,y,w,h){
 buttons.push({id,x:cx+x*u,y:anchorY+y*u,w:w*u,h:h*u})
}
let anchorY=0;
function anchor(y){anchorY=y;c.save();c.translate(cx,y);c.scale(u,u)}
function hot(id){return id===hover||id===down&&now<pressUntil}
function bevel(x,y,w,h,r,face='#183852',edge='#efbd60',shine='#396480'){
 rect(x,y+5,w,h,r,'rgba(9,29,50,.39)');
 rect(x,y+2,w,h,r,'#83522e',dark,4);
 rect(x,y-1,w-3,h-4,r-1,edge);
 rect(x,y-3,w-6,h-7,r-3,shine);
 rect(x,y,w-10,h-13,r-5,face)
}
function screw(x,y){
 dot(x,y,4,'#ad6a34',dark,1.3);dot(x,y-1,2.6,gold);dot(x-1,y-2,1,cream)
}
function action(id,x,y,w,h,s,size,ico=-1,tone=0){
 if(id)zone(id,x,y,w,h);
 let on=hot(id);let z=on?y-3:y;
 const shades=[['#ffad29','#ffe777','#ffca41','#66301a'],['#147a80','#6df1db','#22baa4',cream],['#284966','#73a5b9','#446c8f',cream],['#ae3f35','#ffac67','#dc5742',cream]];
 let a=shades[tone];
 bevel(x,z,w,h,16,a[0],a[1],a[2]);
 rect(x,z-h*.16,w-19,h*.36,9,a[2]);
 line([[x-w*.38,z-h*.37],[x+w*.38,z-h*.37]],a[1],2.2);
 if(ico>=0)icon(ico,x-w/2+h*.49,z,h*.65);
 label(s,x+(ico>=0?h*.19:0),z+1,size,a[3],tone?3:0,dark,w-20-(ico>=0?h*.62:0))
}
function dial(id,x,y,r){
 zone(id,x,y,80,88);
 dot(x,y+4,r+1,'#143247');dot(x,y,r,gold,dark,3);
 dot(x,y-1,r-4,hot(id)?blue:'#163b58','#fff29a',1.5);
 if(id==='pause'){
  for(let a of [-7,7])rect(x+a,y-1,8,24,2,cream)
 }else if(id==='speed'){
  label(speed+'×',x,y,26,speed===1?cream:mint);
 }else{
  poly([[x-16,y-6],[x-9,y-6],[x+1,y-15],[x+1,y+13],[x-9,y+5],[x-16,y+5]],cream);
  if(quiet){line([[x+6,y-6],[x+16,y+4]],cream,3);line([[x+16,y-6],[x+6,y+4]],cream,3)}
  else for(let a of [9,15]){c.beginPath();c.arc(x,y-1,a,-.86,.86);c.lineWidth=2.8;c.strokeStyle=cream;c.stroke()}
 }
}
function header(){
 let side=Math.min(screenWidth*.5-17,vertical?350:723);
 anchor(topY);
 let sx=vertical?-side+110:-side+124;
 bevel(sx,0,vertical?223:249,59,20);
 icon(23,sx-83,0,45);label(game.hp,sx-40,1,28,'#fff6ed');
 line([[sx-10,-15],[sx-10,15]],'#42627b',2);
 icon(22,sx+16,0,39);label(game.gold,sx+66,1,27,gold,0,dark,71);
 let r=32,rx=side-r;
 dial('pause',rx,0,r);dial('speed',rx-92,0,r);
 if(!vertical)dial('sound',rx-184,0,r);
 const x=vertical?27:0,w=vertical?190:266;
 if(!vertical){
  for(let dir of [-1,1]){
   poly([[dir*113,-17],[dir*173,-17],[dir*153,5],[dir*173,30],[dir*108,27]],'#a23229',dark,3);
   line([[dir*125,-11],[dir*158,-11]],'#ffb74b',3);
   line([[dir*125,20],[dir*158,23]],'#ff7d3a',3)
  }
 }
 bevel(x,0,w,67,17,'#16324e');
 icon(25,x-w/2+35,-5,47);
 label('第 '+game.wave+' / 12 波',x+20,-5,vertical?23:25,cream,2,dark,w-71);
 for(let i=0;i<12;i++){
  const a=vertical?13:17;
  rect(x+(i-5.5)*a,17,a-3,6,2,i<game.clear?mint:i===game.clear?gold:'#416582')
 }
 c.restore()
}
function weapon(i,x,y,w,h){
 let v=plans[i],on=card===i,hi=on||hot('b'+i),ok=game.gold>=v.cost;
 // Keep the hit area fixed while the artwork lifts under the finger.
 zone('b'+i,x,y,w+4,h);
 y-=on?7:hi?3:0;
 let pale=['#318c79','#bd5936','#2086ae','#7048a7'][i],darkest=['#1a544e','#773335','#154e78','#44326a'][i];
 bevel(x,y,w,h,15,on?pale:darkest,hi?'#ffea8b':ok?'#d2ac6b':'#7e8c8f',pale);
 // colonnade glints on the upper rim
 line([[x-w*.34,y-h*.5+5],[x+w*.34,y-h*.5+5]],hi?cream:'#ffe6ae',2);
 let tx=x+31;
 if(vertical){
  art(i,x-28,y+10,.56);label(v.name,x+29,y-28,25,cream,3);
  label(['速射','溅射','减速','连锁'][i],x+29,y-1,23,'#ddffef',2);
  rect(x,y+32,108,30,12,'#10243a','#618295',1.3);
  icon(22,x-28,y+32,26);label(v.cost,x+13,y+33,24,ok?gold:'#ffb299')
 }else{
  art(i,x-31,y+26,.66);label(v.name,tx,y-16,24,cream,3);
  rect(tx,y+17,64,28,12,'#102339');
  icon(22,tx-19,y+17,22);label(v.cost,tx+10,y+18,23,ok?gold:'#ffaf91',0,dark,38)
 }
 if(hi&&!on)sparkle(x+w*.39,y-h*.34,6)
 if(on)line([[x-w*.36,y+h/2-4],[x+w*.36,y+h/2-4]],mint,4)
}
// A single navy instrument rail keeps moving surf out of the gaps between controls.
function rail(v){
 const y=v?47:0,w=v?615:986,h=v?233:118;
 rect(0,y+4,w+3,h+2,24,'rgba(7,28,47,.6)');
 rect(0,y,w,h,22,'#102741',dark,4);
 rect(0,y-1,w-6,h-6,20,null,'#dfac60',2.5);
 line([[-w*.44,y-h/2+4],[w*.44,y-h/2+4]],'#ffefb2',1.8);
 for(const s of [-1,1]){
  if(v){
   line([[s*284,65],[s*268,80],[s*268,129],[s*281,145]],'#385a71',3);
   for(let j of [78,106,134])screw(s*286,j);
  }else{
   for(let j of [-41,0,41])screw(s*479,j)
  }
 }
}
// Keep preview and boss intel in the same space as short-lived prompts.
// The slot is always outside the playable path.
function forecast(y){
 const counts=[0,0,0,0,0];
 for(const k of game.spec[1])counts[+k]++;
 const unitWidth=82,w=150+counts.filter(Boolean).length*unitWidth;
 rect(0,y,w,44,18,'#102b43',counts[4]?'#ff9750':'#eac584',2.5);
 label(game.spec[0],67-w/2,y+1,24,counts[4]?'#ffbc78':cream,0,dark,115);
 line([[132-w/2,y-12],[132-w/2,y+12]],'#42627b',2);
 let x=160-w/2;
 counts.forEach((n,k)=>{
   if(!n)return;
   actor(k,0,x,y+(k===4?10:12),[.48,.61,.58,.55,.31][k]);
   label('×'+n,x+38,y+1,23,cream,0,dark,39);
   x+=unitWidth
 })
}
// During a boss encounter the action hint shares the counter, never a gauge.
function releaseHint(){
 return heldAction.id==='ground'?'松手施放':heldAction.id==='upgrade'?'松手升级':'松手售出'
}
function holdingStar(){
 return heldAction&&heldAction.fromStar&&!heldAction.dragged
}
function combatHint(msg){
 if(now<until){
   if(msg.includes('请点选'))return '没瞄准敌群';
   if(msg.includes('巨钳王'))return '半血狂暴';
   if(msg.includes('冷却'))return '陨星冷却中';
   return msg.replace(' 金币','金')
 }
 if(holdingStar())return '拖向敌群';
 if(heldAction)return heldAction.inside?releaseHint():'松手取消';
 if(pendingBuild)return pendingBuild.inside?'松手建造':'松手取消';
 if(spell)return '点选敌群';
 if(card>=0)return '点空位建塔';
 return '点武器建塔'
}
function captains(y,living){
 const w=282;
 living.forEach((e,i)=>{
   const x=(i-(living.length-1)/2)*(w+8);
   const d=e.rage?'#ff7653':'#ffce61';
   rect(x,y,w,44,18,'#211b37',d,2.5);
   if(e.crest)insignia(e.crest,x-108,y,16);
   else actor(4,0,x-107,y+14,.38);
   label(e.rage?'狂暴':'钳王',x-47,y+1,24,d,0,dark,57);
   rect(x+54,y,135,17,8,dark,'#826478',2);
   let hp=129*e.hp/e.max;
   rect(x-10.5+hp/2,y,hp,11,5,e.rage?'#fc472f':'#ffad36');
   line([[x+54,y-9],[x+54,y+9]],cream,2)
 })
}
function dock(){
 const v=vertical,run=game.phase==='active',t=game.towers[select],chosen=t&&t.level;
 anchor(dockY);rail(v);
 if(chosen){
   const p=plans[t.type],max=t.level===3,price=max?0:stats(t.type,t.level+1).cost;
   bevel(0,0,570,103,18);
   art(t.type,-237,32,.77);label(p.name+'  Lv.'+t.level,-146,-16,25,cream,0,dark,141);
   label(max?p.perk:t.level===2?p.perk:'伤害 '+t.dmg+' → '+stats(t.type,2).dmg,-146,17,23,mint,0,dark,142);
   action('sell',-6,0,125,72,'售出 +'+Math.floor(t.spent*.75),20,-1,3);
   action('upgrade',141,0,146,72,max?'已满级':'升级 '+price,22,-1,max||game.gold<price?2:0);
   zone('close',250,0,59,80);label('×',250,1,38,cream);
 }else{
  for(let i=0;i<4;i++)weapon(i,(i-1.5)*147,0,137,v?111:90);
 }
 let msg='';
 const preview=previewPlan();
 if(holdingStar())msg='拖向敌群，松手施放，移回按钮取消';
 else if(heldAction)msg=heldAction.inside?(spell?'拖动瞄准，松手施放，移回按钮取消':releaseHint()+'，移开取消'):'松手取消';
 else if(pendingBuild)msg=preview?plans[preview.type].name+'  ·  松手建造，移开取消':'松手取消';
 else if(now<until)msg=notice;
 else if(spell)msg='按住瞄准，松手施放，移回按钮取消';
 else if(!chosen&&card>=0)msg=plans[card].desc+'  ·  按住空位看射程，松手建造';
 else if(!chosen&&t)msg='按住武器预览射程，松手建造，移开取消';
 else if(!run&&!chosen&&!game.towers.some(v=>v.level))msg='还没有防御塔，先点 ＋ 建造';
 else if(!run&&!game.clear&&!chosen&&game.towers.filter(v=>v.level).length<2)msg='点 ＋ 建塔，守住灯塔';
 const bosses=run?game.foes.filter(e=>e.k===4&&e.hp>0):[];
 let ay=v?109:0,lx=v?-151:-385,rx=v?119:384;
 let spellText=spell?'取消':game.cd>0?Math.ceil(game.cd)+' 秒':'陨星';
 action('star',lx,ay,v?202:151,80,spellText,v?26:23,26,game.cd||!run?2:spell?3:1);
 if(!run){
   action('wave',rx,ay,v?269:171,80,(v?'开始第 ':'迎战 ')+game.wave+' 波',v?27:23,24);
   sparkle(rx+(v?110:64),ay-28,5+Math.sin(3*anim)*2)
 }else{
   let left=game.spec[1].length-game.spawn+game.foes.length;
   bevel(rx,ay,v?269:171,80,17);
   let frac=1-left/game.spec[1].length;
   const help=bosses.length&&msg;
   label(help?combatHint(msg):'剩余 '+left+' 只',rx,ay-9,24,help?gold:cream,0,dark,(v?269:171)-18);
   rect(rx,ay+16,145,9,4,dark);if(frac>0)rect(rx-70+70*frac,ay+16,140*frac,6,3,mint)
 }
 const y=v?-94:-85;
 if(bosses.length)captains(y,bosses);
 else if(msg){
  let w=Math.max(254,Math.min(574,msg.length*25+42));
  rect(0,y,w,43,19,'#102b43','#eac584',2.5);
  label(msg,0,y+1,24,cream,0,dark,w-22)
 }else if(!run)forecast(y);

 c.restore()
}
function curtain(){
 const paused=mode==='pause',win=mode==='win',confirming=mode==='confirm';
 const mid=(topY+dockY+(vertical?116:23)*u)/2;
 c.fillStyle='rgba(3,22,42,.63)';c.fillRect(0,0,W,H);
 buttons=[];anchor(mid);
 bevel(0,0,534,paused?584:472,35,'#15344f','#edb958','#3b6982');
 for(let x of [-235,235])for(let y of (paused?[-259,259]:[-203,203]))screw(x,y);
 if(paused){
   label(game.land.title+'  ·  暂停',0,-235,35,cream,4);
   dial('sound',196,-231,32);
   label('第 '+game.wave+' 波   '+game.spec[0]+' ×'+game.spec[1].length+'   ·   无损 +10 金',0,-177,24,gold,0,dark,469);
   rect(0,-35,484,215,21,'#0e2840','#416982',2.5);
   const tips=['铁甲龟抗物理，雷塔穿甲','鼓泡豚过半程会治疗同伴','巨钳王半血狂暴，漏掉扣 6 点','陨星冷却 24 秒，只在战斗中计时'];
   for(let i=0;i<4;i++){
    const y=i*49-109;
    if(i===3)icon(26,-202,y,39);
    else actor(i+2,0,-202,y+14,i===2?.35:.59);
    label(tips[i],28,y,24,i===3?mint:cream,0,dark,392)
   }
   action('resume',0,128,387,74,'继续守岛',28);
   action('again',-116,213,216,69,'重新开始',24,-1,2);
   action('other',116,213,216,69,'换到'+islands[1-game.map].title,24,-1,1);
 }else if(confirming){
   icon(28,0,-146,99);label('放弃当前进度？',0,-51,34);
   label('本局的金币和塔会重置',0,5,23,mint);
   action('yes',0,87,339,69,heldAction?(heldAction.inside?'松手确定':'松手取消'):'确定',24,-1,3);action('back',0,167,339,61,'返回',22,-1,2)
 }else{
   icon(win?29:28,0,-174,80);label(win?'灯塔长明':'防线失守',0,-97,40,win?gold:cream,4);
   label(game.land.title+' · 守住 '+game.clear+' 波',0,-38,25,cream);
   if(win){
    for(let i=-1;i<=1;i++)if(i===-1||i===0&&game.hp>=6||i===1&&game.hp===12)icon(27,i*63,19,57);
    else dot(i*63,19,21,dark,blue)
   }else label('弯道内侧建塔，霜晶配火炮',0,16,25,mint);
   label('击退 '+game.kills+' 只     灯塔耐久 '+game.hp+' / 12',0,67,24,cream);
   action(win?'other':'again',0,132,376,66,win?'前往'+islands[1-game.map].title:'再守一次',24,24);
   zone(win?'again':'other',0,198,360,51);label(win?'重新挑战':'换到'+islands[1-game.map].title,0,197,24,mint)
 }
 c.restore()
}
function drawPlay(){header();dock();if(mode!=='play')curtain()}
function reject(msg){Sound.play('deny');say(msg,1.55)}
function build(){
 const v=game.towers[select];
 if(!game.build(select,card)){reject('还差 '+(plans[card].cost-game.gold)+' 金币');return}
 addFx('burst',v,.42,{k:3});deselect();Sound.play('build');until=0
}
let targetMap=0;
function act(id){
 const oldMode=mode,oldPhase=game.phase,oldTower=game.towers[select]?.level>0;
 performAction(id);
 // A key and two pointer events can arrive between consecutive paints.
 // Retire the prior panel's hit targets as soon as its controls change.
 if(oldMode!==mode||oldPhase!==game.phase||oldTower!==(game.towers[select]?.level>0)){
  buttons=[];hover=''
 }
 syncCursor()
}
function syncCursor(){
 const cursor=hover&&hover!=='ground'?'pointer':spell&&mode==='play'&&!feed?'crosshair':'default';
 if(canvas.style.cursor!==cursor)canvas.style.cursor=cursor
}
function performAction(id){
 if(!good||!loaded){if(artError)loadAtlas();if(!landKey)layout();return}
 Sound.start();down=id;pressUntil=now+.15;
 if(feed){if(id==='enter'&&host.enterDetail)host.enterDetail();return}
 if(id==='sound'){quiet=!quiet;Sound.mute(quiet);Sound.play('select');return}
 if(mode!=='play'){
  if(id==='resume'){mode='play';Sound.pause(false);Sound.play('pause')}
  if(id==='again'||id==='other'){
   targetMap=id==='again'?game.map:1-game.map;
   if(mode==='pause')mode='confirm';else reset(targetMap)
  }
  if(id==='back')mode='pause';
  if(id==='yes')reset(targetMap);
  return
 }
 if(id==='pause'){pendingBuild=heldAction=null;mode='pause';Sound.pause(true);Sound.play('pause');return}
 if(id==='speed'){speed=speed===1?2:1;Sound.play('select');return}
 if(id==='wave'){
  deselect();until=0;
  const alert=game.spec[1].includes('4');
  if(game.start()&&alert)say('巨钳王来袭  ·  半血后加速',2.4);
  return
 }
 if(id==='star'){
  if(spell){deselect();until=0;Sound.play('select');return}
  if(game.phase!=='active'||game.cd){reject(game.cd?'陨星正在冷却':'开战后可施放陨星');return}
  deselect();spell=true;until=0;Sound.play('select');return
 }
 if(id==='sell'||id==='upgrade'){
  let q=game.towers[select];if(!q)return;
  if(id==='sell'){game.sell(select);deselect();Sound.play('sell')}
  else if(game.upgrade(select)){Sound.play('upgrade');addFx('burst',q,.53,{k:3});until=0}
  else reject(q.level===3?'已升至满级':'金币不足');
  return
 }
 if(/^b[0-3]$/.test(id)){
   const k=+id[1];
   if(game.gold<plans[k].cost){card=-1;spell=false;reject('还差 '+(plans[k].cost-game.gold)+' 金币');return}
   spell=false;card=card===k?-1:k;until=0;
   if(select>=0&&game.towers[select].level)select=-1;
   if(card>=0&&select>=0)build();else Sound.play('select');return
 }
 if(/^t[0-7]$/.test(id)){
  let i=+id.slice(1);select=select===i?-1:i;
  if(select>=0&&game.towers[select].level)card=-1;
  until=0;if(select>=0&&card>=0)build();else Sound.play('select');return
 }
 if(id==='ground'&&spell){
  const p=toWorld(pointer.x,pointer.y);
  if(game.meteor(p)){deselect();until=0}else reject('请点选有敌人的位置');return
 }
 deselect();until=0;
}
function hit(p){
 for(let i=buttons.length-1;i>=0;i--){const b=buttons[i];if(Math.abs(p.x-b.x)<=b.w*.5&&Math.abs(p.y-b.y)<=b.h*.5)return b.id}
 if(feed||mode!=='play')return '';
 if(!spell){
  let idx=-1,best=Math.max(53,20/scale)**2;
  game.towers.forEach((v,i)=>{
    let a=xy(v);
    const dy=(p.y-by)/scale-a.y;
    // The weapon, base and socket are one target, including the tip of a tier 3 tower.
    let d=((p.x-bx)/scale-a.x)**2+(v.level?dy-Math.max(-62,Math.min(-8,dy)):dy)**2;
    if(d<best){idx=i;best=d}
  });
  if(idx>=0)return 't'+idx
 }
 return 'ground'
}
function locationOf(e){
 const r=canvas.getBoundingClientRect();
 return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}
}
// A purchase is possible in either selection order. Commit on release.
function purchase(id){
 if(!id||feed||mode!=='play'||spell||!(/^[bt]\d$/.test(id)))return null;
 const index=id[0]==='t'?Number(id.slice(1)):select;
 const type=id[0]==='b'?Number(id[1]):card;
 if(!game.towers[index]||game.towers[index].level||!plans[type]||plans[type].cost>game.gold)return null;
 return {index,type}
}
function previewPlan(){
 if(pendingBuild)return pendingBuild.inside?pendingBuild:null;
 return purchase(hover)
}
canvas.addEventListener('pointerdown',e=>{
 if(hidden||e.button>0||e.isPrimary===false||pendingBuild||heldAction)return;
 if(!buttons.length&&good&&loaded)return;
 pointer=locationOf(e);
 const id=hit(pointer),plan=purchase(id);
 if(id==='sell'||id==='upgrade'||id==='yes'||(id==='ground'&&spell)){
  heldAction={id,pointerId:e.pointerId,inside:true,index:select,targetMap};
  hover=id;until=0;
  return
 }
 if(plan){
  pendingBuild={...plan,id,pointerId:e.pointerId,inside:true};
  hover=id;until=0;
  return
 }
 const arm=id==='star'&&!spell;
 act(id);
 // A tap arms the second touch. A single continuous drag can also cast.
 if(arm&&spell)heldAction={id:'ground',pointerId:e.pointerId,inside:false,fromStar:true,dragged:false}
});
function ownsGesture(e){
 const held=pendingBuild||heldAction;
 return e.isPrimary!==false&&(!held||held.pointerId===e.pointerId)
}
canvas.addEventListener('pointermove',e=>{
 if(hidden||!ownsGesture(e))return;
 const held=pendingBuild||heldAction;
 pointer=locationOf(e);hover=hit(pointer);
 if(held&&held.fromStar&&hover!=='star')held.dragged=true;
 if(held)held.inside=hover===held.id;
 syncCursor()
});
canvas.addEventListener('pointerup',e=>{
 if(!ownsGesture(e))return;
 const held=pendingBuild||heldAction;
 pendingBuild=heldAction=null;
 if(e.pointerType!=='mouse')hover='';
 if(!held||hidden||feed)return;
 pointer=locationOf(e);
 if(held.id==='yes'){
  if(mode==='confirm'&&targetMap===held.targetMap&&hit(pointer)==='yes')act('yes');
  return
 }
 if(mode!=='play')return;
 const id=hit(pointer),plan=purchase(id);
 if(held.id==='ground'){
  if(!spell)return;
  if(held.fromStar&&!held.dragged&&id==='star')return;
  if(id==='ground')act(id);
  else{deselect();syncCursor();say('已取消瞄准',.8)}
  return
 }
 if(held.id==='sell'||held.id==='upgrade'){
  if(id===held.id&&held.index===select)act(id);
  else say(held.id==='sell'?'已取消售出':'已取消升级',.8);
  return
 }
 if(id===held.id&&plan&&plan.index===held.index&&plan.type===held.type)act(id);
 else say('已取消建造',.85)
});
function cancelGesture(e){
 if(ownsGesture(e))releasePointer()
}
canvas.addEventListener('pointercancel',cancelGesture);
canvas.addEventListener('pointerleave',cancelGesture);
// Explicit cancellation also disarms a two-tap cast. A touch interruption
// on the battlefield alone still lets the player pick another target.
function cancelInput(){
 releasePointer();
 spell=false;
}
window.addEventListener('blur',cancelInput);
window.addEventListener('keydown',e=>{
 if(e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||feed||hidden)return;
 let k=e.key;
 if(pendingBuild||heldAction){
  if(k==='Escape')cancelInput();
  return
 }
 if(k==='m'||k==='M')act('sound');
 if(mode==='confirm'&&k==='Escape')act('back');
 else if(mode==='pause'&&(k===' '||k==='Escape'))act('resume');
 else if(mode==='play'){
  if(k===' ')act(game.phase==='active'?'pause':'wave');
  if(k==='Escape')act(select>=0||card>=0||spell?'close':'pause');
  if(/^[1-4]$/.test(k))act('b'+(Number(k)-1))
 }
});
