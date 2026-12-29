(function(){
'use strict';
const canvas=document.getElementById('arena'),c=canvas.getContext('2d'),host=window.dy,S=window.DuskSound,P=window.Poses;
const signal=host?.deferFeedReady?.();
const ink='#191226',dark='#2d1c37',red='#db342b',paper='#fff4cf',gold='#ffcb69',ice='#7af3ff';
const levels=['入门','武者','宗师'], stages=['夕照楼','月下泉','焰之城'];
const src={fox2:'art/fox2.png',oni2:'art/oni2.png',v0:'art/vert0.png',v1:'art/vert1.png',v2:'art/vert2.png',fox:'art/fox.png',oni:'art/oni.png',logo:'art/logo.png',s0:'art/stage0.png',s1:'art/stage1.png',s2:'art/stage2.png'};
const img={},failed={},waiting={};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let safe=null,feed=!!host,hidden=false,ready=false,muted=false,reduce=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let W,H,left,right,top,bottom,iw,ih,mx,my,dpr,U,tall,scale,floor,cam=320,cameraWidth=0;
let mode='menu',prior='menu',difficulty=1,stage=0,match=null;
let buttons=[],keys={},hands={},hover='',impulse={},lastT=null,bank=0,life=0;
let pulse={};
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
const menuView=()=>mode==='menu'||feed||mode==='guide'&&prior==='menu';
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
   left=a?.left??W*.065;right=Math.min(a?.right??W*.88,W-42);top=a?.top??H*.11;bottom=Math.min(a?.bottom??H*.84,H*(feed?.77:.865));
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
// Lead into an interception only when the opposing weapon is already
// raised. Use the spacing on screen, without reading the next input.
function approach(f,s){
 const left=s.wind-f.t;
 if(left>2||left<1)return;
 const g=match.f[1-f.n],other=g.swing;
 const clash=other&&!other.hit&&other.power===s.power&&other.wind-g.t===left;
 const guarding=g.state==='guard'&&(g.grit>s.posture||g.fresh&&g.t+left<8);
 // A heavy swing at point-blank range has to leave room for a last-tick
 // guard. Keep an intermediate arc until the contact is resolved.
 const open=f.state==='crush'&&(g.state==='walk'||g.state==='idle');
 if(!clash&&!guarding&&!open)return;
 const remaining=(m,n)=>m.travel*Math.cos(n/m.wind*Math.PI/2);
 const gap=Math.abs(f.x-g.x)-remaining(s,f.t)-(clash?remaining(other,g.t):0);
 if(gap>s.reach)return;
 // When a second slash is guarded, keep the elbow in as the point
 // rises. Do not extend the full combo pose before a near-side bind.
 if(f.state==='rise'){
   if(guarding&&left===1)return gap<108?P.link_rise1[1]:P.link_rise1[2];
   return
 }
 if(open&&gap>=108)return;
 if(left===1&&open)return P.repel[2];
 // Slow down the last part of the arc when the blades meet early.
 const close=clash||gap<108;
 if(left===2){
   if(close&&f.state!=='burst')return open?P.link_finish0[0]:P.cut[6];
   if(f.chain===2&&gap<126)return P.crush[7];
 }else if(close)return P.cut[6];
 else if(gap<126||f.chain===2)return P.finish[10]
}
function pose(f){
 const r=recoil[f.n];
 if(r&&r.owner===f&&r.state===f.state){
   if(r.through&&r.through===f.swing){
     const t=f.t-f.swing.wind;
     if(t===0)return P.bind[5];
     if(t===1)return P.burst[10]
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
   if(t!=null&&f.age>t&&t<6)return P.cut[0];
   const breath=t==null||f.age===t?f.age+f.n*33:t-6;
   k=reduce?0:Math.floor(breath/6)%12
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
   const room=reverse?f.x-68:Math.abs(opponent.x-f.x)-88;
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
 const sheet=page=>page?(n?img.oni2:img.fox2):(n?img.oni:img.fox);
 if(p.length>14){
   const a=steps[n];
   // Hip armour covers the small difference between adjacent knee
   // bends. Place each tile at the actual ankle, not the nearest hip.
   function leg(near,x,lift){
     const col=clamp(Math.round(((near?p[14]-x:x-p[14])-(near?15:5))/3),0,16);
     const row=clamp(Math.round((41-p[15]-lift-20)/3),0,8);
     const cell=window.Legs[(near?153:0)+9*col+row];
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
 const k=clamp(Math.round((Math.abs(f.x-g.x)-88)/8),0,P.bind.length-1);
 const contact=event.move==='rise'?P.lowBind[Math.min(2,Math.floor((k+1)/3))]:P.bind[k];
 const bounce=[P.repel[Math.round(k/2)],P.deflect[Math.round(k/4)],P.guard[0]];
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
   }else if(f.state==='burst'&&f.t===f.swing.wind&&(b.p===P.cut[6]||b.p===P.finish[10])){
     // The opponent can let go or attack on the last frame. Start the
     // follow-through at chest height, from the shortened arc just shown.
     recoil[n]={owner:f,state:f.state,through:f.swing}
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
   if(!swing||recoil[n]?.swing===swing||f.t<swing.wind-(f.state==='burst'?3:2)||f.t>=swing.wind+swing.live+2||reduce){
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
   poly([a,b,atBlade(v,.99-w*(3-i)/3),atBlade(u,.99-w*(4-i)/3)],f.n?'#42cdfc':'#ff682e');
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
 const n=f.n,p=pose(f),accent=n?ice:gold;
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
const WHT='#ffffff';
function menu(){
 drawStage(0,true);
 const d=Math.min(iw*.286,(tall?86:128)*scale);
 for(let n=0;n<2;n++){
   at(mx+(n?d:-d),floor,scale);
   actor({n,dir:n?-1:1,x:0,state:'idle',age:life},true);c.restore()
 }
 const w=Math.min(iw*.855,(tall?335:305)*U);
 const y=top+(tall?ih*.172:ih*.164);
 c.imageSmoothingEnabled=true;c.drawImage(img.logo,mx-w/2,y-w*97/610,w,w*194/610);
 if(feed){
   button('enter',mx,top+ih*.78,212,54,match?'返回对决':'进入对决',true,22);return
 }
 icon('mute',right-25*U,top+25*U,34*U);
 const base=top+ih*(tall?.762:.793);
 const gap=tall?61:47;
 const cy=base-gap*U;
 const bh=tall?52:40;
 const selectH=Math.max(42*U,Math.min(44,46*U));
 key('prev',mx-59*U,cy,44*U,selectH);key('next',mx+59*U,cy,44*U,selectH);
 key('rank',mx,cy,74*U,selectH);
 at(mx,cy,U);
 cutBox(0,0,155,29,12,ink);
 for(let i of [-1,1]){
   at(59*i,0,i);
   const chosen=i<0?'prev':'next';
   diamond(0,0,14,on(chosen)||hover===chosen?paper:'#a9583d');
   diamond(0,0,12,dark);line([[-2,-5],[3,0],[-2,5]],gold,2.5);
   line([[16,0],[40,0]],'#bf6747',1);diamond(19,0,2,gold);c.restore()
 }
 for(let j=0;j<3;j++)diamond(-23+j*6,6-j*5,2.8,j<=difficulty?gold:'#62384d');
 text(levels[difficulty],10,0,15,paper);c.restore();
 button('start',mx,base,171,bh,'开始对决',true,20);
 for(let i of [-1,1]){at(mx+i*63*U,base,U*i);line([[-3,-5],[2,0],[-3,5]],gold,2);c.restore()}
 const by=base+(tall?56:43)*U;
 button('dojo',mx-45*U,by,82,tall?42:34,'演武场',false,14);
 button('guide',mx+45*U,by,82,tall?42:34,'招式表',false,14)
}
function heads(){
 const width=Math.min(iw-(tall?20:84)*U,(tall?340:550)*U);
 const z=U,L=width/z*.5-36;
 const y=top+35*z;
 at(mx,y,z);
 for(let i=0;i<2;i++){
   const f=match.f[i],s=i?-1:1,col=i?ice:'#ffa049',p=-L-28;
   c.save();c.scale(s,1);
   cutBox(p+L/2,0,L+7,16,4,ink);cutBox(p+L/2,0,L+4,13,3,'#da9659');box(p,-5,L,10,ink);
   box(p,-4,L*f.scar/150,8,'#b03139');box(p,-4,L*f.hp/150,8,f.hp<40?'#f94340':col);
   box(p,-4,L*f.hp/150,2,paper);
   for(let j=1;j<6;j++)box(p+L*j/6,-4,1,8,'rgba(22,9,30,0.45)');
   box(p-1,9,L*.74+2,5,ink);box(p,10,L*.74*f.grit/100,3,'#80ead1');
   box(p-1,16,L*.63+2,6,ink);box(p,17,L*.63*f.energy/100,4,f.energy>=100?gold:'#b47fff');
   for(let j=0;j<2;j++){diamond(-33-11*j,-16,5,ink);diamond(-33-11*j,-16,3.4,match.score[i]>j?gold:'#6b4956')}
   c.restore();
   text(i?'苍鬼':'绯狐',s*(p+14),-16,13,paper,32,3);
   if(L>108)text(i?(match.practice?'陪练':levels[difficulty]):'玩家',s*(p+50),-16,11,i?ice:gold,31,3);
   if(!tall){
    // The same mask silhouettes as the actors frame the outside of each bar.
    const x=s*(p-22);
    at(x,1,1);diamond(0,0,22,ink);diamond(0,0,20,col);diamond(0,0,18,dark);
    const face=P.idle[0];
    c.scale(s,1);c.drawImage(i?img.oni:img.fox,face[8]-face[12]-12,face[9]-face[13]-115,45,46,-15,-16,31,32);c.restore()
   }
 }
 cutBox(0,-1,53,38,8,ink);cutBox(0,-1,50,35,7,gold);cutBox(0,-1,47,32,6,dark);
 const m=match,sec=m.practice?'∞':m.extra?'决':Math.ceil((5940-m.clock)/60);
 text(String(sec),0,-3,22,sec<=10?'#ff6d56':paper,41);
 text(m.practice?'演武':'第 '+m.round+' 局',0,23,11,paper,52,3);
 c.restore();
 const sy=y+48*z;
 icon('pause',right-24*z,sy,40*z);icon('mute',left+24*z,sy,40*z);
 if(match.practice){
   button('target',mx-50*z,sy,90,34,match.practice==='lesson'?'陪练 · 出招 ›':match.practice==='block'?'木人 · 防御 ›':'木人 · 站立 ›',false,11);
   button('map',mx+50*z,sy,90,34,stages[stage]+'  ›',false,11)
 }
}
function controls(){
 const z=U;
 const y=bottom-(tall?105:42)*z;
 const label=(id,x,y,w,h,s,hint,accent)=>{
   key(id,x,y,w*z,h*z);
   at(x,y+(on(id)?2*z:0),z);
   const active=on(id)||pulse[id]>life;
   if(id==='burst'&&match.f[0].energy===100){
     cutBox(0,0,w+1,h+1,10,'#512553');cutBox(0,0,w,h,9,'#ffba51')
   }
   cutBox(0,2,w-3,h-2,8,ink);
   cutBox(0,0,w-4,h-4,8,active?paper:accent);
   cutBox(0,0,w-7,h-7,7,active?'#71384c':id==='cut'?'#bc2526':id==='guard'?'#1b3249':id==='burst'&&match.f[0].energy===100?'#713784':hover===id?'#4a2b4a':'#28192f');
   box(6-w/2,5-h/2,w-12,1,active?paper:accent);
   if(id==='left'||id==='right'){
     c.save();c.scale(id==='left'?-1:1,1);
     poly([[-9,-11],[9,0],[-9,11],[-5,0]],paper);c.restore()
   }else{
     const dim=id==='burst'&&match.f[0].energy<100||id==='dash'&&match.f[0].cd>0;
     const single=tall&&s.length===1;
     if(single){
       // Marks for guard, fast cut and heavy cut are legible without colour.
       at(0,-14,.75);
       if(id==='guard'){
         line([[-8,-6],[0,-9],[8,-6],[6,3],[0,8],[-6,3],[-8,-6]],ice,2);
         line([[0,-6],[0,4]],ice,2)
       }else{
         for(const k of id==='cut'?[0]:[-3,3])poly([[-10+k,7],[-1+k,-3],[10+k,-8],[2+k,0]],gold)
       }
       c.restore()
     }
     text(s,0,single?8:tall?-1:-5,tall?17:14,dim?'#c6afbc':paper,w-10);
     if(!tall)text(hint,0,10,9,accent,w-10);
     if(dim){
       const k=id==='burst'?match.f[0].energy/100:1-match.f[0].cd/43;
       box(7-w/2,h/2-7,(w-14)*k,2,accent)
     }
   }
   c.restore()
 };
 if(tall){
   const unit=Math.min(iw/5.35,z*64),cx=mx;
   for(const [i,id,s] of [[-2,'left',''],[-1,'right',''],[0,'guard','挡'],[1,'cut','斩'],[2,'crush','重']])
    label(id,cx+i*unit,y+30*z,unit/z-1,62,s,'',id==='guard'?ice:gold);
   label('dash',cx-1.53*unit,y-29*z,1.8*unit/z,48,'冲刺','',paper);
   label('burst',cx+1.53*unit,y-29*z,1.8*unit/z,48,'奥义','',match.f[0].energy===100?gold:'#b586ff')
 }else{
   const a=left+35*z,b=right-35*z;
   label('left',a,y,53,51,'','',paper);label('right',a+56*z,y,53,51,'','',paper);
   label('dash',a+120*z,y,62,51,'冲刺','空格',paper);
   label('crush',b,y,55,51,'重斩','K',gold);label('cut',b-58*z,y,55,51,'轻斩','J',gold);
   label('guard',b-116*z,y,55,51,'格挡','L',ice);
   label('burst',b-174*z,y,55,51,'奥义','I',match.f[0].energy===100?gold:'#b586ff');
   text('A   /   D',(a+28*z),y-34*z,10*z,paper,80*z,3*z)
 }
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
 const who=defending?1-e.n:e.n;
 const tag=defending||e.type==='counter'||e.combo>1;
 const label=e.title;
 const titleWidth=label?Math.min(72,16*label.length):0;
 const numberWidth=e.damage?(e.strong?46:36):0;
 const width=titleWidth+numberWidth+(tag?39:0)+(label&&e.damage?5:0);
 const margin=(width/2+6)*U;
 const x=clamp(mx+(e.x-cam)*scale,left+margin,right-margin);
 const roof=top+(match.practice?124:88)*U;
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
 heads();controls();
 const m=match;
 if(m.phase==='ready'||m.phase==='end'&&!holdingBlow){
   const s=m.phase==='end'?(m.win?'苍鬼得胜':'绯狐得胜'):m.count>29?'第 '+m.round+' 局':'交 锋';
   const yy=Math.max(top+(tall?125:91)*U,Math.min(floor-154*scale,top+ih*(tall?.28:.343)));
   at(mx,yy,U);
   cutBox(0,0,188,43,18,'rgba(28,14,35,0.89)');diamond(-80,0,4,gold);diamond(80,0,4,gold);
   text(s,0,0,26,paper,145,3);
   if(m.phase==='end')text(m.reason+'    '+m.score[0]+'   /   '+m.score[1],0,34,15,gold,130,3);
   c.restore()
 }
 if(mode==='fight'&&m.phase!=='end'){
   if(m.practice==='lesson'){lesson(m);return}
   let carry='';
   if(m.phase==='ready'&&m.round>1&&!m.f[0].buffer){
     if(on('guard'))carry='已按住格挡 · 松开可取消';
     else if(on('cut'))carry='已按住轻斩 · 松开可取消';
     else if(on('left')&&on('right'))carry='左右同时按住 · 松开一侧移动';
     else if(on('left')||on('right'))carry='已按住移动 · 松开可取消'
   }
   const tip=carry||notice?.s||(m.practice&&m.clock<180?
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
  const info=[['移动','A / D','左右走位，拉开距离'],['轻斩','J','命中后再按，或按住三连'],['重斩','K','起手慢，连劈两次破防'],['格挡','L','临击前按住，精准格挡后反击'],['冲刺','空格','配合方向，中段闪避'],['奥义','I','紫气满格，突进斩击']];
  for(let i=0;i<info.length;i++){
   const y=-77+i*27,a=info[i];text(a[0],-115,y,14,paper);text(a[1],-71,y,12,ice,38);
   text(a[2],45,y,12,paper,182)
  }
  text('体力在上，青条为架势。先赢两局获胜',0,76,11,gold,278);
  text('精准格挡无伤、蓄气更多，还能让对手失衡',0,92,11,ice,278);
 }else if(res){
   text(match.score[0]+'   :   '+match.score[1],0,-47,36,paper);
   text('最高连斩  '+match.best+'      精准格挡  '+match.parries,0,-6,14,ice,263);
   text(match.win?(difficulty===2?'按住挡诱敌后撤，松挡前进，见「轻斩」出刀':'看准起手格挡，近身后用轻斩反击'):'绯狐赢下了这场对决',0,21,12,paper,270)
 }else text(match.practice?'演武场   ·   '+stages[stage]:levels[difficulty]+'   ·   第 '+match.round+' 局',0,-56,13,paper);
 c.restore();
 const btn=(id,x,y,w,s,hot)=>button(id,mx+z*x,my+z*y,w,36,s,hot,15,z);
 if(guide)btn('back',0,118,142,'返回',true);
 else if(res){
  btn('retry',0,61,191,'再战一场',true);btn('home',0,104,191,'返回主界面')
 }else{
  btn('resume',0,-18,200,'继续对决',true);
  btn('retry',-57,24,106,'重新开始');btn('guide',57,24,106,'招式表');
  btn('reduce',0,65,220,'减弱动态   '+(reduce?'开':'关'));
  btn('home',0,106,220,'返回主界面')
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
 if(feed||mode==='menu'||mode==='guide'&&prior==='menu')menu();
 else battle();
 if(!feed&&!['menu','fight'].includes(mode)){buttons=[];popup()}
 if(!ready){ready=true;signal?.()}
 if(mode==='menu'&&!feed){load('fox2');load('oni2')}
}
function silence(){S.pause(hidden||feed||mode==='pause'||mode==='guide'&&prior==='pause')}
function change(to){clear();mode=to;prepare();bank=0;lastT=null;silence()}
function clean(){recoil=[];slashes=[[],[]];gait=[];steps=[];sparks=[];notice=callout=null;shake=flash=0;cameraWidth=0;cam=320}
function start(practice){
 clean();stage=practice&&match?.practice?stage:0;
 match=new window.Duel(difficulty,(seed+=577),id=>S.fx(id),practice);
 change('fight');S.reset();S.music(stage+1);S.fx('start');
 if(!practice)S.fx('round');
}
const combat=['left','right','dash','cut','crush','guard','burst'];
function activate(id,source='keyboard'){
 if(!id)return;
 if(id==='reload'){for(const k in failed)load(k);return}
 if(id==='enter'){host?.enterDetail?.();return}
 if(id==='mute'){muted=!muted;S.mute(muted);if(!muted)S.fx('select');return}
 if(mode==='fight'&&combat.includes(id)){
   if(match.phase==='end')return;
   impulse[id]=source;pulse[id]=life+6;
   if(id==='burst'&&match.f[0].energy<100){
     if(match.practice!=='lesson')notice={s:'奥义未满 · 命中或格挡蓄气',t:60};
     return
   }
   if(['dash','cut','crush','burst'].includes(id))match.queue(id,source);
   return
 }
 S.fx('select');
 switch(id){
 case 'prev':case 'rank':case 'next':difficulty=(difficulty+(id==='prev'?2:1))%3;break;
 case 'guide':prior=mode;change('guide');break;
 case 'back':change(prior);break;
 case 'start':start(false);break;
 case 'dojo':start('stand');break;
 case 'retry':start(match.practice);break;
 case 'pause':change('pause');break;
 case 'resume':change('fight');break;
 case 'home':match=null;stage=0;clean();S.reset();S.music(0);change('menu');break;
 case 'target':match.practice={stand:'block',block:'lesson',lesson:'stand'}[match.practice];match.begin();clean();clear();break;
 case 'reduce':reduce=!reduce;if(reduce){shake=flash=0;sparks.length=0}break;
 case 'map':stage=(stage+1)%3;prepare();S.music(stage+1);match.begin();clean();clear();break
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
 hands[e.pointerId]={id,x,y,move:id==='left'||id==='right'};
 if(combat.includes(id))activate(id,'p'+e.pointerId)
});
function withdraw(pid){
 const all=pid==null,src='p'+pid;
 const owns=v=>all?typeof v==='string'&&v[0]==='p':v===src;
 if(all)hands={};else delete hands[pid];
 for(const id of Object.keys(impulse))if(owns(impulse[id])){delete impulse[id];delete pulse[id]}
 const f=match?.f[0];
 if(owns(f?.buffer?.source))f.buffer=null
}
canvas.addEventListener('pointermove',e=>{
 const [x,y]=loc(e),id=hit(x,y),h=hands[e.pointerId];
 if(e.pointerType==='mouse'){hover=id;if(canvas.style)canvas.style.cursor=id?'pointer':'default'}
 if(!h)return;
 if(h.move){
   const a=buttons.find(b=>b.id==='left'),b=buttons.find(b=>b.id==='right');
   if(a&&b&&x>=a.x-a.w*.56&&x<=b.x+b.w*.56&&Math.abs(y-a.y)<a.h*.6){
     if(impulse[h.id]==='p'+e.pointerId)delete impulse[h.id];
     h.id=id==='left'||id==='right'?id:'';
   }else withdraw(e.pointerId)
 }else if(h.id!==id)withdraw(e.pointerId)
});
canvas.addEventListener('pointerup',e=>{
 const h=hands[e.pointerId];delete hands[e.pointerId];
 if(h&&h.id&&h.id===hit(...loc(e))&&!combat.includes(h.id))activate(h.id)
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
 else if(mode==='result')id=k==='enter'?'retry':k==='escape'?'home':'';
 else if(mode==='fight')id=['escape','p'].includes(k)?'pause':bind[k];
 if(id){keys[k]=id;activate(id)}
});
window.addEventListener('keyup',e=>{delete keys[String(e.key).toLowerCase()]});
window.addEventListener('blur',()=>{if(mode==='fight')change('pause');clear()});
document.addEventListener('visibilitychange',()=>freeze(!!document.hidden));
window.addEventListener('resize',layout);layout();
if(host){
 host.watchSafeArea?.(s=>{safe=s;layout()});
 host.onLifecycleChange?.(e=>{
   if(e.type==='hide'){freeze(true);return}
   if(e.type==='show'){freeze(false);return}
   feed=e.scene!=='detail';if(feed&&mode==='fight')change('pause');
   layout();freeze(e.visible===false)
 })
}
function tick(){
 if(feed||mode==='menu'){life++;return}
 if(mode!=='fight'||!available())return;
 life++;
 const m=match;
 // If decoding outlasts the round, keep the last valid pose until the image is ready.
 if(m.phase==='end'&&m.count===1&&m.score[m.win]<2&&waiting[backdrop(m.round)])return;
 const held=id=>on(id)||impulse[id];
 const axis=Number(!!held('right'))-Number(!!held('left'));
 const before=m.freeze?null:m.f.map(f=>({
   owner:f,x:f.x,state:f.state,t:f.t,stride:f.stride,p:pose(f)
 }));
 m.tick({axis,guard:held('guard'),cut:held('cut')});
 if(before)animateContact(m,before);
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
 if(!m.practice&&m.round-1!==stage){stage=m.round-1;clean();clear(true);prepare();S.music(stage+1)}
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
