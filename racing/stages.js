'use strict';
function stripButton(id,x,y,w,h,name,on,size,caption){
 const push=held(id)?3:0;
 hit(id,x,y,w,h);
 cut(x,y+push,w-4,h-4,on?milk:blue,on?accent:'#47647d',on?2:1,7);
 if(on)rect(x-w*.35,y+push+h*.5-5,w*.7,3,verm);
 label(name,x,y+push-(caption?9:0),size,on?nav:white,w-11);
 if(caption)label(caption,x,y+push+9,Math.max(11,size*.73),on?blue:aqua,w-10)
}
function gateGem(x,y,r,color){
 poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color,nav,Math.max(1.4,r*.25));
 dot(x,y,r*.29,nav)
}
function eventTabs(x,cy,w,h){
 for(let i=0;i<2;i++){
  const active=tour.slalom===!!i,id=i?'slalom':'sprint';
  const xx=x+w*(i+.5)/2,yy=cy+(held(id)?2:0);
  hit(id,xx,cy,w/2,h);
  const ink=active?nav:milk,fill=active?(i?aqua:accent):'#192e49';
  cut(xx,yy,w/2-6,h-5,fill,active?white:'#496782',1.3,9);
  const size=Math.min(w/21,h*.4,21);
  if(i)gateGem(xx-w*.162,yy,size*.58,aqua);
  else flag(xx-w*.162,yy,size*.23,ink);
  label(i?(keyboard?'穿门赛 X':'穿门赛'):'积分赛',xx+w*.044,yy,Math.max(13,size),ink,w*.265);
  if(active)rect(xx-w*.13,yy+h/2-6,w*.26,3,verm)
 }
}
function teamTile(i,x,y,w,h,z){
 const id='car'+i,active=tour.car===i,push=held(id)?2:0;
 hit(id,x,y,w,h);
 y+=push;
 cut(x,y,w-5,h-5,active?milk:blue,active?accent:'#47647d',active?2:1,7);
 const paint=teams[i][3],v=Math.min(w*.217,(h-11)/1.75);
 const grow=reduced||!active?1:1+.12*Math.exp(-12*(clock-pop));
 c.save();c.translate(x-w*.332,y);c.rotate(.19);c.scale(grow,grow);
 c.drawImage(images.cars,paint*104,273,104,182,-v/2,-v*.875,v,v*1.75);
 c.restore();
 const tx=x+w*.105;
 label(teams[i][0],tx,y-h*.16,Math.max(14,18*z),active?nav:white,w*.63);
 label(teams[i][1],tx,y+h*.18,Math.max(11,13*z),active?blue:aqua,w*.64);
 if(active)rect(x-w*.30,y+h*.5-5,w*.6,3,verm)
}
// The landscape header doubles as a driving diagram. Use the selected
// livery and the actual side of the first gate. Keep it clear of station taps.
function eventPreview(cx,y,w,room,z,t){
 const h=room-10,slalom=tour.slalom;
 if(h<98||!t){
  const size=Math.min(38*z,room*.3);
  flag(cx-w*.32,y+room*.37,size*.24,accent);
  label(slalom?'双 圈 穿 门 赛':'远 征 锦 标 赛',cx+w*.08,y+room*.37,size,milk,w*.62);
  return
 }
 const roadX=cx+w*.265,midY=y+h*.5;
 const a=Math.min(h*.105,w*.041),v=Math.min(w*.171,h*.415);
 const gap=v/1.07;
 const col=slalom?aqua:accent;
 cut(cx,midY,w-6,h,'#192e49',null,0,14);

 poly([[roadX-v+a,y],[roadX+v+a,y],[roadX+v-a,y+h],[roadX-v-a,y+h]],'#394c64');
 for(const side of [-1,1]){
  const x=roadX+v*side;
  line([[x+a,y+3],[x-a,y+h-3]],milk,2);
  for(let i=0;i<7;i++){
   const f=(i+.2)/7;
   line([[x+a-2*a*f,y+h*f],[x+a-2*a*(f+.06),y+h*(f+.06)]],verm,4)
  }
 }
 const phase=reduced?0:clock*1.65%1;
 for(let i=0;i<5;i++){
  const f=(i+phase)/5;
  c.globalAlpha=Math.min(1,5*f,5-5*f);
  line([[roadX+a-2*a*f,y+h*f],[roadX+a-2*a*f-1,y+h*f-5]],milk,2)
 }
 c.globalAlpha=1;
 const lane=(slalom?Math.sign(t.slalom[0].d):1)*gap*.46;
 const car=(x,cy,skin,width)=>{
  c.save();c.translate(x,cy);c.rotate(Math.atan2(2*a,h));
  c.drawImage(images.cars,skin*104,273,104,182,-width*.5,-width*.875,width,width*1.75);
  c.restore()
 };
 const cw=Math.min(gap*.72,h*.314);
 if(slalom){
  const x=roadX+lane+a*.53,yy=y+h*.24;
  for(const dir of [-1,1])dot(x+dir*gap*.35,yy-dir*gap*.07,gap*.092,aqua,nav,2);
  line([[x-gap*.29,yy+gap*.06],[x+gap*.29,yy-gap*.06]],aqua,3)
 }else car(roadX-lane+a*.31,y+h*.34,1,cw*.91);
 car(roadX+lane-a*.27,midY+h*.13+(reduced?0:Math.sin(clock*3)*1.6),teams[tour.car][3],cw);
 const lx=cx-w*.215;
 const sz=Math.min(32*z,h*.19);
 label(slalom?'双圈穿门赛':'远征锦标赛',lx,y+h*.31,sz,milk,w*.465);
 label(slalom?'车心穿过双柱':'每站取最高分',lx,y+h*.54,sz*.58,col,w*.44);
 const width=w*.051,score=profile.gateBest[tourSlot()];
 for(let i=0;i<8;i++){
  const x=lx+(i-3.5)*width;
  const n=slalom?Number(i<score):profile.points[tourSlot()-tour.stage+i]/10;
  cut(x,y+h*.75,width*.81,Math.min(17,h*.09),n?col:'#3d5877',null,0,3)
 }
}
function tourBoard(){
 wallpaper();
 rect(0,0,W,H,'rgba(6,19,43,.66)');
 const wide=sw>446&&(sw>sh*1.17||sh<460);
 const w=Math.min(sw-10,wide?1160:510),h=Math.min(sh-10,wide?630:824);
 const x=X-w/2,y=Y-h/2;
 const a=wide?w*.485:w,b=wide?w-a-10:w,mid=x+a/2,side=x+w-b/2;
 const z=clamp(Math.min(a/340,h/(wide?360:560)),.77,1.38);
 const cell=Math.max(44,Math.min(65,Math.floor(h/(wide?6.1:11.1))));
 const bottom=y+h-cell*.5-4;
 const carY=bottom-cell-5;
 const stepY=carY-cell*2-7;
 const cupY=wide?y+h-cell*.5-4:stepY-cell-8;
 const regionY=y+cell/2;
 cut(X,Y,w+6,h+7,nav,'#a4c8d7',1.5,14);
 const idx=tourSlot(),score=cupPoints(idx);
 for(let j=0;j<4;j++)stripButton('zone'+j,x+a*(j+.5)/4,regionY,a/4,cell,regionNames[j],pick===j,17*z);
 const track=coursePreview;
 const tabH=Math.max(44,cell*.87);
 eventTabs(x,regionY+(cell+tabH)/2,a,tabH);
 const mh=cupY-regionY-cell-4-tabH,cy=(cupY+regionY+tabH)*.5;
 const best=profile.gateBest[idx],gates=tour.slalom;
 if(mh>34){
  cut(mid,cy,a-10,mh,'#152e47',null);
  for(let i=1;i<8;i++)rect(x+i*a/8,cy-mh*.46,1,mh*.92,'#1d3c56');
  for(let i=1;i<5;i++)rect(x+8,cy+mh*(i/5-.5),a-16,1,'#1d3c56');
  if(track){
   const big=mh>134;
   const size=Math.min(a*.563,mh-17);
   const reveal=reduced?1:1-Math.pow(Math.max(0,1-(clock-pop)*5),3);
   const mx=x+a*.326,my=cy-(mh>225?13:0);
   if(mh>Math.max(230*z,size+94)){
    const baseline=cy+mh/2-30;
    label(gates?'每圈 4 门   /   第二圈换边':'名次积分   10  /  6  /  3  /  1',mid,baseline-8,14*z,milk,a*.86);
    label(teams[tour.car][2],mid,baseline+13,13*z,aqua,a*.85)
   }
   const v=mapLine(track,mx,my,size,11*z,'#081528',3);
   mapLine(track,mx,my,size,5*z,track.iceLines.length?'#d4dcdf':aqua);
   if(gates){
    for(const gate of track.slalom.slice(0,4)){
     const [gx,gy]=v(track.point(gate.s));
     gateGem(gx,gy,Math.min(7*z,size*.06),aqua)
    }
   }else for(const pad of track.pads)dot(...v(track.point(pad.s)),3*z,accent,nav,1);
   const q=v(track.pts[0]);
   flag(q[0],q[1],3*z,milk);
   if(!reduced)dot(...v(track.point((clock-pop)*track.len/6)),4.8*z,verm,white,1.7);
   const px=x+a*.796,lim=a*.334;
   if(mh>Math.max(230*z,size+94)){
    const w=23*z;
    c.save();c.translate(px,my-89*z-(1-reveal)*7);c.rotate(.31);
    c.drawImage(images.cars,teams[tour.car][3]*104,273,104,182,-w/2,-w*.875,w,w*1.75);
    c.restore()
   }
   const r=Math.min(z,mh/113),dy=Math.min(27*z,mh/4.25);
   label(sets[tour.stage],px,my-dy*1.42,Math.max(13,25*r),milk,lim);
   label(gates?'穿过 6 / 8 门':track.weather+'  '+track.corners.length+' 弯',px,my-dy*.32,Math.max(11,15*r),aqua,lim);
   label(gates?'最佳 '+best+' 门':(track.len*2/9000).toFixed(2)+' km',px,my+dy*.59,Math.max(11,16*r),white,lim);
   if(big)label(gates?track.weather+(mh>Math.max(230*z,size+94)?' · '+track.corners.length+' 弯':' · 次圈换边'):'抢线 × '+track.pads.length,px,my+dy*1.55,14*z,accent,lim)
  }
 }
 for(const j of [-1,1]){
  const id=j===1?'cupNext':'cupPrev',cx=mid+j*(a/2-cell/2);
  hit(id,cx,cupY,cell,cell);cut(cx,cupY,cell-5,cell-5,blue);
  arrow(cx,cupY,j*10,held(id)?aqua:milk)
 }
 const inner=a-2*cell-8;
 label(String(tour.cup+1).padStart(2,'0')+'  '+cupNames[tour.cup]+'杯',mid,cupY-9,18*z,milk,inner);
 label(score>=60?'已夺杯  '+score+' / 80':'夺杯  '+score+' / 60',mid,cupY+10,Math.max(11,13*z),accent,inner);
 if(wide&&stepY-y>54)eventPreview(side,y,b,stepY-y-cell/2,z,track);
 if(tour.waiting||tour.fault){
  const hh=cell*2;
  button('reloadStage',tour.fault||'勘察线路…',side,stepY+cell*.5,b-12,hh-4,0,15*z)
 }else{
  for(let j=0;j<8;j++){
   const points=(gates?profile.gateBest:profile.points)[idx-tour.stage+j];
   const xx=side+b*(j%4-1.5)/4,yy=stepY+(j>>2)*cell;
   stripButton('stage'+j,xx,yy,b/4,cell,String(j+1).padStart(2,'0'),j===tour.stage,18*z,
    points?points+(gates?' / 8 门':' 分'):sets[j])
  }
 }
 for(let i=0;i<3;i++){
  teamTile(i,side+b*(i-1)/3,carY,b/3,cell,z)
 }
 button('exitTour','返回',side-b*.39,bottom,b*.195,cell,0,16*z);
 button('garage','改装',side-b*.155,bottom,b*.238,cell,0,16*z);
 if(track)button('go',gates?'穿门发车':'双圈发车',side+b*.23,bottom,b*.506,cell,1,20*z)
}
function podium(){
 rect(0,0,W,H,'rgba(8,20,41,.58)');
 const g=race,rank=g.rank(),w=Math.min(440,sw-14),h=Math.min(494,sh-12);
 const compact=h<330;
 const top=Y-h/2;
 const y=B-(sh-h)/2-34;
 const z=clamp(w/360,.7,1.2),hh=compact?46:56*z;
 cut(X,Y,w,h,nav,milk,2,15);
 const f=1-(reduced?0:Math.pow(Math.max(0,1-(clock-pop)*4),3));
 const space=h-hh-28;
 const gap=rank===1?'领先 '+g.gapMeters+' 米':(g.gapTime<1?'只差 ':'距冠军 ')+g.gapTime.toFixed(2)+' 秒';
 const clear=g.gates&&g.hitsOnGate>=gateTarget;
 const head=!g.engaged?'未计成绩':g.gates?(g.hitsOnGate===8?'全门制霸':clear?'穿门达标':'还差 '+(gateTarget-g.hitsOnGate)+' 门'):g.trophy?'夺杯！':rank===1?'分站冠军':'第 '+rank+' 名';
 label(head,X,top+space*.16,(compact?26:41*z)*(.91+.09*f),accent,w*.78);
 label(!g.engaged?unrated(g):g.gates?'穿门 '+g.hitsOnGate+' / 8   ·   '+(g.newGateBest?'新纪录':'最佳 '+profile.gateBest[tourSlot()]+' 门'):timeText(g.elapsed)+'    '+gap,X,top+space*.34,compact?14:20*z,g.gapTime<1?accent:milk,w*.9);
 if(!compact){
  label(g.gates?'第 '+rank+' 名    '+timeText(g.elapsed)+'   +'+g.prize+' 币':'完美 '+g.perfect+'    抢线 '+g.padHits+'    碰撞 '+g.hits+'    +'+g.prize+' 币',X,top+space*.49,16*z,white,w*.88)
 }
 const score=g.cupScore;
 const target=score<60?60:80;
 label((g.trophy?'夺杯！  ':cupNames[tour.cup]+'杯   ')+score+' / '+target+' 分    本站 +'+g.gain,X,top+space*.65,compact?14:20*z,aqua,w*.91);
 for(let i=0;i<8;i++){
  const q=profile.points[tourSlot()-tour.stage+i];
  const x=X+w*.11*(i-3.5),yy=top+space*.79;
  if(g.gates){
   const done=g.gateMarks[i];
   const r=Math.min(space*.052,w*.036);
   if(i&&i!==4)rect(x-w*.11+r,yy-1,w*.11-2*r,2,blue);
   if(done)gateGem(x,yy,r*(.68+.32*f),aqua);
   else{
    const a=r*.5;
    line([[x-a,yy-a],[x+a,yy+a]],'#ff967e',3);
    line([[x-a,yy+a],[x+a,yy-a]],'#ff967e',3)
   }
   continue
  }
  rect(x-w*.048,yy,w*.096,6,blue);
  if(q)rect(x-w*.048,yy,w*.096*q/10*f,6,q===10?accent:aqua)
 }
 label(g.gates?(g.hitsOnGate===8?'下一站 · 保持全中':clear?'再穿 '+(8-g.hitsOnGate)+' 门可全中':'车心穿过双柱 · 第二圈换边'):score===80?'满分夺杯 · 挑战下一杯':score>=60?'已夺杯 · 再拿 '+(80-score)+' 分满分':'还差 '+(60-score)+' 分夺杯 · 每站取最高分',X,top+space*.94,Math.max(11,14*z),milk,w*.9);
 button('tour','选站',X-w*.366,y,w*.214,Math.max(44,hh),0,16*z);
 button('continueCup',tour.stage===7?'下一杯':'下一站',X-w*.102,y,w*.26,Math.max(44,hh),0,16*z);
 button('again','重赛',X+w*.25,y,w*.44,Math.max(46,hh),1,21*z)
}
// Fixed scenery behind a track cut to the surveyed centreline.
// Cache short pieces in world coordinates and only paint the ones in view.
function touringRoad(t,rad){
 const tile=8192;
 const left=Math.floor((cam.x-rad+2048)/tile),right=Math.floor((cam.x+rad+2048)/tile);
 for(let i=left;i<=right;i++)for(let j=Math.floor((cam.y-rad+2048)/tile);j<=Math.floor((cam.y+rad+2048)/tile);j++){
  c.drawImage(images.road,i*tile-2048,j*tile-2048,tile,tile)
 }
 const hw=t.half;
 if(!t.segments){
  t.segments=[];
  const count=Math.ceil(t.len/352),len=t.len/count;
  for(let j=0;j<count;j++){
   const s=j*len;
   const path=(d,start=0,n=16)=>Array.from({length:n+1},(_,i)=>{
    const q=t.point(s+(start+i)*len/16,d);return [q.x,q.y]
   });
   
   const a={...t.point(s+len/2),center:path(0),edges:[],marks:[],boards:[]};
   for(const sign of [-1,1]){
    a.edges.push(path(sign*(hw-13)));
    a.edges.push(path(sign*(hw*.46)));
    for(let m=0;m<16;m+=4)a.marks.push(path(sign*(hw-5),m,2));
    for(let m=1;m<=16;m+=8){
     const q=t.point(s+m*len/16,sign*(hw+29));
     if(q.k*sign<-.0013)a.boards.push([q,sign])
    }
   }
   a.dashes=[path(0,0,2),path(0,4,2),path(0,8,2),path(0,12,2)];
   t.segments.push(a)
  }
 }
 const visible=t.segments.filter(m=>Math.hypot(m.x-cam.x,m.y-cam.y)<rad+hw+250);
 const asphalt=t.id===2?'#3d395d':t.wet?'#465676':'#50586b';
 for(const [edge,col] of [[54,'#122139'],[48,['#ffcf7d','#c78b5b','#1788a6','#9cdef7'][t.id]],[29,nav],[23,'#dbe6e1'],[16,'#222e46'],[6,milk],[0,asphalt]]){
  for(const m of visible)line(m.center,col,2*(hw+edge))
 }
 for(const m of visible){
  for(let j=0;j<4;j++)line(m.edges[j],j%2?'rgba(8,17,41,.14)':milk,j%2?22:3);
  for(const q of m.marks)line(q,t.id===2?'#ff4978':'#ee503f',13);
  for(const q of m.dashes)line(q,'#ffeeb8',4);
  for(const [q,sign] of m.boards){
   c.save();c.translate(q.x,q.y);c.rotate(q.a+Math.PI/2);
   cut(0,0,47,34,nav,accent,2,3);
   arrow(-9,0,-sign*9,accent);arrow(8,0,-sign*9,accent);c.restore()
  }
 }
 for(const pts of t.iceLines){
  // Square ends place the first and last tyres on ice precisely at the blue line.
  const edge=(q,s)=>[q.x-Math.sin(q.a)*s,q.y+Math.cos(q.a)*s];
  poly(pts.map(q=>edge(q,hw-14)).concat(pts.slice().reverse().map(q=>edge(q,14-hw))),'rgba(98,208,255,.55)');
  for(let i=0;i<pts.length;i+=3){
   const q=pts[i];c.save();c.translate(q.x,q.y);c.rotate(q.a);
   if(!i)rect(0,-hw,8,2*hw,aqua);
   for(let j=0;j<3;j++){c.rotate(Math.PI/3);rect(-16,-2,32,4,'#bafaff')}
   c.restore()
  }
 }
 for(const pad of t.pads){
  const q=t.point(pad.s,pad.d);
  if(Math.hypot(q.x-cam.x,q.y-cam.y)>rad+190)continue;
  c.save();c.translate(q.x,q.y);c.rotate(q.a);
  cut(0,0,112,47,nav,accent,3,8);
  for(let i=-2;i<=2;i++)arrow(i*21,0,14,accent);
  c.restore()
 }
 const p=t.point(0);
 c.save();c.translate(p.x,p.y);c.rotate(p.a);
 for(let i=-7;i<7;i++)for(let j=-1;j<=0;j++)rect(j*16,i*16,16.5,16.5,(i+j)%2?white:nav);
 for(const d of [-52,52])for(const s of [0,120]){
  line([[s+16,d-29],[s+53,d-29],[s+53,d+29],[s+16,d+29]],milk,3)
 }
 c.restore()
}
function potDisplay(g,x,y,z){
 if(g.pot){
  const warning=g.expires<2,ink=warning?'#ffac91':accent;
  hit('collect',x,y+15*z,120*z,Math.max(44,49*z));
  label('收 '+g.pot+'  ›  '+(g.pot+Math.min(g.combo+1,5)*3),x,y+17*z,17*z,ink,111*z);
  rect(x-48*z,y+31*z,96*z*g.expires/6,4*z,ink);
  return g.surprise&&g.expires>2?'×'+g.combo+'  彩蛋 +12':'×'+g.combo+'   '+g.expires.toFixed(1)+' 秒'
 }
 return ''
}
// Painted under the field, so both pillars and rivals stay on the same road.
// The dashed crossbar is the exact scoring line. Never pull the car to a gate.
function drawGates(g){
 const t=g.track,s=g.player.s;
 for(let i=Math.max(0,g.judged-1);i<Math.min(g.gates.length,g.judged+1);i++){
  const gate=g.gates[i],left=gate.s-s;
  if(left>1600||left< -840)continue;
  const passed=i<g.judged,hit=passed&&g.gateHit;
  const ink=passed?(hit?accent:'#ff967e'):aqua;
  const p=t.point(gate.s,gate.d);
  c.save();c.translate(p.x,p.y);c.rotate(p.a);
  const fade=passed?clamp(1+left/660,0,1):1;
  c.globalAlpha=fade;
  rect(-27,-gateHalf,54,gateHalf*2,'rgba(6,28,50,.66)');
  for(let d=-gateHalf;d<gateHalf;d+=8)rect(-2,d,4,5,milk);
  for(const side of [-1,1]){
   const edge=side*(gateHalf+5);
   cut(0,edge,64,11,ink,nav,3,4);
   for(let j=-2;j<3;j++)line([[j*11-3,edge+4],[j*11+3,edge-4]],nav,3);
   dot(0,edge,8,ink,nav,3);dot(0,edge,3,white)
  }
  if(!passed){
   const cos=Math.cos(p.a),sin=Math.sin(p.a);
   for(let j=0;j<3;j++){
    const a=t.point(gate.s-46-34*j,gate.d);
    const dx=a.x-p.x,dy=a.y-p.y;
    const x=dx*cos+dy*sin,y=dy*cos-dx*sin;
    c.globalAlpha=reduced?1:.74+.26*Math.cos(9*g.elapsed+1.65*j);
    arrow(x,y,17,nav);arrow(x+2,y,13,ink)
   }
  }else if(!reduced){
   const age=clamp((g.elapsed-g.gateAt)/.55,0,1);
   c.globalAlpha=fade*(1-age);
   for(let j=0;j<10;j++){
    const a=j*TAU/10,d=38+age*80;
    line([[Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a)*(d+14),Math.sin(a)*(d+14)]],ink,5)
   }
  }
  c.restore()
 }
}
function gateCall(g,l,y,z){
 const gate=g.gates[g.judged],elapsed=g.elapsed-g.gateAt;
 const recent=elapsed<1.05;
 const msg=recent?(g.gateHit?'穿门 +1':'漏门'):gate?(gate.d<0?'左 ':'右 ')+Math.max(1,Math.ceil((gate.s-g.player.s)/9))+' m':'冲线';
 const ink=recent?(g.gateHit?accent:'#ff967e'):aqua;
 const b=recent&&!reduced?1+.16*Math.pow(Math.max(0,1-elapsed*3),2):1;
 if(gate&&!recent)arrow(l-41*z,y,(gate.d<0?-1:1)*8*z,ink);
 else gateGem(l-41*z,y,8*z*b,ink);
 label(msg,l+11*z,y,17*z*b,ink,82*z);
 for(let i=0;i<8;i++){
  const x=l+((i-3.5)*12+(i<4?-3:3))*z;
  const tone=i<g.judged?(g.gateMarks[i]?accent:'#ff967e'):i===g.judged?aqua:'#506782';
  if(i<g.judged&&!g.gateMarks[i])line([[x-2*z,y+16*z],[x+2*z,y+11*z]],tone,2*z);
  else rect(x-4.8*z,y+11*z,9.6*z,5*z,tone)
 }
}
