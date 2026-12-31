(function(root){
'use strict';
const G=root.Gates;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decode(s,groups=8){
 const map=new Uint8Array(128);
 for(let i=0;i<64;i++)map[alphabet.charCodeAt(i)]=i;
 const buf=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));
 let j=0;
 for(let i=0;i<s.length;i+=4){
   const pack=map[s.charCodeAt(i)]<<18|map[s.charCodeAt(i+1)]<<12|map[s.charCodeAt(i+2)]<<6|map[s.charCodeAt(i+3)];
   buf[j++]=pack>>16;buf[j++]=pack>>8;buf[j++]=pack
 }
 const offsets=[];
 for(let p=0;p<buf.length;){
   const n=buf[p]+(buf[p+1]<<8)+(buf[p+2]<<16)+(buf[p+3]<<24);
   if(n<=0||n>65535||p+4+n*4>buf.length)throw Error('招式数据损坏');
   offsets.push(p+4);p+=4+n*4
 }
 const count=offsets.length/groups;
 if(groups===1&&count!==45)throw Error("残卷");
 if(!Number.isInteger(count)||!count)throw Error('招式缺失');
 return (features,id)=>{
   let dealt=0,taken=0,guard=0,initiative=0;
   for(let i=id*count;i<(id+1)*count;i++){
     let p=offsets[i];
     while(buf[p]>=238){
       const jump=features[buf[p]-238]<=buf[p+1]?1:buf[p+2]+(buf[p+3]<<8);
       if(!jump)throw Error('招式路径损坏');
       p+=4*jump
     }
     dealt+=buf[p];taken+=buf[p+1];guard+=buf[p+2];initiative+=buf[p+3]
   }
   return [dealt/(3*count),taken/(3*count),guard/count-128,initiative/count-128]
 }
}
// Ask for one action on a rendered loading frame. Even the synchronous
// native module loader never has to compile the whole school in one turn.
let current=null,job=null;
function load(id,callback){
 job=null;
 if(current?.id===id){callback(current.predict);return}
 job={id,callback,actions:[],waiting:false}
}
function advance(){
 const j=job;
 if(!j||j.waiting)return;
 const {id,actions,callback}=j,move=actions.length;
 j.waiting=true;
 const finish=data=>{
   if(job!==j||!j.waiting||actions.length!==move)return;
   j.waiting=false;
   try{actions.push(decode(data,1))}catch(_){job=null;callback(null);return}
   if(actions.length===8){
     job=null;
     const predict=(features,i)=>actions[i](features,0);
     current={id,predict};callback(predict)
   }
 };
 if(root.readSchool){
   let data;
   try{data=root.readSchool(id,move).data}catch(_){finish(null);return}
   finish(data);return
 }
 const el=root.document.createElement('script');
 let data;
 G.accept=(gate,i,value)=>{if(id===gate&&i===move)data=value};
 el.src='models/g'+id+(move?'-'+move:'')+'.js';
 const timer=root.setTimeout(()=>{el.remove();finish(null)},12000);
 el.onload=el.onerror=()=>{
   root.clearTimeout(timer);el.remove();finish(data);data=null
 };
 root.document.head.appendChild(el)
}
const rivals=[
 // HP, gap, starting energy, decision interval, opening delay, risk aversion
 [88,139,0,18,27,.60],[105,175,20,16,23,1.36],[122,164,12,14,20,.71],
 [132,262,30,12,16,.82],[146,222,86,10,15,.97],[180,196,45,9,14,1.07]
];
const styles=[
 [4,-3,-2,1,2,-3,1,-4],
 [0,1,6,-2,0,0,0,1],
 [-1,6,0,-1,1,-2,1,-1],
 [1,0,-1,6,0,-2,0,3],
 [0,0,2,1,2,-1,6,-1]
];
function plan(id,predict,oni){
 const [name,mark,line,tip,stage]=G.schools[id];
 const [hp,gap,charge,interval,wait,risk]=rivals[id];
 function setup(m){
   m.rules=G;m.gate=id;m.oni=oni;m.single=true;
   const [a,b]=m.f;
   b.hp=b.scar=hp;b.capacity=hp;b.energy=charge;
   a.x=320-gap/2;b.x=320+gap/2;
   a.energy=id>=3?50:0;
   m.thoughts=0;m.chosen=Array(8).fill(0);
   let next=wait,held={},last=-1,habit=0,streak=0;
   const memory=[0,0,0,0,0,0];
   m.pilot=clock=>{
     // Record only completed starts on the previous frame, never inputs.
     if(a.t===0){
       const what={cut:1,crush:2,guard:3,dash:4,walk:5}[a.state];
       if(what){
         for(let i=1;i<6;i++)memory[i]*=.73;
         memory[what]+=a.state==='walk'?.35:1;
         const peak=Math.max(...memory);
         habit=peak>1.5?memory.indexOf(peak):0
       }
     }
     if(b.swing){
       const link=b.swing.land&&b.chain<2&&(id>1||G.active(id,b)===0);
       return [null,{cut:link}]
     }
     if(['hit','stun','dash'].includes(b.state))return [null,{}];
     if(clock<next)return [null,held];
     next=clock+interval+Math.floor(4*m.random());
     const d=b.x-a.x,features=G.observe(m,habit),k=G.active(id,b);
     let best=-Infinity,motion=4;
     for(let move=0;move<8;move++){
       if((move===3||move===7)&&b.cd||move===6&&b.energy<100)continue;
       const [attack,harm,posture,tempo]=predict(features,move);
       let value=attack-harm*risk+posture*(k===2?.19:.09)+tempo*.11;
       value+=styles[k][move]+(m.random()-.5)*(6-id*.65);
       if(move===last)value-=streak*(move===4&&d>170?0:3);
       // Respect range and walls. When the blades cannot reach, close
       // instead of repeatedly choosing a low-risk whiff.
       if(d>178)value+=move===4||move===3?Math.min(40,(d-155)*.34):0;
       if(d>154&&move===0||d>181&&move===1||d>245&&move===6)value-=24;
       if((move===5||move===7)&&b.x>530)value-=15;
       if(d<120&&(move===4||move===3))value-=10;
       if(habit===1&&move===2&&a.swing&&!b.parryCD)value+=6;
       if(habit===3&&move===1)value+=7;
       if(value>best){motion=move;best=value}
     }
     streak=last===motion?streak+1:1;last=motion;
     m.thoughts++;m.chosen[motion]++;
     held=G.issue(b,motion);
     return [null,held]
   }
 }
 return {title:name+' · '+mark,goal:line,tip,stage,level:Math.floor(id/2),seed:3511+id*37,
   setup,judge:m=>m.win===0,next:()=>null,tick:()=>{},
   status:m=>G.schools[G.active(id,m.f[1])][2]}
}
root.Masters={plan,load,decode,advance,progress:()=>job?.actions.length||0,cancel(){job=null},rivals};
})(typeof window==='undefined'?module.exports:window);
