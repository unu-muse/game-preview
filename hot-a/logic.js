/* Each chapter changes gardens after three boards. The model is independent of the host. */
(function(root){
'use strict'
const gardens=['晨荷','桃溪','青岚','流金','雨巷','丹枫','初雪','月夜']
const names=['粉莲','锦鲤','荷叶','蓝蝶','银杏','樱桃','紫花','灯笼','飞燕','海贝','翠竹','茶壶']
const digit=['零','一','二','三','四','五','六','七','八','九']
function numeral(x){return x<10?digit[x]:(x>=20?'二':'')+'十'+(x%10?digit[x%10]:'')}
function random(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
function shuffle(a,r){for(let i=a.length-1;i;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function shape(stage){
 let cards=[]
 function add(x,y,z){cards.push({x,y,z,id:cards.length,type:-1,above:[],gone:false})}
 function grid(n,z,test){
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=i-(n-1)/2,y=j-(n-1)/2
   if(test(Math.abs(x),Math.abs(y),x,y))add(x,y,z)
  }
 }
 if(stage===0){
  add(0,0,0)
  grid(4,1,(x,y)=>x+y>1)
  grid(5,2,(x,y)=>x+y<4)
  add(-1.5,-.5,3);add(1.5,.5,3)
 }else{
  const n=stage<4?5:6
  const height=2+Math.floor((stage+1)/4)
  for(let z=0;z<=height;z++){
   let size=n-((height-z)%2)
   let t=(stage+z)%6
   grid(size,z,(x,y,sx,sy)=>{
    let edge=(size-1)/2
    if(z===height){
     switch(stage%6){
      case 0:return x+y<=edge+.55||x===y
      case 1:return y===edge||x===edge||x+y<1.5
      case 2:return Math.abs(x-y)<1.25
      case 3:return x*y>0.7&&x+y<size-1||x+y<=1
      case 4:return x+y<size-1&&x+y>1.4
      case 5:return x===edge||y<1.1
     }
    }
    if(z===height-1)return x+y<size-1||stage>5
    switch(t){
     case 0:return x===edge||y<1.25
     case 1:return x+y<=edge+1.5
     case 2:return x*y>.2||x+y<1
     case 3:return Math.abs(sx+sy)<size-1
     case 4:return x+y>1
     default:return x<edge||y===edge
    }
   })
  }
  const trim=cards.length%3
  if(trim)cards.splice(0,trim)
 }
 cards.forEach((c,i)=>{
  c.id=i
  for(let j=i+1;j<cards.length;j++){
   let a=cards[j]
   if(a.z>c.z&&Math.abs(c.x-a.x)<1&&Math.abs(c.y-a.y)<1)c.above.push(j)
  }
 })
 return cards
}
function open(c,cards){return !c.gone&&c.above.every(id=>cards[id].gone)}
function build(stage){
 const cards=shape(stage),r=random(28012+stage*5297)
 const path=[],pool=cards.slice()
 while(pool.length){
  const ready=pool.filter(c=>open(c,cards))
  const max=Math.max(...ready.map(c=>c.z))
  const set=stage===0||r()<.32?ready.filter(c=>c.z===max):ready
  const card=set[Math.floor(r()*set.length)]
  card.gone=true;path.push(card.id);pool.splice(pool.indexOf(card),1)
 }
 cards.forEach(c=>c.gone=false)
 const types=Math.min(12,5+Math.ceil(stage/2.7))
 const start=stage?Math.floor(stage/3)*3:0
 let bag=[],i=0
 if(stage===0){
  // Compose a readable opening tableau. Every symbol on the exposed layer has a triple.
  const front=cards.filter(c=>open(c,cards))
  const art=[2,0,1, 3,4,0, 1,3,4, 0,2,1, 4,3,2]
  front.forEach((c,j)=>c.type=art[j])
  const order=front.slice().sort((a,b)=>a.type-b.type).map(c=>c.id)
  path.splice(0,path.length,...order,...path.filter(id=>!order.includes(id)))
  i=front.length
 }
 while(i<cards.length){
  if(!bag.length)bag=shuffle(Array.from({length:types},(_,t)=>(t+start)%12),r)
  let group=Math.min(bag.length,(cards.length-i)/3,stage<2?2:stage<7?3:4)
  let block=[]
  for(let j=0;j<group;j++){
   let v=bag.pop()
   // Three interleaved pairs at most before the first guaranteed match.
   if(j===3){block.push(v,v,v);continue}
   block.push(v,v,v)
  }
  if(group===4){
   const last=block.splice(-3)
   shuffle(block,r)
   block.splice(1,0,last.pop())
   // Keep at most six outstanding slots. If necessary finish one suit early.
   let hand=[]
   for(let j=0;j<block.length;j++){
    if(hand.length===6){
     const k=block.findIndex((t,index)=>index>=j&&hand.filter(u=>u===t).length===2)
     ;[block[j],block[k]]=[block[k],block[j]]
    }
    let t=block[j];hand.push(t)
    if(hand.filter(u=>t===u).length===3)hand=hand.filter(u=>u!==t)
   }
   block.push(...last)
  }else shuffle(block,r)
  block.forEach(t=>{cards[path[i++]].type=t})
 }
 return {cards,path}
}
class Board{
 constructor(stage){
  this.stage=stage
  const {cards}=build(stage)
  this.cards=cards;this.tray=[];this.history=[]
  this.points=0;this.steps=0;this.chain=0;this.last=-20;this.dew=0;this.matches=0;this.maxChain=0
  this.undos=3;this.hints=3;this.assists=0
 }
 free(){return this.cards.filter(c=>open(c,this.cards))}
 get lost(){return this.tray.length===7}
 get won(){return this.matches*3===this.cards.length}
 get stars(){return this.assists===0?3:this.assists<=3?2:1}
 get charge(){return this.dew>=3}
 snapshot(ids){
  const {tray,points,steps,chain,last,dew,matches,maxChain}=this
  this.history.push({ids,tray:tray.slice(),points,steps,chain,last,dew,matches,maxChain})
  if(this.history.length>3)this.history.shift()
 }
 undo(){
  if(!this.undos||!this.history.length)return false
  const {ids,...state}=this.history.pop();Object.assign(this,state)
  ids.forEach(i=>this.cards[i].gone=false)
  this.undos--;this.assists++
  return true
 }
 score(special=false){
  this.chain=this.steps-this.last===3&&!special?this.chain+1:1
  this.last=this.steps;this.maxChain=Math.max(this.chain,this.maxChain)
  this.points+=100+Math.min(4,this.chain-1)*25
  this.matches++;this.dew=special?0:Math.min(this.dew+1,3)
 }
 take(id){
  const c=this.cards[id]
  if(!c||!open(c,this.cards)||this.lost||this.won)return false
  this.snapshot([id])
  this.steps++;c.gone=true
  const type=c.type
  const idx=this.tray.map(i=>this.cards[i].type).lastIndexOf(type)
  const slot=idx<0?this.tray.length:idx+1
  this.tray.splice(slot,0,id)
  const before=this.tray.slice()
  const match=slot>=2&&this.cards[this.tray[slot-2]].type===type
  if(match){this.tray.splice(slot-2,3);this.score()}
  return {id,slot,match,before,type}
 }
 gather(){
  if(!this.charge||this.won||this.lost||!this.tray.length)return false
  const type=this.cards[this.tray[0]].type
  const taken=this.tray.filter(i=>this.cards[i].type===type)
  const extra=this.cards.filter(c=>!c.gone&&c.type===type).sort((a,b)=>b.z-a.z).slice(0,3-taken.length)
  this.snapshot(extra.map(c=>c.id));extra.forEach(c=>c.gone=true)
  this.tray=this.tray.filter(i=>!taken.includes(i));this.steps+=extra.length
  this.score(true)
  return {type,taken,extra}
 }
 hint(){
  const nums=Array(12).fill(0)
  this.tray.forEach(i=>nums[this.cards[i].type]++)
  const free=this.free()
  const options=free.map(c=>{
   let n=nums[c.type],ready=free.filter(f=>f.type===c.type)
   let exposes=this.cards.filter(k=>!k.gone&&k.above.includes(c.id)&&k.above.every(t=>t===c.id||this.cards[t].gone))
   let need=exposes.reduce((s,k)=>s+1+nums[k.type]*4,0)
   return {id:c.id,w:(n+ready.length>=3?1000:0)+n*90+need+c.z}
  })
  options.sort((a,b)=>b.w-a.w)
  if(this.tray.length===6&&nums[this.cards[options[0].id].type]!==2)return -1
  return options[0].id
 }
}
root.Lotus={gardens,names,numeral,build,Board,open}
})(typeof window==='undefined'?module.exports:window)
