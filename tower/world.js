const islands=typeof module!=='undefined'?require('./maps.js'):maps;
const plans=[
 {name:'连弩',cost:70,desc:'高速单体',range:163,dmg:16,delay:.43,perk:'连发两箭'},
 {name:'火炮',cost:105,desc:'范围爆破',range:172,dmg:49,delay:1.72,perk:'爆破半径 +30%'},
 {name:'霜晶',cost:85,desc:'群体减速',range:146,dmg:14,delay:1.12,perk:'极寒定身'},
 {name:'雷塔',cost:125,desc:'穿甲连锁',range:160,dmg:32,delay:1,perk:'跃迁五次'}
];
const kinds=[
 {name:'赤钳蟹',hp:66,v:64,g:5,loss:1},
 {name:'飞墨仔',hp:53,v:110,g:5,loss:1},
 {name:'铁甲龟',hp:175,v:49,g:8,loss:2},
 {name:'鼓泡豚',hp:210,v:69,g:9,loss:2},
 {name:'巨钳王',hp:1150,v:43,g:35,loss:6}
];
const waves=[
 ['赤钳登陆','00000000',1.36,1],
 ['急行墨仔','001100110011',1.02,1.1],
 ['铁甲先锋','20000200002',1.1,1.29],
 ['蟹群突袭','000000110000001111',.66,1.82],
 ['鼓泡援军','0031002310031012',.96,1.83],
 ['巨钳王','0021011400112200',.97,1.67],
 ['墨潮','1110111112111112111111',.63,2.67],
 ['铁壁阵','22032022210322022',.98,2.85],
 ['潮涌','03001031000030101113001110',.6,3.8],
 ['双王来袭','21140010210341011120',.92,2.65],
 ['破浪军团','2300112030112230011320111230',.68,4.49],
 ['终焉海啸','20241110322101034211123011022',.78,3.73]
];
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function stats(type,l=1){
 const a=plans[type];
 return {range:a.range+(l-1)*14,dmg:Math.round(a.dmg*[1,1.92,3.12][l-1]),delay:a.delay,
 cost:Math.round(a.cost*[1,.93,1.39][l-1])};
}
class World{
 constructor(map=0,emit=()=>{}){
  this.emit=emit; this.map=map;this.land=islands[map];this.gold=170;this.hp=12;
  this.clear=0;this.phase='ready';this.clock=0;this.kills=0;this.cd=0;this.id=0;
  this.foes=[];this.shots=[];this.towers=this.land.slots.map(([x,y])=>({x,y,type:-1,level:0,spent:0}));
  this.build(map?1:0,0);this.gold=170;
 }
 get wave(){return Math.min(12,this.clear+1)}
 get spec(){return waves[this.wave-1]}
 // d measures progress to the lighthouse. Project each lane onto the
 // smoothed road normal so splash, tower range and touch use the same feet.
 pos(d,lane=0){
  const line=this.land.line;
  let a=0,b=line.length-1;while(b>a+1){let i=(a+b)>>1;if(line[i].d>d)b=i;else a=i}
  const p=line[a],r=line[b],t=(d-p.d)/(r.d-p.d);
  let x=p.x+(r.x-p.x)*t,y=p.y+(r.y-p.y)*t;
  if(lane){
   const from=this.pos(Math.max(0,d-38)),to=this.pos(Math.min(d+38,this.land.len));
   const dx=to.x-from.x,dy=to.y-from.y,shift=lane*22/Math.hypot(dx,dy);
   x-=dy*shift;y+=dx*shift
  }
  return {x,y};
 }
 build(i,k){
  let t=this.towers[i],s=stats(k);
  if(!t||t.level||s.cost>this.gold)return false;
  Object.assign(t,s,{type:k,level:1,cool:0,spent:s.cost,fired:-5,target:null});
  this.gold-=s.cost;return true
 }
 upgrade(i){
  let t=this.towers[i];if(!t||!t.level||t.level>=3)return false;
  let s=stats(t.type,t.level+1);if(s.cost>this.gold)return false;
  Object.assign(t,s);t.level++;t.spent+=s.cost;this.gold-=s.cost;return true
 }
 sell(i){
  let t=this.towers[i];if(!t||!t.level)return false;
  // A tier-three bow queues its second bolt before it actually leaves.
  // Keep projectiles in flight, cancel only unlaunched shots from this slot.
  this.shots=this.shots.filter(b=>b.life<=b.dur||b.x!==t.x||b.y!==t.y);
  this.gold+=Math.floor(t.spent*.75);t.type=-1;t.spent=t.level=0;return true
 }
 start(){
  if(this.phase!=='ready')return false;
  this.phase='active';this.spawn=0;this.until=0;this.elapsed=0;this.hurt=0;
  this.emit('wave',this.wave);return true
 }
 // Commit at spawn. Fast runners prefer a clear passing lane. No sideways
 // teleporting when something dies, slows down or overtakes at a bend.
 laneFor(speed){
  let best=Infinity,chosen=0;
  for(const lane of [-1,1,0]){
   let cost=lane===0?.9:0;
   for(const ahead of this.foes){
    const gap=Math.max(1,ahead.d),catchTime=gap/Math.max(.01,speed-ahead.v);
    const risk=60/gap+Math.max(0,121-gap)/7+(catchTime<14?100/(5+catchTime):0);
    cost+=risk/(1+3*(lane-ahead.lane)**2)
   }
   if(cost<best){best=cost;chosen=lane}
  }
  return chosen
 }
 summon(k){
  const a=kinds[k],hp=Math.round(a.hp*this.spec[3]*(this.map?1.12:1));
  const lane=this.laneFor(a.v);
  const e={...this.pos(0,lane),lane,id:++this.id,k,d:0,v:a.v,hp,max:hp,slow:0,freeze:0,hit:-1,rage:false};
  if(k===4){
   const list=this.spec[1],first=list.indexOf('4');
   if(first!==list.lastIndexOf('4'))e.crest=this.spawn===first+1?1:2
  }
  this.foes.push(e);
 }
 damage(e,n,k){
   if(e.hp<=0)return;
   const arm=e.k===2&&(k===0||k===1);
   e.hp-=Math.max(1,Math.round(n*(arm?(k===0?.46:.76):1)));
   e.hit=this.clock;
   if(e.hp<=0){
    this.kills++;let g=kinds[e.k].g;this.gold+=g;this.emit('kill',e,g);
   }else if(e.k===4&&!e.rage&&e.hp<e.max*.5){
    e.rage=true;e.v*=1.55;this.emit('rage',e);
   }
 }
 meteor(p){
  if(this.cd>0||this.phase!=='active'||!this.foes.some(e=>e.hp>0&&dist2(e,p)<=116**2))return false;
  this.cd=24;
  this.emit('meteor',p);
  this.foes.forEach(e=>{if(e.hp>0&&dist2(p,e)<=116**2){this.damage(e,185+this.wave*32,5);e.freeze=.8}});
  return true;
 }
 fire(t,e){
  t.cool=t.delay;t.fired=this.clock;t.target={x:e.x,y:e.y};
  const k=t.type;
  let chain=[];
  if(k===3){
    let f=e;
    for(let i=0;i<(t.level===3?6:3)&&f;i++){
     chain.push(f);this.damage(f,t.dmg*.81**i,k);
     let last=f,m=126**2;f=null;
     for(let b of this.foes)if(b.hp>0&&!chain.includes(b)&&dist2(last,b)<m){f=b;m=dist2(b,last)}
    }
  }else{
    let n=k===0&&t.level===3?2:1;
    for(let i=0;i<n;i++){
     let dur=Math.sqrt(dist2(t,e))/(k===1?398:660)+.06;
     this.shots.push({x:t.x,y:t.y,life:dur+i*.11,dur,e,k,dmg:t.dmg,l:t.level});
    }
  }
  this.emit('fire',t,chain);
 }
 impact(b){
  const e=b.e,k=b.k,r=k===1?(b.l===3?101:78):64;
  if(k===0)this.damage(e,b.dmg,k);
  else for(let a of this.foes)if(dist2(e,a)<r*r){
    this.damage(a,b.dmg,k);
    if(k===2){a.slow=1.9;if(b.l===3)a.freeze=Math.max(a.freeze,.4)}
  }
  this.emit('hit',e,k,r);
 }
 step(dt){
  if(this.phase!=='active')return;
  this.clock+=dt; this.elapsed+=dt; this.cd=Math.max(0,this.cd-dt);
  const list=this.spec[1];
  this.until-=dt;
  if(this.spawn<list.length&&this.until<=0){
    this.summon(+list[this.spawn++]);this.until+=this.spec[2];
  }
  for(let e of this.foes){
   if(e.hp<=0)continue;
   e.slow-=dt;e.freeze-=dt;
   e.d+=dt*e.v*(e.freeze>0?0:e.slow>0?(e.k===4?.78:.52):1);
   if(e.d>=this.land.len){
    const loss=kinds[e.k].loss;this.hurt+=loss;this.hp=Math.max(0,this.hp-loss);e.hp=0;
    // In-flight shots and loss text still follow this point after removal.
    e.d=this.land.len;Object.assign(e,this.pos(e.d,e.lane));
    this.emit('leak',e,loss);if(!this.hp){this.phase='lose';this.emit('lose');return}
   }else Object.assign(e,this.pos(e.d,e.lane));
   if(e.hp>0&&e.k===3&&e.d>this.land.len*.51&&!e.boost){
     e.boost=true;for(let a of this.foes)if(a.hp>0&&dist2(e,a)<140**2)a.hp=Math.min(a.max,a.hp+Math.round(.22*a.max));
     this.emit('heal',e);
   }
  }
  for(let t of this.towers)if(t.level&&(t.cool-=dt)<=0){
   let aim=null;
   for(let e of this.foes)if(e.hp>0&&dist2(t,e)<=t.range**2&&(!aim||e.d>aim.d))aim=e;
   if(aim)this.fire(t,aim);
  }
  for(let i=this.shots.length-1;i>=0;i--){
   let b=this.shots[i];b.life-=dt;
   if(b.life<=0){this.impact(b);this.shots.splice(i,1)}
  }
  this.foes=this.foes.filter(e=>e.hp>0);
  if(this.spawn===list.length&&!this.foes.length){
   this.shots=[];this.clear++;this.reward=34+this.clear*3+(this.hurt?0:10);this.gold+=this.reward;
   this.phase=this.clear===12?'win':'ready';this.emit(this.phase,this.reward);
  }
 }
}
if(typeof module!=='undefined')module.exports={World,stats,plans,waves,kinds};
