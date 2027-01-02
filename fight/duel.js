// All durations in 60 Hz simulation ticks. Rendering derives contact cels from each strip.
(function(root){
'use strict';
const stats={
 cut:  {wind: 9,live:4,end:14,power:11,posture:13,push:12,reach:134,travel:15,stop:4,stun:15},
 rise: {wind: 7,live:4,end:17,power:13,posture:15,push:15,reach:136,travel:19,stop:4,stun:19},
 crush:{wind:26,live:5,end:24,power:25,posture:65,push:50,reach:143,travel:31,stop:8,stun:21},
 burst:{wind:17,live:6,end:26,power:39,posture:99,push:72,reach:152,travel:89,stop:10,stun:29}
};
function fighter(n){
 return {n,dir:n?-1:1,x:n?422:218,state:'idle',t:0,age:0,hp:150,scar:150,grit:100,energy:0,
   swing:null,brace:0,fresh:false,retreating:false,travel:0,duration:0,stride:0,cd:0,parryCD:0,cool:0,push:0,buffer:null,chain:0,combo:0,tally:0,top:0,blocks:0,perfect:0,attacks:0}
}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const ramp=x=>1-Math.cos(clamp(x,0,1)*Math.PI/2);
const forwardSpeed=2.75,rightWall=572;
const finisherWind=12;
const retreatStep=2.18*.95,retreatWind=stats.crush.wind+10;
function knockback(f){
 if(f.push){f.x+=f.push*.24;f.push*=.76;if(Math.abs(f.push)<.15)f.push=0}
}
class Duel{
 constructor(level,seed,send,practice=false){
   this.level=level;this.seed=seed>>>0;this.send=send||(()=>{});this.practice=practice;
   this.score=[0,0];this.round=1;this.best=0;this.parries=0;this.begin();
 }
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 begin(){
   this.edge=0;this.clutch=0;this.slip=null;this.f=[fighter(0),fighter(1)];this.clock=0;this.freeze=0;this.phase=this.practice?'fight':'ready';
   this.count=this.practice?0:84;this.ai={wait:24,order:{},loop:0,lastCut:-99,cycle:0};this.extra=false;
   this.events=[];this.last=null;this.reason='';this.win=-1;
   if(this.practice){this.parries=0;this.best=0;this.ai.wait=76;this.f[0].energy=100;this.f[1].x=388;this.f[0].x=252}
 }
 // The lesson reports whether a new light slash can still land before
 // stagger ends. An input takes one tick to start, then winds up.
 replyWindow(){
   const [a,b]=this.f;
   const delay=1+stats.cut.wind;
   const target={x:b.x,push:b.push};
   for(let i=0;i<delay;i++)knockback(target);
   const span=b.duration-delay,left=span-b.t;
   const reaches=steps=>Math.min(rightWall,target.x)-a.x-steps*forwardSpeed<=stats.cut.reach+stats.cut.travel;
   const inReach=reaches(0);
   // With a stationary staggered rival, each step closes more ground
   // than the remaining knockback. Check the last possible start too.
   const steps=Math.max(0,left-1);
   for(let i=0;i<steps&&target.push;i++)knockback(target);
   return {span,left,inReach,canClose:reaches(steps)}
 }
 // Can a tap on the next simulation tick connect before the defender
 // can act? Use the same link point and wind-up as advance.
 canLink(){
   const [a,b]=this.f,s=a.swing;
   if(this.phase!=='fight'||!s?.land||s.art||!a.combo||
      (a.state!=='cut'&&a.state!=='rise')||!(b.state==='hit'||b.state==='stun'))return false;
   const wait=Math.max(1,s.wind+s.live-a.t);
   return b.t+wait+(a.chain?finisherWind:stats.rise.wind)<b.duration
 }
 guardInRange(){
   const [a,b]=this.f,s=b.swing;
   // If the player stops and guards now, will the lunge reach?
   return b.x-a.x<=s.reach+s.travel*(1-ramp(b.t/s.wind))
 }
 // The heavy key changes only on a confirmed contact. This window
 // counts live ticks: the player can also commit during hit-stop.
 artWindow(){
   if(this.phase!=='fight')return 0;
   const [a,b]=this.f;
   if(this.oni){
     const e=this.last;
     if(e?.n===1&&e.type==='parry'&&b.state==='stun'&&
       ['idle','walk','guard'].includes(a.state)){
       // A 14-tick swing and the start tick must fit inside a 30-tick stun.
       return Math.max(0,15-b.t)
     }
   }else if(a.state==='cut'&&a.swing?.land&&b.state==='hit'){
     // Last 4 ticks are a gamble: a recovered opponent can still guard.
     return Math.max(0,11-(a.t-a.swing.wind))
   }
   return 0
 }
 // Only a blade actually crossing the dash opens a return. Hit-stop
 // and pause freeze the same clock used by the two key indicators.
 slipWindow(){
   if(!this.slip||this.phase!=='fight')return 0;
   const a=this.f[0];
   if(!['dash','idle','walk'].includes(a.state)||a.veil)return 0;
   return Math.max(0,14-(this.clock-this.slip.at))
 }
 evade(a,b){
   const s=b.swing;
   if(a.state!=='dash'||a.veil||a.t<2||a.t>8||!s||s.hit||
      b.t<s.wind||b.t>=s.wind+s.live||b.x-a.x>s.reach)return;
   // A blade cannot hit the same target again on a later active cel.
   s.hit=true;
   this.slip={at:this.clock,x:a.x,move:b.state};
   this.freeze=4;
   this.send('dash')
 }
 returnStroke(f,heavy){
   this.slip=null;f.buffer=null;
   this.attack(f,heavy?'crush':'rise');
   // Quick return fits even a light recovery. A delayed breaker
   // can be blocked or interrupted but strips a full guard on contact.
   Object.assign(f.swing,heavy?
     {art:'破浪',reply:2,wind:18,travel:40,power:this.oni?34:31,posture:108,stop:9,push:55}:
     {art:'流光',reply:1,wind:6,travel:28,power:16,stop:5,end:12})
 }
 signature(f){
   f.buffer=null;
   if(this.oni){
     this.attack(f,'crush');
     // Reach covers the deflection recoil. A launch resets spacing.
     Object.assign(f.swing,{art:'震岳',wind:14,travel:42,power:36,push:68,stop:9})
   }else{
     this.attack(f,'rise',1);
     // Trade the third cut for a disengage, only on a clean hit.
     Object.assign(f.swing,{art:'折霞',wind:7,power:18,push:27,stop:6,end:13})
   }
 }
 cancel(){this.f[0].buffer=null}
 // Coalesce repeats into a single command. If a later press slides
 // off, the earlier tap can still fire, but only on its original timer.
 releaseInput(source,cancelled=false){
   const f=this.f[0];
   let newer=null;
   for(let b=f.buffer;b;newer=b,b=b.prior){
     if(b.source!==source)continue;
     if(!cancelled)delete b.prior;
     else if(newer)newer.prior=b.prior;
     else f.buffer=b.prior||null;
     return
   }
 }
 queue(action,source){
   if(this.phase!=='fight'&&!(this.phase==='ready'&&this.count<10))return;
   const f=this.f[0],left=12;
   // Timers pause together in hit-stop. Only a light input can
   // chain before recovery. An impossible command must not replace it.
   if(action==='dash'&&f.cd>left)return;
   const s=f.swing;
   if(this.slipWindow()&&(action==='cut'||action==='crush')){
     action=action==='cut'?'swift':'breaker'
   }else if(action==='crush'&&this.artWindow())action='signature';
   if(s&&action!=='cut'&&action!=='signature'&&s.wind+s.live+s.end-f.t>left)return;
   const prior=f.buffer;
   f.buffer={action,left,source};
   if(prior?.action===action&&prior.source!==source)f.buffer.prior=prior
 }
 set(f,state){f.t=0;f.state=state;f.swing=null;if(f.retreating&&state!=='walk')f.retreating=false}
 attack(f,id,chain=0){
   const spec=stats[id];if(!spec)return;
   const fromRetreat=f.retreating&&id==='crush';
   this.set(f,id);f.chain=chain;f.attacks++;
   f.swing={wind:chain===2?finisherWind:spec.wind,live:spec.live,end:spec.end,power:spec.power,
     posture:spec.posture,push:spec.push,reach:spec.reach,travel:spec.travel,stop:spec.stop,
     stun:spec.stun,hit:false,land:false,fromRetreat:false};
   // The heavy fighter trades light-chain charge for a committed blow.
   if(this.oni&&!f.n&&id==='crush'&&!chain)f.swing.power+=6;
   if(fromRetreat){
     f.swing.fromRetreat=true;
     f.swing.wind=retreatWind
   }
   if(this.rules)this.rules.wind(this,f,id,chain,f.swing);
   if(id==='burst'){f.energy=0;this.send('super')}
   if(f.n===0){
     const a=this.ai;
     if(!chain){
       a.loop=id==='cut'?(this.clock-a.lastCut<=85?a.loop+1:1):0;
       a.lastCut=this.clock;a.bait=this.level===1&&a.loop>=3&&this.random()<.57
     }
   }
   this.send(id==='crush'?'slash':'swing')
 }
 // Use the committed endpoint, including the steps the opponent
 // still has to take. Never ask for a slash that can be walked out of.
 pursuitHint(){
   const [a,b]=this.f;
   if(this.phase!=='fight'||(!b.retreating&&!b.swing?.fromRetreat)||
      !['guard','idle','walk'].includes(a.state)||a.buffer)return '';
   const steps=b.retreating?this.ai.retreatTicks:0;
   const gap=Math.min(rightWall,b.x+steps*retreatStep)-a.x;
   const remaining=b.retreating?steps+retreatWind:b.swing.wind-b.t;
   const advance=Math.ceil(Math.max(0,gap-stats.cut.reach-stats.cut.travel)/forwardSpeed);
   // A cut takes one tick to start. It has to beat, not tie, the heavy.
   if(advance+1+stats.cut.wind>=remaining)return '';
   return advance?'前进':'轻斩'
 }
 // AI reads visible movement, then commits to the selected command until its next decision.
 brain(f,p){
   const a=this.ai,L=this.level,d=p.dir*(f.x-p.x),r=()=>this.random();
   if(this.practice==='lesson'){
     // No player-input reads. Approach, signal a real swing, then allow time
     // to reset. Teach the longer tell first, alternate after a parry.
     if(f.swing||f.state==='hit'||f.state==='stun')return {};
     if(--a.wait>0)return {};
     if(d>132)return {axis:-1};
     const action=this.parries&&a.cycle++%2===0?'cut':'crush';
     f.buffer={action,left:1};a.wait=72;return {}
   }
   if(this.practice)return {guard:this.practice==='block'};
   // At sword's length a blocked heavy pushes a stationary guard out
   // of light-slash range. When there is room, show at least eight
   // backward steps against a stationary guard. Commit to the number
   // of steps now so an approaching player can actually catch up.
   if(L===2){
     if(f.retreating||p.state==='guard'&&p.t>=10&&d<=174&&!f.swing&&
          ['walk','idle','guard'].includes(f.state)){
       if(!f.retreating){
         a.retreatTicks=d<155&&f.x<=rightWall-16?
           Math.min(26,Math.ceil((170-d)/retreatStep),Math.ceil((rightWall-f.x)/retreatStep)):0
       }
       f.buffer=null;a.wait=1;
       if(a.retreatTicks>0&&f.x<rightWall){
         a.retreatTicks--;
         f.retreating=true;
         return a.order={axis:1}
       }
       f.buffer={action:'crush',left:1};
       return a.order={}
     }
   }
   // A repeated opener becomes predictable. Observe the pose for five frames.
   if(L&&a.loop>=(L===1?3:2)&&p.state==='cut'&&p.t===5&&d<161&&!f.parryCD&&
       !f.swing&&!['stun','hit','dash'].includes(f.state)&&r()<(L===1?.70:.94)){
     f.buffer=null;a.wait=8;return a.order={guard:true}
   }
   // In the two harder ranks a habitual opener invites a riposte.
   // A short pause, dash, block or a different opener breaks the read.
   if(L&&a.loop>=(L===1?3:2)&&this.clock-a.lastCut<82&&d<177&&
      !f.swing&&!['hit','stun','dash'].includes(f.state)&&
      (p.state==='cut'||p.state==='crush'&&p.chain===2||p.state==='idle')&&
      !(p.swing&&p.t>=p.swing.wind&&!p.swing.land)&&!f.parryCD){
     if(L===2||a.bait){
       a.wait=1;f.buffer=null;
       return a.order=p.state==='cut'&&p.t>=5&&p.t<9?{guard:true}:{axis:d>151?-1:0}
     }
   }
   if(--a.wait>0)return a.order;
   a.wait=[18,12,7][L]+Math.floor(r()*[13,7,6][L]);
   const order=a.order={};
   function act(action){f.buffer={action,left:8}}
   if(f.swing){
     if(f.swing.land&&f.chain<2&&r()<[.27,.69,.92][L])act('cut');
     return order
   }
   const tell=p.swing&&p.t>=[12,7,4][L]&&p.t<p.swing.wind+1&&d<p.swing.reach+p.swing.travel+12;
   if(tell&&r()<[.14,.58,.82][L]){
     if(L===2&&p.state==='crush'&&p.t<12&&d<140)act('cut');
     else order.guard=true;
     return order
   }
   if(['hit','stun','dash'].includes(f.state))return order;
   if(p.state==='stun'&&d<148&&L)act('cut');
   else if(d>158){
     if(L&&d>211&&r()<.33)act('dash');else order.axis=-1;
   }else if(a.retreat>0){
     --a.retreat;order.axis=1
   }else if(f.energy>=100&&r()<.7)act('burst');
   else if(p.state==='guard'&&p.t>=10&&r()<[.3,.81,.93][L])act('crush');
   else if(L&&p.swing&&p.t>p.swing.wind+p.swing.live&&d<147)act('cut');
   else if(r()<[.37,.19,.13][L]){
     order.guard=r()<.62;if(!order.guard)order.axis=1
   }else if(d>146)order.axis=-1;
   else{
     const weight=p.state==='guard'||p.grit<60?.75:(this.round===2?.36:.22);
     act(r()<weight?'crush':'cut');
     if(L&&++a.cycle%3===0)a.retreat=1
   }
   return order;
 }
 advance(f,g,cmd){
   f.age++;f.t++;f.cd=Math.max(0,f.cd-1);f.parryCD=Math.max(0,f.parryCD-1);
   if(f.cool>0)f.cool--;else if(f.state!=='guard')f.grit=Math.min(100,f.grit+.55);
   if(f.tally>0){if(!--f.tally)f.combo=0}
   if(f.buffer&&--f.buffer.left<0)f.buffer=null;
   for(let b=f.buffer;b?.prior;b=b.prior){
     if(--b.prior.left<0)delete b.prior
   }
   if(f.veil)f.veil--;
   if(f.buffer?.action==='veil'&&f.energy>=50&&!f.swing&&f.state!=='dash'){
     this.set(f,'dash');f.energy-=50;f.cd=43;f.travel=-1;f.push=0;f.veil=30;
     f.buffer=null;g.combo=0;this.send('dash');return
   }
   knockback(f);
   if(!f.n&&this.slip){
     // Permit a press on the last lit frame before advancing the clock.
     const action=f.buffer?.action,age=this.clock-this.slip.at;
     if(age<=14&&(action==='swift'||action==='breaker')){
       this.returnStroke(f,action==='breaker');return
     }
     if(age>=14||!this.slipWindow()||cmd.guard&&f.state!=='dash')this.slip=null;
   }
   if(f.state==='hit'||f.state==='stun'){
     if(f.t<f.duration)return;
     // A new block or dash is now possible, even on this very tick.
     g.combo=0;
     this.set(f,'idle')
   }
   if(f.state==='dash'){
     if(f.t<=10)f.x+=f.travel*8;
     if(f.t<16)return;
     this.set(f,'idle')
   }
   if(!f.n&&f.buffer?.action==='signature'){
     if(this.oni||!f.swing||f.t>=f.swing.wind+f.swing.live){
       this.signature(f);return
     }
   }
   if(f.swing){
     const s=f.swing;
     if(f.t<=s.wind){
       f.x+=f.dir*s.travel*(ramp(f.t/s.wind)-ramp((f.t-1)/s.wind));
     }
     if(s.land&&!s.art&&f.t>=s.wind+s.live&&f.chain<2&&(f.state==='cut'||f.state==='rise')&&
       (f.buffer?.action==='cut'||(!f.buffer&&cmd.cut))){
       f.buffer=null;this.attack(f,f.chain?'crush':'rise',f.chain+1);return
     }
     if(f.t<s.wind+s.live+s.end)return;
     this.set(f,'idle')
   }
   const choice=f.buffer?.action||(!cmd.guard&&cmd.cut?'cut':null);
   if(choice){
     if(choice==='dash'&&!f.cd){
       if(!f.n)this.ai.loop=0;
       this.set(f,'dash');f.cd=43;f.travel=cmd.axis||f.buffer.axis||f.dir;f.buffer=null;this.send('dash');return
     }
     if(choice==='cut'||choice==='crush'||(choice==='burst'&&f.energy>=100)){
       this.attack(f,choice);f.buffer=null;return
     }
   }
   if(cmd.guard){
     if(f.state!=='guard'){
       this.set(f,'guard');f.fresh=!f.parryCD;f.parryCD=27
     }
     return
   }
   if(cmd.axis){
     if(f.state!=='walk')this.set(f,'walk');
     const dx=cmd.axis*(cmd.axis===f.dir?forwardSpeed:2.18)*(f.n?[.62,.83,.95][this.level]:1)
     f.x+=dx;
   }else if(f.state!=='idle')this.set(f,'idle')
 }
 space(){
   let [a,b]=this.f;
   const left=68+this.edge,right=rightWall-this.edge;
   a.x=clamp(a.x,left,right-60);b.x=clamp(b.x,left+60,right);
   if(b.x-a.x<88){
     // A lunge ends on approach. Only an actual hit can launch the other fighter.
     const moving=f=>f.state==='dash'||f.state==='walk'||!!f.swing&&f.t<=f.swing.wind;
     let x=moving(a)&&!moving(b)?b.x-88:moving(b)&&!moving(a)?a.x:(a.x+b.x-88)/2;
     a.x=clamp(x,left,right-88);b.x=a.x+88
   }
 }
 valid(f,g){
   const s=f.swing;if(!s||s.hit||f.t<s.wind||f.t>=s.wind+s.live)return false;
   if(g.state==='dash'&&(g.veil>=15||g.t>=2&&(g.t<=8||!g.n&&this.lamps?.id===3)))return false;
   return (g.x-f.x)*f.dir<=s.reach
 }
 contact(f,g){
   const s=f.swing;s.hit=true;
   const move=f.state,strong=move==='crush'||move==='burst';
   let type='hit',damage=s.power,boost=0;
   const defense=g.state==='guard'&&!g.fresh&&g.t<8?'repeat':g.swing?'attack':g.state;
   const pierce=this.lamps?.id===3&&!f.n&&this.clock-this.lamps.dash<=60;
   if(!pierce&&g.state==='guard'&&g.fresh&&g.t<8){
     type='parry';damage=0;g.energy+=36;g.perfect++;g.grit=Math.min(100,g.grit+18);
     if(!g.n){this.parries++;this.ai.loop=0}
     this.set(f,'stun');f.duration=30;f.buffer=null;f.push=-f.dir*18;g.fresh=false
   }else if(!pierce&&g.state==='guard'&&g.grit>s.posture){
     type='guard';damage=strong?3:0;g.grit-=s.posture;g.cool=60;g.blocks++;
     if(!g.n)this.ai.loop=0;
     g.energy+=10;g.push=f.dir*(strong?21:6);g.brace=6;
   }else{
     const broken=g.state==='guard';
     if(broken){type='break';g.grit=0;g.cool=70;boost=16}
     else if(g.swing&&g.t<g.swing.wind){type='counter';damage+=3}
     this.set(g,broken?'stun':'hit');g.buffer=null;g.duration=s.stun+boost;g.push=f.dir*s.push;
     g.energy+=13;f.combo++;f.top=Math.max(f.top,f.combo);if(!f.n)this.best=Math.max(f.top,this.best);
     f.tally=33;s.land=true;g.combo=g.tally=0;
   }
   const gain=this.oni&&!f.n?(move==='crush'&&!f.chain?26:10):16;
   f.energy=clamp(f.energy+(move==='burst'?0:s.land?gain:5),0,100);g.energy=clamp(g.energy,0,100)
   g.hp-=damage;
   this.freeze=type==='parry'?8:type==='guard'?3:s.stop;
   const ev={type,move,strong,damage,x:g.x-f.dir*(type==="guard"||type==="parry"?34:16),y:-63,n:f.n,combo:s.land?f.combo:0,at:this.clock};
   if(this.rules){
     this.rules.contact(this,ev,f,g);
     // A close call on the first frame of guard pays back half a rescue.
     // No random damage or changes to the timing of the next attack.
     if(f.n&&type==='parry'&&g.t===0){
       ev.precise=true;g.energy=Math.min(100,g.energy+14);
       if(g.hp<=40){this.clutch=50;g.energy=Math.min(100,g.energy+25)}
     }
   }
   if(f.n&&s.land)this.slip=null;
   if(s.art&&s.land){
     ev.art=s.art;
     if(s.reply){
       ev.reply=s.reply;
       if(s.reply===1)f.energy=Math.min(100,f.energy+20)
     }else if(move==='rise')f.push=-39;
   }
   if(this.form?.crossing&&!f.n){
     const test=this.form;
     // Only confirmed returns score. Normal strikes, guard chip or a
     // time lead cannot substitute for the third mark.
     if(ev.reply){
       const gain=Math.min(ev.reply,3-test.marks);
       test.marks+=gain;ev.mark=gain;test.at=this.clock;
       test.returns.push(ev.art)
     }
     g.hp=g.scar=Math.ceil(g.capacity*(3-test.marks)/3);
     ev.damage=0;test.open=test.marks===3
   }else if(this.form&&!f.n){
     if(ev.art===this.form.required&&!this.form.open){
       // The broken seal takes one third of the opponent's starting
       // vitality. Leave time to close the launch gap and start a combo.
       this.form.open=true;ev.unseal=true;
       const shell=Math.min(Math.max(0,g.hp),Math.ceil(g.capacity/3));
       g.hp-=shell;ev.damage+=shell;
       g.duration=54;this.form.broken=this.clock
     }
     // The last point belongs to the seal. Do not announce a spurious KO.
     if(!this.form.open&&g.hp<1){
       ev.damage-=1-g.hp;g.hp=1;ev.sealed=true
     }
   }
   if(this.lamps)this.lamps.contact(this,ev,f);
   g.hp=Math.max(0,g.hp);
   if(this.practice==='lesson'){
     ev.defense=defense;
     // Only reward a confirmed hit in the opening created by the parry.
     if(!f.n&&s.land&&((this.last?.type==='parry'&&defense==='stun')||
        (ev.combo>1&&this.last?.riposte)))ev.riposte=true;
     else if(!f.n&&s.land&&this.last?.type==='parry'&&this.clock-this.last.at<55)ev.late=true
   }
   this.last=ev;this.events.push(ev);
   this.send(type==='hit'||type==='counter'?strong?'heavy':'hit':type);
 }
 finish(n,reason){
   this.f[1].retreating=false;
   this.win=n;this.reason=reason;this.score[n]++;
   this.phase='end';this.count=110;this.cancel();this.send('ko');
   // Hold contact through hit-stop. Switch poses only on the first moving frame.
 }
 tick(player={}){
   const [a,b]=this.f;
   // Sample buffered dash directions even during the countdown and
   // hit-stop. Only simulation steps in advance consume their lifetime.
   if(a.buffer?.action==='dash'&&player.axis)a.buffer.axis=player.axis;
   for(const f of this.f)f.scar=Math.max(f.hp,f.scar-.55);
   if(this.freeze>0){this.freeze--;return}
   if(this.phase==='ready'){if(!--this.count)this.phase='fight';return}
   if(this.phase==='end'){
     if(this.count===110){this.set(this.f[1-this.win],"ko");this.set(this.f[this.win],"victory")}
     a.t++;b.t++;
     const loser=this.f[1-this.win];loser.x+=loser.push*.23;loser.push*=.77;this.space();
     if(!--this.count){
       if(this.single||this.score[this.win]===2){this.phase='result';this.send(this.win?'lose':'win')}
       else{this.round++;this.begin();this.send('round')}
     }
     return
   }
   if(this.phase!=='fight')return;
   this.clock++;
   if(this.clutch)this.clutch--;
   if(!this.practice)this.edge=clamp((this.clock-1800)/16,0,170);
   let cmd;
   if(this.pilot){
     const orders=this.pilot(this.clock,a,b);
     if(orders[0])player=orders[0];
     cmd=orders[1]
   }else cmd=this.brain(b,a);
   for(let f of this.f)if(f.brace)f.brace--;
   const xa=a.x,xb=b.x;
   this.advance(a,b,player);this.advance(b,a,cmd);this.space();
   // Advance the gait only by the distance covered after collision resolution.
   for(const f of this.f)if(f.state==='walk'){
     const dx=f.x-(f.n?xb:xa);
     f.stride+=dx*f.dir;
     if(Math.abs(dx)<.001)this.set(f,'idle')
   }
   this.evade(a,b);
   const aa=this.valid(a,b),bb=this.valid(b,a);
   if(aa&&bb&&a.swing.power===b.swing.power){
     const move=a.state;
     for(const f of this.f){f.push=-f.dir*22;this.set(f,'hit');f.duration=12;f.combo=0}
     this.freeze=5;this.send('guard');this.last={type:'clash',move,damage:0,x:(a.x+b.x)/2,y:-64,n:0,at:this.clock};this.events.push(this.last)
   }else if(aa&&(!bb||a.swing.power>b.swing.power))this.contact(a,b);
   else if(bb)this.contact(b,a);
   if(this.practice){
     // Show a lethal blow through hit-stop before resetting the practice bar.
     for(const f of this.f)if(!f.hp){
       if(this.freeze&&this.last?.n===1-f.n){this.set(f,'stun');f.duration=35}
       // Refill on the first moving tick. A follow-up during stagger
       // must deal real damage instead of retriggering a lethal hit at zero.
       else f.hp=f.scar=150
     }
     if(!a.swing&&!a.tally)a.energy=100;
     // Recover between exchanges. A global timer could erase the damage
     // on the very frame the blade landed.
     if(this.last&&this.clock-this.last.at>=96&&!a.swing&&!b.swing){
       for(const f of this.f)f.hp=f.scar=150
     }

     return
   }
   if(!a.hp||!b.hp)this.finish(a.hp?0:1,'击倒');
   else if(this.form&&!this.form.open&&this.clock>=5940)this.finish(1,'印未破');
   else if(this.lamps&&this.clock>=5940)this.finish(1,'灯尽');
   else if(this.clock>=5940){
     if(a.hp===b.hp)this.extra=true;
     else this.finish(a.hp>b.hp?0:1,this.extra?'决胜一击':'判定')
   }
 }
}
root.Duel=Duel;
})(typeof window==='undefined'?module.exports:window);
