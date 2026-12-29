// An order is either a persistent stance (0..3) or a single pulse.
// Both swordsmen use the same commands. Directions are relative to the target.
(function(root){
'use strict';
const styles=[
 // Range, frequency of heavies, tendency to defend, pursue, disengage, chain, use energy
 ['疾雨',142,.09,.23,.78,.08,.9,.64,'连斩紧追，先挡再还手'],
 ['碎岩',166,.72,.32,.26,.12,.51,.43,'重刀削防，趁起手抢斩'],
 ['照水',149,.25,.78,.24,.16,.68,.56,'擅长接刀，别急着追斩'],
 ['飞燕',136,.18,.41,.94,.34,.78,.65,'爱冲近身，落步再接招'],
 ['藏锋',168,.42,.55,.12,.48,.49,.38,'退步引空，跟步再出刀'],
 ['流火',154,.38,.44,.56,.12,.74,.98,'满气突进，留心紫气条']
];
const actions=['','','','','dash','dash','cut','crush','burst'];
const stay={},guard={guard:true},left={axis:-1},right={axis:1};
function issue(f,k){
 if(k>=4)f.buffer={action:actions[k],left:1};
 if(k===3)return guard;
 if(k===1||k===4)return f.n?left:right;
 if(k===2||k===5)return f.n?right:left;
 return stay
}
function free(f){
 if(f.swing)return f.t+1>=f.swing.wind+f.swing.live+f.swing.end;
 if(f.state==='dash')return f.t>=15;
 return (f.state!=='hit'&&f.state!=='stun')||f.t+1>=f.duration
}
class Swordsman {
 constructor(style,rank,source){
   this.style=style;this.rank=rank;this.seed=source|0;
   this.next=0;this.order=0;this.saw=0;this.links=0;
 }
 roll(){
   this.seed=(Math.imul(this.seed,1664525)+1013904223)|0;
   return (this.seed>>>0)/4294967296
 }
 // React only to actions already visible. A selected step lasts until
 // the next read. In particular, retreat and guard can be baited.
 choose(t,f,g){
   const s=styles[this.style],l=this.rank;
   if(!free(f)){
     this.order=0;
     if(f.swing?.land&&f.chain<2&&f.t+1===f.swing.wind+f.swing.live&&this.roll()<s[6]+l*.06)return 6;
     return 0
   }
   if(t<this.next)return this.order;
   const d=(g.x-f.x)*f.dir;
   const roll=()=>this.roll(),delay=(roll()*(10-l*2)|0)+9-2*l;
   this.next=t+delay;
   this.order=0;
   const sw=g.swing;
   if(sw&&!sw.hit&&g.t>=7-2*l&&g.t<sw.wind&&d<sw.reach+sw.travel+3&&this.saw!==g.attacks){
     this.saw=g.attacks;
     if(roll()<s[3]+.13*l){
       if(!f.cd&&this.style===3&&sw.wind-g.t<=8&&roll()<.55)return 4;
       if(l&&sw.wind-g.t>11&&d<146&&roll()<s[4])return 6;
       this.next=t+sw.wind-g.t+2+(roll()*(13-l*4)|0);
       return this.order=3
     }
   }
   if(g.state==='stun'&&d<=149&&l)return 6;
   if(d>179){
     if(f.energy===100&&d<238&&roll()<s[7])return 8;
     if(!f.cd&&d>201&&roll()<s[4])return 4;
     return this.order=1
   }
   if(f.energy===100&&roll()<s[7])return 8;
   if(g.state==='guard'&&g.t>=6&&d<169&&roll()<.38+s[2]*.4+l*.16)return 7;
   if(sw&&!sw.land&&g.t>=sw.wind+sw.live&&d<146&&l)return 6;
   if(roll()<s[5]&&d<152&&f.x*f.dir>(f.n?-551:89)){
     return !f.cd&&roll()<.12?5:(this.order=2)
   }
   if(roll()<s[3]*.39&&f.grit>25)return this.order=3;
   if(d>s[1]+(roll()*18|0)-6)return this.order=1;
   if(roll()<.19-l*.06)return 0;
   return d>=150||roll()<s[2]?7:6
 }
}
root.Schools={styles,free,issue,Swordsman}
})(typeof window==='undefined'?module.exports:window);
