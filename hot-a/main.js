(function(win){
'use strict'
const {document,Lotus,dy}=win
const {Board,numeral,names,gardens,open}=Lotus
const canvas=document.getElementById('cv'),ctx=canvas.getContext('2d')
const ready=dy&&dy.deferFeedReady?dy.deferFeedReady():null
const assets={}, buttons=[], instances=[], stars=Array(24).fill(0)
const pi=Math.PI, sin=Math.sin,cos=Math.cos, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
let scene=dy?'feed':'detail',safe=null,playing=true,seen=false,frame=null,now=0,prev=null
let game,mode='play',returnMode='play',entered=0,born=0,press=null,hot='',layout,viewW,viewH,dpr
let phase=null,flash=null,notice=null,cue=null,scatter=[],sound=true,music=null,track=-1,unlocked=false
let compact=false,slow=!!(win.matchMedia&&win.matchMedia('(prefers-reduced-motion: reduce)').matches)
let pond=null,loading=null,pondNo=-1,waitUntil=0,lockUntil=0,failed=false,lastHint=-1
const page=()=>Math.floor(game.stage/3)
const fade=(x)=>1-(1-clamp(x))**3
const col='#fff4ce',ink='#17473f',gold='#ffdf8c'
function audio(file){
 try{const a=new win.Audio('audio/'+file+'.mp3');return a}catch(_){return null}
}
function play(a){if(!a)return;try{const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(_){}}
function song(){
 if(!sound||!unlocked||!playing){if(music)music.pause();return}
 if(page()!==track){
  if(music)music.pause()
  track=page();music=audio('music'+track)
  if(music)music.loop=true
 }
 if(music){music.volume=mode==='play'?.38:.2;if(music.paused!==false)play(music)}
}
function sfx(file){
 if(!sound||!playing||!unlocked)return
 let old=instances.findIndex(a=>a.ended||a.paused)
 if(old<0&&instances.length>=5)old=0
 if(old>=0)instances.splice(old,1)[0].pause()
 const a=audio(file)
 if(a){instances.push(a);a.volume=.72;play(a)}
}
function quiet(){instances.splice(0).forEach(a=>a.pause());song()}
function load(id,done){
 const im=new win.Image()
 im.onload=()=>done(im)
 im.onerror=()=>{failed=true;request()}
 im.src='art/'+id+'.png'
}
function sceneArt(){
 if(pondNo===page()||loading===page())return
 const n=loading=page()
 load('pond'+n,im=>{if(page()===n){pond=im;pondNo=n;loading=null}})
}
function prep(){
 failed=false;loading=null
 for(const a of ['title','tiles','porcelain','label','tray','button','signs'])if(!assets[a])load(a,im=>assets[a]=im)
 sceneArt()
}
function layoutView(){
 viewW=win.innerWidth||360;viewH=win.innerHeight||720;dpr=clamp(win.devicePixelRatio||1,1,2)
 canvas.width=Math.round(viewW*dpr);canvas.height=Math.round(viewH*dpr)
 let x=0,y=0,w=viewW,h=viewH
 if(dy){
  const feed=scene==='feed',a=safe&&safe.safeArea
  const edge=feed?.2:.12
  let left=edge*w,right=w-left,top=h*.15,bottom=h*(feed?.75:.90)
  if(a&&a.right>a.left&&a.bottom>a.top){
   left=a.left;right=a.right;top=a.top;bottom=a.bottom
   for(const r of safe.avoidAreas||[]){
    if(r.bottom<=top||r.top>=bottom||r.left>=right||r.right<=left)continue
    const options=[[left,top,r.left,bottom],[r.right,top,right,bottom],[left,r.bottom,right,bottom],[left,top,right,r.top]]
    const fit=b=>Math.min((b[2]-b[0])/664,(b[3]-b[1])/1170)
    options.sort((a,b)=>fit(b)-fit(a));[left,top,right,bottom]=options[0]
   }
  }
  x=left;y=top;w=right-left;h=bottom-top
 }
 const wide=!dy&&w/h>=1.16
 const feed=scene==='feed'
 const sw=wide?1480:dy?664:708,sh=wide?834:feed?1200:dy?1176:1232
 const k=Math.min(w/sw,h/sh)
 const ox=x+w/2-(wide?740:360)*k,oy=y+h/2-(wide?417:588)*k
 const cx=wide?372:360
 layout={wide,feed,k,ox,oy,cx,bx:wide?1093:360,by:wide?418:538,
  head:wide?181:86,badge:wide?301:188,
  guide:wide?391:883,rack:wide?491:968,tools:wide?641:1094,
  panelX:wide?740:360,panelY:wide?417:571,panelK:wide?.92:1}
 press=null;hot=''
}
function rect(x,y,w,h,r,fill,stroke,l=2){
 let a=x-w/2,b=y-h/2,c=a+w,d=b+h
 ctx.beginPath();ctx.moveTo(a+r,b);ctx.lineTo(c-r,b);ctx.quadraticCurveTo(c,b,c,b+r)
 ctx.lineTo(c,d-r);ctx.quadraticCurveTo(c,d,c-r,d);ctx.lineTo(a+r,d)
 ctx.quadraticCurveTo(a,d,a,d-r);ctx.lineTo(a,b+r);ctx.quadraticCurveTo(a,b,a+r,b);ctx.closePath()
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke()}
}
function circle(x,y,r,color,line=0){
 ctx.beginPath();ctx.arc(x,y,r,0,2*pi)
 if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
}
function label(t,x,y,size=28,color=col,outline='',serif=false){
 ctx.font='bold '+size+'px '+(serif?'serif':'sans-serif')
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 if(outline){ctx.lineWidth=5;ctx.strokeStyle=outline;ctx.strokeText(String(t),x,y)}
 ctx.fillStyle=color;ctx.fillText(String(t),x,y)
}
function img(pic,x,y,w,h=w){if(pic)ctx.drawImage(pic,x-w/2,y-h/2,w,h)}
function symbol(type,x,y,s){if(assets.tiles)ctx.drawImage(assets.tiles,(type%4)*256,Math.floor(type/4)*256,256,256,x-s/2,y-s/2,s,s)}
function glyph(i,x,y,w){if(assets.signs)ctx.drawImage(assets.signs,i*160,0,160,160,x-w/2,y-w/2,w,w)}
function spark(x,y,r,c){
 ctx.beginPath()
 for(let j=0;j<8;j++){
  let u=j*pi/4,d=j%2?.25*r:r;ctx.lineTo(x+cos(u)*d*.74,y+sin(u)*d)
 }
 ctx.closePath();ctx.fillStyle=c;ctx.fill()
}
function area(id,x,y,w,h,fn){buttons.push({id,x,y,w,h,fn})}
function pushed(id){return press&&press.id===id?.93:hot===id?1.045:1}
function action(id,x,y,w,h,text,fn,main=false){
 const scale=pushed(id)
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 rect(0,5,w,h,30,main?'#883e22':'#053c40')
 rect(0,0,w,h,30,main?'#ca4c28':'#16746d',gold,3)
 rect(0,-1,w-12,h-12,25,'',main?'#ed9460':'#58ab8e',1.6)
 label(text,0,-1,main?33:30,col,'',true);ctx.restore()
 area(id,x,y,w,h,fn)
}
function badge(id,i,x,y,w,fn,active=true){
 const size=w*pushed(id)
 ctx.save()
 if(!active)ctx.globalAlpha*=.76
 img(assets.button,x,y,size,size*1.02);glyph(i,x,y-1,size*.68)
 ctx.restore()
 area(id,x,y,Math.max(90,w),Math.max(90,w),fn)
}
function skin(t,x,y,s,shade=false){
 img(assets.porcelain,x,y,s,s)
 symbol(t,x,y-s*.059,s*.832)
 if(shade)rect(x,y,s*.957,s*.97,s*.15,'rgba(6,47,63,.54)')
}
function stagePoint(c){
 const {wide,bx,by}=layout
 const step=(wide?678:580)/(game.stage<4?5:6)
 const z=Math.max(...game.cards.map(x=>x.z))
 return {x:bx+c.x*step,y:by+c.y*step+(z/2-c.z)*Math.min(5.1,step*.048),s:step}
}
function well(j){return {x:layout.cx+(j-3)*85,y:layout.rack-4}}
function start(stage){
 game=new Board(stage);mode='play';phase=flash=cue=notice=null;scatter=[];press=null;hot=''
 lastHint=-1;born=now;lockUntil=now;waitUntil=0;sceneArt();song()
}
function popup(to){
 mode=to;entered=now;press=null;hot='';notice=null;cue=null;song()
}
function toast(t,ttl=1.6){notice={t,until:now+ttl}}
function animate(at,duration){return clamp((now-at)/duration)}
function burst(x,y,n=18){
 if(slow)return
 for(let i=0;i<n;i++){
  let v=80+(i*59)%230,a=i*2.399
  scatter.push({x,y,at:now,dx:cos(a)*v,dy:sin(a)*v-130,r:4+i%8,c:[gold,'#fffbee','#ff9ba0','#64f5d5'][i%4]})
 }
}
function resetPress(){press=null;hot=''}
function take(c){
 if(!open(c,game.cards)){
  sfx('block');flash={id:c.id,at:now};toast('先取走压在上面的牌');return
 }
 const move=game.take(c.id)
 if(!move)return
 sfx('pick');cue=notice=flash=null;lastHint=-1
 const time=slow?.055:.205
 phase={...move,at:now,flight:time,life:time+(move.match?(slow?.09:.24):0),kind:'pick',landed:false}
}
function resolve(){
 if(!phase)return
 const p=phase,t=now-p.at
 if(t>=p.flight&&!p.landed){
  p.landed=true
  if(p.match){
   const a=well(p.slot-1)
   sfx(game.chain>1?'combo':'match');burst(a.x,a.y)
   if(game.dew===3)toast('露珠已满 · 点聚露补齐首组',1.85)
   else toast((game.chain>1?game.chain+' 连消  ·  ':'')+'+'+(100+Math.min(4,game.chain-1)*25),.84)
  }
  if(!p.match&&game.tray.length===6){sfx('warn');toast('只剩一格 · 优先凑齐三张',2.1)}
 }
 if(t<p.life)return
 phase=null
 if(game.won){
  stars[game.stage]=Math.max(stars[game.stage],game.stars)
  popup('win');sfx('win');burst(layout.panelX,layout.panelY-181,42);lockUntil=now+.28
 }else if(game.lost){popup('lose');sfx('loss');lockUntil=now+.28}
}
function undo(){
 if(!game.undo()){sfx('block');toast(game.undos?'还没有取牌':'本局撤回已用完');return}
 if(mode==='lose')popup('play')
 cue=notice=flash=null;lastHint=-1;toast('已撤回上一步',.8);sfx('undo')
}
function hint(){
 const id=game.hint()
 if(id<0){toast(game.charge?'先用聚露，腾出牌位':'这一步无法三消，试试撤回');sfx('block');return}
 if(lastHint!==id){
  if(!game.hints){sfx('block');toast('本局提示已用完');return}
  game.hints--;game.assists++
 }
 sfx('hint');lastHint=id;cue={id,at:now}
 toast('试试这张'+names[game.cards[id].type])
}
function gather(){
 if(!game.charge||!game.tray.length){
  sfx('block');toast(game.charge?'先把一张牌放入槽中':'三消 '+(3-game.dew)+' 次，聚露补齐槽中首组',2.1);return
 }
 const before=game.tray.slice(),g=game.gather()
 phase={...g,before,kind:'dew',at:now,flight:slow?.05:.32,life:slow?.14:.56,slot:1,match:true,landed:false}
 cue=flash=notice=null;lastHint=-1;sfx('dew')
}
function world(){
 const w=viewW,h=viewH
 ctx.setTransform(dpr,0,0,dpr,0,0)
 ctx.fillStyle='#126664';ctx.fillRect(0,0,w,h)
 if(pond){
  // Preserve the central pond on phones and the full horizon on a wide display.
  const pw=Math.max(1.5*h,w),ph=Math.max(h,pw*.49)
  ctx.drawImage(pond,(w-pw)/2,0,pw,ph)
 }
 const time=slow?0:now
 for(let j=0;j<26;j++){
  const a=time*.68+j*2.32,k=.5+.5*sin(a)
  const x=w*((j*.618+.03)%1)+cos(a*.68)*11,y=h*(.23+.73*((j*1.369)%1))+sin(a*.76)*9
  ctx.globalAlpha=k*.86
  spark(x,y,Math.min(w,h)/75*(.45+k),col)
 }
 ctx.globalAlpha=1
 for(let j=0;j<2;j++){
  let size=Math.min(w,h)*.14
  let x=w*(j?.91:.09)+size*.48*sin(time*.21+j*4),y=h*(j?.78:.61)+size*.53*cos(.33*time+j)
  ctx.save();ctx.translate(x,y);ctx.rotate((j?-1.3:1.2)+.24*sin(time*.78+j));ctx.globalAlpha=.69;symbol(1,0,0,size);ctx.restore()
  const k=(time*.35+j*.63)%1
  ctx.save();ctx.translate(x,y);ctx.scale(1,.5);ctx.globalAlpha=(1-k)*.52;circle(0,0,size*(.62+k*.6),col,1.1);ctx.restore()
 }
 ctx.setTransform(dpr*layout.k,0,0,dpr*layout.k,layout.ox*dpr,layout.oy*dpr)
}
function header(){
 const {cx,wide,head,badge:y,feed}=layout
 img(assets.title,cx,head,wide?490:438,wide?160:143)
 img(assets.label,cx,y,322,72)
 label('第'+numeral(game.stage+1)+'关 · '+gardens[page()],cx,y-1,game.stage>19?25:28,col,'',true)
 if(!feed){
  area('levels',cx,y,322,81,()=>{returnMode='play';popup('map');sfx('open')})
  badge('sound',sound?0:6,cx-(wide?292:274),head,82,toggle)
  badge('pause',1,cx+(wide?292:274),head,82,()=>{popup('pause');sfx('open')})
 }
}
function board(){
 const {bx,by,wide}=layout
 const span=wide?678:580
 const order=[]
 for(const c of game.cards){
  if(c.gone)continue
  const {x,y,s}=stagePoint(c),active=open(c,game.cards)
  order.push({c,x,y,s})
  const dt=slow?1:fade((now-born-.008*(c.id%6))/.24)
  const shake=flash&&flash.id===c.id?clamp(1-(now-flash.at)*4):0
  const lift=hot==='t'+c.id&&active?4:0
  const size=(press&&press.id==='t'+c.id?.95:1)*s
  const a=x+(slow?0:sin(shake*18)*shake*6),b=y-lift-14*(1-dt)
  rect(a,b+size*.07,size*.966,size*.99,size*.165,'rgba(0,28,40,.34)')
  skin(c.type,a,b,size,!active)
  if(cue&&cue.id===c.id&&now-cue.at<4){
   rect(a,b,size*.96,size*.98,15,'rgba(255,227,74,.12)','#ffb211',6)
   spark(a+size*.32,b-size*.32,slow?18:17+sin(now*7)*5,'#ff982e')
  }
 }
 for(const {c,x,y,s} of order)area('t'+c.id,x,y,s*.997,s*.997,()=>take(c))
}
function tray(){
 const {cx,rack,guide,feed,tools}=layout,p=phase
 const text=notice&&notice.until>now?notice.t:
  !game.steps?'轻点亮牌，集齐三张相同图案':
  game.tray.length===6?'只剩一格 · 小心满槽':
  '已消 '+game.matches+' / '+game.cards.length/3+' 组     '+game.points+' 分'
 label(text,cx,guide,text.length>15?25:28,game.tray.length>=6?'#ffe38f':col,'#0b4347')
 img(assets.tray,cx,rack,638,128)
 let ids=p?p.before:game.tray
 const q=p&&animate(p.at,p.flight),u=p&&animate(p.at+p.flight,p.life-p.flight||.01)
 ids.forEach((id,i)=>{
  if(p&&id===p.id)return
  const {x,y}=well(i),t=game.cards[id].type
  const match=p&&p.match&&t===p.type
  if(match&&u>=1)return
  let tx=x
  if(p&&!match){
   const end=game.tray.indexOf(id)
   if(end>=0)tx+=(well(end).x-x)*fade(u)
  }
  skin(t,tx,y,match?81*(1-u*u):81)
 })
 if(p){
  const drawFlight=(c,to,offset)=>{
   const a=stagePoint(c),b=well(to),k=fade(q)
   if(u>=1&&p.match)return
   const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k-(slow?0:sin(q*pi)*(54+offset*22))
   skin(c.type,x,y,(a.s+(81-a.s)*k)*(p.match?1-u*u:1))
  }
  if(p.kind==='pick')drawFlight(game.cards[p.id],p.slot,0)
  else p.extra.forEach((c,i)=>drawFlight(c,Math.min(2,p.taken.length+i),i))
 }
 if(feed){
  action('enter',cx,1110,398,100,'入池闯关',()=>{sfx('open');try{dy.enterDetail()}catch(_){toast('请稍后再试')}},true)
  return
 }
 const toolsList=[['undo','撤回',game.undos,undo],['hint','提示',game.hints,hint],['dew','聚露',game.dew,gather]]
 toolsList.forEach(([id,txt,n,fn],j)=>{
  const x=cx+(j-1)*181
  if(j===2&&game.charge)circle(x,tools,52+(slow?0:3*sin(now*5)),gold,3)
  badge(id,j+2,x,tools,96,fn,j===2?game.charge:!!n)
  if(j<2){
   circle(x+35,tools-33,19,'#ac3828');circle(x+35,tools-33,19,gold,2)
   label(n,x+35,tools-33,24)
  }else{
   for(let i=-1;i<=1;i++)circle(x+i*19,tools+34-Math.abs(i)*4,6.6,n>i+1?'#a8fffa':'#103d48'),circle(x+i*19,tools+34-Math.abs(i)*4,6.6,gold,1.6)
  }
  label(txt,x,tools+65,27,col,'#08383e')
  area(id+'Label',x,tools+66,116,41,fn)
 })
}
function toggle(){sound=!sound;quiet();if(sound)sfx('select');toast(sound?'声音已开启':'声音已关闭',.8)}
function dialog(){
 buttons.length=0
 const {panelX:X,panelY:Y,panelK}=layout
 ctx.fillStyle='rgba(2,24,35,.58)';ctx.fillRect(-9999,-9999,19998,19998)
 const t=slow?1:fade((now-entered)/.21)
 const scale=panelK*(.95+.05*t)
 ctx.save();ctx.translate(X,Y);ctx.scale(scale,scale)
 const map=mode==='map',pause=mode==='pause',won=mode==='win'
 const h=map?824:pause?772:624
 rect(0,8,594,h,42,'#082d36')
 rect(0,0,594,h,42,'#0a5056',gold,4)
 rect(0,0,574,h-18,36,'','#83bca0',2)
 const y=-h/2
 img(assets.label,0,y+15,322,72)
 label(map?'八景选关':pause?'小憩片刻':won?game.stage===23?'月夜圆满':'莲开满池':'牌槽已满',0,y+14,34,col,'',true)
 if(pause||map)badge('back',5,235,y+64,66,()=>{sfx('close');popup(map?returnMode:'play')})
 if(map){
  label('点选关卡  ·  星数仅本次保留',0,y+93,25,gold)
  gardens.forEach((name,j)=>{
   let y0=y+166+j*82
   label(name,-187,y0,30,col,'',true)
   for(let i=0;i<3;i++){
    const k=j*3+i,x=-64+i*135
    const on=k===game.stage
    rect(x,y0,118,70,21,on?'#ae4327':'#196d68',on?gold:'#589e89',2)
    label(k+1,x,y0-(stars[k]?7:0),30)
    for(let q=0;q<stars[k];q++)spark(x+(q-(stars[k]-1)/2)*17,y0+19,8,gold)
    area('level'+k,x,y0,126,79,()=>{sfx('select');start(k)})
   }
  })
 }else if(pause){
  label('第'+numeral(game.stage+1)+'关 · '+gardens[page()],0,-282,35,gold,'',true)
  label('选三张相同的亮牌，清空全场。',0,-202,28)
  label('暗牌被压住，七格满则落败。',0,-155,28)
  label('每消三组，点聚露补齐槽中首组。',0,-108,28)
  label('不用提示和撤回，可获三星。',0,-61,26,gold)
  action('quiet',-124,35,228,78,sound?'声音 开':'声音 关',toggle)
  action('motion',124,35,228,78,slow?'动效 减弱':'动效 标准',()=>{slow=!slow;sfx('select')})
  action('map',-124,143,228,82,'选关',()=>{returnMode='pause';sfx('open');popup('map')})
  action('retry',124,143,228,82,'重玩本关',()=>{sfx('swap');start(game.stage)})
  action('resume',0,270,478,96,'继续拾光',()=>{sfx('close');popup('play')},true)
 }else{
  if(won){
   for(let j=0;j<3;j++){
    const lit=j<game.stars,x=(j-1)*116
    spark(x,-173+(j===1?0:17),j===1?62:48,lit?gold:'#408380')
    spark(x,-173+(j===1?0:17),j===1?45:35,lit?'#fff7c1':'#1a6969')
   }
  }else{
   game.tray.forEach((id,i)=>skin(game.cards[id].type,(i-3)*70,-161,69))
  }
  label('第'+numeral(game.stage+1)+'关  ·  '+game.points+' 分',0,-48,41,col,'',true)
  label('消除 '+game.matches+' 组    最高连消 '+game.maxChain+' 次',0,17,27,gold)
  let rescue=game.undos>0
  const next=()=>{sfx('select');start((game.stage+1)%24)}
  const again=()=>{sfx('swap');start(game.stage)}
  action('primary',0,119,464,94,won?(game.stage===23?'重游晨荷':'下一关'):rescue?'撤回一步':'再试一次',won?next:rescue?undo:again,true)
  action('retry',-121,230,217,78,'重玩本关',again)
  action('map',121,230,217,78,'选关',()=>{returnMode=mode;sfx('open');popup('map')})
 }
 ctx.restore()
 for(const b of buttons){b.x=X+b.x*scale;b.y=Y+b.y*scale;b.w*=scale;b.h*=scale}
}
function draw(){
 buttons.length=0
 if(failed||!pond||Object.keys(assets).length<7){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#115c61';ctx.fillRect(0,0,viewW,viewH)
  label(failed?'载入失败 · 点此重试':'莲池拾光',viewW/2,viewH/2,24,col,'',true)
  return
 }
 world();header();board();tray()
 if(mode!=='play')dialog()
 scatter=scatter.filter(a=>now-a.at<.75)
 for(const a of scatter){
  const t=now-a.at
  ctx.globalAlpha=1-t/.75
  spark(a.x+a.dx*t,a.y+a.dy*t+400*t*t,a.r*(1-t*.5),a.c)
 }
 ctx.globalAlpha=1
 if(!seen){seen=true;if(ready)ready()}
}
function tick(stamp){
 frame=null
 if(!playing)return
 const t=Number.isFinite(stamp)?stamp:Date.now()
 if(prev!=null)now+=clamp((t-prev)/1000,0,.08)
 prev=t
 resolve();draw();request()
}
function request(){if(playing&&frame===null)frame=win.requestAnimationFrame(tick)}
function point(e){return {x:(e.clientX-layout.ox)/layout.k,y:(e.clientY-layout.oy)/layout.k}}
function hit(e){
 const {x,y}=point(e)
 for(let i=buttons.length-1;i>=0;i--){
  const b=buttons[i]
  if(Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2)return b
 }
 return null
}
function down(e){
 if(failed){prep();return}
 if(!playing||e.isPrimary===false||e.button>0)return
 const target=hit(e)
 if(!target||now<lockUntil)return
 unlocked=true;song()
 press={id:target.id,pointer:e.pointerId}
 if(phase){
  if(phase.match&&!phase.landed||game.lost||game.won)return
  // Rapid picks land at the previous target. Keep state changes in input order.
  phase.at=now-phase.life-.01;resolve()
 }
 if(mode==='play'&&target.id[0]==='t'&&/^t\d+$/.test(target.id))target.fn()
}
function up(e){
 if(!press||press.pointer!==e.pointerId)return
 const b=hit(e),id=press.id
 resetPress()
 if(!b||b.id!==id||/^t\d+$/.test(id)||phase||game.lost&&mode==='play'||game.won&&mode==='play')return
 b.fn()
}
function visibility(v){
 if(playing===v)return
 playing=v;prev=null;resetPress()
 if(v){request();song()}else{
  if(frame!=null)win.cancelAnimationFrame(frame)
  frame=null;quiet()
 }
}
canvas.addEventListener('pointerdown',down)
canvas.addEventListener('pointerup',up)
canvas.addEventListener('pointercancel',resetPress)
canvas.addEventListener('pointerleave',resetPress)
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const b=hit(e);hot=b?b.id:'';if(canvas.style)canvas.style.cursor=b?'pointer':'default'}})
win.addEventListener('resize',layoutView)
win.addEventListener('keydown',e=>{
 if(e.repeat||phase||!seen||scene==='feed')return
 if(e.key==='Escape'){
  if(mode==='play')popup('pause');else if(mode==='pause')popup('play');else if(mode==='map')popup(returnMode)
 }else if(mode==='play'){
  if(e.key==='h')hint();if(e.key==='z')undo();if(e.key===' ')gather()
 }
})
if(!dy&&document.addEventListener)document.addEventListener('visibilitychange',()=>visibility(!document.hidden))
if(dy&&dy.watchSafeArea)dy.watchSafeArea(a=>{safe=a;layoutView()})
if(dy&&dy.onLifecycleChange)dy.onLifecycleChange(v=>{
 if(v.scene&&scene!==v.scene){scene=v.scene;layoutView()}
 visibility(v.visible!==false)
})
layoutView();start(0);prep();request()
})(window)
