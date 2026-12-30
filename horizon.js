"use strict";
// 船队剪影、瞭望插画与登船战共用港湾光色。缓存静态风景，船长和刀光单独绘制。
const horizon=(()=>{
 const cache=new Map()
 const ink='#211b32',gold='#ffd469',white='#fff6cd'
 function surface(w,h){
   const c=document.createElement('canvas')
   c.width=w;c.height=h;return c
 }
 function brushes(g){
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
   const disk=(x,y,a,b,c)=>{
     for(let j=-b;j<=b;j++){
       const n=Math.round(a*Math.sqrt(1-j*j/(b+.3)**2))
       rect(x-n,y+j,n*2+1,1,c)
     }
   }
   const line=(x,y,X,Y,c,w=1)=>{
     const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
     for(let j=0;j<=n;j++)rect(x+j*(X-x)/n,y+j*(Y-y)/n,w,w,c)
   }
   return {r:rect,d:disk,l:line}
 }
 function bay(g,i){
   const {r,d,l}=brushes(g)
   const [top,sky,glow,sun,sea,foam]=[
     ['#1c6889','#4bbac4','#ffe798','#fff8d7','#105677','#6fead9'],
     ['#281f49','#8c4768','#ff9450','#ffe075','#342648','#e98667'],
     ['#22244e','#3c62a6','#eaa9cd','#fff1c1','#0c305c','#86b4ea']
   ][i]
   let grad=g.createLinearGradient(0,0,0,94)
   grad.addColorStop(0,top);grad.addColorStop(.62,sky);grad.addColorStop(1,glow)
   r(0,0,240,96,grad)
   const x=[177,65,179][i],y=[48,57,38][i]
   d(x,y,28,28,sun+'21');d(x,y,21,21,sun+'36');d(x,y,18,18,sun)
   for(let j=0;j<17;j++){
     const a=j*137%256-23,b=10+j*43%69
     for(let k=0;k<8;k++){
       const h=1+Math.round(Math.sin(k*.46)*((j+k*3)%9+3))
       r(a+k*5,b-h,7,h+2,i===1?'#513054b0':i===2?'#8674b9a6':'#ffebcb99')
     }
     r(a-5,b,49,2,glow+'ee');r(a+10,b+4,32,1,sun+'9a')
   }
   for(let u=0;u<240;u++){
     const h=Math.max(0,Math.cos(u*.09+3)*5+Math.sin(u*.22)*2+(1-Math.min(u,240-u)/86)*(28-i*5))
     r(u,95-h,1,h+1,top)
     r(u,96-h*.7,1,h*.7+2,ink)
   }
   for(let j=0;j<6;j++){
     const a=20+j*32%136,b=18+j*17%38
     l(a-4,b-1,a,b+1,ink);l(a,b+1,a+4,b-2,ink)
   }
   if(i===1){
     for(let a=0;a<2;a++){
       let q=201+a*6,p=7
       for(const [dx,dy] of [[-16,20],[8,-2],[-21,25],[6,-1],[-17,23]]){
         l(q,p,q+dx,p+dy,a?'#ffbbaf':'#fffce4');q+=dx;p+=dy
       }
     }
   }else{
     const u=i===0?36:208
     for(let j=0;j<25;j++){
       const w=4+Math.floor(j/8)
       r(u-w,55+j,w*2,1,ink);r(u-w+1,55+j,w,1,j%9<4?'#ad493f':white)
     }
     r(u-7,54,14,3,ink);r(u-4,47,8,7,ink);r(u-3,49,5,5,gold)
     for(let j=0;j<6;j++)r(u-j,43+j,j*2+1,1,ink)
     r(u,39,1,6,ink)
   }
   r(0,95,240,35,sea)
   for(let j=0;j<320;j++){
     const v=j*37%35
     r(j*61%240,95+v,4+j%15,1,foam+(j%3?'80':'36'))
     if(j<32)r(x-20+j*41%26,96+j,10+j%16,1,sun+'ad')
   }
 }
 function picture(i,navy,type){
   const key=[i,navy,type].join()
   if(!cache.has(key)){
     const c=surface(240,130),g=c.getContext('2d'),{r}=brushes(g)
     bay(g,i)
     for(const [x,y,k] of [[i===1?40:195,98,.36],[i===1?202:53,102,.49],[119,111,1]]){
       g.save();g.translate(x,y);g.scale(k,k)
       navalArt.ship(g,0,0,!!i,i===1?type:0,.23,1,0,i===2?navy:-1)
       g.restore()
       for(let j=0;j<17;j++)r(x+(j*41%113-60)*k,y+j%4,(j%6+4)*k,1,j%3?'#e8ffff':'#66bdd0')
     }
     cache.set(key,c.toDataURL())
   }
   return '<img alt="" width="240" height="130" src="'+cache.get(key)+'">'
 }
 // 海图每帧只合成小图。旗帜动画用八帧循环，随世界移动不重复描画帆索。
 function sprite(i,navy,type,t){
   const frame=Math.floor(t*5)%8,key='ship-'+i+'-'+(i===2?navy:type)+'-'+frame
   if(!cache.has(key)){
     const c=surface(132,108)
     navalArt.ship(c.getContext('2d'),66,104,!!i,i===1?type:0,frame*Math.PI/16,1,0,i===2?navy:-1)
     cache.set(key,c)
   }
   return cache.get(key)
 }
 function planks(){
   const board=surface(384,144),g=board.getContext('2d'),{r,l,d}=brushes(g)
   g.save();g.scale(1.6,1);bay(g,1);g.restore()
   // 夕阳、远帆、甲板与绳梯
   g.save();g.translate(283,95);g.scale(.48,.48)
   navalArt.ship(g,0,0,true,1,.5,1,0);g.restore()
   for(let j=0;j<39;j++){
     const v=105+j
     r(0,v,384,1,['#8e4439','#954639','#aa5039','#a65340','#984134','#5e2f33','#d67945'][j%7])
     for(let i=0;i<5;i++)r((j*61+i*89)%384,v,7+(j+i)%14,1,j%3?'#ffc86f45':'#451d3966')
   }
   for(let i=-8;i<=8;i++)l(192+i*21,105,192+i*35,144,'#472033',2)
   for(let i=0;i<384;i+=24){
     r(i,87,6,20,ink);r(i+1,87,2,17,'#a35438')
   }
   r(0,85,384,7,ink);r(0,85,384,2,gold);r(0,87,384,2,'#b65d3b')
   r(0,100,384,5,'#401f30');r(0,100,384,1,'#ffb562')
   for(const side of [0,1]){
     g.save()
     if(side){g.translate(384,0);g.scale(-1,1)}
     for(let j=0;j<4;j++)l(1+8*j,87,69+j*3,0,ink,2)
     for(let j=0;j<12;j++)l(65-j*6,j*8,78-j*5,j*8,ink,2)
     l(24,91,158,0,'#472334',2);l(189,0,112,17,'#733f40')
     r(51,0,19,113,ink);r(54,0,14,110,'#67343c');r(63,0,5,112,'#cc703e')
     for(let y of [22,28,71,74,85,98]){r(50,y,21,4,ink);r(51,y,19,2,'#d09c61')}
     for(let j=0;j<91;j++){
       const h=12+Math.floor(15*Math.sin(j*.031)-j*.13)
       r(68+j,0,1,h,side?'#671f34':'#ecd196');r(68+j,h,1,3,'#69313c');r(68+j,h,1,1,gold)
     }
     for(let x of [0,27]){
       const y=x?105:94
       d(x+9,y,13,18,ink);d(x+9,y,11,16,'#923e30');r(x+12,y-14,4,29,'#df8c44')
       for(let a of [-9,-5,5,9]){r(x-3,y+a,25,3,ink);r(x+7,y+a,11,1,'#aaa5a1')}
     }
     l(59,31,83,31,ink,3);r(80,31,2,13,ink)
     r(74,41,14,17,ink);r(76,43,10,12,'#fe9a3a');r(78,43,5,11,white);r(79,42,2,15,'#97422a')
     d(81,49,17,17,'#ffb4442e')
     g.restore()
   }
   return board
 }
 let deck
 function fighter(g,x,y,enemy,stance,t,lunging,hit,coat){
   g.save();g.translate(Math.round(x),Math.round(y));g.scale(enemy?-1:1,1)
   const {r,d,l}=brushes(g),dark=enemy?'#581f3d':'#142c62',mid=enemy?coat:'#2356ad',hi=enemy?'#ff8755':'#4f9ada'
   const skin='#fba469',shade='#bb5b42',trim='#ffc351'
   d(0,0,33,4,'#35162aa4')
   // 跨步重心与前后腿
   const stride=Math.round(8*lunging)
   for(let j of [-1,1]){
     const foot=j*(15+stride),knee=j*(11+stride)+5
     l(j*5-4,-26,knee-4,-14,ink,10);l(knee-4,-14,foot-4,-7,ink,9)
     l(j*5-3,-25,knee-3,-14,j<0?'#63384d':'#f5d694',6)
     r(foot-4,-14,10,5,'#5d2e33');r(foot-5,-15,11,2,'#d68235')
     r(foot-5,-5,15,6,ink);r(foot-3,-5,11,2,'#844335');r(foot+5,-4,4,1,trim)
   }
   g.translate(Math.round(lunging*5),Math.round(Math.sin(t*3)*1.2+lunging*4))
   l(-5,-42,-25,-28,ink,9);l(-5,-41,-24,-27,mid,6)
   r(-26,-26,8,7,ink);r(-25,-26,6,4,skin)
   for(let j=0;j<24;j++){
     const x=-13-j*.53
     r(x,-41+j,16,2,ink);r(x+2,-42+j,13,1,j>20?trim:dark)
   }
   r(-13,-45,26,24,ink);r(-11,-44,21,19,mid);r(-10,-42,5,15,dark)
   r(-2,-43,7,18,white);r(3,-43,3,16,'#b83231')
   r(-12,-29,24,6,ink);r(-2,-29,8,6,trim);r(0,-28,4,3,ink)
   for(let j=0;j<3;j++)r(-7,-39+4*j,2,2,trim)
   r(-14,-46,14,6,ink);r(-13,-45,12,3,trim);r(-13,-44,10,1,white)
   // 面部、长发、三角帽及羽饰
   r(-10,-62,23,20,ink);r(-12,-60,9,19,ink);r(-8,-59,20,13,shade)
   r(-2,-57,14,11,skin);r(12,-53,3,4,skin);r(-6,-54,4,6,skin)
   r(6,-55,6,2,ink);r(8,-53,3,3,ink);r(10,-53,1,1,'white')
   r(6,-48,6,1,ink)
   if(enemy){r(-4,-49,7,6,'#542838');r(2,-46,11,3,'#542838');r(-5,-57,16,2,'#b02130')}
   else {r(-10,-58,7,12,'#723328');r(-9,-56,3,7,'#bc5d32')}
   for(let j=0;j<11;j++){
     const a=Math.abs(5-j)
     r(-11-a,-69+j,24+a*2,2,ink);r(-9-a,-68+j,20+a*2,1,j>7?trim:dark)
   }
   r(-18,-61,36,4,ink);r(-17,-61,34,2,trim);r(-9,-60,20,1,white)
   d(3,-64,4,4,trim);d(3,-64,2,2,mid)
   for(let i=0;i<17;i++)r(-11-i,-66-i*.7+Math.sin(i*.35)*2,3,4,enemy?'#ea3b32':white)
   const thrust=stance===0?lunging:0,guard=stance===1,feint=stance===2
   const wrist=23+thrust*11-(guard?5:0),h=guard?-32:feint?-25:-35
   l(6,-42,wrist-4,h-2,ink,9);l(7,-41,wrist-2,h,mid,5)
   l(9,-42,wrist-3,h-1,hi,2)
   r(wrist-4,h-2,6,9,trim);r(wrist,h,7,6,skin)
   const tip=wrist+(guard?8:feint?36:30+thrust*6),v=guard?-72:feint?-14-32*lunging:-62+thrust*27
   l(wrist+4,h,tip,v,ink,5);l(wrist+5,h,tip+1,v,'#81c8e7',3)
   l(wrist+5,h,tip+2,v,white,2);l(wrist+7,h-5,wrist+11,h+6,ink,5)
   l(wrist+7,h-5,wrist+11,h+6,trim,3)
   if(hit>.2){d(0,-38,20,20,'#fff19166');l(-13,-52,15,-20,white,3)}
   g.restore()
 }
 function duel(c,b,m,t,fx){
   if(!deck)deck=planks()
   const g=c.getContext('2d'),{r,l}=brushes(g)
   g.drawImage(deck,0,0)
   const f=fx?Math.min(1,(performance.now()-fx.at)/540):0,step=Math.sin(f*Math.PI)
   const flash=step>.79,ours=fx?.ours??0,theirs=fx?.theirs??m.intent
   const coat=b.rival>=0?realms.nation(b.rival).color:'#b62a3b'
   fighter(g,121+step*34,119,false,ours,t,step,fx?.hurt&&flash?1:0)
   fighter(g,263-step*34,119,true,theirs,t+.7,step,fx?.hit&&flash?1:0,coat)
   if(flash)for(let i=0;i<18;i++){
     const a=i*.37,x=Math.cos(a),y=Math.sin(a),r0=i%3*8+4
     l(192+x*r0,81+y*r0,192+x*(r0+12),81+y*(r0+12),i%2?gold:white,2)
   }
 }
 return {picture,sprite,duel}
})()
