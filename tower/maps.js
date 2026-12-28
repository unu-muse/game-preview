// Authored control points. Distances, hit tests and the terrain painter share this file.
const maps=[
 {title:"珊瑚湾",points:[[100,209],[240,209],[361,208],[421,249],[432,393],[479,472],[568,485],[649,450],[684,375],[695,250],[751,194],[848,191],[909,239],[923,409],[969,466],[1085,466]],
 slots:[[323,317],[517,175],[573,338],[342,467],[730,509],[807,291],[809,408],[1022,311]]},
 {title:"月牙港",points:[[100,410],[253,410],[308,371],[327,237],[395,181],[495,192],[560,253],[562,443],[609,493],[724,497],[795,453],[817,302],[878,252],[1080,251]],
 slots:[[231,285],[424,305],[452,444],[633,179],[681,366],[860,514],[941,372],[754,226]]}
];
function curve(points){
 let out=[],d=0;
 function add(x,y){
   let prev=out[out.length-1]; if(prev)d+=Math.hypot(x-prev.x,y-prev.y);
   out.push({x,y,d});
 }
 for(let i=0;i<points.length-1;i++){
   let p=points[i-1]||points[i],q=points[i],r=points[i+1],s=points[i+2]||r;
   for(let j=0;j<72;j++){
     let t=j/72;
     function axis(k){let a=p[k],b=q[k],c=r[k],e=s[k];return b+.5*t*((c-a)+t*((2*a-5*b+4*c-e)+t*(3*b-a-3*c+e)))}
     add(axis(0),axis(1));
   }
 }
 add(...points[points.length-1]);return out
}
maps.forEach(m=>{m.line=curve(m.points);m.len=m.line[m.line.length-1].d});
if(typeof module!=='undefined') module.exports=maps;
