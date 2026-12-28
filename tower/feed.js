// Feed uses one real entry button. The island behind it stays on the current session.
function drawFeed(){
 const titleY=topY+(vertical?44:20)*u;
 anchor(titleY);
 const gap=vertical?200:225;
 for(let side of [-1,1]){
  c.save();c.scale(side,1);
  poly([[104,-30],[gap+51,-18],[gap+34,6],[gap+48,38],[108,28]],'#932b2a',dark,5);
  poly([[110,-24],[gap+42,-14],[gap+25,5],[gap+39,30],[108,20]],'#e54a2d');
  line([[152,-15],[gap+33,-10]],'#ffd073',3);
  line([[146,15],[gap+32,24]],'#ffb343',3);
  c.restore();
  icon(28,side*gap,0,55)
 }
 label('守潮灯塔',0,7,78,dark,19);
 label('守潮灯塔',0,1,78,gold,12);
 label('守潮灯塔',0,-4,78,cream,5);
 if(vertical){
  rect(0,72,370,43,19,dark,'#f6c26f',2);
  label('群 岛 防 线     ·     坚 守 12 波',0,73,21,gold);
  for(let s of [-1,1])sparkle(158*s,72,8)
 }
 c.restore();
 anchor(dockY+(vertical?83:-8)*u);
 action('enter',0,0,354,96,game.clock>0?'继续守岛':'出发守岛',34,24);
 c.restore()
}
