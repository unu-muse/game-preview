'use strict';
const canvas=document.getElementById('sea'),c=canvas.getContext('2d');
const host=window.dy, readySignal=host&&host.deferFeedReady?host.deferFeedReady():null;
let feed=!!host,hidden=false,safe=null,ready=false;
const cream='#fff5cb',gold='#ffcf54',dark='#11243b',sea='#164767',blue='#256389',mint='#70ffe4';
let W,H,ratio,u,bx,by,scale,vertical,topY,dockY,cx,safeWidth,screenWidth;
let now=0,anim=0,timePrev=0,bank=0,game=new World(0,eventFx),mode='play',speed=1,quiet=false;
let select=-1,card=-1,spell=false,notice='',until=0,buttons=[],fx=[],hover='',pointer=null,down='',pressUntil=0;
let atlas=new Image(),ground=null,landKey='',loaded=false,good=false;
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const grounds=['art/coast0w.png','art/coast0p.png','art/coast1w.png','art/coast1p.png'];
function reset(id){
 game=new World(id,eventFx);mode='play';deselect();fx=[];until=0;speed=1;bank=0;
 Sound.music(0);Sound.pause(false);layout();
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
 vertical=H>W*1.08;safeWidth=r-l;cx=(r+l)/2;
 const h=bottom-up;
 u=vertical?Math.min(safeWidth/652,h/1260):Math.min(safeWidth/1110,h/710);
 screenWidth=safeWidth/u;
 topY=up+49*u;dockY=bottom-(vertical?144:66)*u;
 const worldTop=up+(vertical?99:87)*u,worldEnd=bottom-(vertical?237:125)*u;
 scale=vertical?Math.min(safeWidth/560,(worldEnd-worldTop)/1162):Math.min(safeWidth/1185,(worldEnd-worldTop)/487);
 if(feed){scale=Math.min(W/610,H/1510);bx=W*.5;by=H*.47}
 else {bx=cx;by=(worldTop+worldEnd)*.5+(vertical?0:18)*scale}
 const key=grounds[game.map*2+Number(vertical)];
 if(key!==landKey){
  landKey=key;loaded=false;
  const image=new Image();
  image.onload=()=>{if(landKey===key){ground=image;loaded=true}};
  image.onerror=()=>{console.error('地形载入失败',key);landKey='';notice='轻触重试'};
  image.src=key;
 }
}
atlas.onload=()=>{good=true};atlas.onerror=()=>console.error('角色图集载入失败');atlas.src='art/crew.png';
function freeze(v){
 hidden=v;timePrev=0;
 if(v&&game.phase==='active'&&mode==='play')mode='pause';
 Sound.pause(v||mode!=='play'||feed);
}
if(host){
 if(host.watchSafeArea)host.watchSafeArea(s=>{safe=s;layout()});
 if(host.onLifecycleChange)host.onLifecycleChange(e=>{
   if(e.type==='hide'){freeze(true);return}
   if(e.type==='show'){freeze(false);return}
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
function art(i,x,y,s=1){
 c.drawImage(atlas,i%5*336,Math.floor(i/5)*336,336,336,x-s*90,y-s*139,180*s,180*s);
}
function icon(i,x,y,size){art(i,x,y+size*.54,size/76)}
function sparkle(x,y,r,col=cream){poly([[x,y-r],[x+r*.25,y-1],[x+r*.8,y],[x+r*.2,y+1],[x,y+r],[x-r*.19,y+1],[x-r*.8,y],[x-r*.23,y-1]],col)}
function addFx(type,p,dur,props={}){
 if(fx.length<140)fx.push({type,x:p.x,y:p.y,t:0,dur,...props})
}
function eventFx(id,v,z){
 switch(id){
 case 'wave':Sound.music(Math.floor((v-1)/3));Sound.play(id);break;
 case 'fire':
  Sound.play(['arrow','bomb','ice','storm'][v.type]);
  if(z.length)addFx('bolt',v,.24,{pts:z.map(p=>({x:p.x,y:p.y}))});break;
 case 'hit':if(z!==0)Sound.play('hit');addFx('burst',v,z===0?.18:.38,{k:z});break;
 case 'kill':Sound.play('coin');addFx('text',v,.84,{s:'+'+z,col:gold});break;
 case 'rage':addFx('text',v,1,{s:'狂暴',col:'#ff7759'});break;
 case 'heal':addFx('text',v,1,{s:'回复',col:mint});break;
 case 'leak':Sound.play(id);addFx('text',v,.95,{s:'−'+z,col:'#ff7166'});break;
 case 'meteor':Sound.play('storm');addFx('burst',v,.62,{k:4});break;
 case 'ready':Sound.play('coin');say('守住了！  补给 +'+v,2.1);break;
 case 'win':case 'lose':mode=id;deselect();Sound.play(id);break
 }
}
function range(pos,r,color){
 dot(pos.x,pos.y,r,'rgba(15,73,87,.22)',color,2.6);
 dot(pos.x,pos.y,r-5,null,'rgba(255,255,230,.6)',1.5);
}
function creature(e){
 let a=xy(e),s=[.72,.72,.89,.86,1.18][e.k];
 let phase=Math.floor(e.d/7)%4;
 let f=[1,2,1,0][phase];
 let bounce=reduced?0:Math.sin(e.d*.22)*1.6;
 c.save();c.translate(a.x,a.y+4);c.scale(1,.4);dot(0,0,s*31,'rgba(29,43,55,.29)');c.restore();
 if(e.slow>0)dot(a.x,a.y,26,'rgba(66,236,255,.3)','#baffff',2);
 if(e.rage)dot(a.x,a.y,34,null,'#ff552f',2);
 art(7+3*e.k+f,a.x,a.y+6+bounce,s);
 if(e.hit>game.clock-.09)sparkle(a.x+8,a.y-16,12);
 if(e.hp<e.max||e.k===4){
  let w=e.k===4?78:43,y=a.y-(e.k===4?82:52);
  rect(a.x,y,w+4,9,4,dark);
  let q=w*e.hp/e.max;
  if(q>0)rect(a.x+(q-w)/2,y,q,5,2,e.hp/e.max<.3?'#ff553f':'#76ed54')
 }
}
function scene(){
 c.fillStyle=game.map?'#273f81':'#087da6';c.fillRect(0,0,W,H);
 c.save();c.translate(bx,by);c.scale(scale,scale);
 let w=vertical?1160:1640,h=vertical?1640:1160;
 c.drawImage(ground,-w*.5,-h*.5,w,h);
 const start=xy(game.pos(0)),end=xy(game.pos(game.land.len)),t=anim;
 for(let i=0;i<116;i++){
   let a=((i*331.7)%1800)-900,b=((i*217.6)%1820)-910;
   if(vertical?Math.abs(a)<288&&Math.abs(b)<560:Math.abs(a)<490&&Math.abs(b)<244)continue;
   let q=Math.sin(i*1.8+t*1.6);
   if(q>.36)sparkle(a+5*Math.cos(i+t),b,5*(q-.33),'#bdfff8');
 }
 if(select>=0){
   let a=game.towers[select],b=xy(a);
   if(a.level||card!==-1)range(b,a.level?a.range:plans[card].range,mint)
 }
 if(spell){
  for(let v of game.foes)dot(xy(v).x,xy(v).y,31,null,'#ffe371',3);
  if(pointer&&pointer.y<dockY-62*u)range(xy(toWorld(pointer.x,pointer.y)),116,'#ffbf50')
 }
 if(game.phase==='ready'){
   for(let i=0;i<9;i++){
    let v=150+i*(game.land.len-240)/9+(t*26%48),a=xy(game.pos(v)),b=xy(game.pos(v+2));
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    c.globalAlpha=.56+.28*Math.sin(t*3-i*.6);line([[-6,-10],[5,0],[-6,10]],'#c6803a',7);line([[-6,-11],[4,-1],[-6,9]],'#fff3c3',4);c.restore();
   }
 }
 c.save();c.translate(start.x-(vertical?0:21),start.y+(vertical?-2:7)+Math.sin(t*2.1)*2.1);c.rotate(Math.sin(t*1.7)*.028);art(6,0,0,vertical?.84:.98);c.restore();
 art(5,end.x,end.y,1.04);
 sparkle(end.x,end.y-96,11+Math.sin(3*t)*4,'#fffdda');
 game.towers.forEach((v,i)=>{
   let a=xy(v),sel=i===select;
   if(sel||(!v.level&&card>=0)){
    c.save();c.translate(a.x,a.y-2);c.scale(1,.7);
    dot(0,0,53+3*Math.sin(t*5),'rgba(90,255,219,.2)',sel?cream:mint,4);c.restore()
   }
   if(!v.level){art(4,a.x,a.y,sel?1.11:1.02);return}
   let recoil=Math.max(0,1-(game.clock-v.fired)/.17);
   let r=1+(v.level-1)*.063;
   art(v.type,a.x,a.y+recoil*4,r);
   for(let j=0;j<v.level;j++)icon(27,a.x+(j-(v.level-1)/2)*14,a.y+14,18);
   if(v.type>=2)sparkle(a.x-12,a.y-73,4+Math.sin(t*4+i)*2)
 });
 if(game.phase==='ready'){
   for(let i=1;i>=0;i--){
    let k=Number(game.spec[1][i]);
    creature({...game.pos(118-i*51),d:118-i*51,k,hp:1,max:1,hit:-1})
   }
 }
 for(let e of game.foes)if(e.hp>0)creature(e);
 for(let b of game.shots){
   if(b.life>b.dur)continue;
   let f=1-b.life/b.dur,p=xy(b),r=xy(b.e);
   p.y-=48;r.y-=15;let x=p.x+(r.x-p.x)*f,y=p.y+(r.y-p.y)*f-(b.k===1?Math.sin(f*Math.PI)*57:0);
   if(!b.k){
    c.save();c.translate(x,y);c.rotate(Math.atan2(r.y-p.y,r.x-p.x));line([[-18,0],[3,0]],dark,6);line([[-18,0],[3,0]],gold,3);poly([[7,0],[-2,-5],[-2,5]],cream,dark,1);c.restore();
   }else{
    dot(x,y,b.k===1?8:7,b.k===1?dark:'#75ffff',b.k===1?'#ff9f33':blue,2);sparkle(x-2,y-3,3)
   }
 }
 for(let e of fx){
   const a=xy(e),f=e.t/e.dur;
   c.save();c.globalAlpha=Math.min(1,(1-f)*2);
   if(e.type==='text')label(e.s,a.x,a.y-49-f*36,24,e.col,5);
   if(e.type==='bolt'){
     a.y-=67;for(let v of e.pts){
       let b=xy(v);b.y-=18;
       let path=[[a.x,a.y],[(a.x+b.x)/2-8,(a.y+b.y)/2+10],[(a.x+b.x)/2+9,(a.y+b.y)/2-6],[b.x,b.y]];
       line(path,'#8233ce',9);line(path,'#fff4fb',4);a.x=b.x;a.y=b.y;
     }
   }
   if(e.type==='burst'){
     let r=[14,64,53,51,116][e.k],col=[cream,'#ff7b19','#8bffff',gold,'#ff491c'][e.k];
     if(e.k===4)icon(26,a.x+40*Math.max(0,1-f*4),a.y-180*Math.max(0,1-f*4),58);
     dot(a.x,a.y-13,r*Math.sqrt(f),null,col,8*(1-f)+1);
     for(let i=0;i<9;i++){let angle=i*2.4;sparkle(a.x+r*Math.cos(angle)*f,a.y-13+r*Math.sin(angle)*f-f*(1-f)*95,9*(1-f)+2,i%2?cream:col)}
   }
   c.restore()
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
   if(mode==='play'){
    anim+=reduced?0:dt;
    if(!feed){
     bank+=dt*speed;
     while(bank>=1/60){game.step(1/60);bank-=1/60}
     for(let v of fx)v.t+=dt;
     fx=fx.filter(e=>e.t<e.dur)
    }
   }
   scene();if(feed)drawFeed();else drawPlay();
   if(!ready){ready=true;if(readySignal)readySignal()}
  }else{
   c.fillStyle='#154970';c.fillRect(0,0,W,H);label(landKey?'正在驶入港湾…':'轻触重新加载',W/2,H/2,21,cream)
  }
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
