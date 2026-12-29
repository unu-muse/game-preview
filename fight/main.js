(function(){
'use strict';
const canvas=document.getElementById('arena'),c=canvas.getContext('2d'),host=window.dy,S=window.DuskSound,P=window.Poses;
// Register synchronously, before requesting the first assets.
const dy=window.dy||{deferFeedReady(){return ()=>{}}};
const ready = dy.deferFeedReady();
const ink='#191226',dark='#2d1c37',red='#db342b',paper='#fff4cf',gold='#ffcb69',ice='#7af3ff';
const levels=['入门','武者','宗师'], stages=['夕照楼','月下泉','焰之城'];
const src={fox2:'art/fox2.png',oni2:'art/oni2.png',v0:'art/vert0.png',v1:'art/vert1.png',v2:'art/vert2.png',fox:'art/fox.png',oni:'art/oni.png',logo:'art/logo.png',s0:'art/stage0.png',s1:'art/stage1.png',s2:'art/stage2.png'};
const img={},failed={},waiting={};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let safe=null,feed=!!host,hidden=false,reported=false,muted=false,reduce=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let W,H,left,right,top,bottom,iw,ih,mx,my,dpr,U,tall,scale,floor,cam=320,cameraWidth=0;
let mode='menu',prior='menu',difficulty=1,stage=0,match=null;
let buttons=[],keys={},hands={},hover='',impulse={},lastT=null,bank=0,life=0;
let pulse={},pressSerial=0;
let recoil=[],slashes=[[],[]],gait=[],steps=[];
let sparks=[],shake=0,flash=0,callout=null,notice=null,seed=234;
function load(id){
 if(img[id]||waiting[id])return;
 waiting[id]=true;delete failed[id];
 const im=new Image();
 im.onload=()=>{img[id]=im;delete waiting[id]};
 im.onerror=()=>{delete waiting[id];failed[id]=true};
 im.src=src[id]
}
for(const k of ['fox','oni','logo'])load(k);
const menuView=()=>mode==='menu'||feed||mode==='guide'&&prior==='menu'||panels.includes(mode)&&mode!=='brief';
const backdrop=i=>(tall?'v':'s')+i;
function prepare(){
 const home=menuView();
 load(backdrop(home?0:stage));
 if(!home){
   load('fox2');load('oni2');
   if(stage<2)load(backdrop(stage+1))
 }
}
const available=()=>img.fox&&img.oni&&img.logo&&img[backdrop(menuView()?0:stage)]&&
 (menuView()||img.fox2&&img.oni2);
function clear(nextRound=false){
 // The arena keeps its controls between rounds. Follow only fingers and
 // keys still physically down, never a queued tap or a one-shot move.
 if(nextRound){
   const continuous=['left','right','guard','cut'];
   for(const id in hands)if(!continuous.includes(hands[id].id))delete hands[id];
   for(const key in keys)if(!continuous.includes(keys[key]))delete keys[key]
 }else{hands={};keys={}}
 impulse={};pulse={};hover='';buttons=[];match?.cancel()
}
function layout(){
 W=window.innerWidth;H=window.innerHeight;if(!W||!H)return;
 dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 const s=window.getComputedStyle?.(canvas);
 const pad=k=>parseFloat(s?.getPropertyValue('--'+k))||0;
 left=pad('l');right=W-pad('r');top=pad('t');bottom=H-pad('b');
 if(host){
   const a=safe?.safeArea;
   const inset=H>W?(feed?.20:.12):.10;
   left=a?.left??W*inset;right=Math.min(a?.right??W*(1-inset),W-44);
   top=a?.top??H*.15;bottom=Math.min(a?.bottom??H*.84,H*(feed?.77:.865));
   for(const b of safe?.avoidAreas||[]){
     if(b.top>=bottom||b.bottom<=top)continue;
     if(b.left>W*.62)right=Math.min(right,b.left-6);
     else if(b.right<W*.38)left=Math.max(left,b.right+6);
     else if(b.top>H*.5)bottom=b.top-5;
     else top=b.bottom+5
   }
   top+=4;bottom-=6;left+=3;right-=3
 }
 iw=right-left;ih=bottom-top;mx=(left+right)/2;my=(top+bottom)/2;
 tall=ih>iw*1.13;U=tall?Math.min(iw/340,ih/535):Math.min(iw/560,ih/360);
 clear();prepare();bank=0;lastT=null
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function poly(p,color){
 c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.fillStyle=color;c.fill()
}
function line(p,color,n=1){
 c.strokeStyle=color;c.lineWidth=n;c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.stroke()
}
function text(s,x,y,n,color=paper,w=999,stroke=0){
 c.font='900 '+n+'px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 if(stroke){c.strokeStyle=ink;c.lineWidth=stroke;c.strokeText(s,x,y,w)}
 c.fillStyle=color;c.fillText(s,x,y,w)
}
function at(x,y,s=1){c.save();c.translate(x,y);c.scale(s,s)}
function diamond(x,y,n,col){poly([[x-n,y],[x,y-n],[x+n,y],[x,y+n]],col)}
function cutBox(x,y,w,h,r,col){
 let l=x-w/2,t=y-h/2,a=l+w,b=t+h;
 poly([[l+r,t],[a-r,t],[a,t+r],[a,b-r],[a-r,b],[l+r,b],[l,b-r],[l,t+r]],col)
}
function key(id,x,y,w,h){
 buttons.push({id,x,y,w,h})
}
function hit(x,y){
 return buttons.find(b=>Math.abs(x-b.x)<b.w*.5&&Math.abs(y-b.y)<b.h*.5)?.id||''
}
const on=id=>Object.values(hands).some(p=>p.id===id)||Object.values(keys).includes(id);
function plate(x,y,w,h,hot,focused=false){
 const edge=focused?'#fff6ac':hot?'#ffdf8c':'#d5995d';
 cutBox(x,y+2,w+3,h+4,7,'#130e21');cutBox(x,y,w,h,6,edge);
 cutBox(x,y,w-3,h-3,5,hot?'#731934':'#161124');
 cutBox(x,y-1,w-6,h-7,4,hot?(focused?'#ff5b2b':'#d93927'):(focused?'#62384d':'#342037'));
 box(x-w/2+7,y-h/2+3,w-14,1.5,hot?'#ff9961':'#75516a');
 box(x-w/2+7,y+h/2-5,w-14,1.5,hot?'#992233':'#24182c');
 for(let s of [-1,1])diamond(x+s*(w/2-5),y,1.7,gold)
}
function button(id,x,y,w,h,s,hot=false,n=15,z=U){
 const minHeight=mode==='menu'&&['start','dojo','guide'].includes(id)?Math.min(42*z,42):Math.min(41*z,42);
 key(id,x,y,w*z,Math.max(h*z,minHeight));at(x,y+(on(id)?2*z:0),z);plate(0,0,w,h,hot,on(id)||id===hover);
 text(s,0,-1,n,paper,w-15,hot?2.3:0);c.restore()
}
function icon(id,x,y,size){
 const zone=Math.min(Math.max(size,42),47*U);key(id,x,y,zone,zone);at(x,y,size/34);
 cutBox(0,1,31,31,5,ink);cutBox(0,0,30,30,5,id===hover?paper:gold);cutBox(0,0,27,27,4,'#341d33');
 if(id==='mute'){
   poly([[-10,-3],[-6,-3],[-1,-8],[-1,8],[-6,3],[-10,3]],paper);
   if(muted){line([[3,-3],[9,3]],paper,2);line([[3,3],[9,-3]],paper,2)}
   else for(let s of [4,8])line([[s-1,-s*.8],[s+1,0],[s-1,s*.8]],paper,1.7)
 }else{box(-6,-7,4,14,paper);box(2,-7,4,14,paper)}
 c.restore()
}
const closeWidth=334;
const framingWidth=gap=>Math.max(closeWidth,gap+222);
function drawStage(id,menu){
 // Reserve flat floor below the fighters. For short or narrow screens independently compose sky and foreground.
 floor=top+ih*(tall?(menu?.587:.611):.768);
 const minWidth=tall?closeWidth:508;
 const heightLimit=ih/(tall?378:337);
 const size=menu?Math.min(iw/(tall?339:465),ih/(tall?357:264)):
   Math.min(iw/Math.max(minWidth,cameraWidth||framingWidth(match.f[1].x-match.f[0].x)),heightLimit);
 scale=size;
 const shakeK=reduce?0:shake*.52;
 const worldCenter=menu?320:cam;
 // Both projections preserve circles and the depth of the deck at the fighters' feet.
 const b=img[backdrop(id)];
 const xoff=shakeK,yoff=-Math.abs(shakeK)*.21;
 const bw=tall?1200:2560,bh=tall?2226:1440,foot=tall?1266:1112;
 const ratio=Math.max((W+12)/bw,(floor+6)/foot);
 const worldW=ratio*bw;
 const center=clamp(mx+(320-worldCenter)*size*.13,W-worldW/2+5,worldW/2-5);
 const x=center-worldW/2;
 const base=floor-ratio*foot;
 c.imageSmoothingEnabled=true;
 // Keep the horizon and the feet together on all aspect ratios.
 const yScale=ratio;
 const edge=foot+(tall?115:40);
 const seam=floor+(edge-foot)*yScale;
 c.drawImage(b,0,0,bw,edge,x+xoff,base+yoff,worldW,edge*yScale);
 const h=Math.max(H-seam+6,(bh-edge)*yScale);
 if(seam<H+4)c.drawImage(b,0,edge-1,bw,bh-edge+1,x+xoff,seam-yScale+yoff,worldW,h+yScale);
 // Choose one sampling mode per viewport. Changing filters during a
 // lunge makes every edge jump at the threshold.
 c.imageSmoothingEnabled=dpr*Math.min(iw/minWidth,heightLimit)<1.55;
 if(!reduce){
  for(let i=0;i<27;i++){
   let t=(life*(.35+(i%4)*.084)+i*73)%480;
   const sx=(i*49+t*.41+5*Math.sin(i+t*.024))%660-10;
   const sy=id===2?321-t*.73:(t*.74)-22;
   const X=sx*W/640,Y=sy*H/360;
   c.globalAlpha=.34+.42*(i%5)/5;at(X,Y,U*(.65+(i%3)*.29));c.rotate(t*.044+i);
   poly([[-3,0],[0,-1.3],[3,-.5],[1,1]],id===0?(i%2?'#ffdea0':'#b72134'):id===1?'#9bffff':'#ffcc36');c.restore()
  }
  c.globalAlpha=1
 }
 // The distant scenery absorbs the jolt. The blade, contact point and
 // planted feet stay on the same pixels for the whole impact hold.
 if(!menu){at(mx,floor,size);c.translate(-cam,0)}
}
// Choose a hand-drawn recovery whose first cel is closest to the actual pose
// at interruption. The blade's position matters more than the nearest angle.
const recoilSets=prefix=>Object.keys(P).filter(k=>k.startsWith(prefix)).map(k=>P[k]);
const reels=recoilSets('reel'),buckles=recoilSets('buck');
function recovery(p,sets){
 let best,dist=Infinity;
 const palm=1,tip=3,head=5;
 for(const seq of sets){
   const q=seq[0];
   const distance=i=>(q[i]-p[i])**2+(q[i+1]-p[i+1])**2;
   const d=distance(tip)+2*distance(palm)+5*distance(head);
   if(d<dist){dist=d;best=seq}
 }
 return best
}
function walkPose(f){
 const start=gait[f.n];
 const step=Math.round((f.stride-start.stride)/2);
 const t=((start.phase+step)%24+24)%24;
 if(f.t<3&&Math.abs(step)<=2){
   if(!step)return P.cut[0];
   return P.step[(step>0?0:2)+Math.abs(step)-1]
 }
 return P.walk[t]
}
// Every attack strip ends in four active frames and six recovery
// frames. The finisher has one drawing per tick up to contact.
const contactIndex=key=>P[key].length-10;
const windupTicks=f=>f.swing.wind-(contactIndex(f.state)-5);
const chargeKeys=P.charge.length*2+1;
function liftIndex(p){
 if(P.lower0.includes(p))return 0;
 if(P.lower1.includes(p))return 1;
 return P.lift.indexOf(p)
}
function lowering(f,grip){
 if(f.state!=='walk')return P.lift[grip];
 const step=Math.round((f.stride-gait[f.n].stride)/2);
 if(!step)return P.lift[grip];
 const i=(step>0?0:2)+Math.min(2,Math.abs(step))-1;
 return (grip?P.lower1:P.lower0)[i]
}
const bindIndex=gap=>clamp(Math.round((gap-88)/8),0,P.bind.length-1);
const lowIndex=k=>Math.min(P.lowBind.length-1,Math.floor((k+1)/3));
// Set up the last two drawings from visible spacing and the remaining
// travel. The actual hit, block or miss is still decided by the duel.
const riseRange=gap=>gap<100?0:gap<116?1:2;
function approach(f,s){
 const left=s.wind-f.t;
 if(left>2||left<1)return;
 const g=match.f[1-f.n],other=g.swing;
 const clash=other&&!other.hit&&other.power===s.power&&other.wind-g.t===left;
 const guarding=g.state==='guard'&&(g.grit>s.posture||g.fresh&&g.t+left<8);
 const remaining=(m,n)=>m.travel*Math.cos(n/m.wind*Math.PI/2);
 const gap=Math.max(88,Math.abs(f.x-g.x)-remaining(s,f.t)-(clash?remaining(other,g.t):0));
 if(gap>s.reach)return;
 if(f.state==='rise'){
   // At longer range transfer the weight forward one cel sooner.
   if(left===2)return gap>=108?P.gather[2]:undefined;
   if(guarding)return P.scoop[lowIndex(bindIndex(gap))];
   return gap<116?P.gather[riseRange(gap)]:P.rise[6]
 }
 if(clash)return left===1||f.state!=='burst'?P.cut[6]:undefined;
 // Shorten the wind-up before the weapon can pass through the mask.
 // The wrist stays low on the lunging attack. At sword's length the
 // final two frames of the unimpeded stroke can play in full.
 if(f.state==='burst'){
   if(left===1&&gap<126)return P.brake[gap<105?0:1];
   return
 }
 const light=f.state==='cut';
 if(gap<108){
   if(left===2)return light?P.finish[9]:P.crush[7];
   if(other&&gap<98&&g.t>=other.wind-3)return P.crush[7];
   return P.cover[gap<100?0:1]
 }
 if(gap<126){
   if(left===2)return light?P.cut[6]:P.crush[7];
   return other&&gap<117?P.cover[1]:P.finish[10]
 }
 if(guarding&&left===1&&f.chain===2)return P.finish[10]
}
// At close range the edge meets the body earlier in the same arc.
// Continue the descent after hit-stop. A parry takes its own recoil path.
function followThrough(f,prior,gap){
 if(f.state==='rise'){
   const k=riseRange(gap);
   if(k===0)return [P.drive[0],P.drive[2]];
   if(k===1)return [P.drive[1]];
   return
 }
 if(f.state==='burst'){
   if(P.brake.includes(prior))return [P.bind[gap<102?5:6],P.burst[10]];
   return
 }
 if(f.state!=='cut'&&f.state!=='crush')return;
 if(!P.cover.includes(prior)&&prior!==P.finish[10]&&prior!==P.crush[7]&&prior!==P.cut[6])return;
 const light=f.state==='cut';
 const strike=P.bind[gap<96?5:gap<108?6:7];
 if(light)return [strike,P.cut[8]];
 return gap<108?[strike,P.bind[7],P.crush[9]]:[strike,P.crush[9]]
}
function breath(strip,f){
 return strip[reduce?0:Math.floor((f.age+f.n*33)/6)%strip.length]
}
function pose(f){
 if(f.t==null)return breath(P.menu,f);
 // Stagger the two preparations. Both points settle before input opens.
 if(!reduce&&match.phase==='ready'){
   const remaining=match.count-(f.n?16:12);
   if(remaining>18)return P.menu[0];
   if(remaining>0)return P.ready[6-Math.ceil(remaining/3)]
 }
 const r=recoil[f.n];
 if(r&&r.owner===f&&r.state===f.state){
   if(r.through&&r.swing===f.swing){
     const p=r.through[f.t-f.swing.wind];
     if(p)return p
   }
   if(r.block&&r.swing===f.swing){
     const dt=f.t-r.since;
     return r.block[Math.min(dt,r.block.length-1)]
   }
   if(r.braced&&f.t-r.since<4)return r.braced;
   if(r.fall){
     // Continue the interrupted recoil after the freeze. Join the fall at
     // the matching shoulder position, with the same planted feet.
     const i=f.t+r.offset;
     if(i<r.cells.length)return r.cells[i];
     return P.fall[Math.min(P.fall.length-1,r.fall+Math.floor((i-r.cells.length)/2))]
   }
   if(r.draw){
     // Rejoin when a normal wind-up reaches the overhead pose.
     const keys=f.state==='crush'?chargeKeys:5;
     const span=Math.ceil(windupTicks(f)*(keys-1)/keys);
     if(f.t<span)return r.draw[Math.floor(f.t*r.draw.length/span)]
   }
   if(r.lower>=f.t)return lowering(f,r.lower-f.t);
   if(r.contact&&f.t===0)return r.contact;
   const cell=r.cells?.[f.t-(r.contact?1:0)];
   if(cell)return cell;
   if(f.state==='hit'){
     const start=r.cells.length+(r.contact?1:0);
     const k=Math.floor((f.t-start)*P.hit.length/Math.max(1,f.duration-start));
     return P.hit[clamp(k,0,P.hit.length-1)]
   }
 }
 let key=f.state,k=0,t=f.t;
 if(f.swing){
  const a=f.swing;
  const intercept=approach(f,a);
  if(intercept)return intercept;
  if(f.chain===2)key='finish';
  const contact=contactIndex(key);
  if(key==='finish'&&t<a.wind)return P.finish[Math.floor(t*contact/a.wind)];
  const windup=windupTicks(f);
  if(key==='crush'&&t<windup){
    const half=Math.floor(t*chargeKeys/windup);
    return half%2?P.charge[(half-1)/2]:P.crush[half/2]
  }
  k=t<windup?Math.min(4,Math.floor(t*5/windup)):
    t<a.wind?contact+t-a.wind:t<a.wind+a.live?contact+Math.floor((t-a.wind)*4/a.live):
    contact+4+Math.min(5,Math.floor((t-a.wind-a.live)*6/a.end));
 }else if(key==='idle'){
   // Do not splice an arbitrary breath into a one-tick gap between two attacks.
   // The opener and last recovery cel share this neutral pose.
   if(f.age>t&&t<6)return P.cut[0];
   if(f.age===t)return breath(P.idle,f);
   k=reduce?0:Math.floor((t-6)/6)%12
 }
 else if(key==='walk')return walkPose(f);
 else if(key==='guard'){
   // Don't lift the point, lower it and immediately lift it again.
   // Set the guard on the approaching edge just before it arrives.
   const g=match.f[1-f.n],s=g.swing;
   if(!f.brace&&s&&!s.hit&&g.t<s.wind&&g.t>=s.wind-2&&
      Math.abs(g.x-f.x)<=s.reach+s.travel*Math.cos(g.t/s.wind*Math.PI/2)){
     return g.t===s.wind-1?P.check[0]:P.lift[1]
   }
   k=f.brace?1:0
 }
 else if(key==='stun'){
   const remaining=f.duration-t;
   if(remaining<=4)return P.stand[4-remaining];
   k=Math.floor(t/7)%2
 }
 else if(key==='dash')k=t<=5?t:t<=11?5+Math.floor((t-5)/3):t-4;
 else if(key==='hit')k=Math.min(t,P.hit.length-1);
 else if(key==='ko')return P.fall[Math.min(P.fall.length-1,Math.floor((t-1)/2))];
 else if(key==='victory'){
   if(t<=28)return P.salute[t<6?t-1:Math.min(16,5+Math.floor((t-6)/2))];
   k=Math.floor((t-29)/16)%2
 }
 return P[key][k]
}
// A lunge can be cut short by a wall, a guard or the other fighter.
// Drive the two soles with distance travelled after collision resolution.
// Between push-off and transfer, only the leading leg moves in world space.
// Then it bears the weight while the other shoe catches up.
function advanceFeet(f,b,opponent){
 const n=f.n;
 const rush=f.state==='dash',s=f.swing;
 let step=steps[n];
 if((rush||s)&&!f.t){
   const reverse=rush&&f.travel!==f.dir;
   const travel=rush?80:s.travel;
   const room=reverse?(f.n?572-f.x:f.x-68):Math.abs(opponent.x-f.x)-88;
   // Shorten a blocked lunge to its actual runway. If the fighters
   // are already touching, wait for the first real displacement.
   const run=room>.01?Math.min(room,travel):Math.min(32,travel);
   const length=run/Math.ceil(run/48);
   // Transfer on a whole dash tick. With a five-tick stride the
   // leading foot lands on tick three, the trailing one on tick five.
   const pivot=rush&&length>=32?8*Math.round(length/16)/length:.5;
   step=steps[n]={length,reverse,pivot,progress:0,front:0,back:0,up:0,lift:0}
 }
 if(!step)return;
 const delta=(f.x-b.x)*f.dir*(step.reverse?-1:1);
 if((rush||s)&&delta>.001&&f.t<=(rush?10:s.wind)){
   // When the whole dash fits in one tick, anchor the trailing
   // shoe until arrival. When retreating this is the front shoe.
   if(step.length<=8.001&&delta>=step.length-.01){
     step.front=step.reverse?delta:0;step.back=step.reverse?0:-delta;
     step.up=step.lift=0;step.settle=null;
     return
   }
   const w=step.length;
   step.progress=(step.progress+delta)%w;
   step.settle=null;
   const t=step.progress/w;
   const lead=Math.min(1,t/step.pivot),trail=Math.max(0,(t-step.pivot)/(1-step.pivot));
   // At dash speed a full ease-in/ease-out would place nearly an
   // entire stride in one picture. Spread it over the moving cels.
   const ease=rush?0:f.state==='burst'?.24:1;
   const move=u=>w*(u+ease*u*(1-u)*(2*u-1)-t);
   const rise=u=>Math.min(7,w*.31)*Math.sin(Math.PI*u);
   step.front=step.reverse?-move(trail):move(lead);
   step.back=step.reverse?-move(lead):move(trail);
   step.up=rise(step.reverse?trail:lead);
   step.lift=rise(step.reverse?lead:trail);
 }else if(f.t){
   // Set down the raised foot first if travel was interrupted, then
   // return the supporting foot under the hips. Never move in hit-stop.
   if(!step.settle){
     const front=step.up>step.lift||(!step.lift&&Math.abs(step.front)>=Math.abs(step.back));
     const x=front?'front':'back',y=front?'up':'lift';
     if(Math.max(Math.abs(step[x]),step[y])<.001){
       if(!s&&!rush)steps[n]=null;
       return
     }
     // Complete one foot before lifting the other. Even a short
     // adjustment needs an airborne cel between planted positions.
     step.settle={x,y,dx:step[x],h:step[y],i:0,duration:Math.max(2,Math.ceil(Math.abs(step[x])/5))}
   }
   const a=step.settle,u=++a.i/a.duration;
   step[a.x]=a.dx*(1-u);
   step[a.y]=Math.max(a.h*(1-u),Math.min(5,1+Math.abs(a.dx)*.5)*Math.sin(Math.PI*u));
   if(u>=1){step[a.y]=0;step.settle=null}
 }
}
function stamp(n,p){
 const sheet=page=>page?(side(n)?img.oni2:img.fox2):(side(n)?img.oni:img.fox);
 if(p.length>14){
   const a=steps[n];
   // Hip armour covers the small difference between adjacent knee
   // bends. Place each tile at the actual ankle, not the nearest hip.
   function leg(near,x,lift){
     // The far bank covers offsets 14..53, the near bank 21..63.
     const col=clamp(Math.round(((near?p[14]-x:x-p[14])-(near?21:14))/3),0,near?14:13);
     const row=clamp(Math.round((41-p[15]-lift-20)/3),0,8);
     const cell=window.Legs[(near?14*9:0)+9*col+row];
     const [page,u,v,w,h,ox,oy]=cell;
     c.drawImage(sheet(page),u,v,w,h,x+ox,oy-Math.round(lift),w,h)
   }
   leg(false,29+(a?.front||0),a?.up||0);
   leg(true,-30+(a?.back||0),a?.lift||0)
 }
 c.drawImage(sheet(p[7]),p[8],p[9],p[10],p[11],p[12],p[13],p[10],p[11])
}
// A blocked cut stops on the raised weapon. During hit-stop the tips,
// wrists and contact flash must describe the same pair of crossed blades.
function checkedSwing(f,g,event){
 const k=bindIndex(Math.abs(f.x-g.x)),low=event.move==='rise';
 const contact=low?P.lowBind[lowIndex(k)]:P.bind[k];
 const bounce=low?[P.rebound[lowIndex(k)],P.deflect[lowIndex(k)],P.guard[0]]:
   [P.repel[Math.round(k/2)],P.deflect[Math.round(k/4)],P.guard[0]];
 if(event.type==='parry'){
   // Knock the weapon up first. Only then let the wrist go slack.
   return {owner:f,state:f.state,contact,clash:true,cells:[...bounce,...P.buck1]}
 }
 // The combat model is still in recovery. Don't re-enter the live
 // follow-through or the blade will swing through a successful block.
 return {owner:f,state:f.state,swing:f.swing,since:f.t,block:[contact,...bounce,
   P.guard[0],P.lift[1],P.lift[1],P.lift[0],P.lift[0],P.cut[0]]}
}
// Preserve the actual strike through hit-stop, even after the combat model
// has taken away the active hitbox. No rendering state feeds back into combat.
function animateContact(m,before){
 for(const f of m.f){
   const n=f.n,b=before[n];
   if(f!==b.owner)continue;
   advanceFeet(f,b,m.f[1-n]);
   if(f.state==='walk'&&b.state!=='walk'){
     gait[n]={stride:b.stride,phase:f.stride>b.stride?18:6}
   }
   const e=m.events[0];
   if(e?.type==='clash'){
     recoil[n]={owner:f,state:f.state,contact:P.cross[0],clash:true,
       cells:[...P.clashBack,...P.reel2.slice(2)]}
   }else if(e?.n===n&&(e.type==='guard'||e.type==='parry')){
     recoil[n]=checkedSwing(f,m.f[1-n],e)
   }else if(f.swing&&f.t===f.swing.wind&&f.swing.land){
     const through=followThrough(f,b.p,Math.abs(m.f[1-n].x-f.x));
     if(through)recoil[n]={owner:f,state:f.state,swing:f.swing,through}
   }else if(f.t===0&&(f.state==='hit'||f.state==='stun')){
     let contact=b.p;
     const stun=f.state==='stun';
     const cells=recovery(contact,stun?buckles:reels);
     // A heavy launch throws the whole body back on the next moving tick.
     // Let the shoulder give first if that moves it away from the blow.
     // When the victim is already reeling, never snap forward to meet it.
     if(Math.abs(f.push)>=50&&cells[0][5]<contact[5])contact=cells[0];
     recoil[n]={owner:f,state:f.state,contact,cells}
   }else if(f.state==='ko'&&f.t===1){
     const r=recoil[n];
     if(r&&r.state===b.state&&(b.state==="hit"||b.state==="stun")&&b.t===0){
       r.fall=b.state==='stun'?6:3;r.offset=b.t-(r.contact?1:0);r.state='ko'
     }
   }else if(f.state==='guard'){
     // A last-tick block must meet the incoming steel immediately.
     const blocking=e&&(e.type==='guard'||e.type==='parry');
     if(blocking)recoil[n]={owner:f,state:f.state,since:f.t,braced:P.check[+!!f.brace]};
     else if(!f.t){
       const i=liftIndex(b.p);
       recoil[n]=i===1?null:{owner:f,state:f.state,cells:P.lift.slice(i+1)}
     }
   }else if(!f.t&&(b.state==='guard'||liftIndex(b.p)>=0)){
     // Continue from the visible sword, including a release lasting
     // just one tick. A dash or riposte needn't lower it first.
     const grip=liftIndex(b.p),raised=grip!==0;
     const next={owner:f,state:f.state};
     if(f.state==='dash')next.cells=[raised?P.dash[1]:P.lift[1]];
     else if(f.swing&&P['parry_'+f.state]){
       if(raised)next.draw=grip===1?[P.guard[0],...P['parry_'+f.state]]:P['parry_'+f.state];
       else next.cells=P['partial_'+f.state]
     }else if(raised&&(f.state==='walk'||f.state==='idle')){
       next.lower=grip===1?0:1
     }
     recoil[n]=next
   }else if(b.state==='walk'&&!f.t&&(f.state==='idle'||f.swing||f.state==='dash')){
     // Settle a wide or narrow stance through a half-step.
     const j=P.walk.indexOf(b.p);
     const phase=j/P.walk.length;
     const narrow=Math.abs(phase-.5)<=.125;
     const wide=j>=0&&(phase<=.125||phase>=.875);
     recoil[n]=wide||narrow?{owner:f,state:f.state,cells:[P.plant[narrow?1:0]]}:null
   }else if(!f.t&&f.swing&&f.chain){
     // Continue a late combo from the visible return stroke. The four
     // drawings nearest idle share two paths into the next backswing.
     const strip=P[b.state],i=strip.indexOf(b.p);
     const remaining=strip.length-1-i;
     const move=f.chain===2?'finish':'rise';
     recoil[n]=i>=0&&remaining<4?{owner:f,state:f.state,cells:P['link_'+move+(remaining<2?1:0)]}:null
   }else if(recoil[n]&&recoil[n].state!==f.state)recoil[n]=null;
   const swing=f.swing;
   if(!swing||(recoil[n]?.block&&recoil[n].swing===swing)||f.t<swing.wind-(f.state==='burst'?3:2)||f.t>=swing.wind+swing.live+2||reduce){
     slashes[n]=[];continue
   }
   const p=pose(f),trail=slashes[n];
   trail.unshift([f.x+f.dir*p[1],p[2],f.x+f.dir*p[3],p[4]]);
   if(trail.length>4)trail.pop()
 }
}
function afterimage(f,accent){
 const trail=slashes[f.n],s=f.swing;
 if(trail.length<2||reduce)return;
 // Connect corresponding points on consecutive blades, including lunge motion.
 // The return stroke therefore traces the same path without flipping the arc.
 const atBlade=(p,t)=>[(p[0]+t*(p[2]-p[0])-f.x)*f.dir,p[1]+t*(p[3]-p[1])];
 const fade=clamp((s.wind+s.live+2-f.t)/4,0,1);
 for(let i=1;i<trail.length;i++){
   const u=trail[i-1],v=trail[i],w=f.state==='burst'?.38:.24;
   const a=atBlade(u,.99),b=atBlade(v,.99);
   c.globalAlpha=fade*(.9-i*.21);
   poly([a,b,atBlade(v,.99-w*(3-i)/3),atBlade(u,.99-w*(4-i)/3)],side(f.n)?'#42cdfc':'#ff682e');
   line([a,b],accent,1.8)
 }
 c.globalAlpha=1
}
// The diamond sits between the scarf and the raised weapon. Only
// incoming heavy attacks carry a warning. Gold closes toward the top.
function warning(f){
 const t=(f.t+1)/f.swing.wind;
 at(-61,f.state==='burst'?-124:-107);
 diamond(0,0,13,ink);
 diamond(0,0,10.5,'#b72026');
 poly([[-1.6,-6],[1.6,-6],[1.1,1],[-1.1,1]],paper);
 diamond(0,4.2,1.7,paper);
 for(const side of [-1,1]){
   const u=2*t,edge=side*11;
   const path=[[0,11]];
   if(u>1)path.push([edge,0]);
   path.push([edge*(1-Math.abs(1-u)),11*(1-u)]);
   line(path,gold,1.8)
 }
 c.restore()
}
function actor(f,menu=false){
 const n=f.n,p=pose(f),accent=side(n)?ice:gold;
 at(f.x,0);c.scale(f.dir,1);
 for(let j=0;j<3;j++)cutBox(0,1,107-19*j,7-j,3,'rgba(16,8,27,0.34)');
 if(!reduce&&(f.state==='dash'||f.state==='burst'&&f.swing.wind>f.t)){
   for(let i of [2,1]){
    c.globalAlpha=.37/i;c.save();c.translate(-i*15*(f.state==='dash'?f.travel*f.dir:1),0);stamp(n,p);c.restore()
   }
   c.globalAlpha=1
 }
 if(f.swing)afterimage(f,accent);
 stamp(n,p);
 if(!menu&&f.state==='guard'){
   const col=f.fresh&&f.t<8?paper:ice;
   line([[27,-94],[35,-86],[39,-65],[34,-44],[27,-39]],col,2);
   if(f.fresh&&f.t<8)diamond(39,-65,4,ice)
 }
 const hint=!menu&&n===1&&match.pursuitHint();
 if(hint){
   // Use a distinct shape for movement and for the attack. The second
   // cue uses the same colour and slash mark as the light attack key.
   const move=hint==='前进';
   at(-68,-32);c.scale(-1,1);
   cutBox(0,0,52,23,6,ink);
   cutBox(0,0,49,20,5,move?'#23405a':'#a6202c');
   text(hint,-6,0,13,paper,28);
   if(move){
     for(let x of [10,15])line([[x,-4],[x+4,0],[x,4]],ice,2)
   }else poly([[8,6],[13,-2],[20,-6],[15,2]],gold);
   c.restore()
 }
 if(f.swing&&f.t<f.swing.wind){
   const h=f.state==='crush'||f.state==='burst',k=f.t/f.swing.wind;
   diamond(p[3],p[4],3+k*(h?6:2),h&&n?'#fd4433':'#ffc338');
   diamond(p[3],p[4],1+3*k,paper);
   if(h&&n)warning(f)
 }
 c.restore()
}
// Campaign and study screens share the arena's focus, controls and safe bounds.
const {Journey,Study,Schools,Volumes,Trial}=window;
let trial=null;
const card=()=>trial.cards[trial.at];
const score=()=>trial.marks.filter(Boolean).length;
function trialAction(){
 if(trial.at+1<trial.cards.length)return 'nextCard';
 return trial.marks.includes(false)?'review':'redeal'
}
const libraryCount=Volumes.reduce((a,v)=>a+v.total,0);
const names=['绯狐','苍鬼'];
let fighter=0,route=null,study=null,chapter=0;
const side=n=>n^(route?Number(route.mode===3):study?0:fighter);
const who=n=>names[side(n)];
const panels=['roads','brief','book','digits','loading','badBook','roster','listen'];
const library={style:0,rank:0,group:0,index:0,typed:''};
const volume=()=>library.style*3+library.rank;
const section=()=>Volumes[volume()].groups[library.group];
const style=()=>Schools.styles[library.style];
const subject=()=>Study.names[section()[0]];
const code=()=>style()[0]+' · '+levels[library.rank]+' · '+subject()+' '+(library.index+1);
const watching=()=>study&&study.path!=='take';
const onRoad=()=>!!(study||route);
const success=()=>route.plan.judge(match);
const lastStop=()=>route.index+1===Journey.list[route.mode].count;
const wrap=(x,n)=>(x+n)%n;

function leaveFight(to){
 Study.cancel();trial=route=study=match=null;stage=0;
 clean();S.reset();S.music(0);change(to)
}
function stopAt(kind,index,carry){
 const plan=Journey.plan(kind,index,carry);
 route={mode:kind,index,carry,plan};match=null;stage=plan.stage;clean();
 if(!kind)chapter=Math.floor(index/4)%Journey.chapters;
 change('brief')
}
function depart(){
 const p=route.plan;
 clean();stage=p.stage;
 match=new window.Duel(p.level,p.seed,id=>{
   if(id==='win'&&!success())id='lose';
   S.fx(id)
 });
 match.single=true;p.setup(match);
 change('fight');S.reset();S.music(stage+1);S.fx('start');S.fx('round')
}
function startTrial(blind){
 const id=volume();
 change('loading');
 Study.load(id,rows=>{
   if(!rows){change('badBook');return}
   try{trial=Trial.deal(rows,Volumes[id].groups,blind)}
   catch(e){console.warn(e);change('badBook');return}
   loadCard()
 })
}
function loadCard(){
 library.group=card().group;
 library.index=card().index;
 openStudy('take')
}
function markTrial(e){
 if(study.mark)return;
 study.mark=Trial.evaluate(card(),e);
 if(!watching()&&trial.at===trial.marks.length)trial.marks.push(study.mark[0]);
 study.hold=42;
 clear()
}
function trialResult(){
 const [pass,reason]=study.mark;
 const total=trial.cards.length;
 const demo=watching(),last=trial.at===total-1;
 const missed=trial.marks.filter(v=>!v).length;
 const count=trial.at+1;
 const {label,btn}=pageFrame(demo?'示范完毕':pass?'拆招成功':'错失一招',code());
 const result=trial.review?'首试 '+trial.first+'/5    复练得分 '+score()+'/'+total:
   (trial.blind?'听刃':'五试')+'  '+count+' / '+total+'      首试得分  '+score()+' / '+total;
 label(result,-68,16,gold);
 for(let i=0;i<total;i++)diamond(mx+(i-(total-1)/2)*19*U,my-47*U,5*U,
   i>=trial.marks.length?'#805464':trial.marks[i]?ice:'#ff7250');
 label(reason,-28,15,ice);
 const hint=trial.review?(missed?'还能更稳':'错招已补齐'):['再看刀势','初识刀势','小有心得','渐入佳境','收放自如','五试全中'][score()];
 label(last?hint:trial.review?'本轮复练只计第一次出手':'每题只计首次，重练不改分',3,13);
 if(trialAction()==='review'){
   btn(trialAction(),'复练错招 × '+missed,-72,46,134,true);
   btn('redeal','再抽五题',72,46,134)
 }else btn(trialAction(),last?'再抽五题':'下一试',0,46,276,true);
 btn('replayCard','重练本题',-72,90,134);
 btn('demo','示范这一招',72,90,134);
 btn('book','返回选题',0,135,276)
}
function openStudy(path){
 const id=volume();
 const offset=Volumes[id].groups.slice(0,library.group).reduce((n,a)=>n+a[1],0);
 const number=offset+library.index;
 study=match=null;clean();stage=library.style%3;
 change('loading');
 Study.load(id,rows=>{
   if(!rows){change('badBook');return}
   let page;
   try{page=Study.decode(rows[number])}catch(error){console.warn(error);change('badBook');return}
   match=new window.Duel(library.rank,1);
   Study.begin(match,page);
   study={path,page,waiting:false,slow:0,action:null};
   change('fight');S.reset();S.music(stage+1);
   if(path==='take'||trial)seekPivot();
   match.send=id=>S.fx(id);S.fx('start')
 })
}
// Seeking restores the exact moving stance (including gait and blade contacts).
// No audio or visual effects from skipped time leak into the new exchange.
function seekPivot(){
 const m=match;
 const send=m.send;m.send=()=>{};
 while(m.clock<study.page.pivot){
   const before=capturePoses(m);
   m.tick();animateContact(m,before);m.events.length=0;m.freeze=0
 }
 m.send=send;cam=(m.f[0].x+m.f[1].x)/2;cameraWidth=framingWidth(m.f[1].x-m.f[0].x);
 sparks=[];callout=notice=null;shake=flash=0;
 forkStudy()
}
function forkStudy(){
 const {path,page}=study;
 Study.branch(match,page,path,volume());
 const b=match.f[1];
 study.deadline=page.pivot+b.swing.wind-b.t;
 study.waiting=path==='take';
 study.slow=0;
 if(study.waiting)clear()
}
function capturePoses(m){
 return m.f.map(f=>({owner:f,x:f.x,state:f.state,t:f.t,stride:f.stride,p:pose(f)}))
}
function adjustBook(key,step){
 const end={style:Schools.styles.length,rank:3,group:Volumes[volume()].groups.length,index:section()[1]};
 library[key]=wrap(library[key]+step,end[key]);
 if(key==='style'||key==='rank')library.group=0;
 if(key!=='index')library.index=0;
 clear()
}
function retry(){
 if(route){
   if(route.mode===2&&mode==='result'&&!success())return stopAt(2,0);
   return depart()
 }
 if(study)return openStudy(study.path);
 start(match.practice)
}
function navigate(id){
 if(id.startsWith('digit-')){
   const s=library.typed+id.slice(6);
   if(Number(s)>0&&Number(s)<=section()[1])library.typed=s;
   return
 }
 const spin=/^(style|rank|group|index)(Up|Down)$/.exec(id);
 if(spin)return adjustBook(spin[1],spin[2]==='Up'?1:-1);
 switch(id){
 case 'roster':change('roster');break;
 case 'fox':case 'oni':fighter=Number(id==='oni');change('menu');break;
 case 'roads':leaveFight('roads');break;
 case 'story':stopAt(0,chapter*4);break;
 case 'chapter':chapter=wrap(chapter+1,Journey.chapters);break;
 case 'arcade':stopAt(1,0);break;
 case 'survival':stopAt(2,0);break;
 case 'echo':stopAt(3,0);break;
 case 'depart':depart();break;
 case 'advance':if(success()&&!lastStop())stopAt(route.mode,route.index+1,route.plan.next(match));break;
 case 'book':leaveFight('book');break;
 case 'draw':library.index=Math.floor(Math.random()*section()[1]);change('book');break;
 case 'listen':change('listen');break;
 case 'trial':case 'blind':case 'redeal':{
   const blind=id==='redeal'?trial.blind:id==='blind';
   trial=study=match=null;startTrial(blind);break
 }
 case 'review':{
   const cards=trial.cards.filter((_,i)=>!trial.marks[i]);
   trial={cards,at:0,marks:[],blind:trial.blind,review:true,first:trial.first??score()};
   loadCard();break
 }
 case 'nextCard':trial.at++;loadCard();break;
 case 'replayCard':loadCard();break;
 case 'demo':openStudy('win');break;
 case 'digits':library.typed='';change('digits');break;
 case 'erase':library.typed=library.typed.slice(0,-1);break;
 case 'goNumber':if(library.typed)library.index=Number(library.typed)-1;change('book');break;
 case 'loss':case 'win':case 'take':openStudy(id);break;
 case 'skip':if(match.clock<study.page.pivot)seekPivot();break;
 case 'wait':study.waiting=false;break;
 case 'another':adjustBook('index',1);openStudy('take');break
 }
}
function pageFrame(title,caption){
 const z=Math.min(iw/334,ih/352,tall?U*1.08:U*1.1);
 at(mx,my,z);
 cutBox(0,3,322,342,15,ink);cutBox(0,0,320,338,14,gold);
 cutBox(0,0,316,334,12,'#201429');
 cutBox(0,-126,304,68,11,'#3a2035');
 for(const s of [-1,1]){
   line([[66*s,-135],[120*s,-135]],'#bb7858',1);
   diamond(123*s,-135,5,gold);diamond(109*s,-135,2,paper)
 }
 text(title,0,-136,title.length>6?18:23,gold,126);
 text(caption,0,-108,12,paper,286);
 c.restore();
 return {
   label:(s,y,n=14,col=paper,w=282,x=0)=>text(s,mx+z*x,my+y*z,n*z,col,w*z),
   btn:(id,s,x,y,w,hot=false,h=37,n=14)=>button(id,mx+x*z,my+y*z,w,h,s,hot,n,z)
 }
}
function panel(){
 const back='返回';
 if(mode==='roster'){
   const {btn,label}=pageFrame('选择剑手','单挑与演武场使用所选剑手');
   label('绯狐  ·  流霞',-67,18,gold);
   label('轻斩起手快，三刀全中可蓄气 48',-41);
   label('苍鬼  ·  断岳',-4,18,ice);
   label('单发重斩更痛，命中蓄气 26，轻斩蓄气少',22,13);
   btn('fox',fighter?'选绯狐':'绯狐 · 已选',-72,76,134,!fighter,44);
   btn('oni',fighter?'苍鬼 · 已选':'选苍鬼',72,76,134,!!fighter,44);
   btn('home',back,0,131,280);
 }else if(mode==='roads'){
   const {btn,label}=pageFrame('征 途','绯狐与苍鬼   ·   两面铜符，一夜山火');
   btn('story','剧情 · 入第'+['一','二','三','四'][chapter]+'章',-48,-61,183,true,41,16);
   btn('chapter','换章 ›',98,-61,85);
   btn('arcade','街机 · 六擂争冠',-72,-10,134);
   btn('survival','生存 · 带伤九战',72,-10,134);
   btn('echo','苍鬼追忆  ·  前夜四战',0,36,278);
   btn('book','逆局剑谱  ·  '+libraryCount+' 局',0,82,278,true,40,15);
   btn('home','返回主界面',0,131,278)
 }else if(mode==='brief'){
   const p=route.plan;
   const {btn,label}=pageFrame(p.title,stages[p.stage]+'   ·   '+levels[p.level]+'   ·   '+(route.index+1)+' / '+Journey.list[route.mode].count);
   label(p.line,-62,14);
   label('◆   '+(route.mode===2?'击败苍鬼 · 落败从第一战开始':route.mode===3?'执苍鬼之刃 · 对阵绯狐':'过关条件')+'   ◆',-21,12,ice);
   label(p.goal,7,16,gold);
   label(p.tip,36,13);
   btn('depart','出 战',0,85,274,true,43,18);
   btn('roads','返回征途',0,134,274)
 }else if(mode==='book'){
   const {btn,label}=pageFrame('逆局剑谱',style()[8]);
   const spin=(key,y,s)=>{
     btn(key+'Down','‹',-116,y,46,false,35,23);
     btn(key+'Up','›',116,y,46,false,35,23);
     if(key==='index')btn('digits',s,0,y,172,false,36,14);
     else label(s,y,16,key==='group'?ice:paper,172)
   };
   spin('style',-66,'流派  ·  '+style()[0]);
   spin('rank',-24,'应变  ·  '+levels[library.rank]);
   spin('group',18,'来招  ·  '+subject());
   spin('index',60,'选题  '+(library.index+1)+' / '+section()[1]);
   btn('loss','观败',-100,104,78);btn('win','观胜',-13,104,78);
   btn('take','临刃接管',87,104,104,true);
   btn('roads','返回征途',-96,146,87,false,32,13);
   btn('trial','拆招五试',0,146,87,false,32,13);
   btn('listen','听刃盲试',96,146,87,false,32,13)
 }else if(mode==='listen'){
   const {btn,label}=pageFrame('听 刃',style()[0]+' · '+levels[library.rank]+'   /   五次来招，只计首试');
   label('看定格时的余拍，自己选第一手',-65,15,gold);
   label('超过十拍  ·  立即点斩，抢先打断',-27,14);
   label('十拍以内  ·  等到八拍内按住挡',3,14,ice);
   label('点慢放等刀，接招后可看示范',37,13);
   btn('blind','开始盲试',0,85,276,true,43,17);
   btn('book','返回选题',0,134,276)
 }else if(mode==='digits'){
   const {btn}=pageFrame('题号 '+(library.typed||'—'),style()[0]+'  ·  '+subject()+'   1 至 '+section()[1]);
   for(let k=1;k<=9;k++)btn('digit-'+k,String(k),((k-1)%3-1)*94,Math.floor((k-1)/3)*48-63,84);
   btn('erase','退格',-94,81,84);btn('digit-0','0',0,81,84);btn('book','取消',94,81,84);
   btn('draw','随机一题',-71,132,130);btn('goNumber','定位',71,132,130,true)
 }else if(mode==='badBook'||mode==='loading'){
   const {btn,label}=pageFrame('逆局剑谱',code());
   label(mode==='badBook'?'本卷未能打开，请检查包内文件':'正在翻到这一页',-4);
   btn('book','返回选题',0,115,221,true)
 }else if(trial){
   trialResult()
 }else if(study){
   const watch=watching(),won=!match.win;
   const {btn,label}=pageFrame(watch?'复盘完毕':won?'翻盘成功':'惜 败',code());
   label((watch?(won?'胜谱':'败谱'):'接管')+'  ·  '+who(match.win)+'得胜',-65,19,gold);
   label(study.action||'看准对手刀锋再出手',-30,15,ice);
   label('最高连斩 '+match.best+'    精准挡 '+match.parries+'    余血 '+match.f[0].hp,2);
   btn('take',watch?'接管这一局':'再次接管',0,43,276,true);
   btn('win','观胜',-96,89,85);btn('loss','观败',0,89,85);btn('another','下一题',96,89,85);
   btn('book','返回选题',0,135,276)
 }else{
   const {plan:p,mode:k}=route,pass=success(),done=pass&&lastStop();
   const title=done?['归 刃','擂 主','破 晓','余 音'][k]:pass?'过 关':match.win?'惜 败':'招式未成';
   const {btn,label}=pageFrame(title,p.title+'   ·   '+match.reason);
   label(pass?p.after:match.win?p.tip:p.goal,-55,15,gold);
   label('连斩 '+match.best+'    精准挡 '+match.parries+'    体力 '+match.f[0].hp,-16);
   const next=p.next(match);
   label(next?'下一战   体力 '+next.hp+'   蓄气 '+next.energy:pass?(done?'终战告捷':p.status(match)):match.win?p.goal:p.tip,18,13,ice);
   const again=k===2?'再闯九战':'重试本场';
   if(done)btn('roads','返回征途',0,80,276,true);
   else btn(pass?'advance':'retry',pass?'前往下一战':again,0,80,276,true,45,17);
   btn(done?'home':'roads',done?'返回主界面':'返回征途',0,133,276)
 }
}
function studyBar(){
 const {page,waiting,path,deadline,mark}=study;
 const before=match.clock<page.pivot;
 const watch=watching(),leftTicks=deadline-match.clock;
 const y=tall?bottom-114*U:bottom-43*U;
 if(watch&&!trial){
   button('take',mx+(before?66:0)*U,y,120,43,'临刃接管',true,16);
   if(before)button('skip',mx-66*U,y,120,43,'跳至来招',false,15)
 }else if(!watch&&!mark){
   controls();
   if(waiting)button('wait',mx,top+83*U,140,36,'慢放来招',true)
 }
 const blind=trial?.blind&&!watch;
 const task=blind?'听刃 · 斩或挡':trial&&(card().cut?'轻斩打断':'精准格挡');
 const title=trial?((trial.review?'复练 ':'第 ')+(trial.at+1)+' / '+trial.cards.length+' 试  ·  '+task):code();
 let tip=watch?(trial?'示范':'')+(trial?'':'胜败'[+(path==='loss')]+'谱')+' · '+title:
    waiting?(trial?title:'按任一招接管，或慢放等刀'):notice?.s||'';
 if(mark)tip=mark[0]?'拆招成功':'错失一招';
 if(watch&&!trial&&study.action&&match.clock-page.pivot<90)tip=study.action;
 if(tip){
   const high=watch&&!mark;
   const ty=high?top+83*U:tall?bottom-191*U:bottom-42*U;
   const room=high?Math.min(220*U,iw-100*U):tall?iw*.86:iw-415*U;
   text(tip,mx-(!high&&!tall?26*U:0),ty,14*U,paper,room,4*U)
 }
 // A single time ruler. A full blue zone is the actual eight-tick parry
 // window. Never draw it across the actors on a landscape viewport.
 if(leftTicks>0&&!mark){
   const x=mx,cy=top+(tall?128:83)*U;
   const early=leftTicks>8;
   const cut=trial?card().cut:watch&&path==='win'&&page.win.find(a=>a[1]===0)[2]===6;
   const prompt=blind?'余':cut?'抢斩':early?'稍候':'按住挡';
   const label=subject()+'  /  '+prompt+'  '+leftTicks+' 拍';
   at(x,cy,U);
   if(tall||(!watch&&!waiting)){
     cutBox(0,0,180,31,8,'rgba(25,18,38,0.92)');
     text(label,0,-3,14,blind?paper:early||cut?gold:ice,164);
     const span=deadline-page.pivot;
     for(let i=0;i<span;i++)box((span*.5-i-1)*7,8,5,3,i>=leftTicks?'#554357':blind?paper:cut||i>=8?gold:ice)
   }
   c.restore();
   if(!tall&&(watch||waiting))text(label,mx,bottom-85*U,14*U,ice,191*U,4*U)
 }
 if(watch&&!mark&&(!leftTicks||leftTicks<1||tall)){
   const cy=tall?bottom-193*U:bottom-91*U;
   for(const f of match.f){
     at(mx+(f.n?64:-64)*U,cy,U);
     cutBox(0,0,119,25,6,'rgba(25,18,38,0.89)');
     text(Trial.readMove(f),0,0,13,f.n?ice:gold,107);
     c.restore()
   }
 }
}

const WHT='#ffffff';
function title(){
 drawStage(0,true);
 const d=Math.min(iw*.286,(tall?86:128)*scale);
 for(let n=0;n<2;n++){
   at(mx+(n?d:-d),floor,scale);
   actor({n,dir:n?-1:1,x:0,state:'idle',age:life},true);c.restore()
 }
 const w=Math.min(iw*.855,(tall?335:305)*U);
 const y=top+(tall?ih*.172:ih*.164);
 c.imageSmoothingEnabled=true;c.drawImage(img.logo,mx-w/2,y-w*97/610,w,w*194/610);
}
function detail(){
 if(!window.DuskDetail)window.DuskDetail=window.loadDuskDetail();
 return window.DuskDetail
}
function menu(){
 title();
 detail().menu({button,icon,key,at,cutBox,diamond,text,line,c,U,mx,top,right,ih,tall,
   ink,paper,dark,gold,names,fighter,levels,difficulty,on,hover})
}
function heads(){
 const width=Math.min(iw-(tall?20:84)*U,(tall?340:550)*U);
 const z=U,L=width/z*.5-36;
 const y=top+35*z;
 at(mx,y,z);
 for(let i=0;i<2;i++){
   const f=match.f[i],s=i?-1:1,col=side(i)?ice:'#ffa049',p=-L-28;
   const capacity=f.capacity||150;
   c.save();c.scale(s,1);
   cutBox(p+L/2,0,L+7,16,4,ink);cutBox(p+L/2,0,L+4,13,3,'#da9659');box(p,-5,L,10,ink);
   box(p,-4,L*f.scar/capacity,8,'#b03139');box(p,-4,L*f.hp/capacity,8,f.hp<40?'#f94340':col);
   box(p,-4,L*f.hp/capacity,2,paper);
   for(let j=1;j<6;j++)box(p+L*j/6,-4,1,8,'rgba(22,9,30,0.45)');
   box(p-1,9,L*.74+2,5,ink);box(p,10,L*.74*f.grit/100,3,'#80ead1');
   box(p-1,16,L*.63+2,6,ink);box(p,17,L*.63*f.energy/100,4,f.energy>=100?gold:'#b47fff');
   for(let j=0;j<(match.single?1:2);j++){diamond(-33-11*j,-16,5,ink);diamond(-33-11*j,-16,3.4,match.score[i]>j?gold:'#6b4956')}
   c.restore();
   text(who(i),s*(p+14),-16,13,paper,32,3);
   if(L>108)text(i?(match.practice?'陪练':levels[match.level]):(watching()?'示范':'玩家'),s*(p+50),-16,11,i?ice:gold,31,3);
   if(!tall){
    // The same mask silhouettes as the actors frame the outside of each bar.
    const x=s*(p-22);
    at(x,1,1);diamond(0,0,22,ink);diamond(0,0,20,col);diamond(0,0,18,dark);
    const face=P.menu[0];
    c.scale(s,1);c.drawImage(side(i)?img.oni:img.fox,face[8]-face[12]-12,face[9]-face[13]-115,45,46,-15,-16,31,32);c.restore()
   }
 }
 cutBox(0,-1,53,38,8,ink);cutBox(0,-1,50,35,7,gold);cutBox(0,-1,47,32,6,dark);
 const m=match,sec=m.practice?'∞':m.extra?'决':Math.ceil((5940-m.clock)/60);
 text(String(sec),0,-3,22,sec<=10?'#ff6d56':paper,41);
 text(m.practice?'演武':route?Journey.list[route.mode].name:study?(watching()?'观战':'接管'):'第 '+m.round+' 局',0,23,11,paper,52,3);
 c.restore();
 const sy=y+48*z;
 icon('pause',right-24*z,sy,40*z);icon('mute',left+24*z,sy,40*z);
 if(match.practice){
   button('target',mx-50*z,sy,90,34,match.practice==='lesson'?'陪练 · 出招 ›':match.practice==='block'?'木人 · 防御 ›':'木人 · 站立 ›',false,11);
   button('map',mx+50*z,sy,90,34,stages[stage]+'  ›',false,11)
 }
}
function controls(){
 detail().controls({key,at,cutBox,poly,text,line,box,c,U,life,iw,mx,bottom,left,right,tall,
   ink,paper,gold,ice,match,on,hover,pulse})
}
// At 3/4 of the blade the curved steel runs about four pixels off
// the straight palm-tip chord. Intersect the two actual edge sections.
function edge(o){
 const [,x,y,u,v]=pose(o);
 const point=(a,b)=>[o.x+o.dir*a,b];
 return [point(x,y),point(x+.75*(u-x)-.05*(v-y),y+.75*(v-y)+.05*(u-x)),point(u,v)]
}
function crossing(f,g){
 const p=edge(f),q=edge(g);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const [x,y]=p[i],dx=p[i+1][0]-x,dy=p[i+1][1]-y;
   const [a,b]=q[j],da=q[j+1][0]-a,db=q[j+1][1]-b;
   const det=dx*db-dy*da;
   if(Math.abs(det)<.001)continue;
   const t=((a-x)*db-(b-y)*da)/det,u=((a-x)*dy-(b-y)*dx)/det;
   if(t>=0&&t<=1&&u>=0&&u<=1)return {x:x+t*dx,y:y+t*dy,angle:Math.atan2(dy,dx),other:Math.atan2(db,da)}
 }
}
// Follow the costume, even when the previous hit has thrown the
// shoulder behind the hips. Sample the cutting edge against the
// near side of the torso, from mask to belt, in the attacker's frame.
function strikePoint(f,g){
 // Pose fields 5–6 locate the mask. The neck is four units back
 // and twelve lower. Split poses also carry hip offsets at 14–15.
 const body=pose(g),neck=body[5]-4,top=body[6]+12;
 const hip=body[14]??Math.min(0,neck*.35);
 const waist=-47+(body[15]??0);
 const blade=edge(f);
 const gap=(g.x-f.x)*f.dir;
 let bx,by,segment,score=Infinity;
 for(let i=0;i<2;i++){
   const [x,y]=blade[i],dx=blade[i+1][0]-x,dy=blade[i+1][1]-y;
   const steps=i?20:62;
   for(let j=i?1:11;j<=steps;j++){
     const u=j/steps,X=x+dx*u,Y=y+dy*u;
     const lean=clamp((Y-top)/(waist-top),0,1);
     const target=gap-(neck+(hip-neck)*lean)-8;
     const d=Math.abs((X-f.x)*f.dir-target);
     if(d<score){score=d;bx=X;by=Y;segment=i}
   }
 }
 const [x,y]=blade[segment],[u,v]=blade[segment+1];
 return {x:bx,y:by,angle:Math.atan2(v-y,u-x)}
}
function impact(e){
 const f=match.f[e.n];
 const steel=e.type==='guard'||e.type==='parry'||e.type==='clash';
 const cross=steel&&crossing(f,match.f[1-e.n]);
 const point=cross||strikePoint(f,match.f[1-e.n]);
 e.x=point.x;e.y=point.y;
 const color=steel?ice:e.n?'#eb8aff':gold;
 const exp=reduce?4:e.strong?22:14;
 for(let i=0;i<exp;i++){
   const a=i*2.4+life*.1,v=(i%6)*.81+1;
   sparks.push({x:e.x,y:e.y,vx:v*Math.cos(a),vy:v*Math.sin(a)-.65,t:0,max:9+i%10,col:i%3?color:paper})
 }
 const title={break:'破防',guard:'格挡',parry:'精准格挡',counter:'打断',clash:'交锋'}[e.type]||(e.combo>1?e.combo+' 连斩':'');
 // A late follow-up can still interrupt an attack, starting a new combo.
 if(!e.n&&e.combo===1&&f.chain>0)e.lateLink=true;
 const angle=point.angle;
 callout={...e,title,t:0,color,angle,other:cross?.other};shake=(e.n?-1:1)*(e.strong?2.7:1.23);
 flash=e.type==='parry'?5:e.strong||e.type==='clash'?4:3
}
function glint(e){
 // A narrow reflection runs along the attacking edge. Steel on steel
 // catches a second, steeper ray in the colour of the guard.
 const steel=e.type==='parry'||e.type==='guard'||e.type==='clash';
 const t=flash/(flash+e.t);
 const r=(steel?27:e.strong?24:15)*(.6+.4*t);
 at(e.x,e.y);c.rotate(e.angle);
 c.globalAlpha=t;
 for(let i=0;i<2;i++){
   const w=(i?1.7:3.5)*t,rayLength=r*(i?.68:1);
   poly([[-rayLength,0],[-3,-w],[rayLength,0],[3,w]],e.color);
   poly([[-rayLength*.77,0],[-1,-w*.5],[rayLength*.77,0],[1,w*.5]],paper);
   if(!i)c.rotate(steel?(e.other==null?1.27:e.other-e.angle):.93)
 }
 diamond(0,0,4*t,paper);c.restore()
}
function feedback(e){
 // Name the fighter who earned the defence or counter. Damage stays
 // in the same row, clear of raised swords and the practice selector.
 const defending=e.type==='parry'||e.type==='guard';
 const who=side(defending?1-e.n:e.n);
 const tag=defending||e.type==='counter'||e.combo>1;
 const label=e.title;
 const titleWidth=label?Math.min(72,16*label.length):0;
 const numberWidth=e.damage?(e.strong?46:36):0;
 const width=titleWidth+numberWidth+(tag?39:0)+(label&&e.damage?5:0);
 const margin=(width/2+6)*U;
 const x=clamp(mx+(e.x-cam)*scale,left+margin,right-margin);
 const roof=top+(match.practice?124:study?114:88)*U;
 const y=Math.max(roof,floor-169*scale-14*U)-(reduce?0:Math.min(e.t,16)*.26*U);
 at(x,y,U);c.globalAlpha=clamp((40-e.t)/10,0,1);
 if(tag){
   const q=17-width/2;
   cutBox(q,0,35,20,4,ink);cutBox(q,0,32,17,3,who?'#24405a':'#702231');
   text(who?'苍鬼':'绯狐',q,0,12,who?ice:gold,30)
 }
 if(label)text(label,(titleWidth-width)/2+(tag?39:0),0,16,e.color,titleWidth,4);
 if(e.damage)text('−'+e.damage,(width-numberWidth)/2,0,e.strong?22:17,paper,numberWidth,4);
 c.restore()
}
function replyHint(m,x,y,width){
 const a=m.f[0],b=m.f[1];
 if(a.buffer&&!a.swing)return a.buffer.action==='dash'?'已按冲刺':'已按出招 · 等待出手';
 if(a.swing){
   if(a.swing&&!a.swing.hit&&a.t>=a.swing.wind+a.swing.live)return '挥空 · 下次靠近再斩';
   return '已出招 · 看准落点'
 }
 if(a.state==='dash')return '冲刺中 · 等收势';
 if(b.state!=='stun')return '精准格挡 × '+m.parries;
 const r=m.replyWindow();
 if(r.left<=0)return '反击已迟 · 下次早点斩';
 if(!r.canClose)return '距离太远 · 下次近身挡';
 // Keep the visible gauge stationary during hit-stop. It empties on
 // the first input frame which would miss the counter.
 const w=width*U,bar=y+10*U;
 box(x-w/2-2*U,bar-3*U,w+4*U,6*U,ink);
 box(x-w/2,bar-1.5*U,w,3*U,'#543748');
 box(x-w/2,bar-1.5*U,w*r.left/r.span,3*U,r.inReach?ice:gold);
 diamond(x-w/2+w*r.left/r.span,bar,3*U,paper);
 if(!r.inReach)return on('guard')?'松挡前进 · 再点斩':'先靠近 · 再点斩';
 if(!m.freeze&&on('guard'))return '松开挡 · 点斩反击';
 return '精准格挡 · 轻斩反击'
}
function lesson(m){
 const [a,b]=m.f,s=b.swing;
 const x=mx-(tall?0:26)*U,y=tall?(floor+bottom-158*U)/2:bottom-41*U;
 const w=Math.min(175,iw/U-(tall?32:446));
 let hint='光标进青区时按住挡',color=paper;
 if(s&&!s.hit&&b.t<s.wind){
   const now=b.t>=s.wind-8,inRange=m.guardInRange();
   hint=(b.state==='cut'?'轻斩':'重斩')+(now?' · 按住挡':' · 准备');
   color=now?ice:gold;
   if(a.swing)hint='出招中 · 无法格挡';
   else if(a.state==='dash')hint='冲刺中 · 无法格挡';
   else if(a.state==='hit'||a.state==='stun')hint='失衡中 · 无法格挡';
   else if(!inRange){hint='距离尚远 · 靠近练挡';color=gold}
   else if(a.state==='guard'){
     if(a.t+s.wind-b.t>=8)hint='已提前格挡';
     else hint=a.fresh?'保持格挡':'连按只能普通格挡'
   }else if(a.parryCD>1)hint='精准格挡冷却中';
   const start=x-w*U/2,end=x+w*U/2,bar=y+10*U;
   const tick=U*w/s.wind;
   box(start-2*U,bar-3*U,w*U+4*U,6*U,ink);
   box(start,bar-1.5*U,w*U,3*U,'#a2664a');
   if(inRange)box(end-8*tick,bar-1.5*U,8*tick,3*U,ice);
   diamond(start+(b.t+.5)*tick,bar,5*U,ink);
   diamond(start+(b.t+.5)*tick,bar,3.5*U,paper)
 }else if(s&&!s.hit){
   hint=b.t>=s.wind+s.live?'对手挥空 · 试着反击':a.state==='dash'?'冲刺闪避中':'注意刀锋'
 }else if(m.last&&m.clock-m.last.at<55){
   const e=m.last;
   if(e.riposte){hint='防反成功 · 准备下一招';color=ice}
   else if(e.late)hint=e.move==='crush'?'重斩较慢 · 试试轻斩':'普通命中 · 反击要更早';
   else if(!e.n)hint=e.type==='clash'?'交锋 · 再试一次':'命中 · 准备下一招';
   else if(e.type==='parry'){
     hint=replyHint(m,x,y,w);color=ice
   }else if(e.defense==='repeat')hint='别连按 · 按住一次';
   else if(e.defense==='attack')hint='先别出招 · 试试格挡';
   else if(e.defense==='dash')hint='冲刺受击 · 试试格挡';
   else if(e.type==='guard'||e.type==='break')hint='挡早了 · 松开再试';
   else hint='受击 · 提前按住挡'
 }else if(a.state==='guard')hint='先松开格挡';
 else if(m.parries)hint='精准格挡 × '+m.parries;
 text(hint,x,y-2*U,14*U,color,w*U,3.5*U)
}
function battle(){
 drawStage(stage,false);
 const f=match.f;
 const contact=recoil[0]?.clash&&f[0].t===0;
 if(f[0].swing||contact){actor(f[1]);actor(f[0])}else{actor(f[0]);actor(f[1])}
 for(let a of sparks){
   c.globalAlpha=clamp(1-a.t/a.max,0,1);line([[a.x,a.y],[a.x-a.vx*1.8,a.y-a.vy*1.8]],a.col,a.t<5?2:1)
 }
 c.globalAlpha=1;
 // On the last tick of hit-stop freeze has reached zero, but both
 // blades still occupy their contact cels until the next simulation step.
 const holdingBlow=match.phase==='end'&&match.f[0].state!=='ko'&&match.f[1].state!=='ko';
 const showImpact=callout&&(match.phase!=='end'||holdingBlow);
 if(showImpact&&flash&&!reduce)glint(callout);
 c.restore();
 if(showImpact)feedback(callout);
 heads();
 if(study&&match.phase==='fight'&&mode==='fight')studyBar();
 else if(!watching())controls();
 const m=match;
 if(m.phase==='ready'||m.phase==='end'&&!holdingBlow){
   const s=m.phase==='end'?(route&&m.win===0&&!success()?'招式未成':who(m.win)+'得胜'):m.count>29?(route?route.plan.title:'第 '+m.round+' 局'):'交 锋';
   const yy=Math.max(top+(tall?125:91)*U,Math.min(floor-154*scale,top+ih*(tall?.28:.343)));
   at(mx,yy,U);
   cutBox(0,0,188,43,18,'rgba(28,14,35,0.89)');diamond(-80,0,4,gold);diamond(80,0,4,gold);
   text(s,0,0,26,paper,145,3);
   if(m.phase==='end')text(m.reason+'    '+m.score[0]+'   /   '+m.score[1],0,34,15,gold,130,3);
   c.restore()
 }
 if(mode==='fight'&&m.phase!=='end'&&!study){
   if(m.practice==='lesson'){lesson(m);return}
   let carry='';
   if(m.phase==='ready'&&m.round>1&&!m.f[0].buffer){
     if(on('guard'))carry='已按住格挡 · 松开可取消';
     else if(on('cut'))carry='已按住轻斩 · 松开可取消';
     else if(on('left')&&on('right'))carry='左右同时按住 · 松开一侧移动';
     else if(on('left')||on('right'))carry='已按住移动 · 松开可取消'
   }
   const lessonTip=m.practice==='stand'&&m.f[0].attacks?
     '斩键亮金框时再点，按住可三连':'';
   const tip=carry||notice?.s||(route&&(m.phase==='ready'?route.plan.tip:route.plan.status(m)))||(callout?.lateLink?'续斩晚了 · 命中时就点斩':'')||lessonTip||(m.practice&&m.clock<180?
     (m.practice==='stand'?'点两次木人练精准格挡':'再点木人练格挡'):'')||(m.phase==='ready'&&m.round===1&&m.count>29?
     ['按住轻斩可连击','对手举刀时格挡，挡住再反击','按住挡诱敌后撤，前进到位接轻斩'][m.level]:'');
   if(tip){
    const y=tall?Math.max(floor+24*U,bottom-202*U):bottom-39*U;
    const room=tall?iw*.9:iw-446*U;
    text(tip,mx-(tall?0:26)*U,y,13*U,paper,Math.min(295*U,room),3.5*U)
   }
 }
}
function popup(){
 box(0,0,W,H,'rgba(15,8,26,0.63)');
 const z=Math.min(iw/332,ih/342,U*1.14);
 const res=mode==='result',guide=mode==='guide';
 const h=guide?312:268;
 at(mx,my,z);cutBox(0,2,320,h+4,16,ink);cutBox(0,0,316,h,14,gold);cutBox(0,0,312,h-4,13,'#221730');
 cutBox(0,0,304,h-12,11,'#33203a');cutBox(0,0,302,h-14,10,'#26182f');
 for(let i of [-1,1]){
   diamond(115*i,-h/2+39,6,'#f15335');line([[55*i,-h/2+39],[106*i,-h/2+39]],gold,1)
 }
 text(guide?'招式表':res?(match.win?'惜 败':'胜 利'):'暂 停',0,39-h/2,26,gold,110);
 if(guide){
  const info=[['移动','A / D','左右走位，拉开距离'],['轻斩','J','命中瞬间再点，或按住三连'],['重斩','K','起手慢，连劈两次破防'],['格挡','L','临击前按住，精准格挡后反击'],['冲刺','空格','配合方向，中段闪避'],['奥义','I','紫气满格，突进斩击']];
  for(let i=0;i<info.length;i++){
   const y=-77+i*27,a=info[i];text(a[0],-115,y,14,paper);text(a[1],-71,y,12,ice,38);
   text(a[2],45,y,12,paper,182)
  }
  text(match?.single?'上条体力，青条架势。本场一局定胜负':'上条体力，青条架势。单挑先赢两局获胜',0,76,11,gold,278);
  text(side(0)?'苍鬼 · 单发重斩伤害 31，蓄气 26':'绯狐 · 三连蓄气 48，精准格挡可接反击',0,92,11,ice,278);
 }else if(res){
   text(match.score[0]+'   :   '+match.score[1],0,-47,36,paper);
   text('最高连斩  '+match.best+'      精准格挡  '+match.parries,0,-6,14,ice,263);
   text(match.win?(difficulty===2?'按住挡诱敌后撤，松挡前进，见「轻斩」出刀':'看准起手格挡，近身后用轻斩反击'):who(0)+'赢下了这场对决',0,21,12,paper,270)
 }else text(route?route.plan.goal:study?code():match.practice?'演武场   ·   '+stages[stage]:levels[difficulty]+'   ·   第 '+match.round+' 局',0,-56,13,paper);
 c.restore();
 const btn=(id,x,y,w,s,hot)=>button(id,mx+z*x,my+z*y,w,36,s,hot,15,z);
 if(guide)btn('back',0,118,142,'返回',true);
 else if(res){
  btn('retry',0,61,191,'再战一场',true);btn('home',0,104,191,'返回主界面')
 }else{
  btn('resume',0,-18,200,'继续对决',true);
  btn('retry',-57,24,106,'重新开始');btn('guide',57,24,106,'招式表');
  btn('reduce',0,65,220,'减弱动态   '+(reduce?'开':'关'));
  btn(study?'book':route?'roads':'home',0,106,220,study?'返回选题':route?'返回征途':'返回主界面')
 }
}
function paint(){
 c.setTransform(dpr,0,0,dpr,0,0);buttons=[];box(0,0,W,H,ink);
 if(!available()){
   const error=['logo','fox','oni',backdrop(menuView()?0:stage),...(menuView()?[]:['fox2','oni2'])].some(k=>failed[k]);
   text(error?'画面载入失败，点按重试':'暮 影 对 决',mx,my,19*U,gold,iw*.9);
   if(error)key('reload',mx,my,iw,ih);
   return
 }
 if(!feed&&panels.includes(mode)){drawStage(mode==='brief'?stage:0,true);panel();return}
 if(feed)window.DuskFeed.draw({title,button,mx,top,ih,U,tall,current:fighter,locked:!!match||mode!=='menu'});
 else if(mode==='menu'||mode==='guide'&&prior==='menu')menu();
 else battle();
 if(!feed&&!['menu','fight'].includes(mode)){buttons=[];if(mode==='result'&&onRoad())panel();else popup()}
 if(!reported&&(feed?buttons.some(b=>b.id==='enter'):buttons.length)){
   reported=true;
   ready();
 }
 if(mode==='menu'&&!feed){load('fox2');load('oni2')}
}
function silence(){S.pause(hidden||feed||mode==='pause'||mode==='guide'&&prior==='pause')}
function change(to){clear();mode=to;prepare();bank=0;lastT=null;silence()}
function clean(){recoil=[];slashes=[[],[]];gait=[];steps=[];sparks=[];notice=callout=null;shake=flash=0;cameraWidth=0;cam=320}
function start(practice){
 clean();stage=practice&&match?.practice?stage:0;
 match=new window.Duel(difficulty,(seed+=577),id=>S.fx(id),practice);
 match.oni=!!fighter;
 change('fight');S.reset();S.music(stage+1);S.fx('start');
 if(!practice)S.fx('round');
}
const combat=['left','right','dash','cut','crush','guard','burst'];
function activate(id,source='keyboard'){
 if(!id)return;
 if(id==='reload'){for(const k in failed)load(k);return}
 if(feed){
   window.DuskFeed.tap(id,dy,()=>{fighter=1-fighter;clear()});
   return
 }
 if(id==='mute'){muted=!muted;S.mute(muted);if(!muted)S.fx('select');return}
 if(mode==='fight'&&combat.includes(id)){
   if(match.phase==='end'||watching()||study?.mark)return;
   if(study)study.waiting=false;
   if(id==='left'||id==='right'){
     // Two taps completed in order are a change of direction. Two
     // directions still physically held together continue to cancel.
     const other=id==='left'?'right':'left';
     if(!on(other))delete impulse[other]
   }
   impulse[id]=source;pulse[id]=life+6;
   if(id==='burst'&&match.f[0].energy<100){
     if(match.practice!=='lesson')notice={s:'奥义未满 · 命中或格挡蓄气',t:60};
     return
   }
   if(['dash','cut','crush','burst'].includes(id)){
     match.queue(id,source);
     if(source==='keyboard')match.releaseInput(source)
   }
   return
 }
 S.fx('select');
 switch(id){
 case 'prev':case 'rank':case 'next':difficulty=(difficulty+(id==='prev'?2:1))%3;break;
 case 'guide':prior=mode;change('guide');break;
 case 'back':change(prior);break;
 case 'start':start(false);break;
 case 'dojo':start('stand');break;
 case 'retry':retry();break;
 case 'pause':change('pause');break;
 case 'resume':change('fight');break;
 case 'home':leaveFight('menu');break;
 case 'target':match.practice={stand:'block',block:'lesson',lesson:'stand'}[match.practice];match.begin();clean();clear();break;
 case 'reduce':reduce=!reduce;if(reduce){shake=flash=0;sparks.length=0}break;
 case 'map':stage=(stage+1)%3;prepare();S.music(stage+1);match.begin();clean();clear();break;
 default:navigate(id)
 }
}
function freeze(state){
 hidden=state;
 if(state&&mode==='fight')change('pause');
 clear();lastT=null;silence()
}
function loc(e){
 const b=canvas.getBoundingClientRect?.()||{left:0,top:0,width:W,height:H};
 return [(e.clientX-b.left)*W/(b.width||W),(e.clientY-b.top)*H/(b.height||H)]
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button>0||hidden)return;
 S.unlock();const [x,y]=loc(e),id=hit(x,y);
 if(!id)return;
 try{canvas.setPointerCapture?.(e.pointerId)}catch(_){}
 // A mouse and some touch hosts reuse the same ID on the next press.
 // Only this press can withdraw the command it submitted.
 const source='p'+(++pressSerial);
 hands[e.pointerId]={id,x,y,source,move:id==='left'||id==='right'};
 if(combat.includes(id))activate(id,source)
});
function withdraw(pid){
 const all=pid==null,src=hands[pid]?.source;
 if(!all&&!src)return;
 const owns=v=>all?typeof v==='string'&&v[0]==='p':v===src;
 if(all)hands={};else delete hands[pid];
 for(const id of Object.keys(impulse))if(owns(impulse[id])){delete impulse[id];delete pulse[id]}
 if(!all)match?.releaseInput(src,true);
 else while(owns(match?.f[0].buffer?.source))match.releaseInput(match.f[0].buffer.source,true)
}
canvas.addEventListener('pointermove',e=>{
 const [x,y]=loc(e),id=hit(x,y),h=hands[e.pointerId];
 if(e.pointerType==='mouse'){hover=id;if(canvas.style)canvas.style.cursor=id?'pointer':'default'}
 if(!h)return;
 if(h.move){
   const a=buttons.find(b=>b.id==='left'),b=buttons.find(b=>b.id==='right');
   if(a&&b&&x>=a.x-a.w*.56&&x<=b.x+b.w*.56&&Math.abs(y-a.y)<a.h*.6){
     // Retain an unsampled tap through small motions inside its key.
     // Crossing to a new key is a new direction even before the next tick.
     const next=id==='left'||id==='right'?id:'';
     if(next===h.id)return;
     if(impulse[h.id]===h.source){delete impulse[h.id];delete pulse[h.id]}
     h.id=next;
     if(next)activate(next,h.source)
   }else withdraw(e.pointerId)
 }else if(h.id!==id)withdraw(e.pointerId)
});
canvas.addEventListener('pointerup',e=>{
 const h=hands[e.pointerId];delete hands[e.pointerId];
 if(!h)return;
 match?.releaseInput(h.source);
 if(h.id&&h.id===hit(...loc(e))&&!combat.includes(h.id))activate(h.id)
});
for(const kind of ['pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(kind,e=>{
 // Normal pointerup is followed by loss of capture. Preserve the committed tap.
 if(kind==='pointercancel'||e.pointerId==null||hands[e.pointerId])withdraw(e.pointerId);
 hover=''
});
const bind={a:'left',d:'right',arrowleft:'left',arrowright:'right',j:'cut',k:'crush',l:'guard',i:'burst',' ':'dash',shift:'guard'};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||hidden||feed)return;
 const k=String(e.key).toLowerCase();
 if(![...Object.keys(bind),'escape','enter','m','p','h','t'].includes(k))return;
 e.preventDefault?.();if(e.repeat||keys[k])return;
 S.unlock();
 let id='';
 if(!available()){if(k==='enter')activate('reload');return}
 if(k==='m')id='mute';
 else if(mode==='menu')id=({enter:'start',' ':'start',h:'guide',t:'dojo',arrowleft:'prev',arrowright:'next',a:'prev',d:'next'})[k];
 else if(mode==='guide')id=['enter','escape','h'].includes(k)?'back':'';
 else if(mode==='pause')id=['enter','escape','p'].includes(k)?'resume':k==='h'?'guide':'';
 else if(mode==='result'&&trial)id=k==='enter'?trialAction():k==='escape'?'book':'';
 else if(mode==='result')id=k==='enter'?(study?'take':route&&success()?lastStop()?'roads':'advance':'retry'):k==='escape'?(study?'book':route?'roads':'home'):'';
 else if(panels.includes(mode)){
   if(k==='escape')id=mode==='roster'||mode==='roads'?'home':mode==='brief'||mode==='book'?'roads':'book';
   if(k==='enter')id=({roads:'story',brief:'depart',book:'take',listen:'blind',digits:'goNumber'})[mode]
 }
 else if(mode==='fight')id=['escape','p'].includes(k)?'pause':bind[k];
 if(id){keys[k]=id;activate(id)}
});
window.addEventListener('keyup',e=>{delete keys[String(e.key).toLowerCase()]});
window.addEventListener('blur',()=>{if(mode==='fight')change('pause');clear()});
document.addEventListener('visibilitychange',()=>freeze(!!document.hidden));
window.addEventListener('resize',layout);
if(host){
 const area=dy.watchSafeArea(s=>{safe=s;layout()});
 const lifecycle=e=>{
   if(e.type==='hide'){freeze(true);return}
   if(e.type==='show'){freeze(false);return}
   feed=e.scene!=='detail';if(feed&&mode==='fight')change('pause');
   layout();freeze(e.visible===false)
 };
 dy.onLifecycleChange(lifecycle);
 window.addEventListener('pagehide',e=>{
   if(e.persisted)return;
   area?.unsubscribe?.();dy.offLifecycleChange?.(lifecycle)
 })
}
layout();
function tick(){
 if(feed||mode==='menu'){life++;return}
 if(mode!=='fight'||!available())return;
 life++;
 const m=match;
 // If decoding outlasts the round, keep the last valid pose until the image is ready.
 if(!m.single&&m.phase==='end'&&m.count===1&&m.score[m.win]<2&&waiting[backdrop(m.round)])return;
 if(study){
   if(study.mark){
     if(!--study.hold)change('result');
     return
   }
   if(study.waiting)return;
   if(m.clock<study.deadline&&++study.slow%4)return
 }
 const held=id=>on(id)||impulse[id];
 const axis=Number(!!held('right'))-Number(!!held('left'));
 const before=m.freeze?null:capturePoses(m);
 m.tick({axis,guard:held('guard'),cut:held('cut')});
 if(before)animateContact(m,before);
 if(route)route.plan.tick(m);
 if(study){
   if(before&&m.clock===study.page.pivot&&!study.deadline)forkStudy();
   if(m.clock>study.page.pivot&&!study.action&&m.events.length){
     const e=m.events[0];
     if(trial)markTrial(e);
     study.action=e.type==='clash'?'双刃相撞 · 再找机会':e.n===1?
       e.type==='parry'?'精准挡住来刀，趁失衡反击':e.type==='guard'?'挡住了 · 再晚些可精准挡':'抢先失手 · 可以试试精准挡':
       e.combo?'先斩打断了来招':'攻势受阻 · 留意架势'
   }
 }
 if(trial&&!study.mark&&m.clock>=study.deadline+6)markTrial(null);
 if(!m.freeze)impulse={};

 if(notice&&(m.f[0].energy===100||!--notice.t))notice=null;
 shake*=.8;if(Math.abs(shake)<.035)shake=0;flash=Math.max(0,flash-1);
 if(callout&&++callout.t>40)callout=null;
 for(let p of sparks){p.x+=p.vx;p.y+=p.vy;p.vy+=.15;p.t++}
 sparks=sparks.filter(p=>p.t<p.max);
 for(const ev of m.events)impact(ev);
 m.events.length=0;
 // A tick that only counts down hit-stop must not advance the camera,
 // even on the last frozen frame. Sample contact once, then hold.
 if(before){
   const a=m.f[0].x,b=m.f[1].x,x=(a+b)/2;
   cam=clamp(cam+clamp((x-cam)*.19,-6,6),x-9,x+9);
   // Ease in on approach. In recoil keep room for the trailing scarf
   // (93 units), the 9-unit follow lag and a small clear border.
   const target=framingWidth(b-a);
   const change=target-cameraWidth;
   if(!cameraWidth||Math.abs(change)<.15)cameraWidth=target;
   else cameraWidth=Math.max(b-a+210,cameraWidth+change*(change>0?.32:.12))
 }
 if(m.phase==='result'){change('result');return}
 if(!m.single&&!m.practice&&m.round-1!==stage){stage=m.round-1;clean();clear(true);prepare();S.music(stage+1)}
}
function frame(t){
 if(!hidden){
   const dt=lastT==null?0:clamp(t-lastT,0,100);lastT=t;
   bank+=dt*.06;
   while(bank>=1-1e-7){bank--;tick()}
   paint()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})();
