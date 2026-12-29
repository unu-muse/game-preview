// The winning stream determines each question. No separate answer table.
(function(root){
'use strict';
const patterns=[
 ['cut',3], ['crush',6], ['burst',3], ['burst',6], ['crush',3]
];
const moves={
 idle:'静候',walk:'移步',guard:'架刀',cut:'轻斩',rise:'挑斩',
 crush:'重斩',burst:'奥义',dash:'冲刺',hit:'受击',stun:'失衡'
};
function readMove(f){
 const name=f.state==='crush'&&f.chain===2?'连劈':moves[f.state]||'收刀';
 return (f.n?'苍鬼':'绯狐')+' · '+name
}
// Reproducible first lesson per volume. Later deals avoid all cards in the
// last hand. In a blind test a cut must have time to beat the wind-up. A
// guard answer starts three ticks before contact in the source exercise.
const decks=new Map();
function deal(rows,groups,blind=false){
 const key=rows.length+'-'+blind;
 const deck=decks.get(key)||{seed:(rows.length*2654435761)>>>0,last:[]};
 const random=()=>{deck.seed=(Math.imul(deck.seed,1664525)+1013904223)>>>0;return deck.seed/4294967296};
 const cards=[];
 for(const [threat,answer] of patterns){
   const group=groups.findIndex(g=>g[0]===threat);
   const start=groups.slice(0,group).reduce((s,g)=>s+g[1],0);
   const size=groups[group][1],base=Math.floor(random()*size);
   for(let j=0;j<size;j++){
     const index=(base+j)%size;
     if(deck.last.some(c=>c.group===group&&c.index===index))continue;
     const page=root.Study.decode(rows[start+index]);
     const response=page.win.find(change=>change[1]===0);
     if(response[2]!==answer)continue;
     if(blind&&answer===3&&response[0]>7)continue;
     cards.push({group,index,cut:answer===6});
     break
   }
 }
 if(cards.length!==patterns.length)throw Error('缺少可用的拆招示例');
 const first=blind?0:1;
 for(let j=cards.length-1;j>first;j--){
   const k=first+Math.floor(random()*(j-first+1));
   [cards[j],cards[k]]=[cards[k],cards[j]]
 }
 deck.last=cards;decks.set(key,deck);
 return {cards,at:0,marks:[],blind}
}
function evaluate(card,e){
 const strike=e?.n===0&&e.type==='counter'&&e.move==='cut';
 const block=e?.n===1&&e.type==='parry';
 if(card.cut&&strike)return [true,'轻斩抢在刀落前，打断起手'];
 if(!card.cut&&block)return [true,'精准格挡，震开对方刀锋'];
 if(!e)return [false,'错身而过，试着原地拆招'];
 if(card.cut)return [false,block?'挡得漂亮，这次要用斩抢先':'定格时点斩，别等刀锋落下'];
 if(e.type==='guard'||e.type==='break')return [false,'挡早了，剩八拍以内再按住挡'];
 if(strike)return [false,'抢攻成功，这次要用精准挡'];
 return [false,'来刀前按住挡，接触后再松开']
}
root.Trial={readMove,deal,evaluate}
})(typeof window==='undefined'?module.exports:window);
