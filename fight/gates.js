// Six schools. Decision inputs are public poses and resources only. The same
// techniques and observations are used by the offline trainer and the game.
(function(root){
'use strict';
const schools=[
 ['飞燕','逐风','轻斩命中后，下一刀起手更快','挡住第一刀，再松挡还击',0,'#ffc47d'],
 ['玄甲','不动','格挡时不受削血，精挡回架势','诱它举盾，再重斩破架',1,'#70e3ec'],
 ['断岳','碎岩','独立重斩一击破防，起手更长','红光刚亮，抢斩打断',2,'#ff9371'],
 ['奔雷','掠影','冲刺后首刀附雷，破势翻倍','留意残影，等冲刺结束再挡',0,'#b9acff'],
 ['烛龙','吞焰','打中或挡住来刀，都能额外聚气','满气时留步，闪过突进再追',2,'#ffd867'],
 ['无相','换式','每失四十体力，切换前五式','看印记换式，残血时留气解围',1,'#85efcb']
];
const actions=['cut','crush','guard','dash','press','back','burst','evade'];
const active=(id,b)=>id===5?Math.min(4,Math.floor((180-b.hp)/40)):id;
function wind(m,f,id,chain,s){
 if(!f.n)return;
 const k=active(m.gate,f);
 if(k===0&&chain)s.wind-=2;
 if(k===2&&id==='crush'&&!chain){s.wind+=5;s.posture=110}
 if(k===3&&f.cd>0&&!chain){s.posture*=2;s.power+=5;s.charged=true}
}
function contact(m,ev,f,g){
 const b=m.f[1],k=active(m.gate,b);
 if(k===1&&ev.n===0){
   if(ev.type==='guard'){b.hp+=ev.damage;ev.damage=0}
   if(ev.type==='parry')b.grit=100
 }
 if(k===4&&((ev.n&&ev.combo)||(!ev.n&&ev.type==='guard')))b.energy=Math.min(100,b.energy+23)
}
const poses=['idle','walk','guard','dash','cut','rise','crush','burst','hit','stun'];
function observe(m,h){
 const [a,b]=m.f,s=a.swing;
 const left=s?s.wind-a.t:a.state==='dash'?16-a.t:['hit','stun'].includes(a.state)?a.duration-a.t:-Math.min(a.t,40);
 return [Math.round((b.x-a.x)/2),Math.round((572-b.x)/2),Math.round((a.x-68)/2),
   a.hp,b.hp,a.grit|0,b.grit|0,a.energy,b.energy,a.parryCD,b.parryCD,a.cd,b.cd,
   poses.indexOf(a.state),left+64,a.state==='guard'&&a.fresh?1:a.state==='dash'?2+a.travel:0,
   b.state==='guard'?1+(b.fresh&&b.t<8?1:0):0,h]
}
function issue(b,i){
 if(i===2)return {guard:true};
 if(i===4||i===5)return {axis:i===4?-1:1};
 b.buffer={action:i===7?'dash':actions[i],left:1};
 return i===7?{axis:1}:{}
}
root.Gates={schools,active,wind,contact,observe,issue,actions};
})(typeof window==='undefined'?module.exports:window);
