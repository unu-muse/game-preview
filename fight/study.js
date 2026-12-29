// A study stores three streams of changes to the fighters' intentions.
// The clock advances on combat ticks, never during hit-stop or a pause.
(function(root){
'use strict';
const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const names={cut:'轻斩',crush:'重斩',burst:'奥义',rise:'挑斩'};
function decode(row){
 const bytes=[];
 let buf=0,bits=0;
 for(const c of row){
   buf=(buf<<6)|abc.indexOf(c);bits+=6;
   if(bits>=8){bits-=8;bytes.push((buf>>bits)&255)}
 }
 let p=5;
 function number(){
   let x=0,k=0;
   for(;;){
     if(p>=bytes.length||k>21)throw Error('剑谱指令不完整');
     const b=bytes[p++];x|=(b&127)<<k;
     if(b<128)return x;
     k+=7
   }
 }
 function read(){
   const end=number()+p,changes=[];
   let t=0;
   while(p<end){
     const v=number();
     t+=Math.floor(v/18);
     changes.push([t,v%18>=9?1:0,v%9])
   }
   if(p!==end)throw Error('剑谱长度异常');
   return changes
 }
 const result={pivot:bytes[0]+256*bytes[1],gap:bytes[2],energy:bytes.slice(3,5),
   intro:read(),loss:read(),win:read()};
 if(p!==bytes.length)throw Error('剑谱有多余指令');
 return result
}
function reader(changes){
 const hold=[0,0];
 let cursor=0;
 return (t,a,b)=>{
   while(cursor<changes.length&&changes[cursor][0]===t){
     const [,n,k]=changes[cursor++];hold[n]=k
   }
   const cmd=[root.Schools.issue(a,hold[0]),root.Schools.issue(b,hold[1])];
   if(hold[0]>=4)hold[0]=0;
   if(hold[1]>=4)hold[1]=0;
   return cmd
 }
}
function begin(m,page){
 m.single=true;m.phase='fight';m.count=0;
 m.f.forEach((f,n)=>{f.x=320-f.dir*page.gap/2;f.energy=page.energy[n]});
 m.pilot=reader(page.intro)
}
function branch(m,page,path,volume){
 const {pivot}=page;
 if(path==='take'){
   // Use the recorded threat, then respond to the player's actual choices.
   const cpu=new root.Schools.Swordsman(Math.floor(volume/3),m.level,
     pivot*9187+page.gap*41+page.energy[0]*101+page.energy[1]);
   m.pilot=(t,a,b)=>[null,root.Schools.issue(b,cpu.choose(t,b,a))]
 }else{
   const next=reader(page[path]);
   m.pilot=(t,a,b)=>next(t-pivot,a,b)
 }
}
// One outstanding request. Going back or changing volume invalidates late replies.
// In the browser a local script also works when index.html was opened as a file.
let pending=0,book=null;
function cancel(){pending++}
function load(id,done){
 const ticket=++pending;
 if(book?.id===id){done(book.rows);return}
 const accept=data=>{
   if(ticket!==pending)return;
   const rows=data?.split('.');
   if(rows?.length!==root.Volumes[id].total){done(null);return}
   book={id,rows};done(rows)
 };
 if(root.readVolume){
   try{const data=root.readVolume(id);accept(data)}catch(err){console.warn(err);done(null)}
   return
 }
 const script=root.document.createElement('script');
 script.src='books/s'+id+'.js';
 script.onload=()=>{const data=root.scrollData[id];delete root.scrollData[id];script.remove();accept(data)};
 script.onerror=()=>{script.remove();if(ticket===pending)done(null)};
 root.document.head.appendChild(script)
}
root.scrollData={};
root.Study={names,decode,begin,branch,load,cancel}
})(typeof window==='undefined'?module.exports:window);
