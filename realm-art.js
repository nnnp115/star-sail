"use strict";

// 纹章、港湾及城堡共用低分辨率像素画布。图案只生成一次。
const realmArt=(()=>{
 const cache=new Map()
 const ink='#19172a',bronze='#9b4d30',gold='#ffb647',shine='#fff0a3',white='#fffce0'
 const fabrics=[
   ['#12204a','#173875','#245fa4','#4287d0'],
   ['#431731','#851d34','#c23134','#f16241'],
   ['#073339','#0a5250','#0a8067','#36b078'],
   ['#2e1b4a','#542977','#8045a3','#b365c4']
 ]
 function bitmap(key,w,h,paint){
   if(cache.has(key))return cache.get(key)
   const c=document.createElement('canvas');c.width=w;c.height=h
   const g=c.getContext('2d')
   function r(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
   function line(x,y,u,v,col,width=1){
     const d=Math.max(1,Math.abs(x-u),Math.abs(y-v))
     for(let i=0;i<=d;i++)r(x+(u-x)*i/d,y+(v-y)*i/d,width,width,col)
   }
   function disk(x,y,size,col){
     for(let j=-size;j<=size;j++){
       const n=Math.floor(Math.sqrt((size+.2)**2-j*j))
       r(x-n,y+j,n*2+1,1,col)
     }
   }
   function star(x,y,size){
     for(let j=-size;j<=size;j++){
       const n=Math.floor(size/((Math.abs(j)+1)**1.65))
       r(x-n,y+j,2*n+1,1,gold)
     }
     r(x-1,y-1,3,3,white)
   }
   paint(r,line,disk,star,g)
   const png=c.toDataURL()
   cache.set(key,png);return png
 }
 function flag(id){
   return bitmap('flag'+id,81,91,(r,l,d,star)=>{
     const [dark,shade,base,lit]=fabrics[id]
     for(let i=0;i<=60;i++){
       const x=10+i,dist=Math.abs(i-30),len=81-Math.floor(.58*dist)
       const fold=dist>=28?dark:dist>=24?shade:dist>=20?lit:dist>=16?base:dist>=11?shade:base
       r(x,7,1,len,ink);r(x,7,1,len-2,fold)
       r(x,len-1,1,2,bronze);r(x,len,1,2,gold);r(x,len,1,1,shine)
       if(i%3===0)r(x,len+2,1,5,gold)
       r(x,7,1,3,dark);r(x,10,1,1,lit)
     }
     for(const s of [-1,1]){
       const x=40+27*s
       r(x,8,1,62,gold);r(x-s,10,1,57,shine);r(x-4*s,15,1,49,gold)
       l(x,69,40,84,gold);l(x-4*s,63,40,76,gold)
       for(let y=17;y<63;y+=6)r(x-2*s,y,1,2,shine)
       l(40+20*s,17,40+14*s,17,gold);l(40+20*s,17,40+20*s,23,gold)
       for(let i=0;i<=4;i++){
         const a=19-2*i,b=52+i*3
         l(40+s*a,b+2,40+s*a,b-2,shine,2);l(40+s*a,b+3,40+s*(a-3),b+1,gold)
       }
       star(40+s*20,64,2)
       r(40+31*s,7,2,18,bronze);d(41+31*s,24,2,gold);r(39+31*s,27,5,9,bronze);r(40+31*s,27,2,8,gold)
     }
     r(2,3,77,5,ink);r(3,4,75,3,bronze);r(4,4,73,1,shine)
     for(const x of [4,76]){d(x,5,4,ink);d(x,5,3,gold);r(x-1,3,2,2,shine)}
     for(const x of [13,21,56,64]){r(x,2,4,9,dark);r(x,3,3,6,lit);r(x,8,3,2,base)}
     r(19,13,43,1,gold);star(40,68,4)
     // 锚、旭日、生命树、月与星
     if(id===0){
       d(40,28,7,dark);d(40,28,6,gold);d(40,27,5,shine);d(40,28,3,shade)
       r(37,33,7,23,dark);r(38,33,5,24,gold);r(39,33,2,23,white)
       r(30,36,21,4,bronze);r(30,35,21,3,shine)
       for(const s of [-1,1]){
         l(39,55,39+12*s,49,gold,3);l(39,54,39+12*s,48,white,2)
         l(39+12*s,48,39+14*s,42,gold,3)
         for(let y=0;y<6;y++)r(40+14*s-(s===1?y:0),41+y,y+1,1,shine)
       }
     }else if(id===1){
       for(let i=0;i<16;i++){
         const a=Math.PI*i/8,rad=i%2?15:19
         for(let k=-1;k<2;k++)l(40+9*Math.cos(a+k*.19),41+9*Math.sin(a+k*.19),40+rad*Math.cos(a),41+rad*Math.sin(a),k===1?gold:shine)
       }
       d(40,41,12,dark);d(40,41,11,gold);d(40,40,10,shine);d(40,41,8,'#f58028');d(40,40,6,gold);star(40,40,6)
     }else if(id===2){
       r(38,32,5,25,gold)
       for(const s of [-1,1]){
         l(39,52,39+s*10,58,shine,2)
         for(let k=0;k<3;k++)l(39,48-k*5,39+s*(13-k*4),38-k*5,gold,2)
       }
       for(const [x,y,size] of [[28,37,5],[52,37,5],[33,30,6],[47,30,6],[40,25,6],[39,36,6]]){
         d(x,y,size+1,dark);d(x,y,size,gold);d(x-1,y-1,size-1,shine);r(x-2,y-3,3,2,white)
       }
       l(40,41,40,54,white)
     }else{
       d(40,41,18,dark);d(40,41,17,gold);d(40,40,16,shine)
       d(46,36,15,base);star(47,37,9);star(36,29,3);star(38,45,3);star(54,25,2)
       l(26,38,26,43,white)
     }
   })
 }
 function harbor(id){
   return bitmap('port'+id,416,88,(r,l,d,star,g)=>{
     const [dark,shade,base,lit]=fabrics[id]
     const gradient=g.createLinearGradient(0,0,0,65)
     gradient.addColorStop(0,'#253869');gradient.addColorStop(.58,'#e98677');gradient.addColorStop(1,'#ffdf86')
     r(0,0,416,66,gradient)
     d(241,47,28,'#ffc86652');d(241,47,21,'#ffd67c');d(241,47,17,'#fff7bd')
     for(let i=0;i<36;i++){
       const x=(i*113)%414,y=3+i*11%46
       r(x,y,13+i%27,1,'#ffa17377');r(x+4,y-2,8+i%12,2,'#ffb69861')
     }
     for(let x=0;x<416;x++){
       const a=47+Math.round(8*Math.sin(x*.056)+4*Math.sin(x*.135)+2*Math.sin(x*.64))
       r(x,a,1,66-a,'#aa5b68')
       const b=55+Math.round(5*Math.sin(x*.11)+3*Math.sin(x*.52))
       r(x,b,1,66-b,'#644365')
     }
     for(let i=0;i<50;i++){
       const x=88+i*7,h=4+(i*23%11)
       if(x>182&&x<278)continue
       r(x,66-h,7,h,'#382e51');r(x,66-h,3,h,'#b15e4a')
       r(x,65-h,8,2,'#64324a');r(x+1,69-h,1,2,shine)
     }
     r(0,66,416,22,'#194061');r(0,66,416,3,'#51819b')
     for(let j=0;j<183;j++)r(j*53%415,66+j*17%22,3+j%12,1,j%4?'#32658a':'#80bbb9')
     for(let j=0;j<22;j++)r(241+Math.sin(j*15)*9-14,66+j,8+j*37%29,1,j%3?gold:shine)
     function tower(x,y,w){
       r(x-w,y,2*w,66-y,ink);r(x-w+1,y,2*w-2,64-y,'#814654')
       r(x-w+1,y+3,w,62-y,'#ec9b5e');r(x-w+1,y+3,2,62-y,shine)
       for(let i=y+6;i<62;i+=8){r(x-w+3,i,2,4,ink);r(x+2,i,2,4,gold);r(x-w,i+6,2*w,1,'#633347')}
       r(x-w-2,y,2*w+4,3,ink);r(x-w-2,y,2*w+4,1,gold)
       for(let j=0;j<w+4;j++){
         const a=Math.ceil(j*.9)
         r(x-a,y-w-4+j,2*a+1,1,dark);r(x-a,y-w-4+j,a,1,base);r(x-a,y-w-4+j,1,1,lit)
       }
       r(x,y-w-13,1,11,ink);r(x+1,y-w-12,12,6,base);r(x+1,y-w-12,12,1,gold);r(x+5,y-w-11,2,4,shine)
     }
     r(309,39,105,28,'#38263f');r(310,41,102,23,'#945459')
     for(let j=0;j<8;j++){r(314+12*j,35,6,6,'#352840');r(316+12*j,48,3,6,gold)}
     tower(352,24,10);tower(333,35,7);tower(369,33,7);tower(305,43,7);tower(398,40,8)
     r(293,61,123,7,ink);r(293,61,123,2,bronze)
     for(let k=0;k<5;k++){const x=161+31*k,y=12+k*13%21;l(x,y,x+3,y+2,ink);l(x+3,y+2,x+6,y,ink)}
     g.imageSmoothingEnabled=false
     fleetArt.draw(g,1,208,76,.49,0,true);fleetArt.draw(g,id===1?2:3,277,80,.68,0)
   })
 }
 return {flag,harbor}
})()
