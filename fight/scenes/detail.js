// Duel and training controls are required only on the playable detail surface.
(function(root){
'use strict';
function menu({button,icon,key,at,cutBox,diamond,text,line,c,U,mx,top,right,ih,tall,
  ink,paper,dark,gold,names,fighter,levels,difficulty,on,hover}){
 icon('mute',right-25*U,top+25*U,34*U);
 // The lacquer crossbar holds the two actions that lead directly into
 // a bout. The four smaller fittings underneath stay within thumb reach.
 const base=top+ih*(tall?.752:.79);
 const cy=base-(tall?62:46)*U;
 const bh=tall?58:41,selectH=tall?48:42;
 key('prev',mx-59*U,cy,44*U,selectH*U);key('next',mx+59*U,cy,44*U,selectH*U);
 key('rank',mx,cy,74*U,selectH*U);
 at(mx,cy,U);
 cutBox(0,1,155,32,15,ink);
 for(let i of [-1,1]){
   at(59*i,0,i);
   const chosen=i<0?'prev':'next';
   diamond(0,0,14,on(chosen)||hover===chosen?paper:'#b96742');
   diamond(0,0,12,dark);line([[-2,-5],[3,0],[-2,5]],gold,2.5);
   line([[16,0],[40,0]],'#bf6747',1);diamond(19,0,2,gold);c.restore()
 }
 for(let j=0;j<3;j++)diamond(-23+j*6,6-j*5,2.8,j<=difficulty?gold:'#62384d');
 text(levels[difficulty],10,0,15,paper);c.restore();
 button('start',mx-66*U,base,166,bh,'开始对决',true,20);
 button('lantern',mx+87*U,base,124,bh,'　挑 灯',false,18);
 at(mx+51*U,base+(on('lantern')?2*U:0),U);
 cutBox(0,-1,20,20,5,'#c83920');cutBox(0,-1,13,20,4,'#ff9d46');
 line([[-6,-12],[6,-12]],gold,2);line([[-6,10],[6,10]],gold,2);
 line([[0,11],[0,15]],gold,2);diamond(0,-1,5,paper);c.restore();
 const by=base+(tall?60:46)*U;
 button('gates',mx-107*U,by,84,tall?48:37,'六门问锋',false,14);
 button('roads',mx-29*U,by,62,tall?48:37,'征途',false,15);
 button('dojo',mx+40*U,by,66,tall?48:37,'演武场',false,14);
 button('guide',mx+114*U,by,70,tall?48:37,'招式表',false,14);
 // Keep changing fighters on the title itself. Position the paired seals
 // in the open sky instead of covering the silhouettes or sword tips.
 const sy=top+ih*(tall?.34:.354);
 button('roster',mx,sy,139,tall?43:36,names[fighter]+' · 换人 / 试锋',false,14)
}
function controls({key,at,cutBox,poly,diamond,text,line,box,c,U,life,iw,mx,bottom,left,right,tall,
  ink,paper,gold,ice,match,on,hover,pulse,threat,focus,touch}){
 const z=U;
 const y=bottom-(tall?105:42)*z;
 const label=(id,x,y,w,h,s,hint,accent)=>{
   key(id,x,y,w*z,h*z);
   at(x,y+(on(id)?2*z:0),z);
   const active=on(id)||pulse[id]>life;
   const returning=(id==='cut'||id==='crush')&&match.slipWindow();
   const swift=id==='cut';
   const left=returning||(id==='crush'?match.artWindow():0);
   const committed=left&&match.f[0].buffer?.action===(returning?(swift?'swift':'breaker'):'signature');
   if(returning)accent=swift?ice:gold;
   else if(left)accent=match.oni?ice:'#ffb555';
   // Mark the actual link window without moving or relabelling the key.
   if(id==='cut'&&match.canLink()){
     cutBox(0,0,w+1,h+1,10,gold);
     for(const side of [-1,1])poly([[-10,side*(h/2-2)],[0,side*(h/2+2)],[10,side*(h/2-2)]],paper)
   }
   const needed=id==='veil'?50:100;
   const ready=(id==='veil'||id==='burst')&&match.f[0].energy>=needed;
   if(ready){
     cutBox(0,0,w+1,h+1,10,'#512553');cutBox(0,0,w,h,9,'#ffba51')
   }
   cutBox(0,2,w-3,h-2,8,ink);
   cutBox(0,0,w-4,h-4,8,active?paper:accent);
   cutBox(0,0,w-7,h-7,7,active?'#71384c':returning?swift?'#125675':'#96301d':left?match.oni?'#125675':'#ac311d':id==='cut'?'#bc2526':id==='guard'?'#1b3249':ready?id==='veil'?'#25546d':'#713784':hover===id?'#4a2b4a':'#28192f');
   box(6-w/2,5-h/2,w-12,1,active?paper:accent);
   if(left){
     // Leave the command and the remaining time inside the heavy key.
     // A second outline locks in when queued, even during hit-stop.
     const amount=left/(returning?14:match.oni?15:11),span=(w-15)*amount;
     if(committed)cutBox(0,0,w-8,h-9,6,match.oni?'#174761':'#832435');
     box(-span/2,6-h/2,span,3,accent);
     diamond(span/2,7-h/2,3.2,paper);
     text(committed?'已接':returning?swift?'流光':'破浪':match.oni?'震岳':'折霞',0,-6,15,paper,w-10,2);
     const hint=returning&&match.form?.crossing?(swift?'斩 +1':'重 +2'):touch?swift?'斩':'重':swift?'J':'K';
     text(hint,0,11,12,accent,w-10);
     c.restore();return
   }
   if(ready){
     const col=id==='veil'?ice:gold;
     for(const side of [-1,1])poly([[side*(w/2-7),-6],[side*(w/2-11),0],[side*(w/2-7),6]],col)
   }
   // The two jaws meet on the impact beat. The central diamond turns
   // hollow only inside the actual parry window.
   if(id==='dash'&&threat?.dodge){
     for(const side of [-1,1])for(const k of [0,1]){
       const q=side*(w/2-13)+k*5-4;
       line([[q,-6],[q+5,0],[q,6]],gold,2.5)
     }
     box(10-w/2,5-h/2,w-20,3,gold)
   }
   if(id==='guard'&&threat){
     const {fraction,perfect,heavy}=threat;
     const col=perfect?ice:heavy?'#ff7b48':gold;
     const yy=3-h/2,dx=(w/2-8)*(1-fraction);
     box(6-w/2,yy-1,w-12,6,ink);
     for(const side of [-1,1]){
       line([[side*(w/2-6),yy+2],[side*dx,yy+2]],col,3);
       poly([[side*(dx+6),yy-2],[side*dx,yy+2],[side*(dx+6),yy+6]],col)
     }
     if(perfect){
       const v=h/2-7;
       line([[-w*.31,v],[w*.31,v]],ice,2);
       for(const side of [-1,1])line([[side*(w/2-11),-8],[side*(w/2-7),0],[side*(w/2-11),8]],ice,2.5)
     }
   }
   if(focus===id&&!(threat&&id==='guard')){
     for(const side of [-1,1]){
       const x=side*(w/2-4);
       line([[x-side*8,-h/2+4],[x,-h/2+11],[x,h/2-11],[x-side*8,h/2-4]],paper,2)
     }
   }
   if(id==='guard'&&match.f[0].parryCD){
     const f=match.f[0];
     box(7-w/2,h/2-8,(w-14)*(1-f.parryCD/27),2,ice)
   }
   if(id==='left'||id==='right'){
     c.save();c.scale(id==='left'?-1:1,1);
     poly([[-9,-11],[9,0],[-9,11],[-5,0]],paper);c.restore()
   }else{
     const dim=(id==='burst'||id==='veil')&&!ready||id==='dash'&&match.f[0].cd>0;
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
     text(s,0,single?8:tall||touch?-1:-5,tall?17:14,dim?'#c6afbc':paper,w-10);
     if(!tall&&!touch)text(hint,0,10,9,accent,w-10);
     if(dim){
       const k=id!=='dash'?match.f[0].energy/needed:1-match.f[0].cd/43;
       box(7-w/2,h/2-7,(w-14)*k,2,accent)
     }
   }
   c.restore()
 };
 if(tall){
   const unit=Math.min(iw/5.35,z*64),cx=mx;
   for(const [i,id,s] of [[-2,'left',''],[-1,'right',''],[0,'guard','挡'],[1,'cut','斩'],[2,'crush','重']])
    label(id,cx+i*unit,y+30*z,unit/z-1,62,s,'',id==='guard'?ice:gold);
   label('veil',cx,y-29*z,1.46*unit/z,48,'解围','',ice);
   label('dash',cx-1.64*unit,y-29*z,1.61*unit/z,48,'冲刺','',paper);
   label('burst',cx+1.64*unit,y-29*z,1.61*unit/z,48,'奥义','',match.f[0].energy===100?gold:'#b586ff')
 }else{
   const a=left+35*z,b=right-35*z;
   label('left',a,y,53,51,'','',paper);label('right',a+56*z,y,53,51,'','',paper);
   label('dash',a+120*z,y,62,51,'冲刺','空格',paper);
   label('veil',a+189*z,y,64,51,'解围','O',ice);
   label('crush',b,y,55,51,'重斩','K',gold);label('cut',b-58*z,y,55,51,'轻斩','J',gold);
   label('guard',b-116*z,y,55,51,'格挡','L',ice);
   label('burst',b-174*z,y,55,51,'奥义','I',match.f[0].energy===100?gold:'#b586ff');
   if(!touch)text('A   /   D',(a+28*z),y-34*z,10*z,paper,80*z,3*z)
 }
}
root.DuskDetail={menu,controls}
})(typeof window==='undefined'?module.exports:window);
