"use strict";
// 原创像素图标。以 16×16 网格绘制，再由浏览器整像素缩放。
const toolsArt={
 fleet:'M4 16l-2-4 10-3 10 3-2 4 M12 9V2M12 2l6 4-6 1 M2 19q2 3 5 0 2 3 5 0 2 3 5 0 2 3 5 0',
 patrol:'M3 3l4 1 12 13-2 2L4 7z M14 20l6-6 M18 18l3 3 M3 21l3-3 M4 14l6 6 M5 17l4-4 M14 8l3-4 4-1-1 4-4 4',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6l-6 6',
 save:'M4 3h13l4 4v14H3V3z M7 3v6h9V3 M7 20v-7h10v7',
 help:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2 M12 17v.2',
 full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
 mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0z M12 6v4',
 exit:'M9 4H4v16h5 M8 12h13m-5-5 5 5-5 5'
}
function lineIcon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" class="mini" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+toolsArt[name]+'"/></svg>'}
const icons={}
function icon(id){
 if(!icons[id]){
 const c=document.createElement('canvas');c.width=c.height=16;
 const g=c.getContext('2d'),r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const a='#ffda60',b='#d68922',d='#6f351c',w='#fff2bb',h='#cb7740',l='#6fd4ea',z='#3284aa',v='#af3f39',u='#fa6a42'
 const coin=(x,y)=>{r(x,y,8,3,d);r(x+1,y-1,6,5,d);r(x,y,8,2,b);r(x+1,y-1,6,2,a);r(x+2,y-1,3,1,w);r(x+2,y+1,1,1,a)}
 const crate=(x,y)=>{r(x,y,12,11,d);r(x+1,y+1,10,9,h);r(x+2,y+2,8,7,'#9a4c29');for(let j=2;j<10;j+=3)r(x+j,y+2,1,7,d);for(let j=1;j<10;j++)r(x+j,y+9-j,2,2,'#edac50');r(x+1,y,10,1,w);for(let j of [1,9])for(let k of [1,8])r(x+j,y+k,2,2,a)}
 switch(id){
 case 'gold': case 'market': coin(6,11);coin(6,8);coin(6,5);coin(6,2);coin(1,12);coin(1,9);if(id==='market'){r(1,3,5,1,w);r(3,1,1,5,w)}break
 case 'cargo':crate(2,3);break
 case 'rum':case 'supply':
 r(4,1,8,14,d);r(3,3,10,10,d);r(4,2,8,11,h);r(5,1,6,1,a);r(5,3,1,10,'#f5aa59');r(7,3,1,10,d);r(10,2,2,12,'#8b4326')
 for(let i of [4,10]){r(3,i,10,2,'#526179');r(3,i,9,1,'#c0d3dd');r(4,i,3,1,w)}
 break
 case 'hull':case 'sail':
 r(7,0,1,12,d);r(8,1,5,2,u);r(8,1,3,1,'#ffba5d')
 for(let j=0;j<6;j++){r(6-Math.floor(j*.78),4+j,1+Math.floor(j*.78),1,j<5?w:'#f5b857');r(9,5+j,1+Math.floor(j*.84),1,j<5?w:'#e8aa53')}
 r(0,11,16,1,d);r(1,11,14,1,a);r(2,12,12,1,h);r(3,13,10,1,d);r(1,15,6,1,l);r(8,14,7,1,z);break
 case 'log':case 'paper':
 r(4,1,10,12,d);r(3,2,10,12,'#e6a54b');r(5,1,8,11,w);r(4,4,8,9,'#ffda87');r(1,11,3,3,b);r(2,12,9,2,b);r(2,11,8,1,w);r(4,2,9,1,'#ffebad');r(6,5,5,1,h);r(6,7,4,1,h);r(4,9,4,1,h);r(11,10,2,6,v);r(10,10,4,3,v);r(11,10,2,2,u);break
 case 'map':
 for(let j=1;j<=14;j++){const y=j<6?3-Math.floor(j/2):j<11?1+Math.floor((j-5)/2):3-Math.floor((j-10)/2);r(j,y,1,11,j<6?w:j<11?'#e7b671':'#ffda8d');r(j,y+11,1,d)}
 r(2,6,2,6,l);r(3,9,4,2,l);r(5,5,3,2,'#86a34d');r(8,9,1,1,d);r(9,8,1,1,d);for(let j=0;j<5;j++){r(10+j,4+j,1,1,v);r(10+j,8-j,1,1,v)}break
 case 'inn':
 r(1,4,2,10,h);r(3,7,12,5,d);r(3,6,4,3,w);r(7,6,7,4,l);r(8,7,6,1,'#c9f5ff');r(12,9,2,1,z);r(13,8,2,6,h);r(1,3,2,2,a);r(3,10,10,1,'#ffbd5e');break
 case 'tavern':
 r(3,4,9,10,h);r(11,5,4,6,a);r(11,6,3,4,d);r(4,5,6,8,b);r(5,5,2,8,a);r(3,13,8,1,a);r(2,3,10,3,w);r(3,2,4,3,'white');r(7,1,3,4,w);r(8,5,2,3,w);break
 case 'hall':
 r(2,12,12,1,a);r(1,13,14,1,b);r(3,6,10,1,h);for(let x of [3,7,11]){r(x,7,2,5,'#e1a451');r(x,7,1,5,w)}for(let j=0;j<5;j++)r(7-j,1+j,2+j*2,1,j>3?a:w);r(1,5,14,1,a);r(7,3,2,2,b);break
 case 'yard':
 for(let i=0;i<10;i++){r(2+i,12-i,2,3,d);r(3+i,12-i,1,2,h)}
 for(let i=0;i<7;i++){r(6+i,1+i,3,4,z);r(7+i,1+i,2,2,'#c7e6f2')}r(5,1,4,2,w);r(11,8,3,2,l);break
 case 'sun':
 r(7,0,2,16,a);r(0,7,16,2,a);for(let x of [2,12])for(let y of [2,12])r(x,y,2,2,a)
 r(3,5,10,6,b);r(5,3,6,10,b);r(4,5,8,6,a);r(5,4,6,8,a);r(5,5,3,2,w);break
 case 'anchor':
 r(5,1,6,4,a);r(6,0,4,6,a);r(7,1,2,3,'#162637');r(7,6,2,9,a);r(3,6,10,1,w);r(1,9,3,3,a);r(12,9,3,3,a)
 for(let i=0;i<4;i++){r(2+i,11+i,3,1,a);r(11-i,11+i,3,1,a)}r(6,14,4,1,w);r(7,15,2,1,b);break
 }
 icons[id]=c.toDataURL()
 }
 return '<img class="ico" draggable="false" alt="" src="'+icons[id]+'">'
}
function resource(name){return window.STAR_ASSETS?.[name] || name+'.webp'}
function face(i){return '<i class="portrait" style="background-image:url('+resource('faces')+');background-position:'+((i%4)*100/3)+'% '+(i>=4?100:0)+'%"></i>'}
// 船长与港口居民以脚底为坐标锚点。上身、披风、帽子和双腿独立绘制。
function actor(g,x,y,id,dir,t,moving,scale=4,hero=false){
 const dark='#231a29',cream='#fff1c7',gold='#ffc349',brick='#c43b28',skin='#ffb472',light='#ffcf91',hair='#66331f'
 const base=['#143f93','#962b27','#223a83','#287359','#285daa','#7d492e','#18436a','#8b3453','#533160'][id]
 const hi=['#367ce0','#fa7850','#6084cd','#65b964','#649adb','#c67542','#3974a1','#cc6074','#a86eba'][id]
 const hairColor=[hair,'#462521','#e0c5a9','#a44520','#573325','#361e16','#b6b6ba','#352237','#672e36'][id]
 const s=Math.round(Math.sin(t*15)*(moving?2:0)),bob=moving?Math.abs(s)*.65:Math.round(.47+.45*Math.sin(t*3+id))
 const r=(a,b,c,d,col)=>{g.fillStyle=col;g.fillRect(a,b,c,d)}
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir===-1?-scale:scale,scale)
 g.fillStyle='#321b286b';g.beginPath();g.ellipse(0,0,10,2.35,0,0,7);g.fill()
 for(let k of [-1,1]){
 const u=k===1?1:-5,step=Math.min(0,k*s)
 r(u-1,-7+step,6,8,dark);r(u,-6+step,4,4,hair);r(u,-4+step,4,1,'#bf6935');r(u,-1+step,3,1,'#894229')
 }
 g.translate(0,-Math.round(bob))
 r(-6,-13,12,8,dark);r(-7,-8,14,4,dark);r(-6,-13,12,8,base);r(-5,-12,10,3,hi)
 for(let k of [-1,1]){
 const u=k===1?5:-9,step=Math.round(-k*s*.7)
 r(u,-13+step,4,8,dark);r(u+1,-12+step,2,5,hi);r(u,-9+step,4,1,gold);r(u+1,-8+step,2,2,skin)
 }
 r(-5,-6,10,1,gold);r(-1,-13,2,8,cream);r(-5,-9,10,2,dark);r(-1,-9,3,2,gold)
 r(-6,-15,12,3,dark);r(-5,-14,10,2,id?gold:brick);r(1,-13,2,3,id?cream:'#f94a23')
 r(-7,-24,14,9,dark);r(-8,-22,16,6,dark);r(-5,-18,10,4,dark);r(-7,-23,14,6,hairColor)
 if(dir===2){r(-6,-18,12,3,hairColor);r(-1,-17,3,4,hairColor);r(-4,-7,8,2,base)}
 else {
 const offset=dir===0?0:2
 r(-7,-19,14,2,skin);r(-5+offset,-21,10,5,skin);r(-4+offset,-20,8,5,light)
 for(const xx of [-4,2]){r(xx+offset,-19,2,2,dark);r(xx+offset,-20,2,1,'#532e1b');r(xx+offset,-19,1,1,cream)}
 r(-5+offset,-22,2,3,hairColor);r(-3+offset,-22,3,2,hairColor)
 r(-1+offset,-16,2,1,'#b34c30')
 if([1,2,5,6].includes(id)){r(-4+offset,-16,8,2,hairColor);r(-2+offset,-14,5,1,hairColor);r(-1+offset,-16,2,1,cream)}
 if(id===7){r(-6,-18,1,4,hairColor);r(5,-18,1,4,hairColor);r(-4,-17,8,1,'#945331')}
 }
 if(!id){
 r(-8,-27,16,5,dark);r(-5,-29,10,6,dark);r(-4,-28,8,5,hi);r(-6,-26,12,5,base);r(-11,-25,22,4,dark);r(-9,-23,18,3,dark)
 r(-10,-24,20,2,base);r(-8,-22,16,1,'#102c67')
 for(let j=0;j<3;j++){r(-10+j*2,-25+j,2,1,gold);r(8-j*2,-25+j,2,1,gold)}
 r(-6,-23,12,1,gold);r(-1,-25,3,4,'#c9831a');r(-1,-25,2,3,'#ffdc67');r(0,-24,1,1,'#c4392e')
 for(let j=0;j<6;j++){r(5+j,-26-j,3,2,dark);r(5+j,-27-j,2,2,cream);r(6+j,-26-j,1,1,'#98d7ec')}
 r(9,-32,5,1,cream);r(8,-30,3,2,'white')
 }else if(id===8){
 // 牌手洛奇，双色铃铛帽与扇形手牌
 for(const k of [-1,1]){
   for(let j=9;j>=0;j--){
     const v=-27-Math.round(3*Math.sin(j*.44))
     r(k*j-2,v,4,Math.max(3,-v-20),dark)
     r(k*j-1,v+1,3,Math.max(2,-v-22),k<0?'#ee5d44':'#38b9af')
   }
   for(let j=0;j<9;j++){
     const y=-26-Math.round(3*Math.sin(j*.44))
     r(k*j,y,1,Math.max(1,-y-23),k<0?'#ee5d44':'#38b9af')
   }
   r(k*10-1,-24,4,4,dark);r(k*10,-24,2,3,gold);r(k*10,-24,1,1,cream)
 }
 r(-8,-24,16,3,dark);r(-7,-24,14,2,gold);r(-2,-26,4,5,base);r(-1,-25,2,3,gold)
 r(-6,-20,12,3,base);r(-4,-19,2,2,dark);r(2,-19,2,2,dark)
 r(-4,-19,1,1,cream);r(2,-19,1,1,cream)
 r(-1,-16,3,1,dark);r(2,-17,1,1,dark)
 for(let j=0;j<3;j++){
   r(1+j*3,-12-j,5,7,dark);r(2+j*3,-11-j,3,5,cream);r(3+j*3,-10-j,1,2,j===1?dark:brick)
 }
 r(6,-9,3,2,skin)
 }else{
 const hat=[null,gold,'#f8ecd3','#6eae4b',cream,brick,'#174678','#602639'][id]
 r(-7,-25,14,4,dark);r(-5,-27,10,4,dark);r(-5,-26,10,4,hat);r(-6,-24,12,3,hat);r(-7,-23,13,1,id===1?brick:hi)
 if(id===6||id===1){r(-7,-22,15,2,dark);r(-1,-25,3,3,gold)}
 if(id===3||id===7){r(-7,-22,13,2,hairColor);r(-8,-20,3,6,hairColor);r(5,-20,3,6,hairColor)}
 }
 if(hero){
 const top=-40+Math.round(1.2*Math.sin(t*4))
 for(let j=0;j<5;j++){r(-5+j,top+j,11-2*j,2,'#582918');if(j<4)r(-4+j,top+j,9-2*j,1,j===0?'#fffdba':'#ffd43f')}
 }
 g.restore()
}

