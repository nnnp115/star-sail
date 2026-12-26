"use strict";

// 酒馆牌桌使用自绘的牌背、点阵花色、宫廷牌以及三位戴铃铛帽的弄臣。
const tableArt=(()=>{
 const marks=['♠','♥','♣','♦']
 const suits=['黑桃','红桃','梅花','方块']
 const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A']
 const patterns=[
   ['0001000','0011100','0111110','1111111','1111111','0101010','0011100'],
   ['0110110','1111111','1111111','1111111','0111110','0011100','0001000'],
   ['0011100','0011100','0001000','1101011','1111111','1101011','0011100'],
   ['0001000','0011100','0111110','1111111','0111110','0011100','0001000']
 ]
 const cache=new Map()
 function stamp(id,w,h,draw){
   if(!cache.has(id)){
     const c=document.createElement('canvas');c.width=w;c.height=h
     draw(c.getContext('2d'))
     cache.set(id,c.toDataURL())
   }
   return '<img alt="" draggable="false" src="'+cache.get(id)+'">'
 }
 function fill(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function pip(g,s,x,y,size,col){
   patterns[s].forEach((row,i)=>[...row].forEach((n,j)=>{
     if(n==='1')fill(g,x+(j-3)*size,y+(i-3)*size,size,size,col)
   }))
 }
 function court(g,n,s,col){
   const r=(...p)=>fill(g,...p),ink='#31233a',dark='#8f412a',gold='#efa934'
   r(5,21,20,6,ink);r(7,19,16,8,col);r(8,19,4,8,gold);r(17,19,4,8,gold)
   r(7,8,16,12,ink);r(9,9,12,10,'#f6b56e');r(10,11,9,7,'#ffd491')
   r(11,12,2,3,ink);r(17,12,2,3,ink);r(14,16,3,1,dark)
   if(n===13){r(8,15,3,5,dark);r(19,15,3,5,dark);r(10,18,9,4,dark);r(13,22,3,2,ink)}
   if(n===12){r(6,9,3,12,dark);r(20,9,3,12,dark);r(5,16,3,3,gold);r(21,16,3,3,gold)}
   if(n===11){
     r(7,5,16,5,ink);r(9,4,9,5,col);r(5,8,17,2,gold)
     for(let i=0;i<5;i++)r(17+i,6-i,3,2,'#29857a')
   }else{
     r(7,6,16,4,dark);r(8,5,14,4,gold)
     for(const x of [7,13,19]){r(x,2,4,4,gold);r(x+1,1,2,2,dark)}
     r(14,6,2,2,'#b62e33')
   }
   pip(g,s,14,26,1,col);r(14,25,1,2,'#fff3bc')
 }
 function center(id){
   const n=id%13+2,s=Math.floor(id/13),col=s%2?'#be2d39':'#162943'
   return stamp('p'+id,30,34,g=>{
     if(n===14){pip(g,s,13,15,3,col);return}
     if(n>10){court(g,n,s,col);return}
     const spots=[]
     if(n<4)spots.push([14,3],[14,30])
     else for(const x of [6,22]){
       spots.push([x,3],[x,30])
       if(n>=6&&n<=8)spots.push([x,16])
       if(n>=9)spots.push([x,12],[x,21])
     }
     if([3,5,9].includes(n))spots.push([14,16])
     if([7,8,10].includes(n))spots.push([14,9])
     if([8,10].includes(n))spots.push([14,24])
     for(const [x,y] of spots)pip(g,s,x,y,1,col)
   })
 }
 function name(id){return suits[Math.floor(id/13)]+ranks[id%13]}
 function card(id){
   if(id===null)return '<span class="playing turned" aria-label="暗牌"><i>✦</i></span>'
   const s=Math.floor(id/13)
   const corner='<span class="rank'+(ranks[id%13]==='10'?' ten':'')+'">'+ranks[id%13]+'<i>'+marks[s]+'</i></span>'
   return '<span class="playing suit'+s+'" aria-label="'+name(id)+'">'+corner+center(id)+corner+'</span>'
 }
 function badge(kind){
   const palettes=[['#db4334','#8c2435','#ff9361'],['#4066b5','#27356a','#6bd6ee'],['#ae54bd','#5f306d','#f9a1d3']]
   return stamp('j'+kind,34,34,g=>{
     const [a,b,c]=palettes[kind],r=(...p)=>fill(g,...p),ink='#19192c',gold='#ffca59'
     r(5,29,24,5,ink);r(7,28,20,6,a);r(11,28,12,6,b)
     r(8,13,18,15,ink);r(10,15,14,11,'#ffbd72');r(11,16,12,8,'#ffdda9')
     r(9,17,16,5,b);r(10,17,14,2,a)
     for(const x of [12,19]){r(x,18,3,3,ink);r(x,18,1,2,'#ffffd0')}
     r(15,23,5,1,ink);r(19,22,2,1,ink)
     for(const d of [-1,1]){
       for(let i=0;i<12;i++){
         const x=16+d*i,h=Math.round(4*Math.sin(i*.37))
         r(x-2,8-h,5,10-Math.floor(i*.45),ink)
         r(x-1,9-h,3,8-Math.floor(i*.45),d<0?a:c)
       }
       for(let i=0;i<13;i++){
         const y=9-Math.round(4*Math.sin(i*.37))
         r(16+d*i,y,1,Math.max(1,14-y),d<0?a:c)
       }
       r(15+d*13,12,4,4,ink);r(16+d*13,12,3,3,gold);r(16+d*13,12,1,1,'white')
       r(16+d*9,26,4,3,gold)
     }
     r(8,13,18,3,ink);r(9,13,16,2,gold);r(15,9,4,5,b)
     r(16,10,2,3,gold);r(15,28,4,4,gold);r(16,29,2,2,ink)
   })
 }
 function portrait(){
   return stamp('rocky',54,54,g=>{
     for(let i=0;i<54;i++)fill(g,0,i,54,1,i<27?'#2d4555':'#563749')
     for(let i=0;i<24;i++)fill(g,(i*37)%54,(i*11)%54,1,1,'#d59050')
     actor(g,27,72,8,0,0,false,2.04)
   })
 }
 function dealerSprite(){
   // 两帧共用脚底锚点，保持角色原有的待机动作。
   return stamp('rocky-idle',128,70,g=>{
     g.scale(2,2)
     actor(g,16,32,8,0,0,false,1)
     actor(g,48,32,8,0,1,false,1)
   })
 }
 return {card,name,badge,portrait,dealerSprite}
})()
