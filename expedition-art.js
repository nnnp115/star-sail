"use strict";
// 全部在低分辨率画布上按整数像素绘制。图鉴插画、静态地貌分别缓存。
const expeditionArt=(()=>{
 const images=new Map()
 const ink='#14283d',light='#fff5c5',amber='#ffd363'
 function canvas(w,h){
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   return c
 }
 function pen(c){
   const g=c.getContext('2d')
   function r(x,y,w,h,color){
     g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
   }
   function oval(x,y,a,b,col){
     for(let j=-b;j<=b;j++){
       const u=Math.round(Math.sqrt(1-(j/(b+.3))**2)*a)
       r(x-u,y+j,2*u+1,1,col)
     }
   }
   function line(x,y,dx,dy,col,w=1){
     const n=Math.max(1,Math.abs(dx),Math.abs(dy))
     for(let i=0;i<=n;i++)r(x+dx*i/n,y+dy*i/n,w,w,col)
   }
   function spark(x,y,color){r(x-2,y,5,1,color);r(x,y-2,1,5,color);r(x,y,1,1,'white')}
   return {g,r,oval,line,spark}
 }
 function picture(s){
   if(!images.has(s.id))images.set(s.id,illustrate(s).toDataURL())
   return '<img width="112" height="48" alt="" draggable="false" src="'+images.get(s.id)+'">'
 }
 function illustrate({id,biome}){
   const c=canvas(112,48),{r,oval,line,spark}=pen(c)
   const palettes=[
     ['#2e718c','#58c5ca','#ffdc88','#316782','#1a8794','#65e7ca'],
     ['#35305e','#bd5772','#ffba69','#803c59','#604677','#ff9279'],
     ['#111535','#29427c','#72cecb','#254776','#18385b','#508dba'],
     ['#2961a3','#7cbce3','#ffeccc','#5278a2','#205791','#76dbed'],
     ['#7d3d5b','#ec7a51','#ffdb84','#a45244','#983f4b','#ffbe70']
   ]
   const pal=palettes[[1,0,2,4,3,3,0,2,4,1,4,1,3,0,1,4][id]]
   const night=pal===palettes[2]
   r(0,0,112,32,pal[0]);r(0,9,112,23,pal[1]);r(0,21,112,12,pal[2])
   for(let i=0;i<29;i++){
     const x=(i*733+id*21)%116,y=i%2?7:19
     r(x,y+(i%5),i%11+2,1,i%2?pal[1]:pal[2])
     if(night)r(x,i*7%21,1,1,light)
   }
   const sun=id%2?25:83
   oval(sun,16,9,9,light)
   if(night)oval(sun-3,13,8,8,pal[1])
   for(let i=0;i<8;i++){
     const x=(i*35+id*53)%122-15,y=5+(i*21+id*3)%13
     if(!night){r(x,y,12+i,2,'#ffebc2');r(x+4,y-2,i+2,2,'#ffebc2');r(x-3,y+3,8,1,pal[2])}
   }
   for(let x=0;x<112;x++){
     const y=24+Math.sin(x*.15+id)*4+Math.cos(x*.38)*2
     r(x,y,1,33-y,pal[3]);r(x,28+Math.sin(x*.23)*3,1,8,ink)
   }
   r(0,32,112,16,pal[4])
   for(let i=0;i<85;i++)r(i*43%113,32+i*11%16,1+i%7,1,i%4?pal[5]:pal[3])
   for(let y=32;y<48;y+=2)r(sun-6+y%5,y,y%8+6,1,pal[2])
   const rock=(x,y,w,h)=>{
     oval(x,y,w,h,ink);oval(x-2,y-2,w-3,h-1,'#635061')
     r(x-w,y-2,w,1,'#e49862')
   }
   const tower=(x,y,n,w)=>{
     for(let i=0;i<n;i++){
       const a=w-i
       r(x-a,y-i*6-5,a*2,7,'#982f2f');r(x-a,y-i*6-5,a,6,'#ee9b4e')
       for(let j=1;j<2*a;j+=3)r(x-a+j,y-i*6-4,1,3,ink)
       for(let j=0;j<4;j++)r(x-a-2+j*2,y-i*6-5-j,2*a+5-j*4,1,ink)
       r(x-a-3,y-i*6-6,2*a+7,1,ink)
     }
     r(x,y-n*6-5,1,5,ink);r(x,y-n*6-6,1,1,amber)
   }
   if([0,3,4,9,10,15].includes(id))rock(55,38,33,6)
   switch(id){
    case 0:
     for(let i=0;i<3;i++){r(29+i*3,34-i*2,52-i*6,2,ink);r(29+i*3,34-i*2,51-i*6,1,'#fcad61')}
     for(let x of [38,72]){
       r(x-3,13,7,17,ink);r(x-2,14,2,15,'#ea985c');r(x-5,11,11,4,ink);r(x-5,11,11,1,amber)
     }
     oval(55,19,13,13,ink);oval(55,19,11,11,amber);oval(55,19,10,10,'#77365d')
     for(let i of [-1,1])line(55-6*i,13,i*12,12,'#ea975f')
     for(let j=-8;j<=8;j++){let a=Math.round(9/(2+Math.abs(j)*2));r(55-a,19+j,2*a+1,1,light)}
     r(46,19,19,1,light);spark(55,19,'white')
     break
    case 1:
     for(let x of [32,60]){
       line(x,30,-11,9,ink,5);line(x,29,-12,9,'#4fb787',3)
     }
     oval(52,27,23,9,ink);oval(51,25,20,8,'#b05d30');oval(50,23,16,6,'#f9b340')
     for(let x of [39,46,53,60]){oval(x,23,3,3,'#86462d');oval(x+3,29,3,2,'#733e2f')}
     oval(76,28,9,6,ink);oval(77,28,8,4,'#91cb66');r(79,26,2,2,ink);r(81,30,4,1,'#3c714b')
     break
    case 2:
     for(let x=0;x<112;x++){
       const y=10+6*Math.sin(x*.08)+3*Math.cos(x*.17)
       r(x,y-9-x%3,1,12,'#1ed3b05c');r(x,y-3,1,5,'#37dba8');r(x,y+1,1,2,'#a8ffc1')
     }
     for(let x of [11,32,69,86])spark(x,x%13+4,light)
     break
    case 3:
     for(let i=0;i<6;i++)r(25+i*3,29+i,59-i*6,1,i%2?ink:'#863729')
     r(53,5,2,25,ink);r(37,8,37,2,ink)
     for(let j=0;j<16;j++)for(let i=0;i<7;i++)r(37+i*5+Math.sin(j/5)*3,10+j,5,1,i%2?light:'#b42e35')
     line(80,29,6,-11,ink,3);r(85,16,7,4,ink);r(87,17,1,1,amber)
     for(let x=38;x<=72;x+=7){oval(x,30,3,3,ink);oval(x,30,2,2,amber);r(x,30,1,1,ink)}
     break
    case 4:
     for(let i=0;i<3;i++){
       let w=10-3*i,y=25-i*9
       r(55-w,y,2*w,10,'#ac684e');r(55-w,y,w+1,10,light);r(54-w,y-2,2*w+2,2,ink)
       r(52,y+2,2,4,ink)
     }
     oval(55,4,2,3,'#ff702c');r(54,3,2,3,amber)
     break
    case 5:
     rock(58,41,32,5)
     for(const [x,y] of [[41,18],[56,12],[72,20]]){
       oval(x,y+10,7,11,ink);oval(x+2,y+11,4,9,'#fffbea');oval(x,y,6,6,ink)
       r(x+4,y,6,2,'#fe9a42');r(x+2,y-2,2,1,light);r(x-1,y+8,7,2,ink);r(x-1,y+20,7,2,'#f98630')
     }
     break
    case 6:
     line(22,45,73,-16,ink,4);line(36,45,20,-30,ink,3)
     oval(64,27,11,9,light);line(68,29,20,11,light,3)
     oval(55,16,11,10,'#fbe8b5');oval(55,18,8,7,ink);oval(55,10,7,5,ink)
     for(let x of [51,59]){oval(x,17,2,2,amber);r(x,16,1,2,ink)}
     r(54,22,3,1,'#e3ab77');break
    case 7:
     for(let i=0;i<115;i++)r(i*19%112,36+Math.sin(i*19*.08)*3+i%7,3,1,i%3?'#20dcff':'#a5ffee')
     for(let x of [14,33,61,78,94])spark(x,32+x%13,light)
     break
    case 8:
     for(let j=0;j<29;j++){
       r(47-j,9+j,14+j*2,1,ink);r(47-j,9+j,5+j*.47,1,'#933442');r(47-j*.65,9+j,4,1,'#ed4b28')
       if(j<15)r(59+j*.77,9+j,2,1,'#ff9b30')
     }
     for(let i=0;i<25;i++)r(46+i*13%19,i*3%10,2,2,i%2?'#ffcb4c':'#ff631f')
     break
    case 9:tower(42,33,4,8);tower(70,34,3,7);break
    case 10:
     for(let [x,y] of [[35,15],[52,6],[71,12]]){
       r(x,y,13,35-y,ink);r(x+7,y,6,31-y,'#aa6352');r(x+6,y+8,8,2,ink)
       r(x+10,y+9,3,7,'#ffa865');r(x+10,y+14,5,2,'#ffa865');r(x+8,y+18,6,1,ink);r(x-3,32,18,4,ink)
     }
     break
    case 11:
     for(let i=0;i<17;i++){r(54-i*.13,22+i,7+i*.12,1,ink);r(59+i*.15,22+i,2,1,'#6995a1')}
     for(let i of [-1,1])for(let j=0;j<25;j++){
       const h=Math.round(Math.sin(j/25*Math.PI)*10)
       r(57+j*i,22-j*.43,1,h+2,ink);r(57+j*i,23-j*.43,1,h/3,'#bde8ed')
     }
     for(let x=39;x<75;x+=6)r(x,34+x%4,6,2,'#fff4de')
     break
    case 12:
     for(let j=0;j<27;j++){
       let x=41-j+Math.sin(j*.5)*2
       r(x,10+j,27+j*2,1,'#9edbed');r(x,10+j,7+j,1,'#f6fcff');r(68+j*.6,10+j,6+j*.5,1,'#5081c7')
     }
     oval(55,31,12,13,'#3476a3');oval(55,33,9,11,pal[4]);r(15,37,84,4,pal[4]);break
    case 13:
     oval(56,35,45,11,'#9cfcda');oval(56,35,40,10,'#12b9b3');oval(56,35,27,8,'#2155a4');oval(56,35,23,6,'#142958')
     break
    case 14:
     line(21,46,72,-7,ink,4);oval(44,30,11,15,ink);oval(50,18,13,12,ink)
     oval(54,21,7,8,light);oval(51,15,3,3,'#579cc5');r(50,14,3,3,ink)
     oval(72,16,16,7,'#ff802e');r(58,14,27,5,amber);oval(85,18,4,5,ink);break
    case 15:
     for(let i=0;i<6;i++){
       const w=35-5*i
       r(55-w,31-i*4,w*2,5,'#834038');r(55-w,31-i*4,w*1.1,4,'#efa754');r(55-w,31-i*4,w*2,1,amber)
     }
     for(let i=0;i<12;i++)r(53-i,13+i*2,5+i,1,ink)
   }
   for(let i=0;i<11;i++){
     const x=(i*23+id)%24+(i%2?89:0),y=34+i%7
     if(biome==='pine'||biome==='frost'){
       r(x,y-11,2,16,ink)
       for(let j=0;j<12;j++)r(x-j*.4,y+j-13,1+j*.8,1,ink)
     }else if(biome==='jungle')oval(x,y,9,8,ink)
     rock(x,47,8,4+i%6)
   }
   return c
 }

 // 海岸按像素叠画海水、碎浪、沙滩、草坡。路和植被共用碰撞网格。
 function terrain({s,cells}){
   const bg=canvas(360,216),{r,line,oval}=pen(bg)
   const snow=s.biome==='frost',sand=s.biome==='dune',palm=['isle','jungle'].includes(s.biome)
   let seed=179+s.id*93
   const random=n=>{seed=seed*16807%2147483647;return seed%n}
   const grass=snow?'#caebec':sand?'#df9953':s.biome==='jungle'?'#52a953':'#93c754'
   const edge=snow?'#67a2ca':sand?'#aa5140':'#459349'
   const grain=snow?'#99cbdc':sand?'#efb960':'#72b545'
   const foliage=snow?['#233d69','#316e9c','#80bcd5','#eefaff']:
     sand?['#483039','#8b4440','#cb7541','#ffc766']:['#113f3d','#146043','#29974c','#8ed745']
   const stone=snow?['#283852','#49688d','#699dc0','#bcdced']:['#492f35','#864643','#be7d58','#f2bb74']
   const road=snow?'#fffcde':'#f8d480'
   const foot=i=>[i%15*24+12,Math.floor(i/15)*24+12]
   r(0,0,360,216,'#135d8d')
   for(let i=0;i<1500;i++){
     const x=random(360),y=random(216)
     r(x,y,random(16)+2,1+random(2),['#1a76a0','#167e9e','#256d99'][random(3)])
   }
   for(const [layer,col,rad,dy] of [
     [0,'#259fb3',30,6],[1,'#3fd8c6',25,5],[2,'#fffcd4',19,5],
     [3,'#dfa753',19,3],[4,road,18,2],[5,edge,16,0],[6,grass,16,-3]
   ])cells.forEach((kind,i)=>{
     if(kind==='sea'||layer>4&&i>=105)return
     const [x,y]=foot(i)
     oval(x,y+dy,rad+random(4),rad+random(3),col)
   })
   for(let i=0;i<900;i++){
     const x=random(360),y=random(170)
     if(cells[Math.floor(y/24)*15+Math.floor(x/24)]==='sea')continue
     r(x,y,random(5)+2,2,grain)
     if(i%2){r(x,y-1,2,2,edge);r(x+3,y-2,1,3,edge)}
     if(i%8===0){r(x+1,y-3,3,2,light);r(x+2,y-4,1,3,amber)}
   }
   function path(i,rad,col,dy){
     const [x,y]=foot(i)
     oval(x,y+dy,rad+1,rad,col)
     if(cells[i+1]==='road'||cells[i+1]==='post')r(x,y-rad+dy,24,2*rad+1,col)
     if(cells[i+15]==='road'||cells[i+15]==='post')r(x-rad,y+dy,2*rad+1,24,col)
     for(let j=0;j<18;j++)r(x-rad+random(rad*2),y-rad+random(rad*2)+dy,3,3,col)
   }
   for(const [a,col,d] of [[10,edge,1],[9,'#cf914f',1],[9,road,0]]){
     cells.forEach((kind,i)=>{if(['road','post'].includes(kind))path(i,a,col,d)})
   }
   function rock(x,y,w,h){
     oval(x,y,w,h,stone[0]);oval(x,y-1,w-1,h-1,stone[1]);oval(x-2,y-3,w-3,h-2,stone[2])
     r(x-w+4,y-h,w-2,2,stone[3]);r(x+1,y-2,w-3,1,stone[1])
     if(snow)oval(x-1,y-h,w-2,3,'#e3ffff')
   }
   function tree(x,y,tall){
     const h=13+random(7)
     oval(x,y+5,13,5,'#113b386e')
     if(sand&&random(3)){rock(x,y-4,12,h-3);rock(x+6,y+2,7,6);return}
     if(tall&&palm){
       for(let j=0;j<h;j++){r(x+j*.18-3,y+6-j,7,2,stone[0]);r(x+j*.18-2,y+6-j,4,1,j%4?stone[2]:stone[1])}
       for(let k of [-1,1])for(let j=0;j<3;j++){
         const a=11+j*3
         for(let i=0;i<a;i++){
           const px=x+2+k*i,py=y-h+4+3*j-i*.8+i*i*(j+2)/60
           r(px,py,1,5,foliage[0]);r(px,py,1,3+i%2,foliage[1+j%2]);r(px,py-1,1,1,foliage[3])
         }
       }
       oval(x+2,y-h+9,3,3,stone[0]);oval(x-1,y-h+8,2,2,stone[2])
     }else if(tall&&!palm){
       r(x-2,y-1,5,8,stone[0])
       for(let j=0;j<3;j++)for(let a=0;a<10;a++){
         const w=Math.round(a*(1.2-.18*j))
         r(x-w,y-5-j*7+a,2*w+1,2,foliage[0]);r(x-w,y-6-j*7+a,2*w,1,foliage[1])
         r(x-w,y-6-j*7+a,w+1,1,a<6?foliage[3]:foliage[2])
       }
     }else{
       for(let j=0;j<6;j++){
         const u=x+(j%3-1)*7,v=y+(j<3?1:-5)-random(6)
         oval(u,v,8,8,foliage[0]);oval(u,v-2,7,5,foliage[1]);oval(u-1,v-4,6,4,foliage[2])
         r(u-4,v-7,6,2,foliage[3]);r(u,v-5,3,2,foliage[3])
       }
       if(random(2))for(let i=0;i<4;i++){
         const u=x-10+random(20),v=y-random(9)
         r(u,v,3,3,'#df3f34');r(u+1,v,1,1,light)
       }
     }
   }
   cells.forEach((kind,i)=>{
     const [x,y]=foot(i)
     if(kind==='rock'){rock(x,y,11,9);rock(x+8,y+3,6,5)}
     if(kind==='tree')tree(x,y+3,!random(2)||snow)
     if(kind==='road')for(let j=0;j<9;j++)r(x-8+random(14),y-9+random(18),random(3)+1,1,j%3?'#dda258':light)
   })
   // 木栈桥
   for(let j=0;j<6;j++){
     r(167,188+j*5,26,5,stone[0]);r(168,188+j*5,24,4,'#bc6f3b');r(168,188+j*5,24,1,'#ffc679');r(171+random(7),190+j*5,11,1,'#99472b')
   }
   for(let x of [166,191])for(let y of [191,206]){
     r(x,y,4,8,stone[0]);r(x,y,2,6,stone[1]);r(x,y,4,2,amber)
   }
   return bg
 }
 function paint({canvas,bg,posts,c,order,route},t,moving){
   const {g,r,line,oval,spark}=pen(canvas)
   g.drawImage(bg,0,0)
   const x=i=>i%15*24+12,y=i=>Math.floor(i/15)*24+12
   for(let i=0;i<62;i++){
     const a=(i*73+Math.round(Math.sin(t*1.7+i)*4))%360,b=186+i*17%30
     if(a>88&&a<272)continue
     if(Math.cos(t*2+i)>.83)spark(a,b,'#9ae4e2')
     else r(a,b,i%7+3,1,'#30a4bc')
   }
   const boat=201+Math.round(Math.sin(t*2))
   r(199,boat+7,37,2,ink);r(195,boat+3,46,3,ink);r(198,boat+5,40,2,'#9b4332');r(194,boat+2,48,2,amber)
   r(217,boat-22,2,25,ink);r(218,boat-22,10,4,'#d5352c');r(218,boat-22,6,1,'#ff9b6b')
   for(let j=0;j<18;j++){
     r(216-j,boat-16+j,j,1,light);r(220,boat-16+j,j*.91,1,'#ffe4a0')
     r(216-j,boat-16+j,1,1,'#d48c51')
   }
   for(let i of route){oval(x(i),y(i),2,2,'#975136');r(x(i)-1,y(i)-1,3,2,light)}
   posts.forEach((p,i)=>{
     const a=x(p),b=y(p)+7,read=order.indexOf(i)<c.step
     oval(a,b,16,5,'#1c342e70')
     for(let j=0;j<3;j++){
       r(a-14+j*2,b-j*4-3,29-j*4,5,ink);r(a-13+j*2,b-j*4-3,27-j*4,3,'#90685a');r(a-13+j*2,b-j*4-3,27-j*4,1,'#fdcd87')
     }
     r(a-9,b-27,19,18,ink);r(a-11,b-29,23,5,ink);r(a-10,b-29,21,3,'#c1895e');r(a-10,b-29,21,1,light)
     for(let dx of [-8,6]){r(a+dx,b-25,3,15,'#b67951');r(a+dx,b-25,1,15,'#f6be70')}
     for(let j=0;j<4;j++)r(a-9+j*2,b-31-j*2,19-j*4,2,j%2?'#724042':'#a65c45')
     r(a-1,b-36,3,3,amber)
     const color=read?'#5bffb1':i===0?'#ffbb37':i===1?'#9fddff':'#ffe780'
     const v=b-18
     if(read){line(a-4,v,3,3,color,2);line(a-1,v+3,5,-6,color,2)}
     else if(i===0){oval(a,v,3,3,color);for(let j of [-1,1]){r(a+j*5,v,1,1,color);r(a,v+j*5,1,1,color);r(a+j*4,v-4,1,1,color);r(a+j*4,v+4,1,1,color)}}
     else if(i===1){oval(a,v,5,5,color);oval(a+2,v-2,4,4,ink)}
     else {for(let j=-5;j<=5;j++){const w=Math.floor(5/(Math.abs(j)+1));r(a-w,v+j,2*w+1,1,color)}}
     if(!read&&Math.sin(t*3+i)>.2)spark(a+10,v-8,color)
   })
   actor(g,x(c.pos),y(c.pos)+8,0,c.dir,t,moving,1,true)
 }
 return {picture,terrain,paint}
})()
