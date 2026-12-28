'use strict';
const canvas=document.getElementById('sea'),c=canvas.getContext('2d');
const host=window.dy, readySignal=host&&host.deferFeedReady?host.deferFeedReady():null;
let feed=!!host,hidden=false,safe=null,ready=false;
const cream='#fff5cb',gold='#ffcf54',dark='#11243b',sea='#164767',blue='#256389',mint='#70ffe4';
let W,H,ratio,u,bx,by,scale,vertical,topY,dockY,cx,safeWidth,screenWidth;
let now=0,anim=0,timePrev=0,bank=0,game=new World(0,eventFx),mode='play',speed=1,quiet=false;
let select=-1,card=-1,spell=false,notice='',until=0,buttons=[],fx=[],hover='',pointer=null,down='',pressUntil=0;
let pendingBuild=null,heldAction=null;
let atlas=null,ground=null,landKey='',loaded=false,good=false,artError=false;
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const grounds=['art/coast0w.png','art/coast0p.png','art/coast1w.png','art/coast1p.png'];
function reset(id){
 game=new World(id,eventFx);mode='play';deselect();fx=[];hover='';pointer=null;until=0;speed=1;bank=0;
 Sound.restart();layout();
}
function layout(){
 W=window.innerWidth;H=window.innerHeight;if(W<=0||H<=0)return;
 ratio=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
 const a=safe&&safe.safeArea;
 let l=0,r=W,up=0,bottom=H;
 if(host){
   l=a?a.left:W*.06;r=a?a.right:W*.9;up=a?a.top:H*.115;bottom=a?a.bottom:H*(feed?.76:.87);
   if(!feed)r=Math.min(r,W-44);
   if(safe)for(const b of safe.avoidAreas||[]){
    if(b.bottom<up||b.top>bottom)continue;
    if(b.left>W*.65)r=Math.min(r,b.left-5);
    else if(b.right<W*.35)l=Math.max(l,b.right+5);
    else if(b.top>H*.5)bottom=Math.min(bottom,b.top-5);
    else up=Math.max(up,b.bottom+5);
   }
   up+=5;bottom-=8;
 }
 if(!host&&window.getComputedStyle){
  const pad=window.getComputedStyle(canvas);
  up=parseFloat(pad.getPropertyValue('--safe-t'))||0;bottom-=parseFloat(pad.getPropertyValue('--safe-b'))||0;
  l=parseFloat(pad.getPropertyValue('--safe-l'))||0;r-=parseFloat(pad.getPropertyValue('--safe-r'))||0;
 }
 // Fit the silhouettes, including masts, flags and fully upgraded weapons.
 vertical=H>W*1.08;safeWidth=Math.max(1,r-l);cx=(r+l)/2;
 const h=Math.max(1,bottom-up);
 u=vertical?Math.min(safeWidth/636,h/1120):Math.min(safeWidth/1040,h/684);
 screenWidth=safeWidth/u;
 topY=up+49*u;dockY=bottom-(vertical?165:72)*u;
 const worldTop=up+93*u, worldEnd=dockY-(vertical?119:106)*u;
 const top=vertical?621:310,foot=vertical?516:181;
 scale=Math.min(safeWidth/(vertical?516:1208),(worldEnd-worldTop)/(top+foot));
 bx=cx;by=(worldTop+worldEnd+(top-foot)*scale)/2;
 if(feed){
  const start=up+(vertical?196:154)*u, end=bottom-127*u;
  scale=Math.min(W/(vertical?480:1208),(end-start)/(top+foot));
  bx=W*.5;by=(start+end+(top-foot)*scale)/2
 }
 releasePointer();buttons=[];
 const key=grounds[game.map*2+Number(vertical)];
 if(key!==landKey){
  landKey=key;loaded=false;
  const image=new Image();
  image.onload=()=>{if(landKey===key){ground=image;loaded=true}};
  image.onerror=()=>{if(landKey===key){console.error('地形载入失败',key);landKey=''}};
  image.src=key;
 }
}
function loadAtlas(){
 artError=false;atlas=new Image();
 atlas.onload=()=>{good=true};
 atlas.onerror=()=>{artError=true;console.error('角色图集载入失败')};
 atlas.src='art/crew.png'
}
loadAtlas();
// A host may synchronously deliver init before detail.js has loaded.
function releasePointer(){
 if(heldAction&&heldAction.fromStar)spell=false;
 hover='';pointer=null;pendingBuild=heldAction=null;
 if(canvas.style)canvas.style.cursor='default'
}
function freeze(v){
 hidden=v;timePrev=0;releasePointer();
 // Returning from outside the battle should never arm the next map tap.
 if(v||feed)spell=false;
 if(v&&game.phase==='active'&&mode==='play')mode='pause';
 Sound.pause(v||mode!=='play'||feed);
}
if(host){
 if(host.watchSafeArea)host.watchSafeArea(s=>{safe=s;layout()});
 if(host.onLifecycleChange)host.onLifecycleChange(e=>{
   if(e.type==='hide'){freeze(true);return}
   if(e.type==='show'){freeze(false);return}
   if(e.scene==='feed'&&game.phase==='active'&&mode==='play')mode='pause';
   feed=e.scene!=='detail';layout();freeze(e.visible===false);
 });
}
document.addEventListener('visibilitychange',()=>freeze(document.hidden));
window.addEventListener('resize',layout);layout();
function xy(p){return vertical?{x:360-p.y,y:p.x-600}:{x:p.x-600,y:p.y-360}}
function toWorld(x,y){let a=(x-bx)/scale,b=(y-by)/scale;return vertical?{x:b+600,y:360-a}:{x:a+600,y:b+360}}
function poly(points,color,stroke,width=2){
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();
 if(color){c.fillStyle=color;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(points,color,n=2){
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.strokeStyle=color;c.lineWidth=n;c.stroke()
}
function rect(x,y,w,h,r,b,o,n=2){
 let a=x-w*.5,v=y-h*.5;r=Math.min(r,w*.5,h*.5);
 c.beginPath();c.moveTo(a+r,v);c.lineTo(a+w-r,v);c.quadraticCurveTo(a+w,v,a+w,v+r);
 c.lineTo(a+w,v+h-r);c.quadraticCurveTo(a+w,v+h,a+w-r,v+h);
 c.lineTo(a+r,v+h);c.quadraticCurveTo(a,v+h,a,v+h-r);c.lineTo(a,v+r);c.quadraticCurveTo(a,v,a+r,v);c.closePath();
 if(b){c.fillStyle=b;c.fill()}if(o){c.lineWidth=n;c.strokeStyle=o;c.stroke()}
}
function dot(x,y,r,b,o,n=2){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 if(b){c.fillStyle=b;c.fill()}if(o){c.strokeStyle=o;c.lineWidth=n;c.stroke()}
}
function label(s,x,y,size=22,color=cream,stroke=0,edge=dark,max=600){
 c.font='900 '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(stroke){c.lineWidth=stroke;c.strokeStyle=edge;c.strokeText(String(s),x,y,max)}
 c.fillStyle=color;c.fillText(String(s),x,y,max);
}
// Top three rows contain the scenery and eight badges. The five rows
// below use a common foot registration. The last strip holds impact FX.
function art(i,x,y,s=1){
 if(i>=22)i-=15;
 c.drawImage(atlas,i%5*336,Math.floor(i/5)*336,336,336,x-s*90,y-s*139,180*s,180*s);
}
function icon(i,x,y,size){art(i,x,y+size*.54,size/76)}
function sparkle(x,y,r,col=cream){poly([[x,y-r],[x+r*.25,y-1],[x+r*.8,y],[x+r*.2,y+1],[x,y+r],[x-r*.19,y+1],[x-r*.8,y],[x-r*.23,y-1]],col)}
function addFx(type,p,dur,props={}){
 if(fx.length<140)fx.push({type,x:p.x,y:p.y,t:0,dur,...props})
}
// Bursts can pay several bounties on the very same frame.
function bounty(v,amount){
 let near=fx.find(f=>f.type==='text'&&f.coins&&f.t<.22&&dist2(v,f)<80*80);
 if(near){
  near.coins+=amount;near.s='+'+near.coins;
 }else addFx('text',v,.78,{s:'+'+amount,col:gold,coins:amount})
}
function eventFx(id,v,z,radius){
 switch(id){
 case 'wave':Sound.music(Math.floor((v-1)/3));Sound.play(id);break;
 case 'fire':
  Sound.play(['arrow','bomb','ice','storm'][v.type]);
  if(z.length)addFx('bolt',v,.24,{pts:z.map(p=>({x:p.x,y:p.y}))});break;
 case 'hit':if(z!==0)Sound.play('hit');addFx('burst',v,z===0?.18:z===1?.40:.38,{k:z,radius});break;
 case 'kill':Sound.play('coin');bounty(v,z);break;
 case 'rage':addFx('text',v,1,{s:'狂暴',col:'#ff7759'});break;
 case 'heal':addFx('text',v,1,{s:'回复',col:mint});break;
 case 'leak':Sound.play(id);addFx('text',v,.95,{s:'−'+z,col:'#ff7166'});break;
 case 'meteor':Sound.play('storm');addFx('burst',v,.62,{k:4});break;
 case 'ready':
  if(heldAction&&heldAction.id==='ground')releasePointer();
  spell=false;syncCursor();Sound.play('ready');say((game.hurt?'守住了':'无损守波')+'  ·  补给 +'+v,1.45);break;
 case 'win':case 'lose':mode=id;deselect();syncCursor();Sound.play(id);break
 }
}
function range(pos,r,color){
 dot(pos.x,pos.y,r,'rgba(15,73,87,.22)',color,2.6);
 dot(pos.x,pos.y,r-5,null,'rgba(255,255,230,.6)',1.5);
}
function actor(k,frame,x,y,s){
 const z=s*(k===4?180/210:112/210);
 c.drawImage(atlas,frame*210,1008+k*150,210,150,x-z*105,y-z*120,z*210,z*150)
}
// A loop takes 32, 24, 40, 32 or 56 simulation ticks at base speed.
// Drive it by distance so that slowed, enraged and frozen units stay in phase.
const strides=[64*32,110*24,49*40,69*32,43*56].map(n=>n/60);
// Match each crown to its own counter. Shape and hue persist after the
// other king dies, even if a damaged king overtakes the first.
function insignia(rank,x,y,r){
 if(rank===1){
   poly([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],'#42ffe1',dark,3);
   line([[x-r*.45,y],[x,y-r*.5]],cream,2)
 }else{
   dot(x,y,r*.88,'#ff80ca',dark,3);
   dot(x-r*.2,y-r*.22,r*.23,cream)
 }
}
function creature(e){
 const a=xy(e),boss=e.k===4,s=[.69,.71,.81,.78,.98][e.k];
 const phase=e.d/strides[e.k]+(e.id||0)*.375;
 const f=reduced?0:Math.floor(phase*8)%8;
 const bounce=reduced||!e.id?0:Math.sin(phase*Math.PI*2)*[.7,2.5,.5,1.8,.8][e.k];
 c.save();c.translate(a.x,a.y+4);c.scale(1,.4);
 dot(0,0,s*(boss?53:32),'rgba(29,43,55,.32)');c.restore();
 if(e.slow>0||e.freeze>0)dot(a.x,a.y,boss?39:24,'rgba(66,236,255,.3)','#baffff',2);
 if(e.rage){
   dot(a.x,a.y,40,'rgba(251,52,15,.28)','#ff552f',3);
   for(let i=0;i<5;i++){
    const f=(anim*1.5+i*.41)%1;
    sparkle(a.x-42+21*i,a.y-16-48*f,7*(1-f),'#ff943b')
   }
 }
 actor(e.k,f,a.x,a.y+2+bounce,s);
 if(e.crest)insignia(e.crest,a.x,a.y+2+bounce-57*s,12*s);
 if(e.hit>game.clock-.09)sparkle(a.x+(boss?31:12),a.y-15,10)
}
// Keep a meter close to its owner and to its last displayed position.
// Older meters get their space first. A newly hurt unit takes an open slot
// without knocking an existing column sideways.
const lifted=new WeakMap();
function clamp(x,min,max){return Math.max(min,Math.min(x,max))}
function placeMeter(b,placed,dt){
 const ox=b.dx,oy=b.dy,step=b.known?dt*119:200;
 const xs=[clamp(0,ox-step,ox+step),ox],ys=[clamp(0,oy-step,oy+step),oy];
 const near=[];
 for(const a of placed){
  const x=a.x-b.x,y=a.y-b.y,w=(a.w+b.w)/2+6;
  if(Math.abs(x)>w+27||y>18||y<-64)continue;
  near.push({x,y,w});
  xs.push(x+w,x-w);ys.push(y+10,y-10)
 }
 let best=Infinity;
 for(const x of xs)for(const y of ys){
   let dx=clamp(x,-27,27),dy=clamp(y,-54,8);
   const d=Math.hypot(dx-ox,dy-oy);
   if(d>step){dx=ox+(dx-ox)*step/d;dy=oy+(dy-oy)*step/d}
   let cost=Math.hypot(1.3*dx,dy)+(b.known?.77:0)*Math.min(d,step);
   if(cost>=best)continue;
   for(const a of near)cost+=Math.max(0,a.w-Math.abs(dx-a.x))*Math.max(0,10-Math.abs(dy-a.y))*2;
   if(cost<best){best=cost;b.dx=dx;b.dy=dy}
 }
 b.x+=b.dx;b.y+=b.dy;
}
function meters(dt){
 const bars=[];
 for(const e of game.foes){
  if(e.hp<=0||e.hp===e.max&&e.k!==4)continue;
  const a=xy(e),last=lifted.get(e);
  const known=last&&last.vertical===vertical;
  bars.push({e,id:e.id,x:a.x,y:a.y-[46,52,49,55,94][e.k],w:e.k===4?78:36,
             known:!!known,dx:known?last.dx:0,dy:known?last.dy:0})
 }
 bars.sort((a,b)=>Number(b.known)-Number(a.known)||b.w-a.w);
 const placed=[];
 for(const b of bars){
   if(dt||!b.known)placeMeter(b,placed,dt);
   else {b.x+=b.dx;b.y+=b.dy}
   placed.push(b);
 }
 if(dt>0){
  // First keep labels close to their owners. Only a crowded group needs
  // the second pass, where the two neighbours share the shortest escape.
  separateMeters(bars,dt,false);
  separateMeters(bars,dt,true);
  for(const b of bars)lifted.set(b.e,{vertical,dx:b.dx,dy:b.dy});
 }
 return bars
}
function separateMeters(bars,dt,compact){
 if(bars.length<2)return;
 if(compact)for(const b of bars){b.baseX=b.dx;b.baseY=b.dy}
 for(let pass=0;pass<(compact?20:9);pass++){
  let settled=true;
  for(let i=1;i<bars.length;i++)for(let j=0;j<i;j++){
   const a=bars[i],b=bars[j],dx=a.x-b.x,dy=a.y-b.y;
   const px=(a.w+b.w)/2+(compact?5.5:6)-Math.abs(dx);
   const py=(compact?9.5:10.5)-Math.abs(dy);
   if(px<=0||py<=0)continue;
   settled=false;
   const side=compact?px<py:px<py*1.6&&pass%2===0;
   const share=compact ? .62 : .6;
   const x=side?(dx<0?-1:1)*px*share:0,y=side?0:(dy<0?-1:1)*py*share;
   nudgeMeter(a,x,y,dt,compact);nudgeMeter(b,-x,-y,dt,compact)
  }
  if(settled)break
 }
}
function nudgeMeter(b,x,y,dt,compact){
 let dx=b.dx+x,dy=b.dy+y;
 if(compact){
  // Allow at most one gauge height of extra travel per close pass.
  const d=Math.hypot(dx-b.baseX,dy-b.baseY);
  if(d>9){dx=b.baseX+(dx-b.baseX)*9/d;dy=b.baseY+(dy-b.baseY)*9/d}
 }else{
  dx=clamp(dx,-27,27);dy=clamp(dy,-54,8)
 }
 if(b.known){
  const old=lifted.get(b.e),d=Math.hypot(dx-old.dx,dy-old.dy);
  const step=dt*(compact?174:119);
  if(d>step){dx=old.dx+(dx-old.dx)*step/d;dy=old.dy+(dy-old.dy)*step/d}
 }
 b.x+=dx-b.dx;b.y+=dy-b.dy;b.dx=dx;b.dy=dy
}
function leader(b){
 if(Math.hypot(b.dx,b.dy)<12)return;
 const x=b.x-b.dx,y=b.y-b.dy;
 line([[x,y],[b.x,b.y]],'rgba(13,31,46,.72)',2);
 dot(x,y,2,cream,dark,1)
}
function vitality({e,x,y,w}){
 const q=e.hp/e.max;
 rect(x,y,w+5,9,4,dark);
 if(q>0)rect(x+w*(q-1)/2,y,w*q,5,2,e.rage||q<.3?'#ff6149':e.freeze>0?'#81ebff':'#87f36a')
}
function beacon(p,t){
 c.save();c.translate(p.x,p.y-96);
 c.rotate(-.22+.49*Math.sin(t*1.37));
 // Feather the tip in successive bands. The beam points out to sea.
 for(let i=0;i<8;i++){
  let a=14+18*i,b=a+18;
  c.globalAlpha=.25*(1-i/8);
  poly([[a,-a*.24],[b,-b*.24],[b,b*.24],[a,a*.24]],'#ffef8b');
  poly([[a,-a*.09],[b,-b*.09],[b,b*.09],[a,a*.09]],'#fffccc')
 }
 c.restore()
}
// Artwork shares a fixed pivot. The base never recoils or mirrors with the gun.
function part(i,x,y){
 c.drawImage(atlas,1680,i*264,264,264,x-66,y-66,132,132)
}
function mount(type,level){
 part(level-1,0,-28);
 const enamel=['#3ae4ae','#ff6534','#72fcff','#d894ff'][type];
 poly([[-8,-19],[0,-25],[8,-19],[0,-8]],enamel);
 line([[-5,-18],[0,-22]],cream,2.5)
}
const heading=new WeakMap();
function barrel(t,dt,r){
 const p=xy(t);
 // Aim in projected space. Anticipate a target crossing into range.
 let target=null;
 if(game.phase==='active'){
  for(const e of game.foes){
   if(e.hp>0&&(!target||e.d>target.d)&&dist2(t,e)<(t.range+38)**2)target=e
  }
 }
 const firing=game.phase==='active'&&game.clock-t.fired<.14;
 const goal=reduced?t.target:firing?t.target:target||t.target;
 const pivot=-60;
 const point=goal?xy(goal):null;
 const bearing=point?Math.atan2((point.y-p.y-15-pivot*r)/.8,point.x-p.x):-.94;
 const last=heading.get(t);
 let angle=bearing;
 if(last&&last.vertical===vertical&&last.type===t.type&&!reduced){
   const diff=bearing-last.angle;
   const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
   angle=last.angle+clamp(turn,-dt*16,dt*16)
 }
 heading.set(t,{angle,vertical,type:t.type});
 return {angle,pivot}
}
function emplacement(t,a,i,dt){
 const r=1+(t.level-1)*.055;
 const age=game.clock-t.fired;
 const kick=!reduced&&game.phase==='active'?Math.max(0,1-age/.21)**2:0;
 c.save();c.translate(a.x,a.y);c.scale(r,r);
 mount(t.type,t.level);
 if(t.type<2){
   const {angle,pivot}=barrel(t,dt,r);
   const cannon=t.type===1;
   const offset=(cannon?36:51)-kick*(cannon?9:5);
   c.translate(0,pivot);c.scale(1,.8);c.rotate(angle);
   part(3+t.type,offset-(cannon?36:51),0);
   // Store the projected muzzle once per projectile. Subsequent tracking
   // must not pull the projectile's initial position with it.
   for(const b of game.shots){
    if(b.x!==t.x||b.y!==t.y||b.k!==t.type||b.life>b.dur)continue;
    if(b.muzzle&&b.muzzle.vertical===vertical)continue;
    b.muzzle={vertical,x:r*offset*Math.cos(angle),y:r*(pivot+.8*offset*Math.sin(angle))}
   }
   if(kick>0){
    c.globalAlpha=kick;
    sparkle(offset+(cannon?19:5),0,(cannon?25:12)*Math.sqrt(kick),cannon?'#ff9127':mint);
    sparkle(offset+(cannon?18:4),0,(cannon?15:8)*Math.sqrt(kick));
   }
 }else{
   const dy=kick*4+(reduced?0:1.75*Math.sin(2.75*anim+i));
   const ice=t.type===2;
   if(t.level>1){
    for(let side of [-1,1]){
     const x=side*(t.level===3?43:39),y=-66-dy*1.2;
     poly([[x,y-13],[x+7,y],[x,y+12],[x-7,y]],ice?'#4ce3ff':'#ce8eff',dark,2.5);
     line([[x-4,y],[x,y-8]],cream,2.2)
    }
   }
   part(3+t.type,0,-72+dy);
   sparkle(-12,-75+dy,5+Math.sin(anim*4+i)*2+kick*10);
 }
 c.restore();
 for(let j=0;j<t.level;j++)icon(27,a.x+(j-(t.level-1)/2)*16,a.y+13,19);
 if(t.level===3)sparkle(a.x+32,a.y-7,5+2*Math.cos(anim*3+i),gold)
}
function projectile(b){
 const f=1-b.life/b.dur,p=xy(b),r=xy(b.e),size=1+(b.l-1)*.055;
 // Apply muzzle offsets once in projected space. Screen up is not world up in portrait.
 if(b.k<2&&b.muzzle&&b.muzzle.vertical===vertical){
   p.x+=b.muzzle.x;p.y+=b.muzzle.y
 }else p.y-=(b.k===2?88:60)*size;
 r.y-=15;
 const dx=r.x-p.x,dy=r.y-p.y,arc=b.k===1?54:0;
 const x=p.x+dx*f,y=p.y+dy*f-arc*4*f*(1-f);
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy-arc*4*(1-2*f),dx));
 if(!b.k){
  line([[-18,0],[3,0]],dark,6);line([[-18,0],[3,0]],gold,3);
  poly([[7,0],[-2,-5],[-2,5]],cream,dark,1);
  line([[-16,0],[-20,-3]],cream,2.5);line([[-16,0],[-20,3]],cream,2.5)
 }else{
  const bomb=b.k===1;
  if(!reduced)for(let j=1;j<=4;j++){
   c.globalAlpha=(5-j)*.18;
   dot(-j*6,0,8-j,bomb?'#ff7e27':'#b5fcff')
  }
  c.globalAlpha=1;
  dot(0,0,bomb?9:7,bomb?dark:'#75ffff',bomb?'#ff9f33':blue,2.5);sparkle(1,-3,3)
 }
 c.restore()
}
// Positions in the hand-painted plate's coordinate space, before bleed.
// These are the four brass lamps emitted by the harbour terrain bake.
const nightLights=[
 [[261,504],[367,533],[865,152],[1050,384]],
 [[212,253],[207,355],[564,845],[332,1054]]
];
function harbour(start,t){
 if(game.map){
   for(const [x,y] of nightLights[Number(vertical)]){
    const u=x-(vertical?360:600),v=y-(vertical?600:360)-28;
    const pulse=Math.sin(2.1*t+x)*.5+.5;
    c.save();c.globalAlpha=.11+pulse*.11;
    dot(u,v,22+5*pulse,'#ffb749');dot(u,v,12,'#ffd838');
    c.globalAlpha=.7; sparkle(u,v,6+3*pulse,cream);c.restore()
   }
 }
 // The skiff displaces water on either side of the pier. Break each
 // reflection up at the pilings, and keep it below the landing party.
 const x=start.x-(vertical?0:21), y=start.y+(vertical?-2:7);
 c.save();
 for(const side of [-1,1])for(let i=0;i<3;i++){
   if(!vertical&&side>0)continue;
   const phase=(t*.44+i/3)%1, a=phase*Math.PI;
   const left=x+side*(50+33*phase),top=y+11+phase*13;
   c.globalAlpha=.75*Math.sin(a);
   line([[left-side*11,top+2],[left,top],[left+side*11,top-6]],'#cbfff7',3);
   line([[left-side*16,top+7],[left-side*4,top+6]],'#6be0da',2)
 }
 c.restore()
}
function scene(dt){
 c.fillStyle=game.map?'#202d66':'#07527b';c.fillRect(0,0,W,H);
 c.save();c.translate(bx,by);c.scale(scale,scale);
 let w=vertical?1160:1640,h=vertical?1640:1160;
 c.drawImage(ground,-w*.5,-h*.5,w,h);
 // Extend the current into wide or tall margins beyond the painted coast.
 const edges=[-bx/scale,(W-bx)/scale,-by/scale,(H-by)/scale];
 if(edges[0]<-w/2||edges[1]>w/2||edges[2]<-h/2||edges[3]>h/2){
  for(let j=Math.floor(edges[2]/32);j<edges[3]/32;j++){
   for(let i=Math.floor(edges[0]/66);i<edges[1]/66;i++){
    const a=i*66,b=j*32;
    if(Math.abs(a)<w/2-60&&Math.abs(b)<h/2-60)continue;
    const seed=(i*27.83+j*51.95);
    const x=a+25*Math.sin(seed)+3*Math.sin(anim+seed),y=b+13*Math.cos(seed*4);
    const len=9+6*Math.sin(seed*7+anim*.7);
    line([[x-len,y],[x,y-1.6],[x+len,y]],'rgba(85,201,231,.32)',2.6);
    if(Math.cos(seed)>.28)line([[x+5,y+5],[x+len+4,y+5]],'rgba(113,228,240,.34)',1.5)
   }
  }
 }
 const start=xy(game.pos(0)),end=xy(game.pos(game.land.len)),t=anim;
 for(let i=0;i<116;i++){
   let a=((i*331.7)%1800)-900,b=((i*217.6)%1820)-910;
   if(vertical?Math.abs(a)<288&&Math.abs(b)<560:Math.abs(a)<490&&Math.abs(b)<244)continue;
   let q=Math.sin(i*1.8+t*1.6);
   if(q>.36)sparkle(a+5*Math.cos(i+t),b,5*(q-.33),'#bdfff8');
 }
 harbour(start,t);
 const preview=previewPlan();
 if(preview){
   const v=game.towers[preview.index];
   range(xy(v),plans[preview.type].range,mint);
   if(pendingBuild)emplacement({...v,type:preview.type,level:1,fired:-5},xy(v),preview.index,0)
 }else if(select>=0){
   const a=game.towers[select],b=xy(a);
   if(a.level)range(b,a.range,mint);
   else{
    const affordable=plans.filter(k=>k.cost<=game.gold).map(k=>k.range);
    if(affordable.length){
     const inner=Math.min(...affordable),outer=Math.max(...affordable);
     range(b,inner,mint);
     if(outer>inner)dot(b.x,b.y,outer,null,cream,3)
    }
   }
 }
 if(spell){
  for(let v of game.foes)dot(xy(v).x,xy(v).y,31,null,'#ffe371',3);
  if(pointer&&hit(pointer)==='ground'){
   const target=toWorld(pointer.x,pointer.y);
   const ready=game.foes.some(e=>e.hp>0&&dist2(e,target)<=116**2);
   const a=xy(target);
   range(a,116,ready?gold:'#ff7853');
   for(const dir of [-1,1]){
    line([[a.x+dir*70,a.y],[a.x+dir*115,a.y]],cream,3);
    line([[a.x,a.y+dir*70],[a.x,a.y+dir*115]],cream,3)
   }
  }
 }
 if(game.phase==='ready'){
   for(let i=0;i<9;i++){
    const gap=(game.land.len-216)/9, q=i+(t*37/gap)%1;
    let v=150+gap*q,a=xy(game.pos(v)),b=xy(game.pos(v+2));
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    c.globalAlpha=.85*Math.min(1,q*2,(9-q)*2);line([[-6,-10],[5,0],[-6,10]],'#c6803a',7);line([[-6,-11],[4,-1],[-6,9]],'#fff3c3',4);c.restore();
   }
 }
 c.save();c.translate(start.x-(vertical?0:21),start.y+(vertical?-2:7)+Math.sin(t*2.1)*2.1);c.rotate(Math.sin(t*1.7)*.028);art(6,0,0,vertical?.84:.98);c.restore();
 beacon(end,t);
 art(5,end.x,end.y,1.04);
 sparkle(end.x,end.y-96,11+Math.sin(3*t)*4,'#fffdda');
 game.towers.forEach((v,i)=>{
   let a=xy(v),sel=i===select;
   if(sel||(!v.level&&card>=0)){
    c.save();c.translate(a.x,a.y-2);c.scale(1,.7);
    dot(0,0,53+3*Math.sin(t*5),'rgba(90,255,219,.2)',sel?cream:mint,4);c.restore()
   }
   if(!v.level){
    if(pendingBuild&&preview&&i===preview.index)return;
    art(4,a.x,a.y,sel?1.1:1.02);
    if(card>=0||sel){
     dot(a.x,a.y-6,19,sel?'#16715d':'#166868',cream,2.5);
     line([[a.x-9,a.y-6],[a.x+9,a.y-6]],cream,5);
     line([[a.x,a.y-15],[a.x,a.y+3]],cream,5)
    }
    return
   }
   emplacement(v,a,i,dt)
 });
 if(game.phase==='ready'){
   for(let i=1;i>=0;i--){
    let k=Number(game.spec[1][i]);
    creature({...game.pos(129-i*66,i===0?-1:1),d:129-i*66,k,hp:1,max:1,hit:-1})
   }
 }
 // Put the flash under the bodies and draw feet from far to near.
 for(const e of fx)if(e.type==='burst')effect(e);
 const crowd=game.foes.filter(e=>e.hp>0).sort((a,b)=>xy(a).y-xy(b).y);
 for(const e of crowd)creature(e);
 for(let b of game.shots)if(b.life<=b.dur)projectile(b);
 for(const e of fx)if(e.type==='bolt')effect(e);
 const gauges=meters(dt);
 for(const bar of gauges)leader(bar);
 for(const bar of gauges)vitality(bar);
 readouts(gauges);
 c.restore()
}
// Reserve space for the older numbers first. Keep the chosen offset as
// units move past. Only steer again if something is entering the label.
function readouts(gauges){
 if(!fx.some(e=>e.type==='text'))return;
 const size=Math.max(23,Math.min(33,12/scale)),boxes=[];
 for(const b of gauges)boxes.push({x:b.x,y:b.y,w:b.w+5,h:9,weight:5});
 for(const v of game.foes){
   if(v.hp<=0)continue;
   const a=xy(v),r=v.k===4?36:21;
   boxes.push({x:a.x,y:a.y-r,w:r*2,h:r*2,weight:2})
 }
 for(const e of fx){
   if(e.type!=='text')continue;
   const a=xy(e),w=size*(e.coins?.73*e.s.length:2)+6,h=size+6;
   const lift=reduced?0:18*(1-(1-e.t/e.dur)**2);
   const last=e.pop,known=last&&last.vertical===vertical;
   const x0=known?last.x:a.x,y0=known?last.y+last.lift-lift:a.y-(e.coins?56:78)-lift;
   const left=(cx-safeWidth/2-bx)/scale+w/2+3,right=(cx+safeWidth/2-bx)/scale-w/2-3;
   const top=(topY+49*u-by)/scale+h/2,bottom=(dockY-119*u-by)/scale-h/2;
   let x=clamp(x0,left,right),y=clamp(y0,top,bottom);
   const near=[];
   for(const b of boxes){
     if(Math.abs(b.x-a.x)>175||Math.abs(b.y-a.y)>224)continue;
     near.push({x:b.x,y:b.y,rx:(b.w+w)/2+6,ry:(b.h+h)/2+6,weight:b.weight})
   }
   function cost(px,py){
     let sum=0;
     for(const b of near){
       const dx=b.rx-Math.abs(px-b.x),dy=b.ry-Math.abs(py-b.y);
       if(dx>0&&dy>0)sum+=Math.min(dx,dy)*b.weight
     }
     return sum
   }
   let best=cost(x,y);
   if(best>0&&(!known||(!reduced&&e.t>last.t))){
     const step=known?180*(e.t-last.t):200;
     const ox=x,oy=y;
     function test(px,py){
       const dx=clamp(clamp(px,a.x-106,a.x+106),left,right)-ox;
       const dy=clamp(clamp(py,a.y-158,a.y+16),top,bottom)-oy;
       const d=Math.hypot(dx,dy);
       if(!d)return;
       const k=Math.min(1,step/d);
       px=ox+dx*k;py=oy+dy*k;
       const score=cost(px,py)+d*k*(known?.45:.14);
       if(score<best){best=score;x=px;y=py}
     }
     if(known){
       for(const b of near){
         if(Math.abs(ox-b.x)>=b.rx||Math.abs(oy-b.y)>=b.ry)continue;
         test(b.x-b.rx,oy);test(b.x+b.rx,oy);test(ox,b.y-b.ry);test(ox,b.y+b.ry)
       }
     }else{
       for(const dx of [0,-36,36,-72,72,-105,105])
         for(let dy=-156;dy<=12;dy+=21)test(a.x+dx,a.y+dy)
     }
   }
   e.pop={x,y,lift,t:e.t,vertical,size};
   boxes.push({x,y,w,h,weight:8});
   effect(e)
 }
}
function effect(e){
   const a=xy(e),f=e.t/e.dur;
   c.save();c.globalAlpha=Math.min(1,(1-f)*2);
   if(e.type==='text'){
     label(e.s,e.pop.x,e.pop.y,e.pop.size,e.col,5)
   }
   if(e.type==='bolt'){
     a.y-=67;for(let v of e.pts){
       let b=xy(v);b.y-=18;
       let path=[[a.x,a.y],[(a.x+b.x)/2-8,(a.y+b.y)/2+10],[(a.x+b.x)/2+9,(a.y+b.y)/2-6],[b.x,b.y]];
       line(path,'#8233ce',9);line(path,'#fff4fb',4);a.x=b.x;a.y=b.y;
     }
   }
   if(e.type==='burst'){
     let r=e.radius&&e.k!==0?e.radius:[14,78,64,51,116][e.k],col=[cream,'#ff7b19','#8bffff',gold,'#ff491c'][e.k];
     const cy=a.y-(e.k===0?14:0),wave=1-(1-f)**3;
     const x=a.x;
     if(e.k===4&&!reduced&&f<.4){
       // Short incandescent trail ending at the actual impact, never a delayed hit.
       const len=178*(1-f/.4);
       poly([[x-18,cy-7],[x+len,cy-len*1.4],[x+24,cy-9]],'#ff8336');
       poly([[x-6,cy],[x+len*.85,cy-len*1.25],[x+13,cy-7]],cream)
     }
     if(e.k===1&&!reduced){
       const i=Math.min(11,Math.floor(f*12));
       const size=r*140/62;
       c.drawImage(atlas,i*140,1758,140,140,x-size/2,cy-size/2,size,size);
       c.restore();return
     }
     if(e.k===4){
      // Damage and the first fireball share an impact frame, even at 2×.
      for(let j=0;j<6;j++){
       let v=j*2.4,dx=Math.cos(v)*r*wave*.43,dy=Math.sin(v)*r*wave*.32;
       let s=(1-f)*r*(.23+.045*(j%3));
       dot(x+dx,cy+dy-f*27,s,'#d34428','#85312a',2);
       dot(x+dx,cy+dy-f*27-s*.28,s*.81,'#ffb526');
       dot(x+dx,cy+dy-f*27-s*.43,s*.48,cream)
      }
     }
     if(e.k===2){
      for(let i=0;i<6;i++){
       let p=i*Math.PI/3,dx=x+r*wave*.82*Math.cos(p),dy=cy+r*wave*.82*Math.sin(p);
       poly([[dx-6,dy],[dx-1,dy-23*(1-f)],[dx+6,dy],[dx,dy+4]],'#76eaff','#2579b0',2);
       line([[dx-3,dy],[dx-1,dy-14*(1-f)]],cream,2)
      }
     }
     dot(x,cy,r*wave,null,col,6*(1-f)+1);
     for(let i=0;i<9;i++){let angle=i*2.4;sparkle(a.x+r*Math.cos(angle)*f,a.y-13+r*Math.sin(angle)*f-f*(1-f)*95,9*(1-f)+2,i%2?cream:col)}
   }
   c.restore()
}
function loop(ms){
 const dt=timePrev?Math.max(0,Math.min(.12,(ms-timePrev)/1000)):0;timePrev=ms;
 if(!hidden){
  now+=dt;
  c.setTransform(ratio,0,0,ratio,0,0);c.lineJoin='round';c.lineCap='round';
  buttons=[];
  if(good&&loaded){
   if(mode==='play'||feed){
    anim+=reduced?0:dt;
    if(!feed){
     bank+=dt*speed;
     const steps=Math.floor(bank*60+1e-8);
     bank=Math.max(0,bank-steps/60);
     for(let v of fx)v.t+=dt*(v.type==='text'?1:speed);
     for(let i=0;i<steps;i++)game.step(1/60);
     fx=fx.filter(e=>e.t<e.dur)
    }
   }
   scene(mode==='play'&&!feed?dt*speed:0);if(feed)drawFeed();else drawPlay();
   if(!ready){ready=true;if(readySignal)readySignal()}
  }else{
   c.fillStyle='#154970';c.fillRect(0,0,W,H);label(landKey&&!artError?'正在驶入港湾…':'轻触重新加载',W/2,H/2,21,cream)
  }
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
