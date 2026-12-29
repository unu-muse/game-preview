'use strict';
function worldPoint(p,t=race.track){
 const at=t.point(p.s,p.d);
 return {x:at.x,y:at.y,a:at.a+p.yaw}
}
function scatter(p,kind,age=0){
 // Spray from the corner of the body meeting the kerb, trailing along the rail.
 const at=race.track.point(p.s,p.d),side=Math.sign(p.d)||1;
 const wall=kind==='hit',axis=at.a+p.yaw;
 const reach=wall?Math.sign(p.yaw*side)*23:41,across=wall?side*21:0;
 const x=at.x+Math.cos(axis)*reach-Math.sin(axis)*across;
 const y=at.y+Math.sin(axis)*reach+Math.cos(axis)*across;
 for(let i=0;i<(reduced?3:13);i++){
  const b=wall?at.a+Math.PI+side*(.18+.42*Math.sin(i*17.72)):axis+Math.sin(i*17.72)*1.22;
  const life=.285+i*.009-age,speed=65+i*20,dx=Math.cos(b),dy=Math.sin(b);
  if(life>0)sparks.push({x:x+dx*(6+age*speed),y:y+dy*(6+age*speed),vx:dx*speed,vy:dy*speed,smoke:false,life});
 }
}
function follow(g,h){
 const p=g.player,t=g.track,at=t.point(p.s,p.d*.47),lead=t.point(p.s+58);
 const a=angle(lead.a-at.a)*.48+at.a;
 // Fixed-step camera. A wall tap can take away 42% speed in one step.
 // Limit both zoom and the approach distance used by corner warnings.
 const v=g.view;
 if(!v){g.view={a,v:p.v};return}
 v.a+=clamp(angle(a-v.a)*(1-Math.exp(-h*11)),-h*2.94,h*2.94);
 v.v+=clamp((p.v-v.v)*(1-Math.exp(-h*6)),-h*232,h*360)
}
function effects(){
 follow(race,STEP);
 for(let s of sparks){s.x+=s.vx*STEP;s.y+=s.vy*STEP;s.life-=STEP}
 if(sparks.length)sparks=sparks.filter(s=>s.life>0);
 if(race.strike){scatter(race.player,race.strike);race.strike=null}
 if(race.count||!race.elapsed)return;
 while(trails.length&&trails[0].t<race.elapsed-2.2)trails.shift();
 const p=race.player,i=Math.round(120*race.elapsed);
 if(i%4===0&&race.skid)rubber(p,i,race.elapsed,0)
}
function rubber(p,i,time,age){
  const a=worldPoint(p);
  for(let w of [-17,17]){
   let x=a.x-Math.cos(a.a)*30-Math.sin(a.a)*w,y=a.y-Math.sin(a.a)*30+Math.cos(a.a)*w;
   trails.push({x,y,t:time});
   if(!reduced&&i%8===0&&age<.44){
    const vx=Math.sin(i+w)*16,vy=Math.cos(i-w)*16;
    sparks.push({x:x+vx*age,y:y+vy*age,vx,vy,life:.44-age,smoke:true})
   }
  }
}
// Pick a prefiltered cell by layout, independent of the animated zoom.
// The four cars and the replay all use the same level. See tools/poster.py.
const carLevels=[[36,0],[52,63],[68,154],[104,273],[168,455]];
function fieldScale(){
 return Math.min(sw/486,sh/(portrait?920:717))
}
function headlights(p,t,opacity){
 const a=worldPoint(p,t);
 c.save();c.translate(a.x,a.y);c.rotate(a.a+Math.PI/2);c.globalAlpha=opacity;
 c.drawImage(images.cars,432,0,216,216,-108,-244,216,216);
 c.restore()
}
// A thin stream of hot metal follows a continuous scrape. Use the recorded
// race clock so reversing the film or jumping to a sector gives the same streaks.
function scrape(g){
 const side=g.wallSide;
 if(!side||reduced||g.impact>0)return;
 const load=clamp((Math.abs(g.player.d)-g.track.half+35)/5,0,1);
 for(let j=0;j<7;j++){
  const t=(g.elapsed*(3.8+.19*j)+j*.618)%1;
  const x=side*(24+t*(3+j*.4)),y=-30+t*(43+6*j);
  c.globalAlpha=.88*load*Math.sin(t*Math.PI);
  line([[x,y],[x+side*(1+t),y+4+j]],j%3?'#ffb33f':'#fff7bd',j%3?1.7:2.1)
 }
 c.globalAlpha=1
}
function car(p,ghost=false,g=race,opacity=1){
 const race=g;
 const a=worldPoint(p,g.track),user=!p.skin&&!ghost;
 c.save();c.translate(a.x,a.y);c.rotate(a.a+Math.PI/2);
 if(!ghost){
  c.globalAlpha=opacity;
  cut(3,7,46,85,'rgba(8,11,29,.5)',null,0,12);
  if(user)scrape(g);
  if(user&&race.turbo&&!reduced){
   const tail=Math.min(1,race.turbo/.19);
   c.globalAlpha=tail;
   for(let x of [-14,14]){
    const len=(49+6*Math.sin(race.elapsed*23+x)+3*Math.sin(race.elapsed*39))*tail;
    poly([[x-7,38],[x+7,38],[x+9,52],[x,44+len*1.22],[x-9,52]],'rgba(44,209,255,.32)');
    poly([[x-6,38],[x+6,38],[x,43+len]],'#12d9fd');
    poly([[x-4,38],[x+4,38],[x,43+len*.61]],white)
   }
   c.globalAlpha=opacity
  }
 }else c.globalAlpha=opacity;
 const width=52*D*fieldScale();
 const [cell,y]=carLevels[width<27?0:width<37?1:width<53?2:width<84?3:4];
 c.drawImage(images.cars,(ghost?4:p.skin)*cell,y,cell,cell*1.75,-26,-45.5,52,91);
 if(user){
  if(race.skid||race.impact)for(let j of [-1,1])rect(j*11-6,34,12,4,'#ff2110');
  poly([[-10,59],[0,50],[10,59],[0,56]],accent,nav,2)
 }
 c.restore()
}
// Two tapered traces anchored to the recorded rear wheels, including on
// a slide. They follow the racing line, not the direction of the camera.
function ghostWake(g,p,opacity){
 let q=p;
 const wheel=(pose,side)=>{
  const a=worldPoint(pose,g.track),dx=Math.cos(a.a),dy=Math.sin(a.a);
  return [a.x-36*dx-side*dy,a.y-36*dy+side*dx]
 };
 for(let j=1;j<=5;j++){
  const prev=ghostPoint(g.shadow,g.elapsed-.05*j,g.personalBest,g.goal);
  if(!prev)break;
  const k=(6-j)/5;
  c.globalAlpha=.52*opacity*k;
  for(const side of [-15,15])line([wheel(q,side),wheel(prev,side)],aqua,2+3*k);
  q=prev
 }
 c.globalAlpha=1
}
function ghostPin(x,y,r){
 poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],aqua,nav,r*.25)
}
const coasting=(r,age)=>age?{...r,s:r.s+r.coast*age,yaw:r.yaw*Math.exp(-age*5)}:r;
const fade=age=>clamp((.8-age)/.53,0,1);
// Display the fraction of a tick left over at e.g. 90 or 144 Hz. Integrate
// one silent step with the last sampled controls, including rail contact
// and other cars. Only blend positions and the lens. Effects and lap events
// still start on the tick that earns them, even if input changes meanwhile.
function betweenTicks(g,dt){
 if(dt<1e-8||g.count||g.done||!g.view)return g;
 const next=Object.create(g);
 next.emit=()=>{};
 next.player={...g.player};
 next.rivals=g.rivals.map(r=>({...r}));
 next.view={...g.view};
 next.move(STEP,g.steer,g.hand);
 follow(next,STEP);
 const f=dt/STEP;
 function pose(p,q){
  return {skin:p.skin,s:mix(p.s,q.s,f),d:mix(p.d,q.d,f),yaw:mix(p.yaw,q.yaw,f)}
 }
 const view={a:mix(g.view.a,next.view.a,f),v:mix(g.view.v,next.view.v,f)};
 const rivals=g.rivals.map((r,i)=>r.finish==null?pose(r,next.rivals[i]):r);
 return {...g,view,player:pose(g.player,next.player),rivals,elapsed:g.elapsed+dt,offset:dt}
}
function landscape(dt,view=race){
 const race=view;
 const p=race.player,t=race.track,at=t.point(p.s,p.d*.47);
 if(!race.view)follow(race,0);
 cam={...race.view,x:at.x,y:at.y};
 const scale=fieldScale()*(reduced?.968:1.055-.098*clamp(cam.v/370,0,1.35));
 const x=X,y=race.focusY??(T+sh*(portrait?.585:.635));
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-Math.PI*.5-cam.a);c.translate(-cam.x,-cam.y);
 const rad=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))/scale;
 // Mirror only the far landscape at the perimeter on wide screens.
 const tile=4096;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if((i+1)*tile<cam.x-rad||i*tile>cam.x+rad||(j+1)*tile<cam.y-rad||j*tile>cam.y+rad)continue;
  if(!i&&!j){
   // Limit texture sampling to the part intersecting the viewport.
   const l=Math.max(0,Math.floor(cam.x-rad-2)),r=Math.min(tile,Math.ceil(cam.x+rad+2));
   const top=Math.max(0,Math.floor(cam.y-rad-2)),btm=Math.min(tile,Math.ceil(cam.y+rad+2));
   c.drawImage(images.road,l,top,r-l,btm-top,l,top,r-l,btm-top);continue
  }
  c.save();c.translate(i>0?tile*2:0,j>0?tile*2:0);c.scale(i?-1:1,j?-1:1);
  c.drawImage(images.road,0,0,tile,tile);c.restore()
 }
 if(trial)splitMarkers(race);
 for(let i=2;i<trails.length;i++){
  const l=trails[i-2],q=trails[i];if(q.t-l.t>.05)continue;
  c.globalAlpha=.62*clamp(2.2-race.elapsed+l.t,0,1);line([[l.x,l.y],[q.x,q.y]],nav,6)
 }
 c.globalAlpha=1;
 if(race.id>=2){
  // Road lighting is below every car, including the one being followed.
  headlights(p,t,1);
  for(const r of race.rivals){
   const age=r.finish==null?0:race.elapsed-r.finish;
   if(age<.8)headlights(coasting(r,age),t,fade(age))
  }
 }
 if(trial&&scene!=='review'){
  const g=ghostPoint(race.shadow,race.elapsed,race.personalBest,race.goal);
  if(g){
   const separation=Math.hypot(g.s-p.s,g.d-p.d);
   const alpha=clamp((separation-19)/59,0,1)*clamp((race.personalBest-race.elapsed)/.32,0,1);
   if(alpha>0&&Math.abs(g.s-p.s)<rad*1.6+220){
    if(!reduced)ghostWake(race,g,alpha);
    car(g,true,race,.69*alpha)
   }
  }
 }else for(const r of race.rivals){
  if(r.finish==null)car(r);
  else{
   // Let the rest of the field coast across the stripe, then fade out.
   const age=race.elapsed-r.finish;
   if(age<.8)car(coasting(r,age),false,race,fade(age))
  }
 }
 const offset=view.offset||0;
 for(const q of sparks){
  const life=q.life-offset;
  if(life<=0)continue;
  const x=q.x+offset*q.vx,y=q.y+offset*q.vy;
  if(q.smoke){c.globalAlpha=life*1.08;dot(x,y,7+(.44-life)*48,white)}
  else {c.globalAlpha=Math.min(1,life*8);line([[x,y],[x+q.vx*.06,y+q.vy*.06]],life>.2?white:accent,4)}
 }
 c.globalAlpha=1;car(p,false,race);c.restore();
 if(!reduced&&race.count===0){
  // Wind-blown leaves, fine rain and snow move at a different depth from the painted road.
  const v=race.id,n=[0,14,32,49][v];
  for(let j=0;j<n;j++){
   // Independent low-discrepancy coordinates keep the rain out of rows.
   const f=race.elapsed,depth=(j*.41421356)%1;
   const fall=v===2?.81+.32*depth:.12+depth*.11;
   const sy=H*((.35+j*.5698403+f*fall)%1);
   const sway=v===2?-f*fall*H*.21/W:f*.062+.05*Math.sin(f+j);
   const u=.5+j*.7548777+sway,sx=W*(u-Math.floor(u));
   const edge=Math.min(sx,W-sx,sy,H-sy);
   const clear=Math.hypot(sx-x,sy-y)/scale;
   c.globalAlpha=clamp(edge/18,0,1)*clamp((clear-65)/55,0,1)*Math.min(f*4,1);
   if(v===1){const r=4*scale;poly([[sx-r,sy],[sx+r*2,sy-r],[sx,sy+r]],j%2?'#ffae30':'#d54623')}
   else if(v===2){
    const len=(9+depth*8)*scale;
    line([[sx,sy],[sx-.21*len,sy+len]],'rgba(197,218,255,.44)',1.4*scale)
   }
   else dot(sx,sy,(1.1+j%3)*scale,'rgba(248,254,255,.78)')
  }
  c.globalAlpha=1
 }
}
// Keep the route and the next action together, clear of the approaching road.
function bendSign(zone,turn,tip,col,z){
 if(!zone&&!tip)return;
 const base=z;
 z=Math.max(.78,z);
 const below=sw<2*(106*z+108*base+42);
 const cy=T+(portrait?Math.max(119*base,102*base+17*z):below?Math.max(92*base,48+17*z):60*base);
 const paired=zone&&tip,w=paired?210:116;
 cut(X,cy,w*z,34*z,col,nav,2*z,7*z);
 if(zone){
  const cx=X-(paired?54:0)*z;
  if(turn)arrow(cx-34*z,cy,turn*8*z,nav);
  label(zone,cx+(turn?12*z:0),cy,18*z,nav,(turn?61:91)*z)
 }
 if(tip){
  const tx=X+(paired?49:0)*z;
  cut(tx,cy,106*z,28*z,nav,null,0,5*z);
  label(tip,tx,cy,18*z,col,98*z)
 }
}
function driftRing(x,y,r,z,slip){
 const start=Math.PI*.76,span=Math.PI*1.48;
 function arc(f,color,size){
  if(f<=0)return;
  c.beginPath();c.arc(x,y,r,start,start+span*f);c.lineWidth=size*z;c.strokeStyle=color;c.stroke()
 }
 arc(1,nav,8);arc(1,'#3f587c',4);
 arc(slip,slip>=releaseLevel?aqua:accent,5);
 const a=start+releaseLevel*span,dx=Math.cos(a),dy=Math.sin(a);
 line([[x+(r-4*z)*dx,y+(r-4*z)*dy],[x+(r+4*z)*dx,y+(r+4*z)*dy]],white,2.4*z)
}
// A held turn can take the nose to the rail well before the apex. Estimate
// the driver's remaining room over a short hold, including the road turning
// under the tyres. This is advisory only and never steers or brakes the car.
function liftBeforeRail(g,dir){
 const {player:p,track:t}=g;
 if(!dir||g.steer!==dir||g.steerTime<.115||g.impact||p.side*dir<34||p.d*dir<18)return false;
 let s=p.s,d=p.d,side=p.side;
 const step=.09,v=p.v;
 for(let i=0;i<5;i++){
  const k=t.point(s+23+step*v*.5).k,ice=t.ice(s);
  const grip=(ice?.75:t.id===2?.87:1)*(1+.065*g.up[1]);
  const force=(g.skid?(ice?280:534):362)*grip*Math.min(1,v/170);
  const resist=(g.skid?2.6:2.93)*grip;
  const accel=dir*force-clamp(k,-.0062,.0062)*v*v*.92-d*.15;
  const next=clamp(side+(accel-resist*side)*step/(1+resist*step*.5),-193,193);
  d+=step*(side+next)*.5;side=next;s+=v*step;
  if(d*dir>t.half-30)return true
 }
 return false
}
function hud(){
 const g=race,p=g.player,t=g.track,z=Math.min(sw/378,sh/457,1.6),a=portrait;
 const tower=Math.max(z,.72),top=T+35*tower,mid=X,y=B-Math.max(32,63*z);
 const zoom=Math.min(sw/380,sh/530,1.6);
 // Compact timing tower and track inset.
 const l=L+70*tower;
 cut(l,top+6*tower,120*tower,65*tower,nav,null,0,10*tower);
 label(trial?'目标  '+t.limit+' 秒':'第 '+g.rank()+' / 4 名',l,top-7*tower,18*tower,accent,105*tower);
 label(timeText(g.elapsed),l,top+19*tower,21*tower,white,107*tower);
 cut(l,top+56*tower,117*tower,23*tower,blue);
 let timing=trial?'单圈计时 · S'+(g.sectors.length+1):'圈数  '+g.lap+' / 2';
 const shadow=trial&&g.elapsed?ghostPoint(g.shadow,g.elapsed,g.personalBest,g.goal):null;
 if(trial&&g.personalBest&&g.elapsed){
  if(shadow){
   ghostPin(l-45*tower,top+57*tower,6*tower);
   timing=g.gap?(g.gap>0?'领先 ':'落后 ')+Math.abs(g.gap)+' 米':'影子持平'
  }else timing='最佳 '+timeText(g.personalBest)
 }
 label(timing,l+(shadow?6:0)*tower,top+57*tower,14*tower,shadow?aqua:white,(shadow?91:107)*tower);
 if(trial)splitHUD(g,tower,l,top);
 const tx=R-54*z,ty=T+54*z;
 dot(tx,ty,46*z,'rgba(12,22,47,.83)',milk,1.5*z);
 const point=mapLine(t,tx,ty,61*z,3*z,'#a7bac9');
 const mark=point(t.pts[0]);flag(mark[0],mark[1],2.4*z,white);
 if(trial)for(const s of t.gates)dot(...point(t.point(s)),2.6*z,aqua,nav,z);
 if(shadow)ghostPin(...point(t.point(shadow.s)),6.5*z);
 for(const r of g.rivals)if(r.finish==null)dot(...point(t.point(r.s)),3.6*z,colors[r.skin]);
 dot(...point(t.point(p.s)),5*z,verm,white,2*z);
 const rad=Math.max(19,20*z);
 toggle('pause',tx-52*z-rad,Math.max(T+23,T+36*z),rad);
 const dist=g.goal-p.s;
 const ice=t.ice(p.s),icy=t.ice(p.s+230)&&!ice;
 const bend=t.corner(p.s,g.view.v),turn=bend?bend.dir:0;
 // Use the controls that produced this charge. The buttons themselves
 // respond immediately, even on a frame with no new simulation tick.
 const cue=t.callout(p.s,g.view.v,bend),hand=g.hand,phase=driftPhase(g);
 const steer=g.steer;
 const steering=steer&&held(steer<0?'left':'right');
 const lift=steering&&(g.wallSide||liftBeforeRail(g,steer))?steer:0;
 const useDrift=!lift&&!hand&&dist>=430&&driftWindow(g,turn);
 const chill=ice||icy,finish=dist<430;
 let tip='',padText='DRIFT',col=accent;
 if(lift){
  tip=lift<0?'松开左转':'松开右转';
  if(hand)padText=chill?'松开':phase==='ready'?'松手加速':'松手';
  col='#ffac91'
 }
 else if(chill){tip=hand?'松开漂移':'只转向';padText=hand?'松开':'冰面';col=aqua}
 else if(phase==='hit'){
  // Lifting the steering finger already acknowledged this impact.
  // Do not flash its old warning for the last few ticks of the cooldown.
  if(!g.railHit){tip=g.contactText;padText='减速';col='#ffac91'}
  else if(hand)padText='松手'
 }
 else if(phase==='ready'&&hand){tip='松开加速';padText='松手'}
 else if(phase==='spent'){tip='换弯再蓄力';padText='待下弯'}
 else if(phase==='charging'){tip='蓄力中';padText='蓄力中'}
 else if(hand&&p.v>130){
  tip=!bend?'入弯再漂':!g.skid?'同时转向':steer===turn?'先松漂移':'顺弯转向';padText='未蓄力'
 }
 else if(clock<ttl)tip=startSignal==='go'?'出发！':'最后一圈';
 else if(g.turbo){tip='出弯加速';col=aqua}
 else if(useDrift){tip='可漂移';padText='可蓄力'}
 else if(cue&&!finish)tip='转向';
 if(!g.count){
  const zone=finish?'冲线':icy?'前方冰面':ice&&turn?'冰面'+(turn<0?'左弯':'右弯'):ice?'冰面':cue;
  bendSign(zone,finish?0:turn,tip,col,z)
 }
 const padL=L+Math.max(24,51*z),padR=padL+Math.max(46,93*z),padD=R-Math.max(32,61*z);
 const controlSize=Math.max(41,72*z);
 for(let [id,x,dir] of [['left',padL,-1],['right',padR,1],['drift',padD,0]]){
  const down=held(id),r=controlSize*(dir?.49:.64);
  hit(id,x,y,dir?Math.max(44,92*z):Math.max(56,116*z),Math.max(55,111*z));
  if(!dir&&useDrift&&!down)dot(x,y+2*z,r+4*z,accent,nav,2*z);
  dot(x,y+4*z,r,nav,nav,3*z);
  const warning=dir&&down&&lift===dir;
  dot(x,y+(down?3:0)*z,r,warning?'#ffac91':down?accent:dir?'rgba(17,31,60,.83)':verm,white,2.6*z);
  if(warning){
   const k=Math.max(.6,z);
   line([[x-7*k,y-4*k],[x,y-11*k],[x+7*k,y-4*k]],nav,3.5*k);
   label('松手',x,y+11*k,Math.max(10,15*k),nav,42*k)
  }else if(dir)arrow(x,y+1*z,dir*13*z,down?nav:milk);
  else{
   if(down&&!chill&&!g.wallSide&&!g.impact)driftRing(x,y+3*z,r+5*z,z,g.slip);
   const face=Math.max(.68,z);
   label('漂移',x,y-6*face,23*face,down?nav:white,69*face);
   label(padText,x,y+16*face,Math.max(10,12*face),down?nav:milk,59*face)
  }
 }
 const narrow=a&&sh<620*z;
 // Preserve the gap to the steering pad when the dial is beside the car.
 const inset=narrow?Math.max(0,Math.min(16*z,80*z-22*Math.max(z,.72)-.49*controlSize-5)):0;
 const meterX=a?narrow?L:X:L+Math.min(sh*.249,100*z),meterY=a&&!narrow?B-139*z:y-80*z+inset;
 const dial=Math.max(z,.72),baseX=Math.max(L+81*dial,meterX);
 // Qualification counts only steering at speed. Round remaining time UP
 // so the driver never sees zero while another input is still required.
 if(!g.engaged||g.elapsed-g.ratedAt<1){
  const left=Math.ceil((requiredSteer-g.active-1e-8)*10)/10;
  // During a correction the driver needs one instruction. Keep the
  // cumulative reading steady between short taps and through a wall hit.
  const progress=!g.engaged&&left>0&&(steer||g.impact||g.elapsed-g.lastSteerAt<.9);
  const total=(requiredSteer-left).toFixed(1);
  let msg='再转向 '+left.toFixed(1)+' 秒计成绩';
  if(g.engaged)msg='转向达标';
  else if(left<=0)msg='松开方向计成绩';
  else if(progress)msg='累计转向 '+total+' / '+requiredSteer+' 秒';
  const ink=g.engaged?aqua:progress?milk:accent;
  const qy=meterY-36*dial;
  cut(baseX,qy,152*dial,23*dial,nav,ink,1.25*dial,6*dial);
  label(msg,baseX,qy,Math.max(11,14*dial),ink,141*dial)
 }
 cut(baseX,meterY,152*dial,44*dial,nav,null,0,10*dial);
 label(Math.round(p.v*.4),baseX-34*dial,meterY-4*dial,28*dial,white,76*dial);
 label('km/h',baseX+28*dial,meterY-4*dial,14*dial,milk,52*dial);
 if(g.turbo){
  rect(baseX-60*dial,meterY-23*dial,120*dial,4*dial,blue);
  rect(baseX-60*dial,meterY-23*dial,120*dial*g.turbo/g.burst,4*dial,aqua)
 }
 const f=g.slip;
 rect(baseX-65*dial,meterY+13*dial,130*dial,5*dial,blue);
 rect(baseX-65*dial,meterY+13*dial,130*dial*f,5*dial,g.slip>=releaseLevel?accent:verm);
 rect(baseX+(-65+releaseLevel*130)*dial,meterY+10*dial,2*dial,11*dial,white);
 if(g.count){
  const n=Math.ceil(g.count),q=reduced?1:1+.18*Math.pow(g.count%1,7);
  const qy=T+sh*(a?.284:.231);
  label(n,mid,qy,82*zoom*q,accent,175*zoom,8*zoom);
  const hintScale=Math.min(sw/345,Math.max(.78,zoom));
  const hintY=qy+Math.max(65*zoom,48*zoom+22*hintScale);
  cut(mid,hintY,328*hintScale,42*hintScale,nav,milk,1.5*hintScale);
  label(g.count>1.5?(keyboard?'自动油门 · 左右转向 + 空格漂移':'自动油门 · 按住方向再按漂移'):g.id===0?'蓄力过白线，松开漂移加速':t.hint,mid,hintY,16*hintScale,white,313*hintScale)
 }
}
