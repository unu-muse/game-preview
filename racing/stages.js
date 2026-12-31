'use strict';
function stripButton(id,x,y,w,h,name,on,size,caption){
 const push=held(id)?3:0;
 hit(id,x,y,w,h);
 cut(x,y+push,w-4,h-4,on?milk:blue,on?accent:'#47647d',on?2:1,7);
 if(on)rect(x-w*.35,y+push+h*.5-5,w*.7,3,verm);
 label(name,x,y+push-(caption?9:0),size,on?nav:white,w-11);
 if(caption)label(caption,x,y+push+9,Math.max(11,size*.73),on?blue:aqua,w-10)
}
function tourBoard(){
 wallpaper();
 rect(0,0,W,H,'rgba(6,19,43,.66)');
 const wide=sw>sh*1.17&&sw>446;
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
 const mh=cupY-regionY-cell-4,cy=(cupY+regionY)*.5;
 if(mh>34){
  cut(mid,cy,a-10,mh,'#152e47',null);
  for(let i=1;i<8;i++)rect(x+i*a/8,cy-mh*.46,1,mh*.92,'#1d3c56');
  for(let i=1;i<5;i++)rect(x+8,cy+mh*(i/5-.5),a-16,1,'#1d3c56');
  if(track){
   const big=mh>134;
   const size=Math.min(a*.58,mh-12);
   const reveal=reduced?1:1-Math.pow(Math.max(0,1-(clock-pop)*5),3);
   const mx=x+a*.326,my=cy-(mh>225?13:0);
   if(mh>Math.max(230*z,size+94)){
    const baseline=cy+mh/2-30;
    label('名次积分   10  /  6  /  3  /  1',mid,baseline-8,14*z,milk,a*.86);
    label(teams[tour.car][2],mid,baseline+13,13*z,aqua,a*.85)
   }
   const v=mapLine(track,mx,my,size,11*z,'#081528',3);
   mapLine(track,mx,my,size,5*z,track.iceLines.length?'#d4dcdf':aqua);
   for(const pad of track.pads)dot(...v(track.point(pad.s)),3*z,accent,nav,1);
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
   const r=Math.min(z,mh/113),dy=Math.min(27*z,mh/4);
   label(sets[tour.stage],px,my-dy*1.42,Math.max(13,25*r),milk,lim);
   label(track.weather+'  '+track.corners.length+' 弯',px,my-dy*.32,Math.max(11,15*r),aqua,lim);
   label((track.len*2/9000).toFixed(2)+' km',px,my+dy*.59,Math.max(11,16*r),white,lim);
   if(big)label('抢线 × '+track.pads.length,px,my+dy*1.55,14*z,accent,lim)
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
 if(wide&&stepY-y>54){
  const size=Math.min(38*z,(stepY-y)*.3);
  flag(side-b*.32,y+(stepY-y)*.37,size*.24,accent);
  label('远 征 锦 标 赛',side+b*.08,y+(stepY-y)*.37,size,milk,b*.62)
 }
 if(tour.waiting||tour.fault){
  const hh=cell*2;
  button('reloadStage',tour.fault||'勘察线路…',side,stepY+cell*.5,b-12,hh-4,0,15*z)
 }else{
  for(let j=0;j<8;j++){
   const points=profile.points[idx-tour.stage+j];
   const xx=side+b*(j%4-1.5)/4,yy=stepY+(j>>2)*cell;
   stripButton('stage'+j,xx,yy,b/4,cell,String(j+1).padStart(2,'0'),j===tour.stage,18*z,
    points?points+' 分':sets[j])
  }
 }
 for(let i=0;i<3;i++){
  stripButton('car'+i,side+b*(i-1)/3,carY,b/3,cell,teams[i][0],tour.car===i,18*z,teams[i][1])
 }
 button('exitTour','返回',side-b*.39,bottom,b*.195,cell,0,16*z);
 button('garage','改装',side-b*.155,bottom,b*.238,cell,0,16*z);
 if(track)button('go','双圈发车',side+b*.23,bottom,b*.506,cell,1,20*z)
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
 const head=!g.engaged?'未计成绩':g.trophy?'夺杯！':rank===1?'分站冠军':'第 '+rank+' 名';
 label(head,X,top+space*.16,(compact?26:41*z)*(.91+.09*f),accent,w*.78);
 label(!g.engaged?unrated(g):timeText(g.elapsed)+'    '+gap,X,top+space*.34,compact?14:20*z,g.gapTime<1?accent:milk,w*.9);
 if(!compact){
  label('完美 '+g.perfect+'    抢线 '+g.padHits+'    碰撞 '+g.hits+'    +'+g.prize+' 币',X,top+space*.49,16*z,white,w*.88)
 }
 const score=g.cupScore;
 const target=score<60?60:80;
 label(cupNames[tour.cup]+'杯   '+score+' / '+target+' 分    本站 +'+g.gain,X,top+space*.65,compact?14:20*z,aqua,w*.91);
 for(let i=0;i<8;i++){
  const q=profile.points[tourSlot()-tour.stage+i];
  const x=X+w*.11*(i-3.5),yy=top+space*.79;
  rect(x-w*.048,yy,w*.096,6,blue);
  if(q)rect(x-w*.048,yy,w*.096*q/10*f,6,q===10?accent:aqua)
 }
 label(score===80?'满分夺杯 · 挑战下一杯':score>=60?'已夺杯 · 再拿 '+(80-score)+' 分满分':'还差 '+(60-score)+' 分夺杯 · 每站取最高分',X,top+space*.94,Math.max(11,14*z),milk,w*.9);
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
  return '×'+g.combo+'   '+g.expires.toFixed(1)+' 秒'
 }
 return ''
}
