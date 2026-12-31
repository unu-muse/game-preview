'use strict';
// Time deltas use the same centiseconds as the timer. The three sectors add up to the displayed lap.
const centis=n=>Math.round(n*100);
const sectorTime=(times,i)=>centis(times[i])-(i?centis(times[i-1]):0);
const deltaText=n=>n===0?'持平':(n<0?'快 ':'慢 ')+(Math.abs(n)/100).toFixed(2)+' 秒';
const deltaColor=n=>n<0?aqua:n>0?'#ff9b78':milk;
const against=g=>g.vsBest?'上次最佳':'目标';
function validSplits(q,best){
 return Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)&&q[0]>0&&q[1]>q[0]&&q[2]>q[1]&&q[2]===best
}
function paceOnGrid(g){
 const times=profile.splits[g.id],pb=profile.best[g.id];
 // Freeze both the sector reference and the car when the grid appears.
 // A late save or a new record must never swap cars in the middle of a lap.
 g.personalBest=pb;g.shadow=profile.replays[g.id];g.gap=0;g.nextGap=.1;
 if(centis(pb)<=g.track.limit*100&&validSplits(times,pb)){
  g.vsBest=true;g.pace=times.slice()
 }
}
function splitMarkers(g){
 const t=g.track;
 t.gates.forEach((at,i)=>{
  if(Math.abs(g.player.s-at)>1260)return;
  const pose=t.point(at);
  c.save();c.translate(pose.x,pose.y);c.rotate(pose.a+Math.PI/2);
  const w=t.half-18;
  rect(-w,-3,2*w,6,nav);
  for(let j=-w;j<w-8;j+=17)rect(j,-2,9,4,aqua);
  for(const e of [-1,1]){
   const x=e*(w+46);
   cut(x+4,6,50,51,'rgba(9,15,27,.46)');
   cut(x,0,50,50,nav,aqua,3,8);
   label('S'+(i+1)+'›'+(i+2),x,1,18,white,43);
   rect(x-17,17,34,3,accent)
  }
  c.restore()
 })
}
function splitHUD(g,z,l,top){
 const n=g.sectors.length;
 for(let i=0;i<3;i++){
  const x=l+(i-1)*40*z;
  const col=i<n?deltaColor(sectorTime(g.sectors,i)-sectorTime(g.pace,i)):i===n?accent:'#526782';
  rect(x-19*z,top+37*z,38*z,4*z,col)
 }
 // Use the target slot for a split. Keep the moving road, clock and
 // live ghost gap visible even when a gate leads directly into a bend.
 if(n&&n<3&&g.elapsed-g.sectors[n-1]<2.4){
  const diff=centis(g.sectors[n-1])-centis(g.pace[n-1]);
  label('S'+n+'  累计比'+against(g),l,top-17*z,Math.max(11,14*z),milk,110*z);
  label(deltaText(diff),l,top,z*17,deltaColor(diff),108*z)
 }else label('目标  '+g.track.limit+' 秒',l,top-7*z,18*z,accent,105*z)
}
// Store the fixed-step pose, lens and actual control input. Seeking never advances the race.
// Only the current time trial keeps this data. Best ghosts use the separate compact recording.
let tape=[],film=null,incidents=[];
function recordSample(g,steer,hand){
 const p=g.player,prev=tape[tape.length-1];
 const sample={t:g.elapsed,s:p.s,d:p.d,yaw:p.yaw,v:p.v,cam:g.view.a,lens:g.view.v,
  steer,hand,wallSide:g.wallSide,charging:g.charging,spent:g.spent,skid:g.skid,turbo:g.turbo,impact:g.impact,iced:g.iced,slip:g.slip,hits:g.hits,boosts:g.boosts};
 if(!prev)incidents=[];
 else if(g.hits!==prev.hits||g.boosts!==prev.boosts){
  sample.hit=g.hits!==prev.hits;
  incidents.push(sample);
 }
 tape.push(sample)
}
function replayState(t){
 // Every step except the interpolated finish is exactly 1/120 second.
 const lo=t>=race.elapsed?tape.length-1:Math.min(tape.length-2,Math.floor(t*120+1e-7));
 const a=tape[lo],b=tape[lo+1]||a,w=clamp((t-a.t)/(b.t-a.t||1),0,1),at=k=>mix(a[k],b[k],w);
 // The dashboard shows the last committed tick. Interpolating speed
 // towards b would announce the next wall hit before it actually occurs.
 return {player:{s:at('s'),d:at('d'),yaw:at('yaw'),v:a.v,skin:0},elapsed:t,track:race.track,
  view:{a:at('cam'),v:at('lens')},trial:true,id:race.id,steer:a.steer,hand:a.hand,step:lo,
  wallSide:a.wallSide,charging:a.charging,spent:a.spent,skid:a.skid,slip:a.slip,turbo:a.turbo,impact:a.impact,iced:a.iced,count:0,rivals:[]}
}
function rebuildEffects(g){
 trails.length=sparks.length=0;
 for(let i=Math.max(4,(g.step-264)&~3);i<=g.step;i+=4){
  const f=tape[i],age=g.elapsed-f.t;
  if(f.skid&&age<=2.2)rubber(f,i,f.t,age)
 }
 for(const f of incidents){
  // Use the same tick boundary as replayState. Repeated additions of
  // 1/60 and 1/120 can put the same instant on opposite sides of zero.
  const age=g.elapsed-f.t;
  if(f.hit&&f.t<=tape[g.step].t&&age<.4)scatter(f,'hit',Math.max(0,age))
 }
}
function watch(i){
 if(!race||!race.done||!race.trial||!tape.length)return;
 const t=i?race.sectors[i-1]:0;
 film={t,playing:film?film.playing:true,speed:film?film.speed:1};
 cam=null;page('review')
}
function seek(t){
 film.t=clamp(t,0,race.elapsed);film.playing=false
}
function scrub(e){
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width;
 seek(race.elapsed*(.5+(x-X)/film.width))
}
function replayAct(id){
 if(id==='close'){film=null;cam=null;trails=[];sparks=[];page('result')}
 else if(id==='play'){
  if(film.t>=race.elapsed){film.t=0;film.playing=true}
  else film.playing=!film.playing
 }else if(id==='speed')film.speed=film.speed===1?.5:1;
 else if(id.startsWith('sct'))watch(Number(id[3]));
}
function showReplay(dt){
 if(film.playing){
  film.t=Math.min(race.elapsed,film.t+dt*film.speed);
  if(film.t>=race.elapsed)film.playing=false
 }
 const g=replayState(film.t);
 const z=Math.min((sw-10)/354,sh/318,1.5),y=B-Math.max(31,37*z);
 const top=T+55*z,bottom=y-98*z;
 g.focusY=Math.min(T+sh*.585,top+(bottom-top)*.54);
 rebuildEffects(g);
 landscape(dt,g);
 const j=buttons.length;
 const k=g.elapsed<race.sectors[0]?0:g.elapsed<race.sectors[1]?1:2;
 c.save();c.translate(X,T+32*z);c.scale(z,z);
 cut(-28,0,284,46,nav);
 label('S'+(k+1)+' 回放',-126,0,17,aqua,76);
 label(timeText(g.elapsed),-39,0,20,white,91);
 label(Math.round(g.player.v*.4)+' km/h',57,0,16,accent,84);
 button('close','返回',145,0,56,46,0,16);
 c.restore();transformHits(j,X,T+32*z,z);
 const first=buttons.length;
 c.save();c.translate(X,y);c.scale(z,z);
 cut(0,-34,350,127,nav,null,0,12);
 const state={recover:'贴墙',hit:'碰撞',ice:'冰面',ready:'可松手',spent:'待下弯',charging:'蓄力中',skid:'未蓄力',boost:'加速',drive:'巡航'}[driftPhase(g)];
 label(g.steer<0?'向左':g.steer>0?'向右':'回正',-132,-79,16,g.steer?accent:milk,61);
 label(g.hand?'按住漂移':'松开漂移',-57,-79,15,g.hand?accent:milk,72);
 label(state,20,-79,16,g.impact?'#ff9b78':aqua,63);
 dot(68,-79,4,verm);label('碰撞',91,-79,13,milk);
 dot(122,-79,4,aqua);label('加速',145,-79,13,milk);
 film.width=322*z;
 const px=t=>-161+322*t/race.elapsed;
 rect(-161,-54,322,6,'#486183');
 rect(-161,-54,px(film.t)+161,6,milk);
 for(let i=0;i<2;i++)rect(px(race.sectors[i])-1.5,-60,3,18,accent);
 for(const e of incidents)dot(px(e.t),-51,4.3,e.hit?verm:aqua,nav,1);
 dot(px(film.t),-51,8,accent,nav,2);
 const gap=Math.max(67,45/z);
 for(let i=0;i<3;i++)button('sct'+i,'S'+(i+1),(i-2)*gap,0,60,46,i===k?1:0,17);
 button('speed',film.speed===1?'1×':'0.5×',gap,0,61,46,0,17);
 button('play',film.playing?'暂停':film.t===race.elapsed?'重看':'继续',2*gap,0,64,46,2,17);
 c.restore();transformHits(first,X,y,z);
 hit('seek',X,y-Math.max(46,51*z),344*z,Math.max(44,45*z))
}
// Place the report next to its actions when the screen is wide enough.
function trialResults(){
 const wide=sw/sh>1.32,w=wide?650:364,h=wide?312:504;
 const z=Math.min((sw-14)/w,(sh-18)/h,1.55);
 if(z<.76)return compactResults();
 const j=buttons.length,yy=Y-(reduced?0:8*z*Math.exp(-Math.max(0,clock-pop)*18));
 c.save();c.translate(X,yy);c.scale(z,z);
 cut(0,4,w,h,nav,nav,3,20);cut(0,0,w,h,nav,milk,2,20);
 const x=wide?-147:0,top=-h/2;
 const legend=!race.engaged?'未计成绩':race.won?'计时达标':'超出目标';
 cut(x,top+37,332,51,race.engaged&&race.won?verm:blue);
 flag(x-119,top+37,6,milk);flag(x+119,top+37,6,milk);
 label(legend,x,top+38,25,white,186);
 label(timeText(race.elapsed),x,top+97,44,white,240);
 label(race.track.name+'   /   目标 '+race.track.limit+' 秒'+(recordSet?'     新纪录':''),x,top+136,16,recordSet?accent:aqua,312);
 const y=top+168;
 label('赛段',x-121,y,15,milk);
 label('本段用时',x-24,y,15,milk);
 label('相比'+against(race),x+102,y,15,milk,113);
 for(let i=0;i<3;i++){
  const row=y+29+i*36;
  const time=sectorTime(race.sectors,i),delta=time-sectorTime(race.pace,i);
  cut(x,row,321,32,i===1?'#192d46':blue);
  rect(x-154,row-10,4,20,deltaColor(delta));
  label('S'+(i+1),x-121,row,18,accent);
  label((time/100).toFixed(2)+' 秒',x-24,row,17,white,101);
  label(deltaText(delta),x+102,row,17,deltaColor(delta),105)
 }
 const ax=wide?177:0,ay=wide?-105:56;
 if(wide)rect(31,-129,2,258,blue);
 label(!race.engaged?unrated(race):'本圈奖励   +'+race.prize+' 赛币',ax,ay,18,accent,wide?249:320);
 if(wide)label(keyboard?'← → 逐帧   S 变速   1–3 跳段':'拖动进度条，半速看走线',ax,ay+30,14,milk,245);
 const v=wide?ay+81:ay+44,bw=wide?254:314,part=(bw-12)*.5;
 button('review',keyboard?'回放本圈   V':'回放本圈',ax,v,bw,46,0,18);
 button('menu','选赛道',ax-(part+12)*.5,v+61,part,48,0,18);
 button('garage','改装',ax+(part+12)*.5,v+61,part,48,0,18);
 button('again','再跑一次',ax,v+125,bw,50,1,22);
 c.restore();transformHits(j,X,yy,z)
}
// Narrow safe areas need real CSS-pixel rows. Scaling the tall card here
// would put consecutive 44px touch targets on top of each other.
function compactResults(){
 const w=Math.min(406,sw-12),h=Math.min(398,sh-12);
 const x=X,y=Y-h*.5,side=w*.25-3,col=w*.5-16,room=h-111;
 const a=w*.198,b=w*.29,size=clamp(room*.084,13,17);
 const title=!race.engaged?'未计成绩':race.won?'计时达标':'超出目标';
 cut(x,y+h*.5,w,h,nav,milk,2,12);
 cut(x,y+room*.115,w-14,Math.min(45,room*.19),race.won&&race.engaged?verm:blue);
 label(title,x-w*.247,y+room*.115,size+3,white,w*.39);
 label(timeText(race.elapsed),x+w*.195,y+room*.115,size+7,white,w*.46);
 const award=race.engaged?'+'+race.prize+' 赛币':unrated(race);
 label('目标 '+race.track.limit+' 秒   /   '+award+(recordSet?'   新纪录':''),x,y+room*.282,size,accent,w-20);
 const upper=y+room*.42;
 label('赛段',x-w*.365,upper,size-1,milk,w*.19);
 label('本段用时',x-a*.39,upper,size-1,milk,w*.30);
 label('比'+against(race),x+b,upper,size-1,milk,w*.34);
 for(let i=0;i<3;i++){
  const row=upper+(.154+i*.166)*room;
  const time=sectorTime(race.sectors,i),delta=time-sectorTime(race.pace,i);
  cut(x,row,w-19,room*.15,blue);
  label('S'+(i+1),x-w*.365,row,size+1,accent);
  label((time/100).toFixed(2)+' 秒',x-a*.39,row,size,white,w*.29);
  label(deltaText(delta),x+b,row,size,deltaColor(delta),w*.31)
 }
 const row=y+h-83;
 button('review','回放本圈',x-side,row,col,44,0,16);
 button('garage','改装',x+side,row,col,44,0,16);
 button('menu','选赛道',x-side,row+51,col,44,0,16);
 button('again','再跑一次',x+side,row+51,col,44,1,17)
}
