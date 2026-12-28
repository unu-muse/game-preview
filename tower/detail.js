// All controls, focus rings, panels and hit areas use the same canvas transform.
function say(s,t=1.65){notice=s;until=now+t}
function deselect(){card=select=-1;spell=false}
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
 zone(id,x,y,r*2+5,r*2+5);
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
 let side=Math.min(screenWidth*.5-26,vertical?360:723);
 anchor(topY);
 let sx=vertical?-side+108:-side+121;
 bevel(sx,0,vertical?223:249,59,20);
 icon(23,sx-83,0,45);label(game.hp,sx-40,1,28,'#fff6ed');
 line([[sx-10,-15],[sx-10,15]],'#42627b',2);
 icon(22,sx+19,0,41);label(game.gold,sx+69,1,27,gold);
 let r=vertical?29:30,rx=side-r;
 dial('pause',rx,0,r);dial('speed',rx-71,0,r);
 if(!vertical)dial('sound',rx-142,0,r);
 const x=vertical?31:0,w=vertical?200:266;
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
 y-=on?7:hi?3:0;
 zone('b'+i,x,y,w+4,h);
 let pale=['#318c79','#bd5936','#2086ae','#7048a7'][i],darkest=['#1a544e','#773335','#154e78','#44326a'][i];
 bevel(x,y,w,h,15,on?pale:darkest,hi?'#ffea8b':ok?'#d2ac6b':'#7e8c8f',pale);
 // colonnade glints on the upper rim
 line([[x-w*.34,y-h*.5+5],[x+w*.34,y-h*.5+5]],hi?cream:'#ffe6ae',2);
 let tx=x+(vertical?0:31),iy=y+(vertical?12:26);
 if(vertical){
  art(i,x-26,y+10,.70);label(v.name,x+33,y-20,23,cream,3);
  rect(x,y+32,98,29,12,'#112841');
  icon(22,x-25,y+32,25);label(v.cost,x+14,y+33,22,ok?gold:'#f8a78a')
 }else{
  art(i,x-32,iy,.83);label(v.name,tx,y-14,22,cream,3);
  rect(tx,y+17,68,26,12,'#102339');
  icon(22,tx-19,y+17,22);label(v.cost,tx+11,y+18,19,ok?gold:'#ffaf91')
 }
 if(hi&&!on)sparkle(x+w*.39,y-h*.34,6)
 if(on)poly([[x-9,y-h/2-7],[x,y-h/2-17],[x+9,y-h/2-7]],gold,dark,2)
}
function dock(){
 const v=vertical,run=game.phase==='active',t=game.towers[select],chosen=t&&t.level;
 anchor(dockY);
 if(chosen){
   const p=plans[t.type],max=t.level===3,price=max?0:stats(t.type,t.level+1).cost;
   bevel(0,0,570,103,18);
   art(t.type,-237,32,.77);label(p.name+'  Lv.'+t.level,-150,-14,22,cream);
   label(max?p.perk:t.level===2?p.perk:'伤害 '+t.dmg+' → '+stats(t.type,2).dmg,-147,17,17,mint,0,dark,154);
   action('sell',-6,0,125,63,'售出 +'+Math.floor(t.spent*.75),18,-1,3);
   action('upgrade',141,0,146,63,max?'已满级':'升级 '+price,22,-1,max||game.gold<price?2:0);
   zone('close',250,0,59,80);label('×',250,1,38,cream);
 }else{
  for(let i=0;i<4;i++)weapon(i,(i-1.5)*147,0,137,v?111:90);
 }
 let ay=v?104:0,lx=v?-153:-374,rx=v?123:398;
 let spellText=spell?'取消':game.cd>0?Math.ceil(game.cd)+' 秒':'陨星';
 action('star',lx,ay,v?202:133,76,spellText,v?24:21,26,game.cd||!run?2:spell?3:1);
 if(!run){
   action('wave',rx,ay,v?269:191,79,'开始第 '+game.wave+' 波',v?26:23,24);
   sparkle(rx+(v?110:74),ay-28,5+Math.sin(3*anim)*2)
 }else{
   let left=game.spec[1].length-game.spawn+game.foes.length;
   bevel(rx,ay,v?269:190,76,17);
   let frac=1-left/game.spec[1].length;
   label('剩余 '+left+' 只',rx,ay-9,22,cream);
   rect(rx,ay+16,145,9,4,dark);if(frac>0)rect(rx-70+70*frac,ay+16,140*frac,6,3,mint)
 }
 let msg='';
 if(now<until)msg=notice;
 else if(spell)msg='点选敌群，召唤陨星';
 else if(!chosen&&card>=0)msg=plans[card].name+' · '+plans[card].desc+'    选择空塔位';
 else if(!chosen&&t)msg='已选塔位  ·  选择下方武器';
 else if(!run)msg=game.clear?'下一波  ·  '+game.spec[0]+'   ×'+game.spec[1].length:'点 ＋ 建塔，守住灯塔';
 if(msg){
  let y=v?-90:-80,w=Math.max(234,Math.min(501,msg.length*21+32));
  rect(0,y,w,39,19,'rgba(13,38,58,.91)','#eac584',1.8);
  label(msg,0,y+1,19,cream,0,dark,w-18)
 }
 c.restore()
}
function curtain(){
 const paused=mode==='pause',win=mode==='win',confirming=mode==='confirm';
 const mid=(topY+dockY+(vertical?87:0))/2;
 c.fillStyle='rgba(3,22,42,.63)';c.fillRect(0,0,W,H);
 buttons=[];anchor(mid);
 bevel(0,0,534,472,35,'#15344f','#edb958','#3b6982');
 for(let x of [-235,235])for(let y of [-203,203])screw(x,y);
 if(paused){
   label(game.land.title+'  ·  暂停',0,-176,34,cream,4);
   dial('sound',195,-174,29);
   label('第 '+game.wave+' 波   '+game.spec[0]+' ×'+game.spec[1].length,0,-115,23,gold);
   label('连弩点杀  ·  火炮溅射  ·  霜晶减速  ·  雷塔穿甲',0,-62,20,cream,0,dark,474);
   label('甲龟抗物理，鼓泡豚会治疗，巨钳王半血加速',0,-21,20,cream,0,dark,463);
   label('陨星冷却 24 秒  ·  无损守波多得 10 金币',0,20,20,mint);
   action('resume',0,95,373,68,'继续守岛',25);
   action('again',-111,173,203,57,'重新开始',21,-1,2);
   action('other',111,173,203,57,'换到'+islands[1-game.map].title,21,-1,1);
 }else if(confirming){
   icon(28,0,-146,99);label('放弃当前进度？',0,-51,34);
   label('本局的金币和塔会重置',0,5,23,mint);
   action('yes',0,87,339,69,'确定',24,-1,3);action('back',0,167,339,61,'返回',22,-1,2)
 }else{
   icon(win?29:28,0,-174,80);label(win?'灯塔长明':'防线失守',0,-97,40,win?gold:cream,4);
   label(game.land.title+' · 守住 '+game.clear+' 波',0,-38,25,cream);
   if(win){
    for(let i=-1;i<=1;i++)if(i===-1||i===0&&game.hp>=6||i===1&&game.hp===12)icon(27,i*63,19,57);
    else dot(i*63,19,21,dark,blue)
   }else label('弯道内侧建塔，霜晶配火炮',0,16,22,mint);
   label('击退 '+game.kills+' 只     灯塔耐久 '+game.hp+' / 12',0,67,20,cream);
   action(win?'other':'again',0,132,376,66,win?'前往'+islands[1-game.map].title:'再守一次',24,24);
   zone(win?'again':'other',0,198,360,51);label(win?'重新挑战':'换到'+islands[1-game.map].title,0,197,20,mint)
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
 if(!good||!loaded){if(!landKey)layout();return}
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
 if(id==='pause'){mode='pause';Sound.pause(true);Sound.play('pause');return}
 if(id==='speed'){speed=speed===1?2:1;Sound.play('select');return}
 if(id==='wave'){deselect();until=0;game.start();return}
 if(id==='star'){
  if(game.phase!=='active'||game.cd){reject(game.cd?'陨星正在冷却':'开战后可施放陨星');return}
  let was=spell;deselect();spell=!was;until=0;Sound.play('select');return
 }
 if(id==='sell'||id==='upgrade'){
  let q=game.towers[select];if(!q)return;
  if(id==='sell'){game.sell(select);deselect();Sound.play('sell')}
  else if(game.upgrade(select)){Sound.play('upgrade');addFx('burst',q,.53,{k:3});until=0}
  else reject(q.level===3?'已升至满级':'金币不足');
  return
 }
 if(id[0]==='b'){
   const k=+id[1];
   if(game.gold<plans[k].cost){reject('还差 '+(plans[k].cost-game.gold)+' 金币');return}
   spell=false;card=card===k?-1:k;until=0;
   if(select>=0&&game.towers[select].level)select=-1;
   if(card>=0&&select>=0)build();else Sound.play('select');return
 }
 if(id[0]==='t'){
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
    let a=xy(v);let d=((p.x-bx)/scale-a.x)**2+((p.y-by)/scale-a.y+(v.level?24:0))**2;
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
canvas.addEventListener('pointerdown',e=>{
 if(e.button>0||e.isPrimary===false)return;
 pointer=locationOf(e);act(hit(pointer))
});
canvas.addEventListener('pointermove',e=>{
 pointer=locationOf(e);hover=hit(pointer);
 canvas.style.cursor=hover&&hover!=='ground'?'pointer':spell?'crosshair':'default'
});
canvas.addEventListener('pointerleave',()=>{hover='';pointer=null});
window.addEventListener('keydown',e=>{
 if(e.repeat||feed)return;
 let k=e.key;
 if(k==='m'||k==='M')act('sound');
 if(mode==='pause'&&(k===' '||k==='Escape'))act('resume');
 else if(mode==='play'){
  if(k===' ')act(game.phase==='active'?'pause':'wave');
  if(k==='Escape')act(select>=0||card>=0||spell?'close':'pause');
  if(/^[1-4]$/.test(k))act('b'+(Number(k)-1))
 }
});
