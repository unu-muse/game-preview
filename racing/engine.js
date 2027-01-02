'use strict';
// The player moves in the road's tangent / normal frame. Units: 9 px/m, positive lateral = right.
// Contact is periodic even though ranking and the photo finish use total distance.
const requiredSteer=1.2,steerSpeed=85, laneSeparation=47,releaseLevel=.27,chargeCurve=.0008;
const chargingBend=(curve,dir)=>dir*curve>chargeCurve;
// Drift steering is always available. One payout per bend, with chaining
// between distinct bends even before the previous boost runs out.
function driftWindow(g,dir){
 const {player:p,track:t}=g;
 if(!dir||g.wallSide||p.v<=130||g.slip>=releaseLevel||g.turbo>0||g.impact>0||(!g.snowTyres&&(t.ice(p.s)||t.ice(p.s+230))))return false;
 const bend=t.corner(p.s,g.view.v);
 if(!bend||t.chargeBend(p.s+23,dir)!==bend||g.launchedAt===bend)return false;
 if(!g.charging&&Math.abs(p.d+.2*p.side)>=t.half-32)return false;
 // A short tail after a crash or ice patch isn't a usable entry.
 const ahead=p.v*.42;
 // The sign clears before the end. At low speed a
 // recovering car could otherwise get a two-frame invitation to drift.
 if(p.s%t.len+Math.max(ahead,t.signExit+p.v*.28)>bend.end||(!g.snowTyres&&t.ice(p.s+230+ahead*.5)))return false;
 return chargingBend(t.point(p.s+23).k,dir)&&chargingBend(t.point(p.s+23+ahead).k,dir)
}
// The replay and the live instruments read the same physical state.
function driftPhase(g){
 if(g.wallSide)return 'recover';
 if(g.impact)return 'hit';
 if(!g.snowTyres&&g.track.ice(g.player.s))return 'ice';
 if(g.slip>=releaseLevel)return 'ready';
 if(g.spent)return 'spent';
 if(g.charging)return 'charging';
 if(g.skid)return 'skid';
 return g.turbo?'boost':'drive'
}
function passingLane(r,p,track,lane,base){
 const offset=Math.round((r.s-p.s)/track.len)*track.len;
 const gap=p.s+offset-r.s;
 if(!offset)return mix(base,66*lane,clamp((235-Math.abs(gap))/115,0,1));
 // Start the pass early, move towards the middle if the slow car hugs our
 // boundary, and stay on the chosen side until the rear clears it.
 if(Math.abs(gap)>570){r.pass=0;return base}
 if(!r.pass)r.pass=p.d*lane>37?-1:1;
 const line=r.pass===1?67:3;
 return mix(base,line*lane,clamp((570-Math.abs(gap))/275,0,1))
}
const STEP=1/120, cost=[85,155,245], gear=['引擎','轮胎','涡轮'];

