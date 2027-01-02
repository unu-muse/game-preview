(function(){
'use strict';
const canvas=document.getElementById('arena'),c=canvas.getContext('2d'),S=window.DuskSound,P=window.Poses;
// Register synchronously, before requesting the first assets.
const dy=window.dy;
const ready = typeof dy?.deferFeedReady==='function'?dy.deferFeedReady():null;
// The official browser shim also defines dy. Its initial scene is null.
// Only an embedded game or an actual scene notification owns the viewport.
let host=!!window.loadDuskDetail;
const ink='#191226',dark='#2d1c37',red='#db342b',paper='#fff4cf',gold='#ffcb69',ice='#7af3ff';
const levels=['入门','武者','宗师'], stages=['夕照楼','月下泉','焰之城'];
const src={fox2:'art/fox2.png',oni2:'art/oni2.png',v0:'art/vert0.png',v1:'art/vert1.png',v2:'art/vert2.png',fox:'art/fox.png',oni:'art/oni.png',logo:'art/logo.png',s0:'art/stage0.png',s1:'art/stage1.png',s2:'art/stage2.png'};
const img={},failed={},waiting={};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let safe=null,feed=!!host,hidden=false,reported=false,muted=false,reduce=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let W,H,left,right,top,bottom,iw,ih,mx,my,dpr,U,tall,scale,floor,cam=320,cameraWidth=0;
let mode='menu',prior='menu',difficulty=1,stage=0,match=null;
let buttons=[],keys={},hands={},hover='',impulse={},lastT=null,bank=0,life=0;
let pulse={},pressSerial=0,catchTap=null;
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
   if(!match?.single&&!route&&stage<2)load(backdrop(stage+1))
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
 catchTap=null;impulse={};pulse={};hover='';buttons=[];match?.cancel()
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
 if(feed){
   const half=Math.min(W/2-left,right-W/2);
   if(half>=88){left=W/2-half;right=W/2+half}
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
 key(id,x,y,w*z,Math.max(h*z,feed?88:minHeight));at(x,y+(on(id)?2*z:0),z);plate(0,0,w,h,hot,on(id)||id===hover);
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
const closeWidth=310;
const framingWidth=gap=>Math.max(closeWidth,gap+207);
function drawStage(id,menu){
 // Reserve flat floor below the fighters. For short or narrow screens independently compose sky and foreground.
 floor=top+ih*(tall?(menu?.587:.611):.768);
 const minWidth=tall?closeWidth:508;
 const heightLimit=ih/(tall?378:337);
 const size=menu?Math.min(iw/(tall?339:465),ih/(tall?357:264)):
   Math.min((tall&&host?Math.min(W-8,iw*1.16):iw)/Math.max(minWidth,cameraWidth||framingWidth(match.f[1].x-match.f[0].x)),heightLimit);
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
 if(!menu&&n&&match.rules){
   const k=Gates.active(school,f),tone=Gates.schools[k][5];
   const flare=f.swing?.charged||f.state==='burst'||f.state==='guard'&&k===1;
   for(const dir of [-1,1]){
     for(let j=0;j<3;j++){
       const u=(life+j*11)%33/33;
       const x=dir*(31+(reduce?0:6*Math.sin(u*3)));
       c.globalAlpha=reduce?.55:(1-u)*.8;
       diamond(x,-6-(reduce?j*5:u*(flare?60:21)),flare?3:2,tone)
     }
   }
   c.globalAlpha=1;
   if(f.state!=='ko'){
     line([[-45,-2],[-25,2],[25,2],[45,-2]],tone,1.5)
   }
 }
 if(f.swing)afterimage(f,accent);
 if(f.swing?.art&&!f.swing.hit){
   // The pressure line runs with the actual blade until it touches.
   const [,x,y,u,v]=p;
   line([[x,y],[u,v]],accent,4);
   line([[x,y],[u,v]],paper,1.7);
   for(let j=1;j<=3;j++)diamond(u-j*7,v+j*(f.state==='rise'?4:-4),4-j*.75,accent)
 }
 stamp(n,p);
 if(!menu&&!n&&match.slipWindow()){
   // Twin crescents along the fighter's sides. The mask remains clear.
   const phase=1-match.slipWindow()/14;
   for(const side of [-1,1]){
     const radius=42+(reduce?0:phase*14);
     const base=side<0?Math.PI:0;
     for(const k of [0,1]){
       const start=base-.77+k*.19+(reduce?0:phase*.26);
       c.beginPath();c.arc(0,-48,radius+k*5,start,start+1.28);
       c.strokeStyle=k?paper:side<0?ice:gold;c.lineWidth=k?1.5:4;c.stroke()
     }
     diamond(side*(radius+3),-48,5,ink);
     diamond(side*(radius+3),-48,3,side<0?ice:gold)
   }
 }
 if(!menu&&!n&&match.lamps?.id===3&&match.clock-match.lamps.dash<=60&&match.phase==='fight'){
   const u=clamp((60-match.clock+match.lamps.dash)/60,0,1);
   line([[-38,2],[-38+76*u,2]],ice,3);
   diamond(-38+76*u,2,4,paper)
 }
 if(!menu&&!n&&match.lamps?.id===3&&f.state==='dash'&&!f.veil){
   for(let i=0;i<3;i++)line([[-65-i*6,-35-i*17],[-18,-39-i*17]],ice,2.5)
 }
 if(!menu&&f.veil>=15&&f.state==='dash'){
   for(const r of [43,49])line([[10,-113],[r,-93],[r+8,-61],[r,-30],[10,-10]],r===43?paper:ice,2.4)
 }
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
const {Journey,Masters,Gates,Lanterns}=window;
const names=['绯狐','苍鬼'];
let fighter=0,route=null,chapter=0,school=0;
const victories=new Set(),honors=new Set();
let slow=false,lamplit=false,touch=!!host;
const stars=new Set(),brights=new Set(),proofs=new Set();
let inForm=false,trialId=0;
const nextTrial=()=>[0,1,2].find(i=>!proofs.has(i))??(trialId+1)%3;
const trialNames=['折霞','震岳','渡刃'];
function trial(i){
 trialId=i;if(i!==2)fighter=i;lamplit=false;inForm=true;match=route=null;clean();
 selectSchool([0,2,4][i]);enterSchool()
}
const medals=()=>victories.size+honors.size;
const isGate=()=>route?.mode===4;
const side=n=>n^(route&&!isGate()?Number(route.mode===3):fighter);
const who=n=>isGate()&&n?Gates.schools[school][0]:names[side(n)];
const panels=['roads','brief','gates','loading','badGate','roster'];
const success=()=>route.plan.judge(match);
const lastStop=()=>route.index+1===Journey.list[route.mode].count;
const wrap=(x,n)=>(x+n)%n;

function leaveFight(to){
 Masters.cancel();inForm=false;route=match=null;stage=0;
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
function selectSchool(i){
 school=wrap(i,6);stage=Gates.schools[school][4];
 clear();load(backdrop(stage))
}
function enterSchool(){
 change('loading');
 Masters.load(school,predict=>{
   if(!predict){change('badGate');return}
   const rival=Masters.plan(school,predict,!!fighter);
   route={mode:4,index:school,plan:inForm?Masters.form(trialId,rival):lamplit?Lanterns.trial(school,rival):rival};
   depart()
 })
}
function nextGate(){
 const badges=lamplit?(slow?stars:brights):(slow?victories:honors);
 const open=Gates.schools.findIndex((_,i)=>!badges.has(i));
 return open<0?(school+1)%6:open
}
function nextGateForStart(){
 const i=Gates.schools.findIndex((_,j)=>!stars.has(j));
 return i<0?0:i
}
function capturePoses(m){
 return m.f.map(f=>({owner:f,x:f.x,state:f.state,t:f.t,stride:f.stride,p:pose(f)}))
}
function retry(){
 if(route){
   if(route.mode===2&&mode==='result'&&!success()){
     stopAt(2,0)
   }
   depart()
 }else start(match.practice);
 if(match&&!match.practice){match.phase='fight';match.count=0}
}
function navigate(id){
 if(id.startsWith('gate-'))return selectSchool(Number(id.slice(5)));
 switch(id){
 case 'roster':leaveFight('roster');break;
 case 'trial-0':case 'trial-1':case 'trial-2':trial(Number(id.slice(-1)));break;
 case 'fox':case 'oni':fighter=Number(id==='oni');change('menu');break;
 case 'roads':leaveFight('roads');break;
 case 'story':stopAt(0,chapter*4);break;
 case 'chapter':chapter=wrap(chapter+1,Journey.chapters);break;
 case 'arcade':stopAt(1,0);break;
 case 'survival':stopAt(2,0);break;
 case 'echo':stopAt(3,0);break;
 case 'depart':depart();break;
 case 'advance':if(success()&&!lastStop())stopAt(route.mode,route.index+1,route.plan.next(match));break;
 case 'lantern':lamplit=true;leaveFight('gates');selectSchool(nextGateForStart());break;
 case 'schools':lamplit=false;leaveFight('gates');selectSchool(school);break;
 case 'gates':
   if(mode==='menu'||mode==='roads')lamplit=false;
   leaveFight('gates');selectSchool(school);break;
 case 'gateNext':leaveFight('gates');selectSchool(nextGate());break;
 case 'pace':slow=!slow;clear();break;
 case 'swap':fighter=1-fighter;clear();break;
 case 'challenge':enterSchool();break
 }
}
const panelScale=()=>Math.min(iw/334,ih/352,tall?U*1.08:U*1.1);
function trialSeals(x,y,z,count,age=100){
 at(x,y,z);
 for(let i=0;i<3;i++){
   const px=(i-1)*27,on=i<count;
   const pop=on&&!reduce&&i===count-1?Math.max(0,1-age/14):0;
   diamond(px,0,13+pop*4,ink);
   diamond(px,0,11+pop*4,on?gold:'#977088');
   diamond(px,0,9,on?'#b63626':'#301829');
   if(on){
     poly([[px-5,5],[px+2,-5],[px+5,-6],[px-2,4]],paper);
     diamond(px+4,3,1.7,gold)
   }else diamond(px,0,3,'#976681')
 }
 c.restore()
}
function pageFrame(title,caption){
 const z=panelScale();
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
   const {btn}=pageFrame('试 锋 录','专招破印，再追斩     ◆     '+proofs.size+' / 3');
   const z=panelScale();
   for(const i of [0,1]){
     const x=i?73:-73,tone=i?ice:gold,id=i?'oni':'fox';
     const chosen=i===fighter;
     // Face each other. Crop from the same mask anchors as the HUD.
     at(mx+x*z,my-53*z,z);
     cutBox(0,0,137,70,10,chosen?tone:'#765063');
     cutBox(0,0,134,67,9,i?'#1b3048':'#522031');
     for(let j=0;j<4;j++)line([[-56+j*6,26],[-26+j*6,-26]],i?'#29475a':'#702939',2);
     const q=P.menu[0];
     at(-36,0);c.scale(i?-1:1,1);
     c.drawImage(i?img.oni:img.fox,q[8]-q[12]-12,q[9]-q[13]-115,45,46,-29,-29,58,59);c.restore();
     text(names[i],28,-12,18,paper,62);
     text(i?'震岳':'折霞',28,11,15,tone);
     if(proofs.has(i))diamond(56,-21,5,gold);
     text(i?'精挡 → 重':'斩中 → 重',0,51,15,tone,128);

     c.restore();
     btn('trial-'+i,(proofs.has(i)?'再试':'试招')+' · '+(i?'震岳':'折霞'),x,31,136,chosen,41,15);
     btn(id,chosen?'使用 '+names[i]:'换成 '+names[i],x,76,136,false,38)
   }
   btn('trial-2',(proofs.has(2)?'渡刃 ◆':'渡刃')+'  ·  冲刺闪反',-38,130,202,proofs.size===2&&!proofs.has(2),46,16);
   btn('home',back,104,130,68,false,46);
 }else if(mode==='roads'){
   const {btn,label}=pageFrame('征 途','绯狐与苍鬼   ·   两面铜符，一夜山火');
   btn('story','剧情 · 入第'+['一','二','三','四'][chapter]+'章',-48,-61,183,true,41,16);
   btn('chapter','换章 ›',98,-61,85);
   btn('arcade','街机 · 六擂争冠',-72,-10,134);
   btn('survival','生存 · 带伤九战',72,-10,134);
   btn('echo','苍鬼追忆  ·  前夜四战',0,36,278);
   btn('gates','六门问锋 '+victories.size+'/6',-72,82,134,false,40,14);
   btn('lantern','挑 灯 '+stars.size+'/6',72,82,134,false,40,14);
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
 }else if(mode==='gates'||mode==='loading'||mode==='badGate'){
   schoolSelect()
 }else if(isGate()){
   if(match.form){
     const m=match,ok=success(),f=m.form;
     const near=f.crossing?f.marks===2:m.f[1].hp<=25&&f.open;
     const {btn,label}=pageFrame(ok?f.crossing?'三 印 齐 破':'破 印 得 胜':near?'只差一刀':!f.open?'剑 印 未 破':'惜 败',route.plan.title);
     if(f.crossing){
       trialSeals(mx,my-52*panelScale(),panelScale()*1.32,f.marks);
     }else label((f.open?'已破印':'还差一招')+'    敌余 '+m.f[1].hp+' 体力',-52,17,gold);
     label(ok?'试锋  '+proofs.size+' / 3':f.crossing?'还差 '+(3-f.marks)+' 印':route.plan.status(m),-14,15,near?gold:ice);
     label(ok?'下一招 · '+trialNames[nextTrial()]:f.crossing?'流光取一印 · 破浪取两印':route.plan.tip,16,14);
     btn(ok?'trial-'+nextTrial():'retry',ok?'再试一招':'立即再战',0,68,279,true,46,18);
     btn('roster','选择剑手',-72,123,132,false,44);
     btn('home','返回主界面',72,123,132,false,44)
   }else if(match.lamps)lanternResult();else schoolResult()
 }else{
   const {plan:p,mode:k}=route,pass=success(),done=pass&&lastStop();
   const title=done?['归 刃','擂 主','破 晓','余 音'][k]:pass?'过 关':match.win?'惜 败':'招式未成';
   const {btn,label}=pageFrame(title,p.title+'   ·   '+match.reason);
   label(pass?p.after:match.win?p.tip:p.goal,-55,15,gold);
   label(!pass?'敌余 '+match.f[1].hp+' 体力    '+p.status(match):'连斩 '+match.best+'    精准挡 '+match.parries+'    体力 '+match.f[0].hp,-16,14,!pass&&match.f[1].hp<26?gold:paper);
   const next=p.next(match);
   label(next?'下一战   体力 '+next.hp+'   蓄气 '+next.energy:pass?(done?'下一程 · 挑灯试剑   '+stars.size+' / 6':p.status(match)):match.win?p.goal:p.tip,18,13,ice);
   const again=k===2?'再闯九战':'重试本场';
   if(done)btn('roads','返回征途',0,80,276,true);
   else btn(pass?'advance':'retry',pass?'前往下一战   '+(route.index+2)+' / '+Journey.list[k].count:again,0,80,276,true,45,17);
   btn(done?'home':'roads',done?'返回主界面':'返回征途',0,133,276)
 }
}
// The upper portion of the portrait layout belongs to the live challenger.
// On a wide display, the seal and character move to the left of the roster.
function insignia(i,x,y,size,col){
 at(x,y,size/18);
 diamond(0,0,18,ink);diamond(0,0,16,col);diamond(0,0,14,dark);
 if(i===0)poly([[-11,-5],[-2,-2],[0,3],[10,-7],[4,4],[-1,8],[-5,1]],col);
 if(i===1){
   line([[-7,-5],[0,-9],[7,-5],[6,3],[0,9],[-6,3],[-7,-5]],col,2);
   line([[0,-8],[0,8]],col,2)
 }
 if(i===2)for(let k of [-4,3])poly([[k-4,6],[k+3,-8],[k+5,0],[k+1,0]],col);
 if(i===3)poly([[5,-12],[-8,1],[0,1],[-5,11],[9,-3],[1,-3]],col);
 if(i===4)poly([[0,-11],[5,1],[7,-4],[9,3],[0,11],[2,3],[-1,0],[-3,8],[-8,1],[-3,-4],[-3,0]],col);
 if(i===5)for(let k of [-1,1])line([[0,-10*k],[9*k,0],[-3*k,0],[0,-4*k]],col,2);
 c.restore()
}
// Ribbed paper, bronze rims and a split tassel. The current seal has a
// pointed top, completed ones have a warm core even in reduced motion.
function paperLamp(x,y,z,lit,next,glyph,age){
 const rise=age>=0&&age<20&&!reduce?Math.sin(age*Math.PI/20):0;
 at(x,y-3*z*rise,z*(1+.13*rise));
 const rim=lit?gold:next?ice:'#bd8b78';
 if(lit){
   c.globalAlpha=.19+rise*.18;
   diamond(0,0,26,'#ff8439');
   cutBox(0,0,40,38,14,'#ff672a');c.globalAlpha=1
 }
 line([[0,13],[0,24]],ink,4);line([[0,15],[0,24]],rim,2);
 for(let i=-1;i<=1;i++)line([[0,21],[i*2.5,27-Math.abs(i)]],lit?'#ff7135':rim,1.5);
 cutBox(0,0,34,31,10,ink);cutBox(0,0,31,28,9,rim);
 cutBox(0,0,28,26,8,lit?'#e44418':next?'#24475c':'#322036');
 for(const d of [-1,1]){
   line([[d*8,-12],[d*11,-5],[d*11,5],[d*8,12]],lit?'#ff9843':next?'#427589':'#704258',1.5);
   cutBox(0,d*14,20,6,2,ink);box(-8,d*14-1,16,2,rim)
 }
 if(lit)cutBox(0,0,17,25,6,'#ffbe53');
 if(next)poly([[-5,-24],[0,-18],[5,-24]],ice);
 if(lit)line([[-5,-1],[-1,4],[6,-5]],'#58142b',3);
 else text(glyph,0,-1,14,next?paper:'#dfb8a1',17);
 if(rise>0){
   for(let i=0;i<8;i++){
     const r=19+age,a=i*.7854;
     diamond(r*Math.cos(a),r*Math.sin(a),3*rise,paper)
   }
 }
 c.restore()
}
function lampRow(x,y,z,id,lit,age=-1){
 at(x,y,z);
 line([[-75,-22],[-48,-19],[0,-17],[48,-19],[75,-22]],ink,4);
 line([[-75,-22],[-48,-19],[0,-17],[48,-19],[75,-22]],'#cf8f5a',1.5);
 for(const d of [-1,1])diamond(75*d,-22,3,gold);
 for(let i=0;i<3;i++){
   const glyph=Lanterns.crafts[Lanterns.trials[id][i+1]][2];
   const bob=reduce?0:1.25*Math.sin(life*.042+i*2);
   const py=bob-(i===1?0:2);
   paperLamp((i-1)*48,py,1,i<lit,i===lit,glyph,i===lit-1?age:-1)
 }
 c.restore()
}
function lampTarget(m){
 const a=m.f[0],l=m.lamps,k=Lanterns.task(l);
 if(!k)return '';
 if(k==='chase'&&m.clock-l.dash<=60)return 'cut';
 if(k==='heavy'||k==='blaze'){
   if(m.f[1].state!=='stun'&&(k==='heavy'||a.energy<100))return 'guard'
 }
 return Lanterns.crafts[k][3]
}
function danger(m){
 const [a,b]=m.f,s=b.swing;
 if(!s||b.t>=s.wind||!m.guardInRange())return null;
 const canBlock=!a.swing&&!['dash','hit','stun'].includes(a.state);
 const left=s.wind-b.t;
 // On the press tick dash.t is zero. Only 3..9 remaining ticks
 // place the dash on ages 2..8 when the blade becomes active.
 return {dodge:canBlock&&a.cd<=1&&left>=3&&left<=9,
   fraction:(b.t+1)/s.wind,heavy:b.state==='crush'||b.state==='burst',
   perfect:canBlock&&left<=8&&(a.state==='guard'?a.fresh&&a.t+left<8:a.parryCD<=1)}
}
function lanternHud(m){
 const l=m.lamps,k=Lanterns.task(l),age=m.clock-l.at;
 // On compact screens the lanterns take the meter's slot. The timer
 // and the action callout have their own reserved bands.
 if(tall){
   lampRow(mx,top+133*U,U,l.id,l.lit,age);
   if(!reduce&&callout?.lamp&&callout.t<17){
     const start=mx+(callout.x-cam)*scale,dest=mx+(l.lit-2)*48*U;
     for(let i=4;i>=0;i--){
       const u=clamp((callout.t-i)/12,0,1);
       if(!u||u===1)continue;
       const px=start+(dest-start)*u+Math.sin(u*Math.PI)*34*U;
       const h=floor+callout.y*scale;
       const py=h+(top+133*U-h)*u;
       diamond(px,py,(7-i)*U,ink);diamond(px,py,(6-i)*U,i?'#ff9a40':paper)
     }
   }
   const v=Lanterns.crafts[k];
   if(v){
     const x=mx,y=top+86*U;
     cutBox(x,y,144*U,27*U,9*U,ink);
     text(v[0]+'   '+l.lit+' / 3',x,y-U,14*U,ice,134*U)
     if(m.f[0].combo>0&&m.f[0].tally){
       const a=m.f[0],b=m.f[1],time=Math.min(a.tally,b.duration-b.t);
       const z=clamp(time/b.duration,0,1);
       cutBox(x-106*U,y,54*U,26*U,6*U,ink);
       text('× '+a.combo,x-106*U,y-3*U,13*U,gold,45*U);
       box(x-126*U,y+6*U,40*U*z,3*U,time<8?'#ff7349':gold)
     }
   }
 }else{
   lampRow(mx,top+88*U,.76*U,l.id,l.lit,age)
 }
}
function lanternResult(){
 const m=match,l=m.lamps,win=success(),n=nextGate();
 const {btn,label}=pageFrame(win?(stars.size===6?'长 明':'三灯齐明'):l.lit===2?'只差一灯':'灯 火 未 竟',
   Lanterns.trials[school][0]+'   ·   '+Gates.schools[school][0]+'    '+l.lit+' / 3');
 const z=panelScale();
 lampRow(mx,my-51*z,z*1.18,school,l.lit);
 const skill=Lanterns.crafts[Lanterns.task(l)];
 label(win?'已破 '+stars.size+' / 6    金灯 '+brights.size+' / 6':'差 '+(3-l.lit)+' 灯 · '+skill[0],-3,16,gold);
 label(win?(brights.size===6?'再战六门 · 问锋取双印':slow&&stars.size===6?'原速挑战 · 再取金灯':'下一阵 · '+Lanterns.trials[n][0]):skill[1],22,13,ice);
 const final=win&&brights.size===6;
 btn(win?final?'schools':'gateNext':'retry',win?final?'六门问锋':'下一阵':'立即再战',0,66,278,true,49,19);
 btn(win?'retry':'gates',win?'重试本阵':'另选一阵',-72,125,133,false,45);
 btn('home','返回主界面',72,125,133,false,45)
}
function schoolSelect(){
 const trial=Lanterns.trials[school],move=Lanterns.crafts[trial[1]];
 const [name,mark,line1,line2,scene,col]=Gates.schools[school];
 if(mode!=='gates'){
   const bad=mode==='badGate';
   const {label,btn}=pageFrame(name+' · '+mark,stages[scene]);
   label(bad?'招式载入失败':'剑手正在入场',-18,17,gold);
   if(!bad)for(let i=0;i<8;i++)diamond(mx+(i-3.5)*24*U,my+18*U,6*U,i<Masters.progress()?gold:'#71405a');
   if(bad)btn('challenge','重新载入',0,62,240,true,47,17);
   btn(inForm?'roster':'gates',inForm?'返回试锋':lamplit?'返回挑灯':'返回六门',0,121,240);
   return
 }
 const z=tall?Math.min(iw/335,ih/552):Math.min(iw/560,ih/345);
 const x=tall?mx:mx+111*z;
 const y=tall?bottom-128*z:my+33*z;
 const ax=tall?mx:mx-159*z;
 const foot=tall?top+(y-158*z-top)*.89:my+93*z;
 const size=tall?Math.min(1.79*z,(foot-top-70*z)/146):z*1.32;
 const head=tall?top+39*z:my-136*z;
 at(ax,head,z);
 cutBox(0,0,189,46,20,ink);
 line([[-75,19],[75,19]],gold,1);
 text(lamplit?'挑 灯 试 剑':'六 门 问 锋',0,-2,21,paper,146);
 c.restore();
 // A raised plinth under the enlarged fighter hides the floor seam.
 at(ax,foot,z);
 for(let i=0;i<4;i++)cutBox(0,3+i*3,(tall?236:197)-i*16,6,3,i===0?col:i===1?ink:'#503040');
 c.restore();
 at(ax+13*z,foot,size);
 actor({n:1,dir:-1,x:0,state:'idle',age:life},true);c.restore();
 if(lamplit){
   // Keep the cords outside both the sword and the speed selector.
   const glow=stars.has(school);
   if(tall){
     for(const dir of [-1,1]){
       const px=ax+dir*135*z,py=head+35*z;
       line([[px,top],[px,py-14*z]],'#ae734a',1.8*z);
       paperLamp(px,py,z*.91,glow,false,dir<0?'挑':'灯',-1)
     }
   }else{
     const px=ax+102*z,py=head+35*z;
     line([[px,top],[px,py-14*z]],'#ae734a',1.8*z);
     paperLamp(px,py,z*.87,glow,false,move[2],-1)
   }
 }
 const paceY=foot+(tall?30:43)*z;
 button('pace',ax,paceY,195,41,lamplit?(slow?'慢练  ½ 速 · 银灯    ↔':'试剑  原速 · 金灯    ↔'):slow?'慢练  ½ 速 · 一印    ↔':'问锋  原速 · 双印    ↔',false,14,z);
 at(x,y,z);
 cutBox(0,2,316,248,15,ink);cutBox(0,0,314,246,14,col);
 cutBox(0,0,311,243,13,'#25172e');
 insignia(school,-120,-87,24,col);
 text(name+' · '+(lamplit?trial[0]:mark),-19,-99,20,col,150);
 text(lamplit?(school===5?'精挡 → 三连 → 奥义':'点亮三灯 · '+move[0]+' × 3'):line1,19,-74,13,paper,242);
 text(lamplit?stars.size+' / 6':medals()+' / 12',112,-99,14,gold,62);
 line([[-138,-57],[138,-57]],'#765063');
 for(let i=0;i<6;i++){
   const sx=(i%3-1)*98,sy=i<3?-29:18;
   const [n,,,,,tone]=Gates.schools[i],id='gate-'+i;
   key(id,x+sx*z,y+sy*z,94*z,45*z);
   at(sx,sy+(on(id)?2:0));
   const selected=i===school;
   cutBox(0,0,92,40,7,selected?tone:hover===id?paper:'#644155');
   cutBox(0,0,89,37,6,selected?'#573045':'#321e36');
   if(selected)poly([[-7,16],[7,16],[0,21]],tone);
   insignia(i,-26,0,15,tone);
   text(n,10,-1,15,selected?paper:'#efd8c5',36);
   if((lamplit?stars:victories).has(i))diamond(36,5,4,ice);
   if((lamplit?brights:honors).has(i))diamond(36,-5,4,gold);
   c.restore()
 }
 text(lamplit?school===5?'按顺序出招 · 青框按挡':move[1]:line2,0,53,13,ice,288);
 c.restore();
 button(lamplit?'home':'roads',x-114*z,y+90*z,62,45,'返回',false,14,z);
 button('swap',x-37*z,y+90*z,82,45,names[fighter]+' ↔',false,14,z);
 button('challenge',x+77*z,y+90*z,135,46,lamplit?'点 灯':'挑 战',true,19,z)
}
function schoolResult(){
 const m=match,win=m.win===0,remain=m.f[1].hp,close=remain<=25;
 const {btn,label}=pageFrame(win?(honors.size===6?'双印圆满':victories.size===6?'六门全破':'破 门'):close?'只差一刀':'惜 败',route.plan.title+'    '+m.reason);
 const z=panelScale();
 for(let i=0;i<6;i++){
   const col=victories.has(i)?Gates.schools[i][5]:'#87647a';
   insignia(i,mx+(i-2.5)*45*z,my-60*z,(i===school?22:17)*z,col)
 }
 label(win?'战印 '+medals()+' / 12     最高 '+m.best+' 连斩':'对手还剩 '+remain+' 体力',-16,18,close||win?gold:paper);
 label(win?(slow&&victories.size===6?'试试原速 · 再取金印':'下一门 · '+Gates.schools[nextGate()][0]):slow?route.plan.tip:'可切慢练 · '+route.plan.tip,14,14,ice);
 btn(win?'gateNext':'retry',win?'下一门':'立即再战',0,61,278,true,49,19);
 btn(win?'retry':'gates',win?'再战本门':'另选一门',-72,121,133,false,45);
 btn('roads','返回征途',72,121,133,false,45)
}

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
   if(i&&match.form?.crossing){
     // This rival has no conventional life. Fill three lacquered seals instead.
     box(p-1,-6,L+2,13,ink);
     for(let j=0;j<3;j++){
       const q=p+j*L/3,lit=j<match.form.marks;
       box(q+1,-4,L/3-2,9,lit?'#c33929':'#483046');
       if(lit)box(q+1,-4,L/3-2,2,gold)
     }
     trialSeals(p+L/2,0,Math.min(.89,L/83),match.form.marks,match.clock-match.form.at)
   }else if(i&&match.lamps){
     box(p,-5,L,10,ink);
     for(let j=0;j<3;j++){
       const lit=j<match.lamps.lit,q=p+j*L/3;
       box(q+1,-4,L/3-2,8,lit?'#f57626':'#533246');
       if(lit)box(q+1,-4,L/3-2,3,gold);
       diamond(q+L/6,0,3,lit?paper:'#a87b66')
     }
   }else for(let j=1;j<6;j++)box(p+L*j/6,-4,1,8,'rgba(22,9,30,0.45)');
   box(p-1,9,L*.74+2,5,ink);box(p,10,L*.74*f.grit/100,3,'#80ead1');
   box(p-1,16,L*.63+2,6,ink);box(p,17,L*.63*f.energy/100,4,f.energy>=100?gold:'#b47fff');
   box(p+L*.315,16,1.5,6,paper);
   for(let j=0;j<(match.single?1:2);j++){diamond(-33-11*j,-16,5,ink);diamond(-33-11*j,-16,3.4,match.score[i]>j?gold:'#6b4956')}
   c.restore();
   text(who(i),s*(p+14),-16,13,paper,32,3);
   if(L>108)text(i?(match.practice?'陪练':isGate()?Gates.schools[Gates.active(school,f)][1]:levels[match.level]):'玩家',s*(p+50),-16,11,i?ice:gold,31,3);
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
 text(m.practice?'演武':m.form?'试锋':m.lamps?(slow?'慢练':'挑灯'):isGate()?(slow?'慢练':'第 '+(school+1)+' 门'):route?Journey.list[route.mode].name:'第 '+m.round+' 局',0,23,11,paper,52,3);
 c.restore();
 const sy=y+48*z;
 icon('pause',right-24*z,sy,40*z);icon('mute',left+24*z,sy,40*z);
 if(match.practice){
   button('target',mx-50*z,sy,90,34,match.practice==='lesson'?'陪练 · 出招 ›':match.practice==='block'?'木人 · 防御 ›':'木人 · 站立 ›',false,11);
   button('map',mx+50*z,sy,90,34,stages[stage]+'  ›',false,11)
 }
}
function controls(){
 detail().controls({key,at,cutBox,poly,diamond,text,line,box,c,U,life,iw,mx,bottom,left,right,tall,
   ink,paper,gold,ice,match,on,hover,pulse,threat:danger(match),focus:match.lamps?lampTarget(match):null,touch})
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
 if(e.mark||e.lamp||e.unseal)S.fx('select');
 const steel=e.type==='guard'||e.type==='parry'||e.type==='clash';
 const cross=steel&&crossing(f,match.f[1-e.n]);
 const point=cross||strikePoint(f,match.f[1-e.n]);
 e.x=point.x;e.y=point.y;
 const color=e.reply?e.reply===1?ice:gold:e.lamp?gold:steel?ice:e.n?'#eb8aff':e.art?(match.oni?ice:'#ff8951'):gold;
 const exp=reduce?0:e.art?24:e.strong?22:14;
 for(let i=0;i<exp;i++){
   const a=i*2.4+life*.1,v=(i%6)*.81+1;
   sparks.push({x:e.x,y:e.y,vx:v*Math.cos(a),vy:v*Math.sin(a)-.65,t:0,max:9+i%10,col:i%3?color:paper})
 }
 const title=e.mark?e.art+' +'+e.mark:e.lamp?'点灯 ×'+e.lamp:e.sealed?'未破印':e.art?e.art+(e.unseal?'破印':''):e.precise?'刀尖回气':{break:'破防',guard:'格挡',parry:'精准格挡',counter:'打断',clash:'交锋'}[e.type]||(e.combo>1?e.combo+' 连斩':'');
 // A late follow-up can still interrupt an attack, starting a new combo.
 if(!e.n&&e.combo===1&&f.chain>0)e.lateLink=true;
 const angle=point.angle;
 callout={...e,title,t:0,color,angle,other:cross?.other};shake=(e.n?-1:1)*(e.strong?2.7:1.23);
 // Sustain the crest across the entire stop. No full-screen colour pulse.
 flash=match.freeze+3
}
function glint(e){
 // A narrow reflection runs along the attacking edge. Steel on steel
 // catches a second, steeper ray in the colour of the guard.
 const steel=e.type==='parry'||e.type==='guard'||e.type==='clash';
 const t=reduce?.8:flash/(flash+e.t);
 const r=(steel?29:e.art?37:e.strong?32:22)*(.67+.33*t);
 at(e.x,e.y);c.rotate(e.angle);
 // A narrow blade streak for flesh, a broken ring for steel, and
 // angular shards for a heavy stroke. Never wash over either whole face.
 const travel=reduce?0:Math.min(1,e.t/9);
 const radius=(steel?15:e.strong?16:11)+travel*(e.strong?20:14);
 if(!reduce){
   c.globalAlpha=.17*t;
   c.fillStyle=e.color;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=Math.min(1,t*1.6);
 if(steel){
   for(let j=0;j<4;j++){
     const begin=j*Math.PI/2+.15;
     c.beginPath();c.arc(0,0,radius,begin,begin+1.17);c.lineWidth=e.type==='parry'?3:1.6;c.strokeStyle=e.color;c.stroke();
     if(e.type==='parry')diamond(radius*Math.cos(begin),radius*Math.sin(begin),2.8,paper)
   }
 }else{
   c.save();
   for(let j=0;j<(e.strong||e.art?10:6);j++){
     c.rotate(e.strong||e.art?.6283:1.0472);
     const outer=radius*(1.27+(j%3)*.3),inner=radius*(.36+travel*.48);
     poly([[inner,-2.6],[outer,0],[inner,2.6],[inner+1,0]],j%3?e.color:paper)
   }
   c.restore()
 }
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
 const roof=top+(match.lamps?(tall?183:126):match.practice?124:112)*U;
 const y=Math.max(roof,floor-169*scale-14*U)-(reduce?0:Math.min(e.t,16)*.26*U);
 at(x,y,U);c.globalAlpha=clamp((40-e.t)/10,0,1);
 if(tag){
   const q=17-width/2;
   cutBox(q,0,35,20,4,ink);cutBox(q,0,32,17,3,who?'#24405a':'#702231');
   text(isGate()&&(defending?1-e.n:e.n)?Gates.schools[school][0]:who?'苍鬼':'绯狐',q,0,12,who?ice:gold,30)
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
function pressure(m){
 const b=m.f[1],s=b.swing;
 if(s&&b.t<s.wind){
   const heavy=b.state==='crush'||b.state==='burst';
   const span=s.reach+s.travel*Math.cos(Math.PI/2*b.t/s.wind);
   const x=b.x-span,y=7,ratio=(b.t+1)/s.wind;
   const reaches=m.guardInRange();
   const alert=danger(m),perfect=alert?.perfect;
   const color=!reaches?'#c9b0b6':perfect?ice:heavy?'#ff764e':gold;
   c.globalAlpha=heavy?.88:.68;
   line([[x,y],[b.x-18,y]],ink,heavy?6:4);
   line([[b.x-18,y],[b.x-18-(span-18)*ratio,y]],color,heavy?4:2);
   for(let k=0;k<(heavy?2:1);k++){
     const l=x+k*9;
     line([[l+7,y-5],[l,y],[l+7,y+5]],color,2)
   }
   if(!reaches){
     line([[x,y-5],[x,y+5]],paper,1.5)
   }else{
     const anchor=m.f[0].x;
     diamond(anchor,y,perfect?8:5,ink);
     diamond(anchor,y,perfect?6:3,color);
     if(perfect)diamond(anchor,y,3,ink);
     if(alert?.dodge){
       for(const d of [14,22]){
         const x=anchor+d;
         line([[x,y-5],[x+5,y],[x,y+5]],ink,5);
         line([[x,y-5],[x+5,y],[x,y+5]],gold,2.5)
       }
     }
   }
   c.globalAlpha=1
 }
 if(m.edge>0){
   for(const sign of [-1,1]){
     const x=320+sign*(252-m.edge);
     for(let j=0;j<4;j++)line([[x-sign*6,-j*10-5],[x,-j*10],[x-sign*6,-j*10+5]],gold,2);
   }
 }
}
function tempo(m){
 const a=m.f[0],b=m.f[1];
 if(m.phase!=='fight')return;
 at(mx,top+84*U,U);
 if(a.combo&&a.tally){
   const time=Math.min(a.tally,b.duration-b.t),warn=time<8;
   cutBox(0,0,116,27,9,ink);
   text('连斩 ×'+a.combo,-25,-1,13,warn?'#ff906d':gold,55);
   box(6,-3,40,6,'#5a3540');
   box(6,-3,40*clamp(time/b.duration,0,1),6,warn?'#ff7353':gold);
   diamond(6+40*clamp(time/b.duration,0,1),0,4,paper)
 }else if(m.form?.crossing&&m.clock<1440){
   cutBox(0,0,111,26,8,ink);
   text('渡刃    '+m.form.marks+' / 3',0,-1,14,gold,98)
 }else if(m.form&&m.clock<1440){
   cutBox(0,0,138,26,8,ink);
   diamond(-52,0,8,m.form.open?ice:gold);
   if(!m.form.open)diamond(-52,0,4,ink);
   text(m.form.open?'已破印 · 击倒':'封印 · '+(fighter?'震岳':'折霞'),9,-1,14,m.form.open?ice:gold,107)
 }else if(!m.practice&&m.clock>1440){
   cutBox(0,0,126,23,8,ink);
   text(m.edge===170?'决胜圈':m.edge?'收阵 · '+Math.ceil((170-m.edge)*16/60)+' 秒':'收阵倒计时 '+Math.ceil((1800-m.clock)/60),0,0,13,gold)
 }else if(m.rules){
   const k=Gates.active(school,b),data=Gates.schools[k];
   cutBox(0,0,101,24,6,ink);insignia(k,-34,0,14,data[5]);
   text(data[1]+' · '+m.f[1].hp,10,0,13,data[5],71)
 }
 c.restore()
}
function battle(){
 drawStage(stage,false);
 const f=match.f;
 pressure(match);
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
 if(showImpact&&flash)glint(callout);
 c.restore();
 if(showImpact)feedback(callout);
 heads();
 if(mode==='fight'&&match.lamps&&(match.phase==='fight'||holdingBlow))lanternHud(match);
 else if(mode==='fight'&&!match.practice)tempo(match);
 if(mode==='fight'&&match.phase!=='end')controls();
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
 if(mode==='fight'&&m.phase!=='end'){
   if(m.practice==='lesson'&&!notice&&!m.slipWindow()){lesson(m);return}
   let carry='';
   if(m.phase==='ready'&&m.round>1&&!m.f[0].buffer){
     if(on('guard'))carry='已按住格挡 · 松开可取消';
     else if(on('cut'))carry='已按住轻斩 · 松开可取消';
     else if(on('left')&&on('right'))carry='左右同时按住 · 松开一侧移动';
     else if(on('left')||on('right'))carry='已按住移动 · 松开可取消'
   }
   const lessonTip=m.practice==='stand'&&m.artWindow()?'点重使出折霞 · 按住斩继续三连':m.practice==='stand'&&m.f[0].attacks?
     '斩键亮金框时再点，按住可三连':'';
   const closeWarning=m.lamps&&m.clock>1440&&m.clock<1870?
     (m.edge?'收阵 · 留意两侧':'收阵倒计时 '+Math.ceil((1800-m.clock)/60)):'';
   const windowTip=m.slipWindow()&&!m.form?.crossing?'闪过 · 斩回气，重破架':'';
   const tip=carry||windowTip||(m.slipWindow()&&m.form?.crossing?route.plan.status(m):'')||notice?.s||closeWarning||(m.f[0].veil?'解围 · 消耗半气':m.clutch?'绝境 · 刀尖回气':'')||(route&&(m.phase==='ready'?route.plan.tip:route.plan.status(m)))||(callout?.lateLink?'续斩晚了 · 命中时就点斩':'')||lessonTip||(m.practice&&m.clock<180?
     (m.practice==='stand'?'点两次木人练精准格挡':'再点木人练格挡'):'')||(m.phase==='ready'&&m.round===1&&m.count>29?
     ['按住轻斩可连击','对手举刀时格挡，挡住再反击','按住挡诱敌后撤，前进到位接轻斩'][m.level]:'');
   if(tip){
    const narrow=!tall&&iw<690*U;
    const y=tall?Math.max(floor+24*U,bottom-202*U):narrow?bottom-36*U:bottom-40*U;
    const room=tall?iw*.9:iw-490*U;
    if(narrow&&tip.length>6){
      const half=Math.ceil(tip.length/2);
      const available=Math.max(62*U,iw-490*U);
      text(tip.slice(0,half),mx,y-10*U,12*U,paper,available,3*U);
      text(tip.slice(half),mx,y+6*U,12*U,paper,available,3*U)
    }else text(tip,mx,y,13*U,paper,Math.min(295*U,room),3.5*U)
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
 text(guide?'招式表':res?(match.win?(match.f[1].hp<=25?'只差一刀':'惜 败'):'胜 利'):'暂 停',0,39-h/2,26,gold,110);
 if(guide){
  const info=[['移动','A / D','左右走位，拉开距离'],['轻斩','J','命中瞬间再点，或按住三连'],['重斩','K','起手慢，连劈两次破防'],['格挡','L','临击前按住，精准格挡后反击'],['冲刺','空格','闪过接斩回气，接重破架'],['奥义','I','紫气满格，突进斩击']];
  for(let i=0;i<info.length;i++){
   const y=-77+i*27,a=info[i];text(a[0],-115,y,14,paper);text(a[1],-71,y,12,ice,38);
   text(a[2],45,y,12,paper,182)
  }
  text('解围 O · 半气脱身    刀下空菱亮时可精准挡',0,76,11,gold,278);
  text(side(0)?'苍鬼 · 精准挡后按重，震岳反击':'绯狐 · 首斩命中按重，折霞撤步',0,92,12,ice,278);
 }else if(res){
   text(match.score[0]+'   :   '+match.score[1],0,-47,36,paper);
   text('最高连斩  '+match.best+'      精准格挡  '+match.parries,0,-6,14,ice,263);
   text(match.win?'对手还剩 '+match.f[1].hp+' 体力 · '+(difficulty===2?'按住挡诱敌后撤，松挡前进，见「轻斩」出刀':'看准起手格挡，近身后用轻斩反击'):(difficulty===2?'再战目标 · 两局全胜':'下一档 · '+levels[difficulty+1]),0,21,12,paper,270)
 }else text(route?route.plan.goal:match.practice?'演武场   ·   '+stages[stage]:levels[difficulty]+'   ·   第 '+match.round+' 局',0,-56,13,paper);
 c.restore();
 const btn=(id,x,y,w,s,hot)=>button(id,mx+z*x,my+z*y,w,36,s,hot,15,z);
 if(guide)btn('back',0,118,142,'返回',true);
 else if(res){
  button('retry',mx,my+58*z,237,46,'再战一场',true,18,z);btn('home',0,106,191,'返回主界面')
 }else{
  btn('resume',0,-18,200,'继续对决',true);
  btn('retry',-57,24,106,'重新开始');btn('guide',57,24,106,'招式表');
  btn('reduce',0,65,220,'减弱动态   '+(reduce?'开':'关'));
  btn(match.form?'roster':isGate()?'gates':route?'roads':'home',0,106,220,match.form?'返回试锋':isGate()?(match.lamps?'返回挑灯':'返回六门'):route?'返回征途':'返回主界面')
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
 if(!feed&&panels.includes(mode)){drawStage(mode==='brief'||mode==='gates'&&img[backdrop(stage)]?stage:0,true);panel();return}
 if(feed)window.DuskFeed.draw({title,button,mx,top,ih,U,tall,current:fighter,locked:!!match||mode!=='menu'});
 else if(mode==='menu'||mode==='guide'&&prior==='menu')menu();
 else battle();
 if(!feed&&!['menu','fight'].includes(mode)){buttons=[];if(mode==='result'&&route)panel();else popup()}
 if(!reported&&(feed?buttons.some(b=>b.id==='enter'):buttons.length)){
   reported=true;
   if(ready)ready();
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
const combat=['veil','left','right','dash','cut','crush','guard','burst'];
function activate(id,source='keyboard'){
 if(!id)return;
 if(id==='reload'){for(const k in failed)load(k);return}
 if(feed){
   window.DuskFeed.tap(id,dy,()=>{fighter=1-fighter;clear()});
   return
 }
 if(id==='mute'){muted=!muted;S.mute(muted);if(!muted)S.fx('select');return}
 if(mode==='fight'&&combat.includes(id)){
   if(match.phase==='end')return;
   if(id==='left'||id==='right'){
     // Two taps completed in order are a change of direction. Two
     // directions still physically held together continue to cancel.
     const other=id==='left'?'right':'left';
     if(!on(other))delete impulse[other]
   }
   impulse[id]=source;pulse[id]=life+6;
   if(id==='guard'&&danger(match)?.perfect){
     const b=match.f[1];
     catchTap={source,swing:b.swing}
   }else if(id!=='guard')catchTap=null;
   if(id==='dash'&&!match.f[0].cd)notice=null;
   if(id==='dash'&&match.f[0].cd>12){
     notice={s:'冲刺还需 '+(match.f[0].cd/60).toFixed(1)+' 秒',t:Math.min(30,match.f[0].cd)};return
   }
   if(id==='veil'&&match.f[0].energy<50){
     notice={need:50,s:'解围差 '+(50-match.f[0].energy)+' 气 · 格挡蓄气',t:54};return
   }
   if(id==='burst'&&match.f[0].energy<100){
     notice={need:100,s:'奥义差 '+(100-match.f[0].energy)+' 气 · 格挡蓄气',t:60};
     return
   }
   if(['dash','cut','crush','burst','veil'].includes(id)){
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
 touch=!!host||e.pointerType==='touch';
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
 if(owns(catchTap?.source))catchTap=null;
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
const bind={a:'left',d:'right',arrowleft:'left',arrowright:'right',j:'cut',k:'crush',l:'guard',i:'burst',o:'veil',' ':'dash',shift:'guard'};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||hidden||feed)return;
 const k=String(e.key).toLowerCase();
 if(![...Object.keys(bind),'escape','enter','m','p','h','t','g','b','r','1','2','3'].includes(k))return;
 e.preventDefault?.();if(e.repeat||keys[k])return;
 S.unlock();touch=false;
 let id='';
 if(!available()){if(k==='enter')activate('reload');return}
 if(k==='m')id='mute';
 else if(mode==='menu')id=({r:'roster',g:'gates',b:'lantern',enter:'start',' ':'start',h:'guide',t:'dojo',arrowleft:'prev',arrowright:'next',a:'prev',d:'next'})[k];
 else if(mode==='guide')id=['enter','escape','h'].includes(k)?'back':'';
 else if(mode==='pause')id=['enter','escape','p'].includes(k)?'resume':k==='h'?'guide':'';
 else if(mode==='result')id=k==='enter'?(route&&success()?match.form?'trial-'+nextTrial():isGate()?(match.lamps&&brights.size===6?'schools':'gateNext'):lastStop()?'roads':'advance':'retry'):k==='escape'?(match.form?'roster':isGate()?'gates':route?'roads':'home'):'';
 else if(panels.includes(mode)){
   if(mode==='roster'){
     if(k==='1'||k==='2'||k==='3')id='trial-'+(Number(k)-1);
     if(['d','a','arrowleft','arrowright'].includes(k))fighter=1-fighter
   }
   if(k==='escape')id=inForm?'roster':mode==='roster'||mode==='roads'||mode==='gates'&&lamplit?'home':mode==='brief'||mode==='gates'?'roads':'gates';
   if(k==='enter')id=({roster:fighter?'oni':'fox',roads:'story',brief:'depart',gates:'challenge',badGate:'challenge'})[mode];
   if(mode==='gates'&&k==='t')id='pace';
   if(mode==='gates'&&k==='h')id='swap';
   if(mode==='gates'&&['arrowleft','arrowright','a','d'].includes(k))selectSchool(school+(['a','arrowleft'].includes(k)?-1:1))
 }
 else if(mode==='fight')id=['escape','p'].includes(k)?'pause':bind[k];
 if(id){keys[k]=id;activate(id)}
});
window.addEventListener('keyup',e=>{delete keys[String(e.key).toLowerCase()]});
window.addEventListener('blur',()=>{if(mode==='fight')change('pause');clear()});
document.addEventListener('visibilitychange',()=>freeze(!!document.hidden));
window.addEventListener('resize',layout);
if(typeof dy?.onLifecycleChange==='function'){
 const area=dy.watchSafeArea?.(s=>{safe=s;layout()});
 const lifecycle=e=>{
   if(e.type==='hide'){freeze(true);return}
   if(e.type==='show'){freeze(false);return}
   if(e.scene!=='feed'&&e.scene!=='detail')return;
   host=true;touch=true;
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
 if(feed||mode==='menu'||mode==='gates'){life++;return}
 if(mode!=='fight'||!available())return;
 life++;
 const m=match;
 // If decoding outlasts the round, keep the last valid pose until the image is ready.
 if(!m.single&&m.phase==='end'&&m.count===1&&m.score[m.win]<2&&waiting[backdrop(m.round)])return;
 const held=id=>on(id)||impulse[id];
 const axis=Number(!!held('right'))-Number(!!held('left'));
 const before=m.freeze?null:capturePoses(m);
 const incoming=m.f[1].swing;
 if(catchTap&&(incoming!==catchTap.swing||incoming.hit||m.f[1].t>=incoming.wind))catchTap=null;
 m.tick({axis,guard:held('guard')||!!catchTap,cut:held('cut')});
 if(before)animateContact(m,before);
 if(route)route.plan.tick(m);
 if(!m.freeze)impulse={};

 if(notice&&(!(--notice.t)||notice.need&&m.f[0].energy>=notice.need))notice=null;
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
   else cameraWidth=Math.max(b-a+204,cameraWidth+change*(change>0?.32:.12))
 }
 if(m.phase==='result'){if(isGate()&&success()){
     if(m.form)proofs.add(trialId);
     else (m.lamps?stars:victories).add(school);
     if(!slow&&!m.form)(m.lamps?brights:honors).add(school)
   }change('result');return}
 if(!m.single&&!m.practice&&m.round-1!==stage){stage=m.round-1;clean();clear(true);prepare();S.music(stage+1)}
}
function frame(t){
 if(!hidden){
   const dt=lastT==null?0:clamp(t-lastT,0,100);lastT=t;
   const fighting=isGate()&&mode==='fight'&&match?.phase==='fight';
   bank+=dt*.06*(fighting?(match.form?Masters.formPace(match):(slow?.5:1)*Lanterns.pace(match)):1);
   while(bank>=1-1e-7){bank--;tick()}
   paint();
   if(mode==='loading'&&!feed&&buttons.length)Masters.advance()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})();