function vessel(g,x,y,t,left,wake=true){
 g.save();g.translate(x,y+5*Math.sin(t*4));g.scale(left?-5:5,5)
 const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 if(wake)for(let i=0;i<10;i++)r(-14-(i*7+t*19)%28,i%5-1,7,1,i%3?'#bcf7ffad':'#fcfffb')
 r(-14,-5,29,3,'#261325');r(-12,-2,24,3,'#3d2420');r(-11,-3,23,2,'#ac5325');r(-13,-5,27,1,'#ffc558');r(-5,-26,1,21,'#321728');r(6,-21,1,16,'#4d2918');r(-11,-26,7,3,'#ef4c28');r(-13,-25,3,2,'#ba2c26')
 for(let k=0;k<2;k++){const X=k?6:-5,Y=k?-19:-22;r(X-5,Y,12,1,'#5b2c13');for(let j=0;j<(k?11:14);j++){const p=Math.round(Math.sin(j*.24)*2);r(X+p-5,Y+j+1,10,1,j>10?'#e6b775':'#fff0c8');r(X+p-5,Y+j+1,2,1,'#c9814a');if(!k&&j>=3&&j<=8)r(X+p-(j===5?2:0),Y+j+1,j===5?5:1,1,'#c83b29')}}
 g.restore()
}