const timeText=t=>{const v=Math.round(100*t);return Math.floor(v/6000)+':'+String(Math.floor(v/100)%60).padStart(2,'0')+'.'+String(v%100).padStart(2,'0')};
const finalStage=trial=>trial?'S3':'第二圈';
const steerRule=trial=>'时速过 '+steerSpeed*.4+' 后转向满 '+requiredSteer+' 秒，'+finalStage(trial)+'转向后松手或换向';
function unrated(g){
 if(g.active>=requiredSteer-1e-8)return finalStage(g.trial)+(g.finalTurn?'未松方向或换向':'未转向，未计成绩');
 const total=Math.floor(g.active*10+1e-7)/10;
 return '时速过 '+steerSpeed*.4+' 后转向 '+total.toFixed(1)+' / '+requiredSteer+' 秒'
}
class Race{
 constructor(id,trial,up,signal=()=>{},stage=null,team=0,slalom=false){
  this.track=stage||roads[id];
  this.tour=!!stage;this.team=team;this.snowTyres=team===1;
  this.gates=stage&&slalom?stage.slalom:null;
  this.gateMarks=[];this.judged=0;this.hitsOnGate=0;this.gateAt=-10;this.gateHit=false;
  this.pot=0;this.saved=0;this.combo=0;this.expires=0;this.perfect=0;this.padHits=0;
  this.surge=0;this.shield=0;this.surprise=0;this.drafting=false;this.lastPad=-Infinity;
  this.id=id;this.trial=trial;this.up=up.slice();this.emit=signal;
  this.goal=this.track.len*(trial?1:2);
  this.player={s:0,d:trial?0:52,v:0,side:0,yaw:0,skin:0};
  this.rivals=trial?[]:[1,2,3].map(n=>({skin:n,s:[0,0,120,120][n],d:n===2?52:-52,v:0,side:0,yaw:0}));
  // A run on automatic throttle must still include a correction in
  // the last sector (or the second lap). Keep the cumulative time.
  this.finalStart=trial?this.track.gates[1]:this.track.len;
  this.sectors=[];this.vsBest=false;this.pace=this.track.goals;
  this.elapsed=0;this.count=3;this.clock=0;this.hits=0;this.lap=1;
  this.wallSide=0;this.chargeAt=null;this.chargeLap=0;this.launchedAt=null;this.slip=0;this.turbo=0;this.burst=0;this.boosts=0;this.record=trial?[[0,0,0]]:[];this.lastLap=0;this.skid=false;
  this.steerTime=0;this.steer=0;this.impact=0;this.won=false;this.done=false;this.active=0;this.quotaAt=null;this.finalTurn=0;this.adjusted=false;this.engaged=false;this.iced=false;
 }
 bankPot(){
  this.saved+=this.pot;this.pot=this.combo=this.expires=0
 }
 chain(perfect){
  this.combo=Math.min(5,this.combo+1);
  this.pot+=this.combo*3;this.expires=6;
  if(perfect){
   this.surge=1.18;this.perfect++;
   this.turbo=Math.min(2.65,this.turbo+.42*(1+.15*this.up[2]));
   this.burst=this.turbo;
   // A concealed bonus at a fixed corner. Never changes handling or the race result.
   const index=this.track.corners.indexOf(this.chargeAt);
   if((index+this.track.cup*3+this.track.stage+this.id*2)%13===0){
    this.surprise=1.4;this.saved+=12;this.emit('buy')
   }
  }
 }
 rank(){return 1+this.rivals.filter(a=>a.finish!=null?a.finish<=this.elapsed:a.s>this.player.s).length}
 advance(h,steer,hand){
  if(this.done)return;
  if(this.count>0){
   const prev=Math.ceil(this.count);this.clock++;
   this.count=Math.max(0,(360-this.clock)/120);
   if(!this.count)this.emit('go');else if(Math.ceil(this.count)<prev)this.emit('tick');
   return
  }
  const start=this.player.s;
  const lateral=this.player.d;
  this.move(h,steer,hand);
  const gate=this.gates&&this.gates[this.judged];
  if(gate&&this.player.s>=gate.s){
   // Judge after resolving traffic. A glancing wheel is not a pass.
   const part=(gate.s-start)/(this.player.s-start);
   const d=mix(lateral,this.player.d,part);
   this.gateHit=Math.abs(d-gate.d)<=gateHalf;
   this.gateMarks.push(this.gateHit);this.judged++;this.gateAt=this.elapsed+h*part;
   if(this.gateHit)this.hitsOnGate++;
   this.emit(this.gateHit?'buy':'deny')
  }
  this.timeCrossings(h,start)
 }
 // All moving bodies are advanced together. The display can run this on
 // isolated bodies without writing lap times, rewards or recording samples.
 move(h,steer,hand){
  // A newly pressed drift needs its steering cue immediately. Only
  // suppress a cue between the two lifts of an existing two-finger hold.
  if(!hand)this.lastDriftSteerAt=-Infinity;
  else if(steer)this.lastDriftSteerAt=this.elapsed;
  this.hand=hand;
  this.steerTime=steer&&steer===this.steer?this.steerTime+h:h;this.steer=steer;
  const p=this.player,t=this.track,s=p.s,ice=t.ice(s)&&!this.snowTyres,wet=this.tour?t.wet:t.id===2;
  let grade=0;
  if(this.tour){
   grade=t.pts[Math.floor(s/t.ds)%t.pts.length].grade;
   this.shield=Math.max(0,this.shield-h);
   this.surge=Math.max(0,this.surge-h);this.surprise=Math.max(0,this.surprise-h);
   this.drafting=this.team===0&&this.rivals.some(r=>r.finish==null&&r.s-s>98&&r.s-s<335&&Math.abs(r.d-p.d)<36);
   if(this.pot>0&&(this.expires-=h)<=0)this.pot=this.combo=this.expires=0;
   for(const q of t.pads){
    const mark=q.s+t.len*(this.lap-1);
    if(mark===this.lastPad||Math.abs(s-mark)>56||Math.abs(p.d-q.d)>23)continue;
    this.lastPad=mark;this.padHits++;
    this.turbo=Math.min(2.65,this.turbo+.59);this.burst=this.turbo;
    this.emit('boost');break
   }
  }
  if(ice&&!this.iced)this.emit('ice');this.iced=ice;
  this.impact=Math.max(0,this.impact-h);
  if(p.v>steerSpeed){
   if(steer){
    this.active+=h;
    this.lastSteerAt=this.elapsed;
    if(this.quotaAt==null&&this.active>=requiredSteer-1e-8)this.quotaAt=this.elapsed;
    if(s>=this.finalStart&&!this.finalTurn)this.finalTurn=steer
   }
   if(this.finalTurn&&steer!==this.finalTurn)this.adjusted=true;
   if(!this.engaged&&this.quotaAt!=null&&this.adjusted){this.engaged=true;this.ratedAt=this.elapsed}
  }
  this.turbo=Math.max(0,this.turbo-h);
  const k=t.point(s+23).k,grip=(ice?.75:wet?.87:1)*(1+.065*this.up[1]);
  const lim=t.half-30,prevD=p.d;
  // Keep a single contact while the driver is still pressing into the rail.
  // The initial impact costs speed. Friction then limits the slide until they lift.
  if(this.wallSide!==steer||Math.abs(p.d)<lim-15)this.wallSide=0;
  const sliding=hand&&p.v>130&&!this.wallSide;
  if(!hand&&this.slip>=releaseLevel){
   this.turbo=Math.min(2.1,this.turbo+.37+this.slip*(.98+this.up[2]*.15));this.burst=this.turbo;
   // A charge carried across the stripe belongs to the lap that earned it.
   this.launchedAt=this.chargeLap===this.lap?this.chargeAt:null;
   if(this.tour)this.chain(this.slip>=.68&&this.slip<=.84);
   this.boosts++;this.emit('boost');
  }
  if(!hand)this.slip=0;
  this.skid=sliding&&!!steer;
  const bend=this.skid&&chargingBend(k,steer)?t.chargeBend(s+23,steer):null;
  // A short steering correction cannot restore the boost on this bend.
  // Preserve that information on the instruments and the replay even with
  // the steering finger lifted. An eligible new bend always takes priority.
  const used=this.launchedAt,at=(s+23)%t.len;
  this.spent=!!used&&(bend?bend===used:sliding&&at>=used.start&&at<=used.end);
  this.charging=!!bend&&!this.spent&&!this.wallSide&&!ice&&this.impact<=0;
  if(this.charging){
   this.chargeAt=bend;this.chargeLap=this.lap;
   this.slip=clamp(this.slip+h*(1.05+Math.min(.87,Math.abs(k)*217)),0,1)
  }else if(hand){
   // Once lit, the release threshold stays latched while the thumb lifts.
   this.slip=Math.max(this.slip>=releaseLevel?releaseLevel:0,this.slip-h*.11)
  }

  const top=351+this.up[0]*14,boost=this.turbo>0;
  let target=boost?top+134:top;
  if(this.tour){
   target+=-grade*275+(this.drafting?49:0)+(this.snowTyres?-9:0)+(this.surge&&boost?43:0);
   if(ice)target-=15;
  }
  if(sliding)target=ice?183:steer?Math.min(target,324):Math.abs(k)>.0008?297:199;
  if(this.impact>0)target=Math.min(target,183);
  if(this.wallSide)target=152;
  const acc=(boost?405:125+this.up[0]*6)-grade*86;
  p.v+=clamp(target-p.v,-h*(hand?205:153),h*acc);
  // Steering changes tyre force. The handbrake rotates the rear out, giving up top speed.
  const force=(sliding?(ice?280:534):362)*grip*Math.min(1,p.v/170);
  const resist=(sliding?2.6:2.93)*grip;
  const turn=clamp(k,-.0062,.0062)*p.v*p.v*.92;
  p.side+=h*(steer*force-turn-p.side*resist-p.d*(steer?.15:.45));
  p.side=clamp(p.side,-193,193);p.d+=h*p.side;
  const yaw=this.wallSide?this.wallSide*.125:clamp(Math.atan2(p.side,p.v+65)*.68+steer*(sliding?.47:.106)+k*37,-.81,.81);
  p.yaw=mix(p.yaw,yaw,1-Math.exp(-h*(sliding?7.9:10)));
  const hit=other=>{
   if(this.tour&&!this.impact){
    if(this.shield)return;
    if(this.team===2&&this.turbo>.08){
     this.turbo=this.surge=0;this.shield=.62;this.emit('tick');return
    }
    this.combo=this.pot=this.expires=this.surge=0
   }
   if(!this.impact){p.v*=other?.81:.58;this.hits++;this.charging=false;this.turbo=this.slip=0;this.impact=other?.18:.38;this.emit(other?'bump':'hit')}
  };
  if(Math.abs(p.d)>lim){
   const sign=Math.sign(p.d);
   p.d=sign*lim;
   if(this.wallSide===sign)p.side=0;
   else{
    if(sign===steer)this.wallSide=sign;
    p.side=-sign*(Math.abs(p.side)*.36+33);hit(false)
   }
  }
  p.s+=h*p.v*(1-Math.min(.155,Math.abs(p.side)*.00083))/clamp(1-p.d*k*.57,.81,1.2);
  // Leave the centre open to pass. The right-hand car attacks on lap two.
  for(const r of this.rivals){
   if(r.finish!=null)continue;
   r.prev=r.s;r.prevD=r.d;
   const n=r.skin,curve=t.point(r.s+126).k;
   const lane=n===2?1:-1;
   const base=50*lane+Math.sin(r.s/354+n*1.23)*7+clamp(curve*4600,-16,16);
   let want=passingLane(r,p,t,lane,base);
   if(this.tour&&Math.abs(p.s-r.s)>265){
    // 1 hugs the safer outside, 2 clips right apexes, 3 searches the left acceleration lane.
    if(n===1)want=clamp(-50-curve*5100,-74,-26);
    if(n===2&&curve>.001)want=t.half-59;
    if(n===3&&curve<-.001)want=-t.half+60;
   }
   let target=[0,305,333,319][n]+[0,10,18,19][t.id]-Math.min(80,Math.abs(curve)*[0,10500,8000,10000][n]);
   if(n===2)target+=[27,28,24,16][t.id]+(r.s>=t.len?13:0);
   if(t.ice(r.s))target-=14;
   if(this.tour){
    const slope=t.pts[Math.floor(r.s/t.ds)%t.pts.length].grade;
    target-=17-t.cup*1.05-t.stage*1.6+slope*(n===1?136:245);
    if(n===1&&t.wet)target+=17;
    if(n===3&&t.ice(r.s))target+=26;
    if(n===2&&t.wet)target-=10;
    if(n===3&&t.pads.some(q=>Math.abs(q.d-r.d)<24&&r.s%t.len>q.s&&r.s%t.len<q.s+255))target+=77
   }
   r.v+=clamp(target-r.v,-220*h,(n===2?116:102)*h);
   r.side=clamp((want-r.d)*3,-81,81);r.d+=r.side*h;
   r.yaw=mix(r.yaw,curve*46+Math.atan2(r.side,r.v+80),h*7);
   r.s+=r.v*h;
  }
  // Resolve front to back. Limit a following car's advance without moving
  // it backwards or shoving a blocked car sideways as the bend tightens.
  for(let i=this.rivals.length-1;i>=0;i--){
   const r=this.rivals[i];
   if(r.finish!=null)continue;
   const front=this.rivals[2];
   if(r.skin===1&&front.finish==null&&front.s-r.s<119){
    r.s=Math.max(r.prev,front.s-119);r.v=Math.min(r.v,front.v)
   }
   const shift=Math.round((r.s-p.s)/t.len)*t.len;
   const dx=p.d-r.d,ds=p.s+shift-r.s;
   if(Math.abs(ds)>160){r.contact=false;continue}
   // At the inside of a bend the cars face along different tangents.
   // Reserve the swept bumper corners only while following in the
   // same lane. Fade this correction out for a side-by-side pass.
   const lane=clamp((40-Math.abs(dx))/20,0,1);
   const sweep=lane?Math.abs(angle(t.point(p.s).a-t.point(r.s).a)):0;
   const reach=86+lane*Math.min(4,12*sweep);
   const extent=reach/clamp(1-(r.d+p.d)*.5*t.point(r.s+ds*.5).k,.61,1.08);
   // A drifting nose sweeps a wider lane. Project the body on the road
   // normal. The rival's small steering angle also takes space.
   const room=laneSeparation+Math.min(23,32*Math.abs(Math.sin(p.yaw))+20*Math.abs(Math.sin(r.yaw)));
   // A bumper already in contact can slip a few units clear as the
   // road straightens. Let speed build with the gap instead of spiking
   // under boost and being clipped to the lead car every few ticks.
   if(r.contact&&ds<0&&Math.abs(dx)<room&&-ds<extent+14){
    p.v=Math.min(p.v,r.v+Math.max(0,-ds-extent)*5)
   }
   if(Math.abs(dx)>=room||Math.abs(ds)>=extent){
    if(Math.abs(dx)>room+2||Math.abs(ds)>extent+14)r.contact=false;
    continue
   }
   // Entering sideways while already alongside must not halt longitudinal
   // progress, even if the body has just turned into the other lane.
   if(r.contact||Math.abs(dx)<43||Math.abs(s+shift-r.prev)>=extent){
    if(ds<0){
     if(!r.contact&&p.v>r.v+16)hit(true);
     p.s=Math.max(s,r.s-extent-shift);p.v=Math.min(p.v,r.v)
    }else{
     r.s=Math.max(r.prev,p.s+shift-extent);r.v=Math.min(r.v,p.v)
    }
    r.contact=true
   }else{
    const sign=Math.sign(dx);
    // Limit the change per step even when the car rotates quickly
    // beside another vehicle. Let the other car yield the remaining room.
    const offset=clamp(r.d+sign*room,prevD-1.72,prevD+1.72);
    p.d=clamp(offset,-lim,lim);
    r.d=clamp(clamp(p.d-sign*room,r.prevD-1.18,r.prevD+1.18),-lim,lim);
    if(p.side*sign<0)p.side*=-.36;
   }
  }
 }
 timeCrossings(h,s){
  const p=this.player,t=this.track;
  // Compare both crossings within the same 120 Hz step, after contact.
  for(const r of this.rivals){
   if(r.finish!=null)continue;
   const distance=r.s-r.prev;
   if(p.s>=this.goal)r.s=r.prev+distance*((this.goal-s)/(p.s-s));
   if(r.s<this.goal)continue;
   r.finish=this.elapsed+h*((this.goal-r.prev)/distance);
   r.coast=r.v;r.s=this.goal;r.v=r.side=0
  }
  const crossed=p.s>=this.goal;
  const part=crossed?clamp((this.goal-s)/(p.s-s),0,1):1;
  // Interpolate timing at the painted lines, including the first lap of the duel.
  const previous=this.elapsed;
  this.elapsed+=h*part;
  const split=this.trial?this.track.gates[this.sectors.length]:null;
  if(this.trial&&p.s>=split){
   this.sectors.push(previous+h*clamp((split-s)/(p.s-s),0,1));
   this.emit('split');
  }
  if(this.trial&&crossed)this.sectors.push(this.elapsed);
  if(this.trial){
   // Sample on multiples of twelve physics ticks. Comparing float seconds
   // directly was moving the reference car a full step into the future.
   if(this.elapsed+1e-8>=this.record.length/10)this.record.push([Math.min(this.goal,p.s),p.d,p.yaw]);
   if(this.shadow&&this.elapsed+1e-8>=this.nextGap){
    const q=ghostPoint(this.shadow,this.elapsed,this.personalBest,this.goal);
    this.nextGap+=.1;
    if(q){
     const metres=(p.s-q.s)/9;
     // A small dead band around each integer keeps the comparison legible.
     if(Math.abs(metres-this.gap)>.65)this.gap=Math.round(metres)
    }
   }
  }else if(this.lap===1&&p.s>=t.len){this.lap++;this.launchedAt=null;this.lastLap=previous+h*clamp((t.len-s)/(p.s-s),0,1);this.emit('lap')}
  if(crossed){
   p.s=this.goal;this.done=true;
   this.won=this.trial?Math.round(this.elapsed*100)<=t.limit*100:this.rank()===1;
   this.prize=!this.engaged?0:(this.trial?(this.won?108:47):[0,165,113,84,57][this.rank()])+Math.min(48,this.boosts*6);
   if(this.tour&&this.engaged)this.prize+=this.saved;
   this.emit(this.won?'win':'lose');
  }
 }
}
function ghostPoint(g,seconds,best=0,goal=0){
 if(!g||!g.length||seconds<0||best&&seconds>=best)return null;
 const n=seconds*10,i=Math.floor(n),a=g[i],b=g[i+1];
 if(!a)return null;
 if(!b){
  // Older saves contain only the regular tenths. Close the final fraction
  // at the exact finish time, but never extrapolate a truncated recording.
  const tail=best-i/10;
  if(!goal||tail<=0||tail>.10001)return null;
  return {s:mix(a[0],goal,clamp((seconds-i/10)/tail,0,1)),d:a[1],yaw:a[2],skin:0}
 }
 return {s:mix(a[0],b[0],n-i),d:mix(a[1],b[1],n-i),yaw:mix(a[2],b[2],n-i),skin:0}
}
