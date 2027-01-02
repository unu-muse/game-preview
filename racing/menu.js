'use strict';
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function line(points,col,size=2,closed=false){
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 if(closed)c.closePath();c.strokeStyle=col;c.lineWidth=size;c.stroke()
}
function poly(points,f,o,w=2){
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();
 c.fillStyle=f;c.fill();if(o){c.strokeStyle=o;c.lineWidth=w;c.stroke()}
}
function dot(x,y,r,f,o,w=2){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=f;c.fill();if(o){c.lineWidth=w;c.strokeStyle=o;c.stroke()}
}
function label(t,x,y,z,f=milk,w=500,stroke=0,col=nav){
 c.textAlign='center';c.textBaseline='middle';c.font='900 '+z+'px sans-serif';
 if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.strokeText(String(t),x,y,w)}
 c.fillStyle=f;c.fillText(String(t),x,y,w)
}
function hit(id,x,y,w,h){buttons.push({id,x,y,w,h})}
function cut(x,y,w,h,f,o,b=2,r=8){
 const a=x-w*.5,l=x+w*.5,t=y-h*.5,e=y+h*.5;
 poly([[a+r,t],[l,t],[l,e-r],[l-r,e],[a,e],[a,t+r]],f,o,b)
}
function flag(x,y,s,f){
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i+j)%2===0)rect(x+(i-2.5-j*.14)*s,y+(j-1.5)*s,s+.15,s+.15,f)
}
function arrow(x,y,v,col){
 line([[x-v*.37,y-Math.abs(v)],[x+v*.47,y],[x-v*.37,y+Math.abs(v)]],col,Math.abs(v)*.47)
}
function icon(type,x,y,s,col){
 c.save();c.translate(x,y);c.scale(s,s);
 if(type==='mute'){
  poly([[-13,-5],[-8,-5],[-1,-11],[-1,11],[-8,5],[-13,5]],col);
  if(silent){line([[5,-5],[14,5]],col,2.8);line([[5,5],[14,-5]],col,2.8)}
  else for(let j of [0,5])line([[4+j,-5-j*.55],[7+j,0],[4+j,5+j*.55]],col,2.6)
 }else if(type==='garage'){
  c.rotate(.72);line([[0,-6],[0,11]],col,5);dot(0,10,4,col);dot(0,10,1.6,blue);
  line([[-6,-12],[-6,-7],[0,-3],[6,-7],[6,-12]],col,3.4)
 }else if(type==='pause'){rect(-8,-10,5,20,col);rect(3,-10,5,20,col)}
 else if(type==='help')label('?',0,1,26,col);
 c.restore()
}
function button(id,text,x,y,w,h,style=0,z=20){
 const heldNow=held(id),a=heldNow?3:0,fill=[blue,accent,verm,milk][style],tc=style===1||style===3?nav:white;
 hit(id,x,y,w,h);
 cut(x,y+4,w,h,nav,nav,2,10);cut(x,y+a,w,h,fill,style?nav:'#53718c',2,10);
 if(id==='go'||id==='enter'||id==='again'||id==='resume'){
  flag(x-w*.353,y+a,6,tc);arrow(x+w*.37,y+a,8,tc);
  label(text,x+2,y+1+a,z,tc,w*.56)
 }else if(id==='garage'){icon(id,x-w*.29,y+a,.82,tc);label(text,x+w*.12,y+a,z,tc,w*.62)}
 else label(text,x,y+a,z,tc,w-14)
}
function toggle(id,x,y,r){
 const off=held(id)?3:0;
 hit(id,x,y,Math.max(44,r*2.15),Math.max(44,r*2.15));
 dot(x,y+off,r,nav,milk,r*.073);icon(id,x,y+off,r*.92/20,milk);
}
function mapLine(track,x,y,s,size,col,off=0){
 if(track.tour)s*=1500/track.radius;
 const convert=p=>[x+(p.x-2048)*s/3000,y+(p.y-2048)*s/3000+off];
 const v=[];for(let i=0;i<track.pts.length;i+=11)v.push(convert(track.pts[i]));
 line(v,col,size,true);
 if(!off)for(const pts of track.iceLines){
  const path=pts.map(convert);
  line(path,'#207ccd',size*1.68);
  line(path,'#bafaff',size*.82)
 }
 return convert
}
function wallpaper(){
 
 // Vary the crop, keeping the sun above the roof and the wheels on the road.
 const horizon=portrait?T+(B-T)*.40:H*.594,scale=Math.max(W/2560,horizon/945);
 const dx=clamp((portrait?.57:.665)*W-1670*scale,W-2560*scale,0),dy=horizon-946*scale;
 rect(0,0,W,H,'#192942');c.drawImage(images.bay,dx,dy,2560*scale,1600*scale);
 if(portrait){
  const end=dy+1600*scale;
  for(let j=0;j<32;j++){
   const k=j/32,q=end+(H-end)*k;
   poly([[0,q],[W,q-22*u],[W,q+5],[0,q+23*u]],j%6?'#192942':'#1d304c')
  }
 }
}
function hero(x,y,w){
 let a=reduced?0:Math.sin(clock*2.5)*.002;
 c.save();c.translate(x,y);c.rotate(-.042+a);
 c.drawImage(images.hero,-w/2,-.25833*w,w,.51666*w);c.restore()
}
function home(){
 wallpaper();
 const t=roads[pick],v=portrait&&(sh>365||sw<340);
 const zoom=v?Math.min(sw/390,sh/656):Math.min(sw/1030,sh/602);
 const z=Math.max(.525,v?zoom:Math.min(sw/941,sh/555));
 const y=v?B-154*z:Math.min(B-137*z,Y+105*zoom);
 const x=v?X:L+Math.max(sw*.24,203*z);
 const w=v?Math.min(sw*.92,430*u):Math.min(sw*.455,sh*.84);
 const titleY=v?Math.max(T+sh*(feed?.125:.18),T+(feed?8:52)+w*.164):y-224*z;
 const carW=v?Math.min(W*.994,sh*(feed?.616:.562)):Math.min(W*.579,sh*1.18);
 const carY=v?(feed?Y:T+sh*.446):Y+sh*.15;
 // Airborne flecks and angled speed lines stay behind the car silhouette.
 if(!reduced){
  const k=Math.max(1,carW/720);
  for(let i=0;i<16;i++){
   const f=(i*.257+clock*.41)%1,x0=W*(.27+f*.83),y0=carY+carW*(.015+.215*Math.sin(34*i));
   c.globalAlpha=.54*Math.sin(f*Math.PI);
   poly([[x0,y0],[x0+(26+5*i)*k,y0-4*k],[x0+6*k,y0+2*k]],i%2?white:accent)
  }
  c.globalAlpha=1
 }
 hero(v?W*.505:W*.704,carY,carW);
 const titleW=feed&&v?w*1.04:w;
 c.drawImage(images.title,x-titleW*.5,titleY-titleW*.163,titleW,titleW*.3251);
 if(!feed){
  const rad=Math.max(19,Math.min(28,22*zoom));
  toggle('help',R-rad*3.98,T+rad*1.55,rad);toggle('mute',R-rad*1.38,T+rad*1.55,rad)
 }
 c.save();c.translate(x,y);c.scale(z,z);
 const first=buttons.length;
 if(feed){
  const q=v?52:35;
  button('enter',scene==='pause'?'继续比赛':'进入赛场',0,q,296,66,1,26);
 }else{
  const tile=v?352:384;
  cut(2,6,tile+4,251,nav,nav,3,17);
  cut(0,0,tile,250,nav,milk,2,16);
  const mw=(tile-20)/3;
  for(let i=0;i<3;i++){
   const a=i<2&&!!i===trial,mx=(i-1)*(mw+3);
   hit(i===2?'tour':i?'trial':'race',mx,-96,mw,52);
   cut(mx,-96,mw,49,a?verm:i===2?milk:blue,null,0,8);
   label(i===2?'远征杯':i?'计时挑战':'双圈竞速',mx,-96,19,i===2?nav:a?white:'#dce9f2',mw-10)
  }
  const ax=tile*.5-31;
  for(let i of [-1,1]){
   const key=i===1?'next':'prev';
   hit(key,ax*i,-4,55,76);arrow(ax*i,-5,i*10,held(key)?aqua:milk)
  }
  mapLine(t,-84,-12,61,7,'#060e20',3);
  const pos=mapLine(t,-84,-12,61,4,t.iceLines.length?'#a7bac9':aqua);
  dot(...pos(t.pts[0]),5,verm,white,1.6);
  label('0'+(pick+1)+'   '+t.en,37,-43,13,aqua,152);
  label(t.name,37,-17,26,milk,146);
  const sub=trial?'目标 '+t.limit+' 秒  '+(profile.best[pick]?'· '+timeText(profile.best[pick]):'· 单圈'):profile.wins[pick]?'冠军已得  ·  4 车同场':'4 车同场   /   '+(2*t.len/9000).toFixed(2)+' km';
  label(sub,37,10,14,'#cedce5',167);
  for(let i=0;i<4;i++)rect((i-2)*24+2,34,20,4,i===pick?accent:'#475675');
  const bw=tile-136;
  button('go',trial?'挑战计时':'开始竞速',-54,81,bw,56,1,24);
  button('garage','改装',bw*.5+4,81,99,56,0,19)
 }
 c.restore();transformHits(first,x,y,z)
}
function transformHits(j,x,y,z){
 for(let b of buttons.slice(j)){b.x=x+b.x*z;b.y=y+b.y*z;b.w=Math.max(44,b.w*z);b.h=Math.max(44,b.h*z);
  b.x=clamp(b.x,L+b.w*.5,R-b.w*.5);b.y=clamp(b.y,T+b.h*.5,B-b.h*.5)}
}
const desc=[['自动油门 · 时速过 '+steerSpeed*.4+' 计转向',null],['入弯甩尾','见「可漂移」同时按方向和漂移'],['出弯加速','过白线松漂移，每弯一次，冰上只转向'],['挑战影子','计时赛后看回放，再战追青色最佳影子']];
// Short landscape screens and narrow detail insets need full-sized targets.
// Keep buttons in CSS pixels instead of compressing the tall cards.
function nextTarget(g){
 if(!g.engaged)return unrated(g);
 if(g.won){
  const fast=Math.min(g.lastLap,g.elapsed-g.lastLap);
  return '挑战单圈快于 '+timeText(fast)
 }
 const delta=g.elapsed-Math.min(...g.rivals.map(r=>r.finish??Infinity));
 return (delta<1?'只差 ':'距冠军 ')+delta.toFixed(2)+' 秒'
}
function pauseHint(g){
 if(g.gates)return '车心过双柱  ·  已穿 '+g.hitsOnGate+' 门  ·  6 门达标';
 return g.engaged?'左右转向 · 入弯按漂移，出弯松开':steerRule(trial)
}
function shortPanel(title,garage,pause,result){
 const w=Math.min(sw-12,490),h=Math.min(sh-12,garage?276:result?302:264),left=X-w/2,top=Y-h/2;
 const bottom=top+h,row=bottom-29,col=(w-24)/2;
 cut(X,Y,w,h,nav,milk,2,13);
 const color=garage||pause?blue:verm;
 if(garage){
  cut(X,top+22,w-14,32,color);
  label(title,X-w*.31,top+22,16,white,w*.31);
  label(saveState,X,top+22,12,aqua,w*.26);
  label(loadingSave?'— 赛币':profile.cash+' 赛币',X+w*.31,top+22,16,accent,w*.31);
  const step=(w-12)/3;
  for(let i=0;i<3;i++){
   const n=profile.up[i],price=cost[n],x=X+(i-1)*step;
   label(gear[i]+' Lv.'+n,x,top+57,15,milk,step-6);
   label(['+'+Math.round(n*5.6)+' km/h','+'+(6.5*n)+'%','+'+(n*.15).toFixed(2)+' 秒'][i],x,top+80,13,aqua,step-6);
   button('up'+i,loadingSave?'读取中':n===3?'已满级':'升级 '+price,x,top+115,step-6,44,!loadingSave&&n<3&&profile.cash>=price?1:0,14)
  }
  label(loadingSave?'正在读取改装进度，可先返回发车':'完赛赚币 · 加速额外奖励最高 48 币',X,(top+137+row-22)/2,12,milk,w-20);
  button('back','返回',X,row,w-22,44,3,17);return
 }
 cut(X,top+22,w-14,32,color);
 if(result||pause){
  label(title,X-w*.24,top+22,18,white,w*.42);
  label(timeText(race.elapsed),X+w*.21,top+22,22,accent,w*.45);
  const space=h-147;
  if(result){
   label('首圈 '+timeText(race.lastLap)+'    末圈 '+timeText(race.elapsed-race.lastLap),X,top+38+.21*space,14,milk,w-16);
   label(nextTarget(race),X,top+38+.51*space,14,aqua,w-16);
   label(race.track.name+'   +'+race.prize+' 赛币',X,top+38+.82*space,16,accent,w-16)
  }else{
   label(race.track.name,X,top+38+space*.32,18,aqua,w-16);
   label(pauseHint(race),X,top+38+space*.72,14,milk,w-16)
  }
  button('menu','选赛道',X-(col+8)/2,row-50,col,44,0,16);
  button(result?'garage':'again',result?'改装':'重开',X+(col+8)/2,row-50,col,44,0,16);
  if(result)button('again','再跑一次',X,row,w-16,44,1,18);
  else{
   button('resume','继续比赛',X-(col+8)/2,row,col,44,1,16);
   button('mute',silent?'声音已关':'声音已开',X+(col+8)/2,row,col,44,0,15)
  }
  return
 }
 label(title,X,top+22,18,white);
 const step=(h-94)/5;
 for(let i=0;i<4;i++){
  const cy=top+40+step*(i+.5);
  label('0'+(i+1),left+22,cy,14,accent);
  label(i?desc[i][1]:steerRule(trial),X+13,cy,14,milk,w-47)
 }
 label('A / D 转向   空格漂移   Esc 暂停',X,top+40+4.5*step,13,aqua,w-16);
 button('back','知道了',X,row,w-22,44,1,17)
}
function panel(){
 const garage=scene==='garage',result=scene==='result',pause=scene==='pause';
 if(garage||scene==='help'){wallpaper();hero(X,Y,Math.min(sw,sh*1.5))}
 rect(0,0,W,H,'rgba(5,13,34,.63)');
 if(result&&trial)return trialResults();
 const h=garage?480:result?425:pause?382:454;
 const z=Math.min((sw-16)/370,(sh-18)/h,1.58);
 const title=garage?'车库改装':pause?'比赛暂停':result?(!race.engaged?'未计成绩':race.won?'冠军！':'第 '+race.rank()+' 名'):'驾驶手册';
 if(z<.76)return shortPanel(title,garage,pause,result);
 const j=buttons.length;
 const panelY=Y-(reduced?0:9*z*Math.exp(-Math.max(0,clock-pop)*18));
 c.save();c.translate(X,panelY);c.scale(z,z);
 cut(0,4,366,h,nav,nav,3,21);cut(0,0,366,h,nav,milk,2,21);
 cut(0,-h/2+39,348,59,garage||pause?blue:verm,null,0,14);
 flag(-129,-h/2+39,7,milk);flag(129,-h/2+39,7,milk);

 label(title,0,-h/2+40,27,white,203);
 if(garage){
  label('07   /   '+saveState,-83,-141,15,aqua,146);
  label(loadingSave?'— 赛币':profile.cash+' 赛币',97,-142,23,accent,128);
  for(let i=0;i<3;i++){
   const y=-78+87*i,n=profile.up[i],price=cost[n];
   cut(0,y,330,76,blue);
   label(gear[i],-120,y-13,21,milk);
   for(let j=0;j<3;j++)rect(-80+j*26,y-17,20,9,j<n?aqua:'#476381');
   label(['极速 +'+Math.round(n*5.6)+' km/h','抓地力 +'+(6.5*n)+'%','满蓄加速 +'+(n*.15).toFixed(2)+' 秒'][i],-71,y+14,15,'#d2e4e8',153);
   button('up'+i,loadingSave?'读取中':n===3?'已满级':'升级 '+price,96,y,108,48,!loadingSave&&n<3&&profile.cash>=price?1:0,17)
  }
  label(loadingSave?'正在读取改装进度，可先返回发车':'完赛赚币  ·  加速额外奖励最高 48 币',0,148,14,milk,323);
  button('back','返回',0,199,310,51,3)
 }else if(result){
  label(roads[pick].name+'   /   双圈竞速',0,-111,17,aqua);
  label(timeText(race.elapsed),0,-66,45,white);

  label(nextTarget(race),0,-22,16,accent,328);
  cut(0,23,324,48,blue);label(!race.engaged?'主动转向，完赛赚赛币':'完赛奖励   +'+race.prize+' 赛币',0,23,21,white);
  const lap1=race.lastLap,lap2=race.elapsed-lap1;
  label('首圈 '+timeText(lap1)+'     末圈 '+timeText(lap2),0,72,17,milk);
  button('menu','选赛道',-83,106,150,47);button('garage','改装',83,106,150,47);
  button('again','再跑一次',0,181,316,52,1,22)
 }else if(pause){
  label(race.track.name+'   /   '+timeText(race.elapsed),0,-71,19,aqua);
  label(pauseHint(race),0,-30,16);
  button('resume','继续比赛',0,14,309,55,1,22);
  button('menu','选赛道',-82,85,143,49);button('again','重开',82,85,143,49);
  button('mute',silent?'声音已关':'声音已开',0,157,146,43,0,15)
 }else{
  for(let i=0;i<desc.length;i++){
   const y=-120+i*62;label('0'+(i+1),-134,y,25,accent);
   label(desc[i][0],12,y-12,19,aqua);
   const guide=i?desc[i][1]:'累计 '+requiredSteer+' 秒，'+finalStage(trial)+'转向后松手或换向';
   label(guide,12,y+14,15,white,276)
  }
  label('键盘   A / D 转向    空格漂移    Esc 暂停',0,119,14,milk,330);
  button('back','知道了',0,176,305,55,1,22)
 }
 c.restore();transformHits(j,X,panelY,z)
}
function toast(){
 const z=Math.min(sw/360,sh/490,1.5);
 cut(X,Y,314*z,59*z,accent,nav,3*z,10*z);label(notice,X,Y,17*z,nav,300*z)
}
