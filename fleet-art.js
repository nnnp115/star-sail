"use strict";

// 僚船使用同一组像素船模，船底是海图、编队预览和战场的定位点。
const fleetArt=(()=>{
 const sprites=[]
 const ink='#1b1931',gold='#ffcc65',white='#ffefbc'
 function sprite(id){
   if(sprites[id])return sprites[id]
   const c=document.createElement('canvas')
   c.width=100;c.height=84
   const g=c.getContext('2d')
   const [dark,base,lit,wood]=[
     ['#993a27','#ffac38','#ffe080','#ad4e25'],
     ['#125067','#20b7ae','#99f4cc','#245077'],
     ['#7c2541','#db4340','#ff8960','#543048'],
     ['#462978','#8665c9','#f1ceff','#5a3957'],
     ['#12454b','#208d81','#8fffc2','#532f34']
   ][id]
   const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
   function rope(x,y,u,v,color=ink){
     const n=Math.max(Math.abs(u-x),Math.abs(v-y))
     for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,1,1,color)
   }
   function mast(x,y){
     r(x-1,y,3,71-y,ink);r(x,y,1,68-y,'#aa4b29')
     for(let i=0;i<13;i++){
       const y1=y+Math.round(Math.sin(i*.51))
       r(x-i-1,y1,1,i>9?13-i:5,ink);r(x-i-1,y1+1,1,i>9?12-i:3,id===0?'#d23c36':base)
     }
     r(x-1,y-1,3,2,gold)
   }
   function square(x,y,w,h,main=false){
     r(x-w-2,y-1,w*2+5,2,ink)
     for(let j=0;j<h;j++){
       const a=x-w+Math.round(Math.sin(j/h*Math.PI)*2),b=2*w
       r(a,y+j,b,1,ink);r(a+1,y+j,b-2,1,j>=h-3?dark:base)
       r(a+2,y+j,2,1,lit);r(a+b-4,y+j,3,1,dark)
       if(id===0)for(let i=6;i<b-4;i+=7)r(a+i,y+j,3,1,j>=h-3?'#e89242':white)
       if(id===2&&j<3)r(a+1,y+j,b-2,1,lit)
     }
     r(x-w,y+h,2*w,1,ink)
     if(main){
       const cy=y+Math.floor(h/2)
       for(let j=-6;j<=6;j++){
         const k=6-Math.abs(j)
         r(x+2-k,cy+j,2*k+1,1,id===0?dark:white)
       }
       r(x,cy-2,5,5,id===0?gold:dark);r(x+1,cy-1,3,3,white)
     }
   }
   function jib(x,y,w,h,color){
     for(let j=0;j<=h;j++){
       const span=Math.ceil(w*j/h),left=x+Math.round(Math.sin(j/h*Math.PI)*3)
       r(left,y+j,span+1,1,ink)
       if(span>2&&j<h)r(left+1,y+j,span-1,1,j>h-4?dark:color)
       if(span>6)r(left+span-3,y+j,2,1,white)
       if(span>10)r(left+2,y+j,2,1,lit)
     }
   }
   rope(9,61,43,7);rope(43,7,93,57);rope(67,66,97,54);rope(68,67,97,55,gold)
   if(id===1||id===3){
     rope(7,59,43,18);mast(22,26);mast(43,6)
     jib(24,30,17,29,lit);jib(45,13,32,49,base);jib(66,32,22,29,lit)
     for(let i=0;i<17;i++){r(18-i*.7,36+i,1+i*.68,1,i>13?dark:base)}
     if(id===3){
       mast(66,27);jib(68,30,21,30,base);jib(25,26,15,27,base)
       for(let j=-8;j<=8;j++){
         const w=Math.round(6/(Math.abs(j)+1))
         r(55-w,48+j,2*w+1,1,gold)
       }
       r(54,46,3,4,white)
     }else for(let j=0;j<10;j++)r(51+j,45+Math.sin(j*.54)*2,3,3,white)
   }else{
     rope(11,57,21,22);rope(21,22,43,7);rope(43,7,68,18)
     mast(21,21);mast(68,17);mast(43,6)
     square(21,30,8,20);square(68,25,8,13);square(68,42,9,16)
     square(43,14,11,15);square(43,33,13,23,true)
     jib(78,40,14,18,id===2?base:lit)
   }
   const depth=[16,10,18,12,20][id],top=80-depth
   for(let j=0;j<depth;j++){
     const a=Math.round(8+j*.63),b=Math.round(90-j*j*.065)
     r(a,top+j,b-a,1,ink)
     if(j<depth-2)r(a+2,top+j,b-a-5,1,j===1||j===depth-5?gold:j>depth-5?'#632f32':wood)
   }
   r(9,top-7,19,8,ink);r(8,top-8,21,2,gold);r(10,top-5,17,5,wood)
   for(let i=0;i<3;i++)r(11+5*i,top-5,3,3,white)
   r(73,top-4,16,5,ink);r(73,top-5,17,2,gold)
   if(id===0)for(let i=0;i<5;i++){
     const x=29+i*8
     r(x,top-7,8,8,ink);r(x+1,top-6,6,6,'#bb5121')
     rope(x+1,top-6,x+6,top-1,gold);rope(x+1,top-1,x+6,top-6,gold)
   }
   for(let x=17;x<75;x+=8){
     r(x,top+3,5,id===2?5:3,ink)
     r(x+1,top+4,3,1,id===2?'#8196ac':gold)
     if(id===2)r(x-2,top-3,5,3,ink)
   }
   if(id===4){
     for(const [x,y] of [[21,30],[43,14],[68,25]]){
       for(let k=2;k<12;k+=4)r(x-6,y+k,14,1,gold)
     }
     for(let y=0;y<13;y++){
       const x=43+Math.round(4*Math.cos(y*.5))
       r(x,38+y,4,1,'#b55625');r(x,37+y,3,1,gold)
     }
     r(46,37,7,3,gold);r(48,38,1,1,ink);r(46,35,1,2,white)
     r(14,top+7,68,1,gold)
     for(let x=20;x<=75;x+=8){r(x,top+9,5,4,ink);r(x,top+9,4,1,'#98b0bd')}
     for(let k=0;k<8;k++)r(81+k,top-k,9,2,gold)
     r(86,top-9,11,4,gold);r(92,top-8,2,1,ink)
   }
   r(16,79,59,1,ink)
   sprites[id]=c;return c
 }
 function icon(id){return '<img draggable="false" alt="" src="'+sprite(id).toDataURL()+'">'}
 function draw(g,id,x,y,scale,t,left=false){
   g.save();g.imageSmoothingEnabled=false
   g.translate(Math.round(x),Math.round(y+Math.sin(t*2+id)*Math.max(1,scale*1.4)))
   g.scale(left?-scale:scale,scale)
   g.fillStyle='#09162b86';g.fillRect(-34,-1,69,5)
   g.drawImage(sprite(id),-50,-80)
   for(let j=0;j<14;j++){
     g.fillStyle=j%2?'#ffdf9e':'#c0edff'
     g.fillRect(Math.round(34-(j*17+t*13)%80),Math.round(Math.sin(2*t+j)*2)+2,3+j%7,1)
   }
   g.restore()
 }
 // 海图中的队形随旗舰在投影后的航向转动。
 function escort(g,dx,dy,scale,t){
   const {form,active}=S.fleet
   const l=Math.hypot(dx,dy)||1
   dx/=l;dy/=l
   active.forEach((id,i)=>{
     const side=i?1:-1
     const back=form===0?49+34*i:form===1?0:32
     const wing=form===0?0:side*(form===1?55:40)
     draw(g,id,(-back*dx-wing*dy)*scale,(-back*dy+wing*dx+10)*scale,.313*scale,t,dx<0)
   })
 }
 let last=-1
 function frame(canvas,t){
   if(t&&t-last<.04)return
   last=t
   const g=canvas.getContext('2d'),{active,form}=S.fleet
   navalArt.waves(g,t)
   const places=[[[207,113],[102,113]],[[128,111],[370,129]],[[105,115],[209,101]]][form]
   const flagship=active.length?(form===1?253:338):302
   const boat=(id,i)=>{
     const [x,y]=places[i]
     draw(g,id,x,y,y<110?.77:y<120?.94:1.02,t)
   }
   if(active.length)active.forEach((id,i)=>{if(places[i][1]<122)boat(id,i)})
   g.save();g.translate(flagship,122);g.scale(1.07,1.07)
   g.fillStyle='#1d1e43ab';g.fillRect(-38,0,73,5)
   navalArt.ship(g,0,Math.sin(t*2)*1.5,false,0,t,1,0)
   g.restore()
   active.forEach((id,i)=>{if(places[i][1]>=122)boat(id,i)})
   for(let j=0;j<24;j++){
     g.fillStyle=j%2?'#addbedd8':'#ffe5a7de'
     g.fillRect(Math.round(flagship+41-(j*17+t*17)%112),122+Math.floor(Math.sin(t+j)*3),3+j%8,1)
   }
 }
 return {frame,icon,draw,escort}
})()
