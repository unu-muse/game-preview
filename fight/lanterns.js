// A lamp is awarded by the same confirmed contact that drives hit-stop.
// The rival's three seals replace its life bar in these bouts.
(function(root){
'use strict';
const crafts={
  cut:['轻斩起手','贴身，点斩抢先手','斩','cut'],
  heavy:['单发重斩','青框按挡，震开后接重','重','crush'],
  catch:['精准格挡','来刀进青框，再按挡','挡','guard'],
  chase:['冲刺追击','冲后斩穿防，每冲限一灯','冲','dash'],
  blaze:['奥义命中','格挡回气，满气放奥义','焰','burst'],
  triple:['三连落刀','靠近后按住斩，直到第三刀','叁','cut']
};
const trials=[
  ['风起','cut','cut','cut'],
  ['碎甲','heavy','heavy','heavy'],
  ['照雪','catch','catch','catch'],
  ['追电','chase','chase','chase'],
  ['燃魂','blaze','blaze','blaze'],
  ['流转','catch','triple','blaze']
];
function task(l){return trials[l.id][l.lit+1]}
function observe(m,ev,f){
 const l=m.lamps;
 const k=task(l);
 const landed=ev.n===0&&ev.combo>0;
 const got=k==='catch'?ev.n===1&&ev.type==='parry':
   landed&&(k==='cut'?ev.move==='cut':
   k==='heavy'?ev.move==='crush'&&!f.chain:
   k==='triple'?ev.combo>=3&&f.chain===2:
   k==='chase'?m.clock-l.dash<=60:
   k==='blaze'&&ev.move==='burst');
 // In the two punishment lessons a deflection leaves time to commit.
 if(ev.n&&ev.type==='parry'&&(k==='heavy'||k==='blaze')){
   f.duration=49;
   f.push=-f.dir*6
 }
 if(k==='blaze'&&ev.n&&(ev.type==='guard'||ev.type==='parry')){
   const a=m.f[0];
   a.energy=ev.type==='parry'?100:Math.min(100,a.energy+40)
 }
 if(got){
   l.lit++;
   l.at=m.clock;
   l.from=ev.n;
   ev.lamp=l.lit;
   if(k==='chase')l.dash=-100;
 }
 // Reactions, stagger, meters and combo links work even against a seal.
 // Hide damage numbers that could suggest a regular KO is possible.
 if(!ev.n)ev.damage=0;
 const b=m.f[1];
 b.hp=b.scar=l.lit===3?0:Math.ceil(b.capacity*(3-l.lit)/3)
}
function tip(m){
 const l=m.lamps;
 if(l.lit===3)return '三灯齐明';
 const k=task(l),a=m.f[0],b=m.f[1];
 if(k==='chase'&&m.clock-l.dash<=60)return '破甲 · 现在斩';
 if(k==='heavy'&&b.state==='stun')return '松挡 · 重斩破甲';
 if(k==='blaze'&&a.energy===100)return '满气 · 奥义';
 if(k==='catch'&&a.state==='guard'&&(!a.fresh||a.t>=8))return '松挡 · 等下一刀';
 if(k==='catch'&&!b.swing&&b.x-a.x>154)return '往前走 · 引他出刀';
 return crafts[k][1]
}
function trial(id,base){
 const [name,...steps]=trials[id];
 const goal=id===5?'精挡 → 三连 → 奥义':crafts[steps[0]][0]+' × 3';
 return {...base,title:name+' · 挑灯',goal,tip:crafts[steps[0]][1],status:tip,
   setup(m){
     base.setup(m);
     m.lamps={id,lit:0,dash:-100,at:-100,contact:observe};
     if(id===4)m.f[0].energy=100;
     const previous=m.pilot;
     m.pilot=(clock,a,b)=>{
       if(a.state==='dash'&&!a.t&&!a.veil)m.lamps.dash=clock-1;
       return previous(clock,a,b)
     }
   },
   judge:m=>m.lamps.lit===3&&m.win===0
 }
}
function pace(m){
 const b=m.f[1],s=b.swing;
 // Slow the approaching edge, not the whole fight. Never lengthen a
 // frozen frame or the time between contacts of an unavoidable combo.
 if(!m.lamps||m.freeze||!s||b.chain||b.t>=s.wind||!m.guardInRange())return 1;
 return s.wind<14?.40:s.wind<23?.60:.78
}
root.Lanterns={crafts,trials,task,trial,pace};
})(typeof window==='undefined'?module.exports:window)
