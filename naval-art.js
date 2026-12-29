"use strict";

// 以低分辨率绘制整幅海景。陆地、云层、船、浪花与炮弹使用各自的坐标。
const navalArt=(()=>{
 const W=480,H=154,horizon=91
 const paint=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
 function line(g,x,y,u,v,c){
   const n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
   for(let i=0;i<=n;i++)paint(g,x+i*(u-x)/n,y+i*(v-y)/n,1,1,c)
 }
 function disk(g,x,y,r,c){
   for(let i=-r;i<=r;i++){
     const a=Math.floor(Math.sqrt(r*r-i*i))
     paint(g,x-a,y+i,2*a+1,1,c)
   }
 }
 function mix(a,b,t){
   return 'rgb('+a.map((n,i)=>Math.round(n*(1-t)+b[i]*t)).join(',')+')'
 }
 function rnd(i){return (Math.sin(i*15.07+35)*347.3%1+1)%1}
 const palette=[
  ['#922f35','#fb7450','#ffb45d','#4e1f32'],
  ['#373774','#8071cb','#c7b3fc','#2b2047'],
  ['#182138','#49506a','#ccc7a7','#111426']
 ]
 function skyline(){
   const sky=document.createElement('canvas');sky.width=W;sky.height=H
   const g=sky.getContext('2d'),r=(...a)=>paint(g,...a)
   for(let j=0;j<=horizon;j+=2){
     const c=j<48?mix([43,67,113],[230,114,105],j/48):mix([233,118,99],[255,214,121],(j-48)/44)
     r(0,j,W,2,c)
   }
   disk(g,236,68,40,'#ffbd6848');disk(g,236,68,32,'#ffda7380')
   disk(g,236,68,26,'#fff4a5');disk(g,236,68,22,'#fffacb')
   for(let i=0;i<148;i++){
     const x=rnd(i)*W,y=rnd(i+90)*86
     r(x,y,3+~~(22*rnd(i*3)),1,i%3?'#ffd59038':'#e3707848')
   }
   for(let i=0;i<26;i++){
     const x=rnd(i*3+1402)*550-40, y=6+~~(rnd(i+187)*62)
     const light=y>38
     for(let k=0;k<9;k++){
       const h=~~(Math.sin(k/9*Math.PI)*rnd(i*2+k)*11+1)
       r(x+k*6,y-h,9,h+1,light?'#dc7376':'#77507d')
       r(x+k*6+1,y,9,2,light?'#ffaa73':'#c67787')
     }
     r(x-9,y+2,78,1,light?'#ffda88':'#eb8a7c')
   }
   for(let x=0;x<W;x++){
     const z=Math.min(x,W-x)
     const h=Math.max(0,Math.round((1-z/222)*(24+11*Math.sin(x*.08)+6*Math.cos(x*.34)+rnd(x)*3)))
     r(x,92-h,1,h,'#a36077')
     const near=Math.max(0,Math.round((1-z/106)*(36+9*Math.cos(x*.11)+4*rnd(x))))
     r(x,92-near,1,near,'#463858')
     if(x%5===0&&near>6)r(x,92-near,1,6,'#8a5160')
   }
   for(let i=0;i<18;i++){
     const x=405+i*5,y=87-~~(i*.8+rnd(i)*12)
     r(x,y,8,92-y,'#302c49'); r(x+2,y+2,1,2,'#ffba65')
     if(i%3===0)for(let j=0;j<5;j++)r(x+j,y-j,9-2*j,1,'#302c49')
   }
   for(const x of [12,28,42]){
     const y=26+~~(x*.9)
     r(x,y,4,54-y,'#332945');r(x-1,y-1,6,1,'#27273f')
     r(x+1,y-5,2,4,'#ffdd83');r(x-1,y-6,6,2,'#3c2946')
     r(x+2,y-10,1,5,'#35233f')
   }
   for(let j=0;j<H-horizon;j++){
     const c=j<11?mix([203,122,104],[61,107,137],j/11):mix([56,106,137],[10,32,58],(j-11)/52)
     r(0,j+horizon,W,1,c)
   }
   return sky
 }
 let bg
 function waves(g,t){
   if(!bg)bg=skyline()
   g.drawImage(bg,0,0)
   for(let j=0;j<67;j++){
     const y=horizon+j
     if(j%3!==2){
       const size=Math.floor(6+rnd(j+~~(t*5))*18+j*.33)
       paint(g,235-size+Math.sin(j+t*2)*7,y,size*2,1,j%3?'#ffe48bac':'#ffb679ad')
     }
     for(let i=0;i<11;i++){
       const a=i*67+j,x=rnd(a)*480+(3+j*.1)*Math.sin(i+j*.4+t*1.4)
       paint(g,x,y,3+~~(rnd(a+550)*16),1,a%3===0?'#10294760':a%3===1?'#ffdcaa52':'#9dc5cc50')
     }
   }
   for(let i=0;i<5;i++){
     const x=193+(i*71+t*5)%102,y=23+Math.sin(i*11+t*.45)*11
     const dy=Math.round(Math.cos(i+t*4)*1.4)-1
     for(const d of [-1,1])line(g,x,y,x+d*3,y+dy,'#553e5b')
   }
 }
 function ship(g,x,y,enemy,type,t,health,flash,rival=-1){
   const [edge,cloth,light,dark]=enemy&&rival>=0?['#472949',realms.nation(rival).color,'#fff0bc','#25203c']:enemy?palette[type]:['#cf8549','#fff2c2','#fffbdc','#954833']
   const ink='#20192e',trim=enemy?'#e19757':'#ffcb65',wood=enemy?'#633345':'#9d4728'
   g.save();g.translate(Math.round(x),Math.round(y));g.scale(enemy?-1:1,1)
   const r=(...a)=>paint(g,...a),l=(...a)=>line(g,...a)
   // 船索与斜桅
   l(-47,-21,-8,-95,ink);l(60,-28,22,-75,ink);l(-37,-78,-8,-94,ink);l(-8,-94,22,-75,ink)
   l(30,-15,63,-31,ink);l(30,-14,63,-30,trim)
   for(let j=0;j<23;j++){
     r(28+j,-59+j*1.5,1,Math.max(1,34-j),j%8===0?edge:cloth)
     if(j>5)r(28+j,-25+j*.42,1,1,edge)
   }
   function mast(x,top,w,h,main){
     r(x-1,top-10,3,-top-7,ink);r(x,top-6,1,-top-12,wood)
     for(let i=0;i<16;i++){
       const y=top-10+(health<=0?7:0)+Math.round(1.25*Math.sin(t*4+i*.33))
       r(x-1-i,y,1,7-(i>=11?~~((i-10)*.7):0),health<=0?'#fff4d8':enemy&&rival>=0?cloth:enemy?'#151528':'#da3c28')
       r(x-1-i,y,1,1,health<=0?'#fffdee':enemy?'#65334a':'#ff8650')
     }
     for(let k=0;k<2;k++){
       const a=x-8+k*16
       l(a,-16,x,top+6,'#462a36');l(a+(k?5:-5),-16,x,top+6,ink)
       for(let j=0;j<8;j++)r(a+~~((x-a)*j*.075)-2,-20-j*4,4,1,'#342039')
     }
     function sail(y,b,len,badge){
       r(x-b-2,y-1,2*b+5,2,ink);r(x-b-1,y,2*b+2,1,trim)
       for(let i=1;i<len;i++){
         const u=i/len,shift=Math.round(Math.sin(u*Math.PI)*3)
         const left=x-b+shift
         r(left,y+i,2*b,1,dark)
         r(left+1,y+i,2*b-2,1,u>.85?edge:cloth)
         r(left+1,y+i,3,1,edge);r(left+4,y+i,2,1,light)
         r(left+2*b-3,y+i,1,1,edge)
         if(u<.85)for(let j=7;j<2*b-4;j+=6)r(left+j,y+i,1,1,'#86473627')
       }
       r(x-b,y+len,2*b,1,dark)
       if(badge){
         const y0=y+~~(len*.48)
         if(enemy&&rival>=0){
           for(let j=-7;j<=7;j++){
             const w=7-Math.abs(j)
             r(x+2-w,y0+j,w*2+1,1,dark)
           }
           r(x+1,y0-5,3,11,'#ffdd77');r(x-3,y0-1,11,3,'#ffdd77')
           r(x+1,y0-1,3,3,'#ffffff')
         }else if(enemy){
           for(const d of [-1,1]){
             l(x+2-8*d,y0-6,x+2+8*d,y0+7,'#ffe4af')
             l(x+2-8*d,y0-5,x+2+8*d,y0+8,'#ffe4af')
           }
           disk(g,x+2,y0-1,6,ink);disk(g,x+2,y0-1,5,'#ffeaba')
           r(x-1,y0+3,7,3,'#ffeaba');r(x-2,y0-2,3,3,ink);r(x+4,y0-2,3,3,ink)
           r(x+2,y0+1,1,2,ink)
         }else{
           for(let j=-9;j<=9;j++){
             const b=~~(9/(Math.abs(j)+1))
             r(x+2-b,y0+j,2*b+1,1,'#b1342c')
           }
           disk(g,x+2,y0,3,'#f2a337');r(x+1,y0-1,3,3,'#fff3ae')
         }
       }
     }
     sail(top,w-3,~~(h*.65),false)
     r(x-4,top+~~(h*.65)+1,9,3,ink)
     sail(top+~~(h*.65)+5,w,h,main)
   }
   mast(-35,-65,10,18,false);mast(21,-74,12,22,false);mast(-8,-88,15,29,true)
   // 舷窗、尾楼、炮口与镶边
   for(let i=0;i<19;i++){
     const a=-49+Math.floor(i*.7),b=48-Math.floor(i*i*.052)
     r(a,i-18,b-a,1,ink)
     r(a+2,i-18,b-a-5,1,i<9?wood:'#51273a')
     if([1,9,13].includes(i))r(a+1,i-18,b-a-2,1,trim)
   }
   r(-50,-29,24,12,ink);r(-51,-29,25,2,trim);r(-48,-26,21,8,wood)
   for(let i=0;i<4;i++)r(-46+i*5,-25,3,4,'#ffcb65')
   r(32,-22,16,5,ink);r(31,-23,18,2,trim)
   for(let i=-38;i<=34;i+=9){r(i,-15,6,5,ink);r(i+1,-14,4,1,'#996473')}
   for(let i=0;i<8;i++)r(-26+i*8,-20,2,3,ink)
   r(-26,-21,60,1,trim)
   if(enemy&&type>0){
     r(-45,-34,15,4,ink);r(-46,-35,17,1,trim)
     for(let i=0;i<4;i++)r(-44+i*4,-33,2,2,'#ffb859')
     if(type===2){
       r(-38,-10,72,1,trim)
       for(let k=-35;k<33;k+=8){r(k,-8,4,3,ink);r(k+1,-7,2,1,'#d4a57c')}
     }
   }
   if(health<.55){
     for(let j=0;j<(health<.28?22:10);j++){
       const k=(j*7+t*12)%39
       disk(g,(j%2?-31:24)-k*.34,-19-k,2+~~(k*.12),k<6?'#ff9434':k<11?'#cd4939':'#443548a8')
     }
   }
   if(flash>0)disk(g,13,-16,Math.round(flash*14),'#ffe8a8c4')
   g.restore()
 }
 function blast(g,start,end,f){
   const x=start+(end-start)*Math.min(1,f/.62)
   const y=102-29*Math.sin(Math.min(1,f/.62)*Math.PI)
   if(f<.62){
     disk(g,x,y,3,'#442033');disk(g,x,y,2,'#fff18d')
     paint(g,x-1,y-1,2,2,'#ffffff')
   }
   for(let j=0;j<17;j++){
     if(f<.48)disk(g,start+(rnd(j)-.5)*27,103-30*f*rnd(77+j),~~((.49-f)*12),j%3?'#ffe5ada0':'#fff9b1')
     if(f>.6){
       const d=(f-.6)*2.5,dx=(rnd(j+29)-.5)*45
       disk(g,end+dx*d,102-35*Math.sin(d*2.9)*rnd(11+j)+d*9,1+~~((1-d)*6),
         ['#fffbd6','#ffae3d','#fc6541','#f5b66b'][j%4])
     }
   }
 }
 function draw(canvas,t,b){
   const g=canvas.getContext('2d')
   waves(g,t)
   const d=b.result==='escape'?176:84+b.range*35,fx=b.fx
   const f=fx?Math.min(1,(performance.now()-fx.start)/fx.length):1
   const shift=fx?35*(fx.range-b.range)*(1-f)**2:0
   const left=240-d-shift,right=240+d+shift
   const fire=fx?.fire&&f<.5,counter=fx?.counter&&f>=.5&&f<1
   for(let i=0;i<=1;i++){
     const target=i?fire:counter,hp=i?b.enemy/b.max:b.hp/100
     const x=i?right:left,phase=i?f*2:f*2-1
     const hit=target&&phase>.6?Math.sin((phase-.6)*7.85):0
     const y=117+Math.sin(t*2+i*3)*1.5+(hp<=0?5:0)
     for(let j=0;j<14;j++)paint(g,x-41+j*2+4*Math.sin(t*2+j),y+j,80-j*4,1,'#0b213db0')
     ship(g,x+hit*7*(i?1:-1),y,i,b.kind,t,hp,hit,b.rival)
     for(let j=0;j<31;j++){
       const u=(j*11+t*16)%103
       paint(g,x+(i?u-50:50-u),y+1+Math.sin(j)*3,2+j%8,1,j%3?'#b7edf1ab':'#ffefc4')
     }
   }
   if(fleet.sailing())S.fleet.active.forEach((id,i)=>{
     const x=left+(i?47:-42)
     fleetArt.draw(g,id,x,i?130:137,.59,t)
     if(fire&&fx.volley){
       const a=f*2
       const px=x+18+(right-x-25)*a
       const py=121-a*25-65*a*(1-a)
       disk(g,px-3,py+1,2,'#ff9b3b');disk(g,px,py,2,'#fff4ad')
     }
   })
   if(fire)blast(g,left+35,right-11,f*2)
   if(counter)blast(g,right-35,left+11,f*2-1)
   for(let j=0;j<50;j++){
     const x=j*11-20,y=143+Math.sin(t*1.3+j*.84)*3
     paint(g,x,y,13,1,'#4a7e9f');paint(g,x+6,y+1,16,1,'#142d4d')
   }
 }
 return {draw,waves,ship}
})()
