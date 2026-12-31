// The recommendation card has only independent taps. A quick switch here
// carries through to the duel menu. A returning player keeps the active bout.
(function(root){
'use strict';
function draw({title,button,mx,top,ih,U,tall,current,locked}){
 title();
 const y=top+ih*(tall?.831:.865);
 if(!locked&&tall){
   button('switchHero',mx,y-72*U,212,62,current?'苍鬼 · 重斩  ›  换人':'绯狐 · 三连  ›  换人',false,15);
 }
 button('enter',mx,y,212,67,locked?'返回对决':'进入对决',true,22)
}
function tap(id,dy,switchHero){
 if(id==='enter')dy.enterDetail();
 else if(id==='switchHero')switchHero()
}
root.DuskFeed={draw,tap}
})(typeof window==='undefined'?module.exports:window);
