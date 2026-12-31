'use strict';
// Cubic Hermite splines with tangents fitted in tools/fitroad.py, resampled in world distance. All road art, replays and physics share this table.
const TAU=Math.PI*2, clamp=(a,b,c)=>Math.max(b,Math.min(a,c)),mix=(a,b,t)=>a+(b-a)*t;
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const routes=[
 {name:'晴海大道',en:'SUNSET BAY',hint:'长弯蓄力，出弯松开漂移',limit:33,gates:[3249, 6503],goals:[12, 22, 33],half:130,
 p:[[1830.7,3405.51],[2701.11,3401.62],[3239.52,3129.55],[3433.39,2580.64],[3411.38,1509.8],[3100.24,931.06],[2504.15,730.8],[2068.22,993.19],[1559.57,944.15],[1006.36,733.12],[622.15,1139.12],[629.28,1776.81],[1090.03,2321.95],[920.54,2922.79],[1171.86,3308.97]],
 tan:[[770.46,42.07],[713.77,-110.27],[363.14,-395.99],[68.8,-812.66],[-137.58,-824.91],[-465.04,-360.23],[-512.21,85.93],[-422.81,176.36],[-486.75,-217.53],[-496.5,67.65],[-193.55,511.98],[318.83,550.68],[145.2,558.61],[-70.15,483.66],[427.71,194.92]]},
 {name:'赤枫山道',en:'MAPLE PASS',hint:'连续反向弯，提前换方向',limit:43,gates:[4264, 9012],goals:[14.1, 28.3, 43],half:121,
 p:[[718.9,2110.48],[723.19,1319.17],[1011.18,762.16],[1596.89,631.41],[2042.2,987.9],[2601.29,716.97],[3210.07,675.02],[3442.09,1227.95],[3002.22,1572.65],[2326.89,1488.15],[2036.49,1798.88],[2386.53,2122.2],[3072.0,2025.61],[3440.56,2511.81],[3203.05,3113.72],[2630.41,3395.86],[2077.33,2913.76],[1681.66,2385.62],[1350.35,2593.05],[1346.17,3259.79],[833.65,3383.7],[637.25,2942.84]],
 tan:[[38.67,-815.25],[102.26,-687.81],[415.99,-326.51],[497.82,211.5],[539.05,90.59],[578.53,-284.73],[404.63,266.22],[-91.47,476.0],[-575.24,56.58],[-485.51,39.01],[33.88,436.49],[521.76,25.25],[538.71,127.46],[52.27,534.35],[-405.37,463.83],[-554.63,-89.82],[-461.66,-662.61],[-420.37,-203.36],[-67.93,532.15],[-285.17,505.85],[-364.7,-157.56],[-6.7,-663.98]]},
 {name:'霓虹港区',en:'NEON DOCKS',hint:'湿地侧滑，直角弯贴内线',limit:41,gates:[4329, 9587],goals:[13.9, 28.7, 41],half:116,
 p:[[2389.86,3445.35],[1270.8,3436.79],[711.48,3348.56],[604.74,2900.67],[728.16,2467.45],[1450.79,2329.56],[1590.58,1879.23],[944.7,1634.31],[620.46,1348.55],[740.41,752.81],[1271.09,629.56],[2669.92,610.84],[3328.49,721.68],[3380.26,1247.84],[3088.91,1495.1],[2470.22,1457.46],[2272.91,1938.24],[2608.1,2334.67],[3229.29,2194.9],[3499.44,2500.42],[3440.69,3149.96],[3108.54,3396.0]],
 tan:[[-921.93,8.94],[-828.01,-6.71],[-303.96,-305.66],[-25.2,-444.52],[474.25,-242.62],[511.35,-235.47],[-345.02,-396.13],[-556.11,-168.9],[-72.79,-453.55],[269.23,-408.18],[934.08,-27.54],[1012.73,14.1],[314.6,378.51],[-114.54,398.36],[-478.84,7.12],[-476.93,205.21],[71.34,444.29],[512.69,73.64],[463.18,-8.0],[63.99,464.68],[-157.9,459.47],[-513.95,104.64]]},
 {name:'白夜雪岭',en:'FROST RIDGE',hint:'进蓝冰前松漂移，冰上只转向',limit:48,gates:[6000, 10860],goals:[19.3, 32.7, 48],half:116,
 p:[[3407.04,2139.66],[3405.96,1276.79],[3049.35,679.13],[2358.75,704.56],[2017.51,1128.38],[1607.07,960.55],[1315.22,568.63],[735.37,687.43],[588.64,1347.43],[1066.88,1671.26],[1505.8,1516.99],[1760.6,1836.65],[1311.51,2136.47],[700.97,2226.6],[565.55,2792.25],[916.43,3394.79],[1597.41,3463.46],[2061.74,3044.29],[2057.9,2425.7],[2344.98,1870.64],[2697.93,1651.82],[2886.86,2035.18],[2653.59,2538.08],[2396.76,3193.4],[2761.8,3443.66],[3372.12,3182.23]],
 tan:[[0.66,-957.29],[-137.92,-742.29],[-526.04,-280.77],[-526.03,346.38],[-430.64,231.76],[-286.67,-396.76],[-423.63,-169.99],[-357.34,370.21],[165.52,515.43],[523.59,-4.93],[448.83,17.39],[-90.18,443.97],[-681.68,117.89],[-408.65,313.01],[108.13,571.5],[515.58,345.22],[572.25,-177.28],[166.98,-544.77],[86.75,-575.26],[326.4,-441.96],[413.84,92.95],[-61.49,592.48],[-353.42,598.89],[49.87,509.16],[467.2,18.94],[317.58,-647.95]]}
];
function buildRoad(route,id){
 const p=route.p,N=p.length,raw=[],pts=[];let len=0;
 for(let i=0;i<=N*180;i++){
  const j=Math.floor(i/180),t=i/180-j;
  const [x,y]=[0,1].map(k=>{
   const b=p[j%N][k],c=p[(j+1)%N][k];
   const u=route.tan[j%N][k],v=route.tan[(j+1)%N][k];
   return b+t*(u+t*(3*(c-b)-2*u-v+t*(2*(b-c)+u+v)));
  });
  if(i)len+=Math.hypot(x-raw[i-1].x,y-raw[i-1].y);
  raw.push({x,y,len});
 }
 const n=Math.ceil(len/5),ds=len/n,at=i=>pts[(n+i%n)%n];
 for(let i=0,j=1;i<n;i++){
  const s=ds*i;while(raw[j].len<s)j++;
  const a=raw[j-1],b=raw[j],t=(s-a.len)/(b.len-a.len);
  pts.push({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
 }
 pts.forEach((a,i)=>a.a=Math.atan2(at(i+2).y-at(i-2).y,at(i+2).x-at(i-2).x));
 pts.forEach((a,i)=>a.k=angle(at(i+18).a-at(i-18).a)/(36*ds));
 return roadModel(route,id,pts,len)
}
function roadModel(route,id,pts,len){
 const n=pts.length,ds=len/n,at=i=>pts[(n+i%n)%n];
 function point(s,d=0){
  const f=s/ds,i=Math.floor(f),t=f-i,b=at(i),c=at(i+1),a=b.a+angle(c.a-b.a)*t;
  return {x:mix(b.x,c.x,t)-Math.sin(a)*d,y:mix(b.y,c.y,t)+Math.cos(a)*d,a,k:mix(b.k,c.k,t)}
 }
 const iceBands=route.iceBands||(id===3?[[.176,.311],[.498,.695],[.80,.932]]:[]);
 const ice=s=>{
  if(!iceBands.length)return false;
  const u=((s/len)%1+1)%1;
  for(const [start,end] of iceBands)if(u>start&&u<end)return true;
  return false
 };
 // Prepare the inset once, with its end points at the physical transitions.
 const iceLines=iceBands.map(([a,b])=>{
  const n=Math.ceil((b-a)*len/50);
  return Array.from({length:n+1},(_,i)=>point(mix(a,b,i/n)*len))
 });
 // Derive one stable call for the whole corner, even when the curvature
 // dips briefly or the driver loses speed at the apex.
 const bends=[];
 pts.forEach(({k},i)=>{
  if(Math.abs(k)<.00115)return;
  const s=i*ds,dir=Math.sign(k),last=bends[bends.length-1];
  if(!last||last.dir!==dir||s-last.end>100)bends.push({start:s,end:s,dir,peak:Math.abs(k)});
  else {last.end=s;last.peak=Math.max(last.peak,Math.abs(k))}
 });
 // Charging begins on the shoulder of a bend, before the apex and sometimes
 // before the sign. Use the nearest lobe of matching curvature. Its ownership
 // must not change with the camera's speed-dependent look-ahead.
 const corners=bends.filter(b=>b.end-b.start>95);
 function chargeBend(s,dir){
  const u=s%len;
  let nearest=null,best=Infinity;
  for(const b of corners){
   if(b.dir!==dir)continue;
   const gap=Math.max(b.start-u,u-b.end,0);
   if(gap<best){nearest=b;best=gap}
  }
  return nearest
 }
 const signExit=70;
 function corner(s,velocity){
  const position=s%len,look=clamp(velocity*.73,130,294);
  return corners.find(b=>position+look>=b.start&&position+signExit<=b.end);
 }
 function callout(s,velocity,b=corner(s,velocity)){
  return b?(b.dir<0?'左':'右')+(b.peak>.0036?'急弯':'弯'):''
 }
 return {...route,corners,pts,len,ds,id,point,ice,iceLines,chargeBend,corner,signExit,callout};
}
const roads=routes.map(buildRoad);
if(typeof module!=='undefined')module.exports=roads;