// 自由航行时按八个航向绘制船首、船尾与斜向的甲板。桅杆始终竖直。
function sailingShip(g,t,bearing){
 const dir=Math.round(bearing/45)%8
 if(dir===2||dir===6)return vessel(g,0,0,t,dir===6,false)
 const front=dir>=3&&dir<=5,diagonal=dir%2
 g.save();g.translate(0,5*Math.sin(t*4));g.scale(dir>4?-5:5,5)
 const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const ink='#311d28',wood='#a64a26',gold='#ffc158',sail='#fff0c8',rust='#c83b29'
 if(diagonal){
   for(let i=-12;i<=12;i++){
     const y=Math.round(i*(front ? .28 : -.28))-5,depth=Math.min(5,13-Math.abs(i))
     r(i,y-depth,1,depth*2+1,ink)
     r(i,y-depth+1,1,depth-1,'#d58139')
     r(i,y,1,1,gold)
     if(depth>1)r(i,y+1,1,depth-1,wood)
   }
 }else{
   for(let i=0;i<13;i++){
     const w=front?Math.min(7,14-i):Math.min(7,4+i,18-i)
     r(-w,i-11,w*2+1,1,ink)
     if(i<12)r(1-w,i-11,w*2-1,1,i<6?'#c37734':i===6||i===10?gold:wood)
   }
   if(front)r(0,-6,1,8,ink)
   else for(let j=-4;j<=4;j+=4)r(j-1,-4,2,2,ink)
 }
 function mast(x,y,w,h,flag){
   r(x,y-3,1,Math.max(1,-y-1),ink)
   if(flag){r(x-6,y-3,6,3,'#ef4c28');r(x-8,y-2,3,2,rust)}
   r(x-w-1,y,2*w+3,1,ink)
   for(let i=-w;i<=w;i++){
     const z=Math.round(i*i*2/(w*w))
     r(x+i,y+1,1,h-z,i<1-w?'#c9814a':i<w?sail:'#f2ce87')
     r(x+i,y+h-z,1,1,'#d59558')
   }
   if(flag){r(x,y+2,1,h-4,rust);r(x-2,y+Math.floor(h*.43),5,1,rust)}
 }
 if(diagonal&&!front)mast(6,-21,4,10,false)
 mast(diagonal?-4:0,front?-24:-22,diagonal?6:8,front?12:13,true)
 if(front)mast(diagonal?6:0,diagonal?-16:-12,diagonal?4:5,diagonal?10:6,false)
 g.restore()
}
