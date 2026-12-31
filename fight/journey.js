// One-bout routes for the same combat engine. No hidden damage multipliers.
// All objectives below evaluate resolved contacts, never raw input presses.
(function(root){
'use strict';

const story=[
 // Title, before, after, rank, rival HP, starting energy [hero, rival], objective.
 ['一章 · 山火','城里起了大火，绯狐连夜赶往山顶的分水闸。','夕照楼的门一开，苍鬼提刀挡在梯前。',0,88,[0,0],'win'],
 ['一章 · 叩门','苍鬼在门上敲了三下。这是师门的暗号。','第三刀落下，门缝里掉出半枚铜符。',0,106,[0,0],'chain'],
 ['一章 · 铜符','铜符缺的那一半，正嵌在苍鬼的刀镡里。','刀镡裂开了。苍鬼握刀的手却没有流血。',0,112,[0,12],'heavy'],
 ['一章 · 旧识','绯狐横刀拦住他，想听一听刀上的回声。','两刃相撞，传来已故师父的声音。',0,120,[0,0],'guard'],

 ['二章 · 留声','「徒儿，听完这一声，就把它还给我。」','回声在泉眼里绕了一圈，石阶从水下浮起。',0,128,[0,16],'reply'],
 ['二章 · 渡泉','水就要淹没石阶了。借一步冲势过泉。','对岸，苍鬼的影子正沿着铁索攀上闸楼。',0,128,[0,0],'dash'],
 ['二章 · 断索','铁索缠住了他的手臂。绯狐把气聚在刀尖。','索断了。师父的影子还在握刀。',1,108,[100,0],'burst'],
 ['二章 · 问心','「当年开闸，我被卷进水里。你怕吗？」','「怕。」绯狐接住刀，「所以这次一起走。」',1,120,[0,0],'parry'],

 ['三章 · 双锁','闸楼下，两道铜锁被烈火焊死在一起。','锁舌一松，旧闸里传来震耳的水声。',1,148,[16,0],'twice'],
 ['三章 · 截流','「听，水势有起手。赶在它落下前出刀！」','苍鬼抢出半步，把肩膀抵上了闸杆。',1,128,[0,48],'counter'],
 ['三章 · 开闸','只剩最后一根销钉。绯狐把最重一刀留到最后。','山洪扑向了火海，回流却把苍鬼拖向闸底。',1,122,[100,0],'finish'],
 ['三章 · 归舟','「师父，抓紧刀！」用旧日的暗号唤他回来。','天明，城里的火灭了。小舟上放着两把刀。',2,145,[32,0],'rescue'],

 ['四章 · 余烬','舟靠岸了。水里的苍鬼仍在独自挥刀。','绯狐截住倒影，刀上落了一点火星。',2,132,[24,68],'counter'],
 ['四章 · 门外','火星落在石壁上，照出一条细缝。','铜符一震，石壁裂开。后面还有一口井。',2,138,[100,0],'burst'],
 ['四章 · 回声','井里一声叩门，一声应答。是旧暗号！','两遍暗号，水声停了。苍鬼踏上井沿。',2,150,[12,24],'twice'],
 ['四章 · 归刃','「最后一课。接住我的刀，再把它还我。」','两人收刀。晨光里，地上多了一道人影。',2,158,[40,60],'rescue']
];

// Canggui's account of the same night. The player stays on the left.
// Scene, dialogue, rank, stage, health, distance, meters and contract.
const echo=[
 ['前夜 · 铸印','铸印这夜，绯狐抱来一块烧红的铁。','一刀下去，铜符分成两半。师徒各执其一。',0,2,98,128,0,0,'heavy'],
 ['旧泉 · 授气','「师父，你的刀这么沉，怎么聚气？」','「凭这口气，日后你也能劈开铁索。」',0,1,129,134,74,0,'forge'],
 ['决堤 · 还手','那年大水，绯狐拿刀拦住了闸口。','苍鬼震开徒弟的刀，把她推上了小舟。',1,0,122,168,0,32,'riposte'],
 ['井底 · 重逢','井口传来三声轻响。她终于找到我了。','「好徒弟，往后的路换你领头。」',2,1,142,148,64,100,'seal']
];

// Cue, action to try, cap, status label. Every objective also requires a KO
// or a decision in the player's favour.
const goals={
 forge:['重斩蓄满气，再用奥义命中取胜','开局气有七成，单发重斩可蓄气 26',2,'淬火'],
 riposte:['精准挡后趁失衡命中并取胜','刀快落下时按挡，震开后松挡接斩',1,'失衡还击'],
 seal:['精准挡后用奥义命中并取胜','精准挡蓄满气，贴近再放奥义',2,'合印'],
 win:['击败苍鬼','按住斩可连续出刀',0,''],
 chain:['打出三连斩并取胜','贴近后按住斩，第三刀也要命中',1,'三连斩'],
 heavy:['单独出重斩命中并取胜','近身点重斩，连斩末刀不计',1,'单发重斩'],
 guard:['挡下一刀并取胜','按住挡，精准格挡也算',1,'格挡'],
 reply:['挡后约一秒内命中并取胜','挡住即松手，贴近按住斩',1,'挡后还击'],
 dash:['冲刺后约一秒内命中并取胜','冲向对手，快停时按住斩',1,'冲刺追击'],
 burst:['奥义命中并取胜','紫气已满，中距离点奥义',1,'奥义命中'],
 parry:['精准格挡一次并取胜','等刀快落下才按挡，松手后再试',1,'精准格挡'],
 twice:['打出两次三连斩并取胜','贴近按住斩，打完一套先挡再抢攻',2,'三连斩'],
 counter:['打断对方起手并取胜','对手蓄力举刀时，抢先用斩命中',1,'打断'],
 finish:['用奥义击倒苍鬼','对方体力剩一格半时，再放奥义',1,'奥义击倒'],
 rescue:['精准挡和三连斩各一次并取胜','精准挡后立刻按住斩，两项可分开做',2,'']
};

// Arcade encounters deliberately change the starting distance and meters.
// Each rival has an identifiable opening problem even on a replay.
const arcade=[
 ['门前雪','双方隔着一段刀距。试试主动抢攻。','前进几步再按斩，别让第一刀挥空',0,0,108,184,0,0],
 ['瓦上霜','瓦上步紧，开局就在刀下。','开场按住斩，或挡住第一刀再出手',0,1,125,104,0,28],
 ['隔岸灯','长桥两头，双方都已蓄满气。','先看对手出招，挥空后用奥义追击',1,2,128,268,100,100],
 ['半扇月','架势只剩一半。给自己留一点回气的时间。','别长按挡，重斩可以直接破开薄防',1,1,140,142,36,0,48],
 ['风叩楼','苍鬼已经蓄满气，别让他先手突进。','拉开距离引他出刀，精准挡后反击',2,0,132,196,0,100],
 ['火中冠','最后一擂，两把刀之间只差半步。','别一味抢攻，诱敌退步时前进接斩',2,2,150,156,60,56]
];

// Survival entries specify rank, stage, HP, gap and starting energy of the
// rival. The player carries health and charge but not stagger or cooldowns.
const survival=[
 [0,0,72,154,0], [0,0,88,198,20], [0,1,104,112,64],
 [1,1,92,174,0], [1,2,114,234,50], [1,2,126,136,100],
 [1,0,140,116,48], [2,1,116,200,24], [2,2,150,157,100]
];
const list=[
 {name:'剧情',count:story.length},
 {name:'街机',count:arcade.length},
 {name:'生存',count:survival.length},
 {name:'追忆',count:echo.length}
];
function plan(mode,index,carry=null){
 if(!Number.isInteger(index)||index<0||index>=list[mode].count)throw new RangeError('journey index');
 let title,line,after,level,stage,hp,gap=204,charge,enemy,grit=100,condition='win';
 let health=150,goal=goals.win[0],tip=goals.win[1];
 if(mode===0){
   [title,line,after,level,hp,[charge,enemy],condition]=story[index];
   stage=Math.floor(index/4)%3;
   [goal,tip]=goals[condition];
 }else if(mode===3){
   [title,line,after,level,stage,hp,gap,charge,enemy,condition]=echo[index];
   [goal,tip]=goals[condition];
 }else if(mode===1){
   [title,line,tip,level,stage,hp,gap,charge,enemy,grit=100]=arcade[index];
   title='第'+(index+1)+'擂 · '+title;
   after=index===arcade.length-1?'六擂全胜，暮影冠归你了。':'休整完毕，下一擂体力全满。';
 }else{
   [level,stage,hp,gap,enemy]=survival[index];
   title='生存 · 第'+(index+1)+'战';
   health=carry?carry.hp:150;
   charge=carry?carry.energy:0;
   line='余力 '+health+'　蓄气 '+charge+'　胜后继承';
   goal='胜后回体力25，精准挡一次多回8';
   tip='精准挡后接斩，最多额外回体力24';
   after=index===survival.length-1?'连胜九战，长夜已尽。':'喘息片刻，带着剩余体力和气再上场。';
 }
 const [, ,quota,label]=goals[condition];
 function setup(m){
   const [a,b]=m.f;
   a.x=320-gap/2;b.x=320+gap/2;
   m.oni=mode===3;m.survival=mode===2;
   b.capacity=Math.max(150,hp);
   a.scar=a.hp=health;b.scar=b.hp=hp;
   a.energy=charge;b.energy=enemy;a.grit=grit;
   if(gap<=112)m.ai.wait=12;
   // Keep objective state on the bout so retries cannot inherit a success.
   m.goal={count:0,blocked:-1000,dashed:-1000,triples:0,parry:-1000,last:null}
 }
 function tick(m){
   if(!quota)return;
   const g=m.goal,[a,b]=m.f;
   if(a.state==='dash'&&a.t===0)g.dashed=m.clock;
   for(const e of m.events){
     if(g.last===e)continue;
     g.last=e;
     const guarded=e.n===1&&(e.type==='guard'||e.type==='parry');
     if(guarded)g.blocked=e.at;
     if(e.n===1&&e.type==='parry')g.parry=e.at;
     const hit=e.n===0&&e.combo>0;
     if(hit&&e.combo===3)g.triples++;
     switch(condition){
       case 'forge':
         if(!g.count&&hit&&e.move==='crush'&&!a.chain&&a.energy===100)g.count=1;
         if(g.count===1&&hit&&e.move==='burst')g.count=2;
         break;
       case 'riposte':
         if(hit&&e.at-g.parry<30)g.count=1;
         break;
       case 'seal':
         if(!g.count&&m.parries)g.count=1;
         if(g.count===1&&hit&&e.move==='burst')g.count=2;
         break;
       case 'chain':case 'twice':g.count=g.triples;break;
       case 'heavy':if(hit&&e.move==='crush'&&!a.chain)g.count++;break;
       case 'guard':if(guarded)g.count++;break;
       case 'reply':if(hit&&e.at-g.blocked<=60)g.count++;break;
       case 'dash':if(hit&&e.at-g.dashed<=60)g.count++;break;
       case 'burst':if(hit&&e.move==='burst')g.count++;break;
       case 'parry':g.count=m.parries;break;
       case 'counter':if(hit&&e.type==='counter')g.count++;break;
       case 'finish':if(hit&&e.move==='burst'&&!b.hp)g.count++;break;
       case 'rescue':g.count=Number(m.parries>0)+Number(g.triples>0);break;
     }
   }
 }
 function status(m){
   if(!quota)return mode===2?'生存 '+(index+1)+' / '+survival.length+'　体力 '+m.f[0].hp:goal;
   const g=m.goal;
   if(g.count>=quota)return m.win===0?'目标达成':m.win===1?'招式达标 · 落败':'招式达标 · 还需取胜';
   if(m.phase==='fight'&&(condition==='dash'||condition==='reply')){
     const start=condition==='dash'?g.dashed:g.blocked;
     const left=60-(m.clock-start);
     if(left>=10)return (condition==='dash'?'冲刺':'已挡')+' · 快出刀';
   }
   if(condition==='forge'||condition==='seal')
     return g.count?'再用奥义命中 · 1/2':condition==='forge'?'先用单发重斩蓄满气':'先精准格挡一次';
   if(condition==='riposte'&&m.clock-g.parry<30)return '已震开 · 快还手';
   if(condition==='rescue')return '精准挡 '+Math.min(m.parries,1)+'/1　三连 '+Math.min(g.triples,1)+'/1';
   if(condition==='finish')return '奥义收尾 · 敌余 '+m.f[1].hp;
   return label+'  '+g.count+' / '+quota
 }
 function judge(m){return m.win===0&&m.goal.count>=quota}
 function next(m){
   if(mode!==2||!judge(m)||index+1===list[2].count)return null;
   const a=m.f[0];
   return {hp:Math.min(150,a.hp+25+8*Math.min(m.parries,3)),energy:a.energy}
 }
 return {title,line,after,goal,tip,level,stage,seed:7109+mode*1019+index*151,setup,tick,status,judge,next}
}
root.Journey={list,plan,chapters:Math.ceil(story.length/4)}
})(typeof window==='undefined'?module.exports:window);
