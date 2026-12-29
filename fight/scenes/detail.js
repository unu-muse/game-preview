// Duel and training controls are required only on the playable detail surface.
(function(root){
'use strict';
function menu({button,icon,key,at,cutBox,diamond,text,line,c,U,mx,top,right,ih,tall,
  ink,paper,dark,gold,names,fighter,levels,difficulty,on,hover}){
 icon('mute',right-25*U,top+25*U,34*U);
 const base=top+ih*(tall?.762:.793);
 const gap=tall?61:47;
 const cy=base-gap*U;
 const bh=tall?52:40;
 const selectH=Math.max(42*U,Math.min(44,46*U));
 key('prev',mx-59*U,cy,44*U,selectH);key('next',mx+59*U,cy,44*U,selectH);
 key('rank',mx,cy,74*U,selectH);
 at(mx,cy,U);
 cutBox(0,0,155,29,12,ink);
 for(let i of [-1,1]){
   at(59*i,0,i);
   const chosen=i<0?'prev':'next';
   diamond(0,0,14,on(chosen)||hover===chosen?paper:'#a9583d');
   diamond(0,0,12,dark);line([[-2,-5],[3,0],[-2,5]],gold,2.5);
   line([[16,0],[40,0]],'#bf6747',1);diamond(19,0,2,gold);c.restore()
 }
 for(let j=0;j<3;j++)diamond(-23+j*6,6-j*5,2.8,j<=difficulty?gold:'#62384d');
 text(levels[difficulty],10,0,15,paper);c.restore();
 button('start',mx-74*U,base,140,bh,'开始对决',true,18);
 button('roads',mx+74*U,base,140,bh,'征途 · 剑谱',false,17);
 const by=base+(tall?56:43)*U;
 button('roster',mx-99*U,by,90,tall?42:34,names[fighter]+' · 换人',false,13);
 button('dojo',mx,by,90,tall?42:34,'演武场',false,14);
 button('guide',mx+99*U,by,90,tall?42:34,'招式表',false,14)
}
function controls({key,at,cutBox,poly,text,line,box,c,U,life,iw,mx,bottom,left,right,tall,
  ink,paper,gold,ice,match,on,hover,pulse}){
 const z=U;
 const y=bottom-(tall?105:42)*z;
 const label=(id,x,y,w,h,s,hint,accent)=>{
   key(id,x,y,w*z,h*z);
   at(x,y+(on(id)?2*z:0),z);
   const active=on(id)||pulse[id]>life;
   // Mark the actual link window without moving or relabelling the key.
   if(id==='cut'&&match.practice==='stand'&&match.canLink()){
     cutBox(0,0,w+1,h+1,10,gold);
     for(const side of [-1,1])poly([[-10,side*(h/2-2)],[0,side*(h/2+2)],[10,side*(h/2-2)]],paper)
   }
   if(id==='burst'&&match.f[0].energy===100){
     cutBox(0,0,w+1,h+1,10,'#512553');cutBox(0,0,w,h,9,'#ffba51')
   }
   cutBox(0,2,w-3,h-2,8,ink);
   cutBox(0,0,w-4,h-4,8,active?paper:accent);
   cutBox(0,0,w-7,h-7,7,active?'#71384c':id==='cut'?'#bc2526':id==='guard'?'#1b3249':id==='burst'&&match.f[0].energy===100?'#713784':hover===id?'#4a2b4a':'#28192f');
   box(6-w/2,5-h/2,w-12,1,active?paper:accent);
   if(id==='left'||id==='right'){
     c.save();c.scale(id==='left'?-1:1,1);
     poly([[-9,-11],[9,0],[-9,11],[-5,0]],paper);c.restore()
   }else{
     const dim=id==='burst'&&match.f[0].energy<100||id==='dash'&&match.f[0].cd>0;
     const single=tall&&s.length===1;
     if(single){
       // Marks for guard, fast cut and heavy cut are legible without colour.
       at(0,-14,.75);
       if(id==='guard'){
         line([[-8,-6],[0,-9],[8,-6],[6,3],[0,8],[-6,3],[-8,-6]],ice,2);
         line([[0,-6],[0,4]],ice,2)
       }else{
         for(const k of id==='cut'?[0]:[-3,3])poly([[-10+k,7],[-1+k,-3],[10+k,-8],[2+k,0]],gold)
       }
       c.restore()
     }
     text(s,0,single?8:tall?-1:-5,tall?17:14,dim?'#c6afbc':paper,w-10);
     if(!tall)text(hint,0,10,9,accent,w-10);
     if(dim){
       const k=id==='burst'?match.f[0].energy/100:1-match.f[0].cd/43;
       box(7-w/2,h/2-7,(w-14)*k,2,accent)
     }
   }
   c.restore()
 };
 if(tall){
   const unit=Math.min(iw/5.35,z*64),cx=mx;
   for(const [i,id,s] of [[-2,'left',''],[-1,'right',''],[0,'guard','挡'],[1,'cut','斩'],[2,'crush','重']])
    label(id,cx+i*unit,y+30*z,unit/z-1,62,s,'',id==='guard'?ice:gold);
   label('dash',cx-1.53*unit,y-29*z,1.8*unit/z,48,'冲刺','',paper);
   label('burst',cx+1.53*unit,y-29*z,1.8*unit/z,48,'奥义','',match.f[0].energy===100?gold:'#b586ff')
 }else{
   const a=left+35*z,b=right-35*z;
   label('left',a,y,53,51,'','',paper);label('right',a+56*z,y,53,51,'','',paper);
   label('dash',a+120*z,y,62,51,'冲刺','空格',paper);
   label('crush',b,y,55,51,'重斩','K',gold);label('cut',b-58*z,y,55,51,'轻斩','J',gold);
   label('guard',b-116*z,y,55,51,'格挡','L',ice);
   label('burst',b-174*z,y,55,51,'奥义','I',match.f[0].energy===100?gold:'#b586ff');
   text('A   /   D',(a+28*z),y-34*z,10*z,paper,80*z,3*z)
 }
}
root.DuskDetail={menu,controls}
})(typeof window==='undefined'?module.exports:window);
