// The vertical feed has one entry. Returning keeps the exact session in memory.
function drawFeed(){
 const y=topY+60*u;
 c.save();c.translate(cx,y);c.scale(u,u);
 icon(28,-191,0,70);icon(28,191,0,70);
 label('守潮灯塔',0,7,76,dark,17);
 label('守潮灯塔',0,1,76,gold,13);
 label('守潮灯塔',0,-4,76,cream,6);
 c.restore();
 anchorY=dockY+29*u;
 c.save();c.translate(cx,dockY+29*u);c.scale(u,u);
 action('enter',0,0,338,94,game.clock>0?'继续守岛':'出发守岛',32,24);
 c.restore()
}
