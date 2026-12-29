"use strict";

// 64×64 手绘像素肖像。逐行填充，多边形和斜线不做抗锯齿。
const crewArt=(()=>{
 const cache=new Map()
 const ink='#19172d',shade='#38213a',brass='#b16032',gold='#f6af42',lit='#ffed9c',ivory='#fff3d8'
 const colors=s=>s.split(' ').map(c=>'#'+c)
 function draw(key,size,paint){
   if(cache.has(key))return cache.get(key)
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=size
   const g=canvas.getContext('2d')
   function rect(c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(x,y,w,h)}
   function poly(c,...pts){
     for(let y=Math.min(...pts.filter((_,i)=>i%2));y<size;y++){
       const cuts=[]
       for(let k=0,j=pts.length-2;k<pts.length;j=k,k+=2){
         const a=pts[k+1],b=pts[j+1]
         if((a>y)!==(b>y))cuts.push(Math.round(pts[k]+(y-a)*(pts[j]-pts[k])/(b-a)))
       }
       cuts.sort((a,b)=>a-b)
       for(let i=0;i<cuts.length;i+=2)rect(c,cuts[i],y,cuts[i+1]-cuts[i])
     }
   }
   function oval(c,x,y,w,h=w){
     for(let i=-h;i<=h;i++){
       const a=Math.floor(w*Math.sqrt(1-i*i/((h+.25)**2)))
       rect(c,x-a,y+i,2*a+1)
     }
   }
   function line(c,x,y,u,v,n=1){
     const steps=Math.max(Math.abs(x-u),Math.abs(y-v),1)
     for(let i=0;i<=steps;i++)rect(c,Math.round(x+(u-x)*i/steps),Math.round(y+(v-y)*i/steps),n,n)
   }
   function jewel(x,y){
     oval(ink,x,y,3);oval(gold,x,y,2);rect(lit,x-1,y-2,2);rect(ivory,x-1,y-1);rect(brass,x,y+1,2)
   }
   paint(rect,poly,oval,line,jewel)
   const url=canvas.toDataURL()
   cache.set(key,url);return url
 }
 function horizon(id,r,p,o,l){
   const [sky,low,cloud,rim,far,water,glint]=colors([
     '38568a f09180 e27679 ffce89 524675 336584 8cbcca','423e79 ed734c ad3c59 ffd177 563854 345279 df9180',
     '225782 83e1e3 3c9abd e7ffd4 368695 22759a 73dedc','373269 bf7397 995a94 ffb386 523674 385184 d69fc4'
   ][id%4])
   for(let y=0;y<43;y++){
     const mix=Number.parseInt(sky.slice(1),16),to=Number.parseInt(low.slice(1),16)
     r('rgb('+[16,8,0].map(n=>((mix>>n)&255)*(42-y)/42+((to>>n)&255)*y/42).join(',')+')',0,y,64)
   }
   const sun=id%2?9:55
   o(cloud,sun,28,11);o(rim,sun,28,9);o(lit,sun,28,7)
   for(let i=0;i<16;i++){
     const x=(i*19+9*id)%78-11,y=(i*i*7+id*5+i)%30+3
     r(cloud,x,y,6+i%7);r(rim,x+3,y+1,4+i%6)
   }
   for(let x=0;x<64;x++){
     const h=Math.floor(7+3*Math.sin(x*.52)+2*Math.sin(x*1.8+id))
     r(far,x,43-h,1,h)
     if((x+id)%7===3)r(lit,x,41)
   }
   r(water,0,43,64,21);r(glint,0,43,64)
   for(let i=0;i<37;i++)r(i%4?glint:rim,(i*i+id+5)%68-3,44+i*7%14,2+i%5)
   for(const [x,y] of [[5,17],[10,14],[55,12]]){
     l(ink,x,y,x+2,y+1);l(ink,x+2,y+1,x+4,y-1)
   }
   const x=id%2?54:9
   r(ink,x,23,1,22);r(ink,x-5,30,11);r(ink,x-7,37,15)
   p(rim,x+1,26,x+6,36,x+1,35);p(cloud,x-2,32,x-2,42,x-7,42)
   p(ink,x-8,44,x+7,44,x+4,47,x-5,47);r(brass,x-6,44,10)
   r('#ed4a37',x-4,23,4,2)
 }
 const skin=['9d4540 e58a56 ffc681 ffe3a6','692f3c a94f37 d97847 f9a761','73363b c47351 f7ac6f ffd391','ac504e ef9470 ffcc96 ffe3bf']
 const hair=['53203a a33936 e5683a ffaa54','251931 3e2135 693238 9c5640','853331 c55926 fa912e ffd25a','211834 332451 534079 9770a3','53506b 978e9c d9c4b1 fff4d2','281734 422242 70374e b66058','24304c 2e4269 376582 6e9ba4','311832 472334 673638 955543','5d3929 aa602e e69c39 ffea8a','3a2630 5e3139 954636 d57541','381c3b 62243f 98384c c55447','3b2734 623536 9b5536 e6924b']
 const clothes=['1c2554 244682 4271ba 6cc2e2','5e1b36 a42532 e44432 ff7b3a','4d2b39 844338 b45d37 e2934f','0d364c 106767 1fa696 65f1c2','30324e 464868 616989 82abc5','222248 483677 764aad bc80d6','252448 374f8f 567ada 98bef9','5e2938 a43542 e75a33 f4ae37','552744 983651 c95066 f4847a','42252e 733438 9e493f cd684a','17304b 175666 1d8992 49dcb8','273246 3f5568 5d7e85 94b3a7']
 function face(id){
   return draw('face'+id,64,(r,p,o,l,j)=>{
     horizon(id,r,p,o,l)
     const [s0,s1,s2,s3]=colors(skin[[0,1,0,3,2,1,3,2,3,2,1,0][id]])
     const [h0,h1,h2,h3]=colors(hair[id])
     const [c0,c1,c2,c3]=colors(clothes[id])
     const beard=[1,4,7,9,11].includes(id),long=[0,3,5,6,8,10].includes(id)
     if(long){
       o(ink,27,34,19,24);o(h0,27,34,18,23)
       p(ink,17,29,42,31,53,53,36,59,7,52,12,44,8,46)
       p(h1,17,29,40,31,50,52,36,57,10,51,16,40,10,44)
       p(h2,15,33,18,41,9,51,13,40,10,43);l(h3,13,41,11,48)
     }
     // 立领、肩章和衬衣
     p(ink,2,64,6,55,20,49,16,43,18,41,42,41,46,44,44,49,57,55,62,64)
     p(c0,4,64,8,56,25,48,39,47,56,56,60,64)
     p(c1,7,64,11,57,27,51,39,49,55,56,58,64)
     p(c2,5,64,10,56,23,53,13,58,11,64)
     p(c3,48,53,55,56,58,61,55,59)
     p(ink,17,48,41,44,48,54,45,64,29,64)
     p('#b78876',21,47,39,45,45,54,42,64,33,64)
     p(ivory,22,47,41,47,43,52,40,62,32,57)
     r(s0,24,38,15,12);r(s1,28,44,10,5)
     p(c2,18,43,24,45,35,64,31,64);p(c1,19,45,27,50,35,64,32,63)
     l(gold,18,43,29,63);l(lit,19,44,23,51)
     l(gold,48,50,47,63);r(lit,48,54,1,5)
     p(brass,7,56,20,51,25,54,13,60,9,63);l(gold,7,56,20,51,2);l(lit,12,54,19,51)
     for(let i=0;i<5;i++)r(gold,9+i*2,57-i,1,4)
     j(24,60);j(50,59)
     p('#98243c',27,50,39,53,43,50,41,56,35,57,34,61)
     p('#ef4235',28,50,39,53,35,55);j(38,55)
     // 头部、颧骨和侧光
     o(ink,32,28,18,19);o(h0,31,27,17,18)
     p(ink,18,23,39,12,48,16,50,23,49,39,46,44,39,49,33,49,22,42,17,38)
     p(s0,18,23,39,13,47,17,48,23,48,38,45,43,39,47,33,47,23,41,18,38)
     p(s1,22,25,39,15,47,20,48,34,46,39,41,44,35,46,27,41,23,35)
     p(s2,26,24,43,19,47,24,47,30,45,35,48,36,45,41,41,44,35,44,28,39,25,33)
     p(s3,43,22,47,24,47,29,44,27,36,28)
     r(s3,46,34,2,3);r(s3,29,35,5);r(s1,27,36,5,2)
     o(ink,18,34,5,6);o(s1,18,34,4,5);r(s2,15,31,3);r(s0,16,33,3,3);r(s2,18,36,2,2)
     if(id!==4)j(17,40)
     for(const x of [29,42]){
       const right=x>40,w=right?5:7,a=right?x:x+2
       r(s0,x-1,29,w,2)
       r(ivory,x,31,w-1,3)
       r(ink,a,30,4,long||id===2?5:4);r(c3,a+1,33,2);r(ivory,a+2,31)
       r(ink,x-1,30,w+1);r(ink,x+(right?w-1:-2),29,2)
       l(h0,x-1,right?28:26,x+w-2,right?26:28,2)
       r(h2,x,26,2)
     }
     p(s1,38,30,41,37,37,38);r(s0,38,37,3);r(s3,40,35,2)
     r(shade,34,40,8);r(shade,33,39);r(s1,35,41,5);r(s3,37,42,3)
     if(id===2||id===8){r(s0,29,36);r(s0,32,37);r(s0,34,36);r(s0,45,37)}
     if(beard){
       p(h0,22,32,27,38,35,41,43,41,47,38,46,44,41,50,34,51,27,45,23,42)
       p(h1,24,37,29,41,36,44,44,42,42,47,35,49,28,44)
       l(h2,28,42,31,45);l(h2,36,46,40,45)
       p(h0,28,42,34,38,41,38,46,41,44,43,38,40,31,43)
       r(h2,33,39,4);r(s2,35,41,6)
     }
     // 发绺
     p(h1,14,29,17,17,28,10,43,12,47,21,41,17,32,25,34,21,25,29,23,36,19,29)
     p(h2,16,24,24,15,42,14,30,19,22,28,21,24,17,29)
     p(h3,18,22,23,16,29,16,24,18,20,24)
     l(h3,27,21,23,25);l(h0,32,22,24,29)
     if(id===0||id===4||id===9){
       // 三角帽与羽饰
       p(ink,4,10,16,14,24,6,38,4,48,10,51,15,60,12,51,24,37,21,16,27,10,23)
       p(c0,6,12,18,16,26,7,37,6,46,11,51,17,57,14,50,22,37,19,16,25,11,22)
       p(c1,9,15,22,17,30,8,38,7,46,15,37,15,16,22)
       p(c2,20,17,29,8,37,7,27,12)
       l(gold,6,12,16,17);l(gold,16,17,28,7);l(lit,28,7,37,6);l(gold,38,6,50,17);l(lit,50,17,57,14)
       l(brass,15,24,36,18,2);l(gold,15,23,36,17);l(lit,35,17,50,21)
       p(ivory,17,19,5,10,3,3,12,6,15,10,16,15)
       p('#ec8860',16,17,7,8,6,5,13,10);j(17,19)
       j(36,13);r(ivory,36,9,1,8);r(lit,32,13,9)
     }
     if([1,5,7,10].includes(id)){
       // 彩色头巾
       o(ink,14,21,6,5)
       p(c0,14,18,8,28,3,32,5,36,12,31,18,22);l(c2,6,32,12,26,2)
       p(ink,11,20,14,12,26,6,41,7,49,13,51,25,42,22,22,27,15,25)
       p(c1,13,20,15,13,27,7,40,8,48,14,49,23,42,21,22,26,16,24)
       p(c2,15,18,18,12,27,8,40,9,47,14,32,12)
       p(c3,22,12,29,8,39,9,28,10)
       p(c0,16,21,25,17,45,14,29,19,24,23)
       l(gold,19,24,41,18);l(lit,41,18,48,20);j(16,23)
       if(id===7||id===10){j(39,16);r(c3,38,15,2,3);l(gold,20,10,35,15)}
     }
     if([3,6,8].includes(id)){
       o(ink,18,14,10,9);o(h1,18,14,9,8);o(h2,17,11,7,4);r(h3,14,9,6)
       l(gold,6,10,28,23,2);l(lit,4,21,20,17)
       o(c1,16,21,6);o(c2,15,17,3);o(c2,12,21,3);o(c2,19,19,3);o(c2,16,24,3)
       j(16,21);r(gold,10,22,1,10);r(lit,10,30,2,4)
       p(h1,26,13,31,8,40,9,47,15,51,24,43,21,36,16,27,26)
       p(h2,26,14,32,9,41,11,47,17,37,13,31,18);r(h3,31,11,5)
       l(h3,42,14,46,18);l(h0,41,19,48,23)
     }
     if(id===2||id===11){
       const y=id===2?19:32
       l(ink,15,24,28,y,3);r(brass,36,y,4,2)
       for(const x of [30,44]){
         o(ink,x,y,7,6);o(gold,x,y,6,5);o('#134063',x,y,5,4)
         if(id===2){o('#227590',x,y-1,4,3);l('#83fff9',x-3,y+1,x+1,y-3,2)}
         else {o(s2,x,y,4,3);r(ivory,x-3,y-1,6,3);r(ink,x,y-2,3,4)}
         r(ivory,x+2,y-2,2,1)
       }
     }
     if(id===9){l(ink,18,22,47,34,2);o(ink,32,32,6,5);r('#493147',29,30,5)}
   })
 }
 function badge(role){
   return draw('role'+role,24,(r,p,o,l)=>{
     if(role===0){
       for(let i=0;i<8;i++){
         const angle=i*Math.PI/4
         l(gold,11,11,11+Math.round(10*Math.sin(angle)),11+Math.round(10*Math.cos(angle)),2)
       }
       for(let i=0;i<48;i++){
         const x=Math.round(7*Math.sin(i*Math.PI/24)),y=Math.round(7*Math.cos(i*Math.PI/24))
         r(brass,x+11,y+12,2,2);r(y>0?gold:lit,x+11,y+10,2,2)
       }
       o(brass,12,12,4);o(lit,12,11,3);o('#368792',12,11,1)
     }else if(role===1){
       l('#587692',5,14,17,6,6);l('#b7dded',5,14,17,6,2)
       p(brass,2,14,17,14,21,20,2,20);r(gold,2,14,14,2)
       o(ink,8,17,5);o(gold,8,17,4);o(brass,8,17,2);r(lit,8,17)
       l(gold,15,5,20,11,3);l(lit,15,5,17,8,2)
     }else if(role===2){
       l(brass,3,16,15,7,5);l(gold,2,16,15,6,3)
       l(lit,7,12,11,17,2);l(lit,1,15,5,20,2)
       p(gold,10,8,17,2,23,11,15,15);o(brass,18,7,5);o(lit,18,7,4)
       o('#278491',18,7,3);r(ivory,17,5,2,2)
     }else{
       r(brass,4,3,16,19);r(lit,5,5,14,16);r('#ab3e32',4,2,16,16)
       r('#743144',5,2,2,16);r(gold,8,4,10,12);r('#9f3834',9,5,8,10)
       o(lit,13,10,3);r(brass,12,9,2,3);r('#599884',8,18,3,5)
     }
   })
 }
 return {face,badge}
})()
