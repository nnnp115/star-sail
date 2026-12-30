"use strict";

// 海图投影与交互。静止时复用底图，船的位置始终按航程里程计算。
const globe=(()=>{
  const canvas=document.getElementById('ocean'),ctx=canvas.getContext('2d')
  const base=document.createElement('canvas'),b=base.getContext('2d')
  const {wrap}=navigation
  let lastHover=-2,lastPaint=-1,w,h,scale,ratio,cx=0,cy=12,zoom=1,dirty=true,targets=[],hover=-1,selection=null
  const stretch=1.35
  const coasts=atlas.shore.map(r=>{
    const path=new Path2D()
    let l=180,rgt=-180,lo=90,hi=-90
    for(let i=0;i<r.length;i+=2){
      const x=r[i]/100,y=r[i+1]/100
      path.lineTo(x,y);l=Math.min(l,x);rgt=Math.max(rgt,x);lo=Math.min(lo,y);hi=Math.max(hi,y)
    }
    path.closePath()
    return {path,l,rgt,lo,hi}
  })
  const rx=x=>w/2+(x-cx)*scale, ry=y=>h/2-(y-cy)*scale*stretch
  const px=x=>w/2+wrap(x-cx)*scale
  const seas=[[-41,23,'大 西 洋'],[-17,-30,'南 大 西 洋'],[79,-18,'印 度 洋'],[-143,5,'太 平 洋'],[156,20,'太平洋'],
    [-168,-45,'南 太 平 洋'],[0,57,'北海'],[17,35,'地中海'],[63,12,'阿拉伯海'],[88,13,'孟加拉湾'],[114,14,'南海'],
    [-73,15,'加勒比海'],[134,39,'日本海'],[-89,25,'墨西哥湾'],[34,43,'黑海'],[126,28,'东海']]
  const lands=[[-103,45,'北美洲'],[-59,-9,'南美洲'],[17,8,'非洲'],[23,51,'欧洲'],[88,50,'亚洲'],[134,-25,'大洋洲']]
  const ridges=[
    [[-137,60],[-124,55],[-116,48],[-109,40],[-107,31],[-100,22]],
    [[-73,7],[-76,-8],[-69,-18],[-69,-31],[-71,-46]],
    [[-7,31],[1,34],[8,35]],[[33,12],[37,5],[35,-6]],
    [[6,45],[11,47],[15,47]],[[9,60],[15,65]],
    [[40,40],[52,34],[62,34]],[[71,36],[79,32],[86,29],[95,30],[101,27]],
    [[83,48],[91,50],[100,51]],[[131,61],[149,62],[164,65]],[[148,-24],[149,-34]]]
  function size(){
    const a=canvas.getBoundingClientRect()
    if(!a.width)return
    w=a.width;h=a.height;ratio=Math.max(1.5,Math.min(2,devicePixelRatio))
    base.width=canvas.width=Math.round(w*ratio)
    base.height=canvas.height=Math.round(h*ratio)
    for(const c of [ctx,b])c.setTransform(ratio,0,0,ratio,0,0)
    camera(cx,cy,zoom)
  }
  function camera(x,y,z){
    cx=wrap(x);zoom=clamp(z,1,100)
    scale=w/360*zoom
    const half=h/scale/stretch/2
    cy=half>78?11:clamp(y,-64+half,86-half)
    dirty=true
    $('magnification').textContent=(zoom<10?+zoom.toFixed(1):Math.round(zoom))+'×'
  }
  function fit(path,detail=false){
    const x=path.map(p=>p.x),y=path.map(p=>p.y)
    const left=Math.min(...x),right=Math.max(...x),top=Math.max(...y),bottom=Math.min(...y)
    const z=Math.min(detail?40:11,360*.74/Math.max(1,right-left),360*h/w*.65/stretch/Math.max(1,top-bottom))
    camera((left+right)/2,(top+bottom)/2,Math.max(z,1))
  }
  function frameRoute(r){
    fingers.clear();canvas.style.cursor='grab'
    selection=r;hover=-1
    if(r)fit(r.path,true)
    else camera(0,11,1)
  }
  function region(list){
    if(!list.length)return
    const first=harbors[list[0]]
    const pts=list.map(i=>({x:first.x+wrap(harbors[i].x-first.x),y:harbors[i].y}))
    fit(pts)
  }
  function ink(c,color,weight=1){
    c.strokeStyle=color;c.lineWidth=weight;c.stroke()
  }
  function line(c,x,y,u,v){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function circle(c,x,y,r){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  }
  function coast(){
    const land=new Path2D()
    for(let copy=-1;copy<=1;copy++){
      const off=360*copy
      const transform=new DOMMatrix([scale,0,0,-scale*stretch,rx(off),ry(0)])
      for(const c of coasts){
        if(rx(c.rgt+off)<-12||rx(c.l+off)>w+12||ry(c.hi)>h+12||ry(c.lo)<-12)continue
        land.addPath(c.path,transform)
      }
    }
    b.lineJoin='round'
    for(const [width,color] of [[19,'#1d81955c'],[12,'#2fa4a561'],[6,'#62c4b786'],[2.6,'#a9f1ca']]){
      b.strokeStyle=color;b.lineWidth=width;b.stroke(land)
    }
    const sand=b.createLinearGradient(0,0,w*.17,h)
    for(const [stop,color] of [[0,'#c9a26a'],[.3,'#f6d496'],[.53,'#e3b776'],[.8,'#f9d497'],[1,'#bf8a54']])sand.addColorStop(stop,color)
    b.fillStyle=sand;b.fill(land)
    b.save();b.clip(land)
    for(const [width,color] of [[10,'#a66b3638'],[5,'#d69451'],[2,'#ffebae']]){
      b.lineWidth=width;b.strokeStyle=color;b.stroke(land)
    }
    b.strokeStyle='#88592523';b.lineWidth=.65
    for(let j=-h;j<w;j+=5)line(b,j,0,j+h,h)
    let seed=41
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    b.fillStyle='#a1723855'
    for(let i=0;i<w*h/84;i++)b.fillRect(rand()*w,rand()*h,1.4,.85)
    for(const chain of ridges)for(let i=1;i<chain.length;i++){
      const [x,y]=chain[i-1],[u,v]=chain[i]
      const count=Math.ceil(Math.hypot(x-u,y-v)*scale/10)
      for(let k=0;k<count;k++){
        const X=px(x+(u-x)*k/count)+rand()*6,Y=ry(y+(v-y)*k/count)+rand()*6
        if(X<-15||X>w+15||Y<-15||Y>h+15)continue
        const a=3+rand()*6
        b.beginPath();b.moveTo(X-a,Y);b.lineTo(X,Y-a*1.28);b.lineTo(X+a,Y)
        b.fillStyle='#ffdc97';b.fill();ink(b,'#996238aa',.8)
        b.lineTo(X+1,Y-2);b.lineTo(X,Y-a*1.28);b.fillStyle='#a0663da6';b.fill()
      }
    }
    b.restore()
    b.lineWidth=.9;b.strokeStyle='#805731';b.stroke(land)
  }
  function background(){
    const sea=b.createLinearGradient(0,0,0,h)
    sea.addColorStop(0,'#0b3655');sea.addColorStop(.52,'#096184');sea.addColorStop(1,'#0b3659')
    b.fillStyle=sea;b.fillRect(0,0,w,h)
    b.strokeStyle='#79d4d937';b.lineWidth=.9
    for(let y=9;y<h;y+=18)for(let x=(y*77)%43;x<w;x+=43){
      b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+3,y+3,x+6,y);b.quadraticCurveTo(x+9,y+3,x+12,y);b.stroke()
    }
    for(const [a,d] of [[-38,-18],[78,-23],[-137,10]]){
      const x=px(a),y=ry(d)
      b.strokeStyle='#97dac72c';b.lineWidth=.72
      for(let j=0;j<16;j++)line(b,x,y,x+w*2*Math.sin(j*Math.PI/8),y+w*2*Math.cos(j*Math.PI/8))
      for(let j=1;j<=3;j++){circle(b,x,y,j*42);b.stroke()}
    }
    coast()
    const grid=[.25,.5,1,2,5,10,15,30,45,60].find(v=>v*scale>=w/16)
    b.textAlign='center';b.textBaseline='middle';b.font='10px Georgia,serif'
    b.fillStyle='#b3e1daae';b.strokeStyle='#a8e3d73d';b.lineWidth=.8
    for(let x=Math.ceil((cx-180/zoom)/grid)*grid;rx(x)<=w;x+=grid){
      line(b,rx(x),0,rx(x),h)
      b.fillText(Math.abs(wrap(x))+'°'+(wrap(x)<0?'W':'E'),rx(x),10)
    }
    for(let y=-90;y<90;y+=grid){
      if(ry(y)<0||ry(y)>h)continue
      b.strokeStyle=y===0?'#f8d58a88':'#a8e3d73d';line(b,0,ry(y),w,ry(y))
    }
    const type=w<530?10:14
    for(const [x,y,label] of lands){
      if(zoom>4)break
      b.fillStyle='#6e492e';b.font='bold '+type+'px "Noto Serif CJK SC",serif'
      b.fillText(label,px(x),ry(y))
    }
    for(const [i,[x,y,label]] of seas.entries()){
      if(i>5&&zoom<4||i<6&&zoom>5)continue
      b.font='bold '+type+'px "Noto Serif CJK SC",serif'
      b.fillStyle='#a1dce4bd';b.fillText(label,px(x),ry(y))
    }
    // 罗盘玫瑰
    b.save();b.translate(w<520?32:51,h-(w<520?32:50))
    b.scale(w<520?.64:1,w<520?.64:1)
    for(const r of [23,28,30]){circle(b,0,0,r);ink(b,'#f3d088ab',1)}
    for(let j=0;j<8;j++){
      const a=j%2?-23:-35
      for(const s of [-1,1]){
        b.beginPath();b.moveTo(0,0);b.lineTo(s*5,-5);b.lineTo(0,a);b.closePath()
        b.fillStyle=s===1?'#fce09a':'#a77636';b.fill();ink(b,'#47341c',.8)
      }
      b.rotate(Math.PI/4)
    }
    b.font='bold 13px Georgia';b.fillStyle='#ffdb88';b.fillText('N',0,-42);b.restore()
    dirty=false
  }
  function drawRoute(r,t){
    const offset=360*Math.round((cx-r.path[Math.floor(r.path.length/2)].x)/360)
    for(const d of [offset-360,offset,offset+360]){
      ctx.beginPath()
      for(const p of r.path)ctx.lineTo(rx(p.x+d),ry(p.y))
      ink(ctx,'#281d22bc',4.3);ctx.setLineDash([6,4]);ink(ctx,'#fff3bb',2.5);ctx.setLineDash([])
      if(t>0){
        ctx.beginPath()
        for(const p of r.path){if(p.t>t)break;ctx.lineTo(rx(p.x+d),ry(p.y))}
        const p=navigation.position(r.path,t);ctx.lineTo(rx(p.x+d),ry(p.y));ink(ctx,'#ffaf37',3)
      }
    }
  }
  let following=true
  function centerShip(s,initial=false){
    hover=-1;following=true;selection=null
    camera(s.x,s.y,initial?10:Math.max(zoom,8))
  }
  function followShip(){
    following=true
    if(S.sea&&(zoom<4||Math.abs(px(S.sea.x)-w/2)>w*.35||Math.abs(ry(S.sea.y)-h/2)>h*.35))centerShip(S.sea)
  }
  function track(s){
    if(!following)return
    if(Math.abs(px(s.x)-w/2)>w*.22||Math.abs(ry(s.y)-h/2)>h*.21)camera(s.x,s.y,zoom)
  }
  function wake(s){
    ctx.save()
    ctx.beginPath()
    let prev
    for(const p of [...s.trail,s]){
      const x=px(p.x),y=ry(p.y)
      if(!prev||Math.abs(prev.x-x)>w/2)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
      prev={x,y}
    }
    ink(ctx,'#04273477',4);ctx.setLineDash([3,4]);ink(ctx,'#97fbef',2)
    if(s.aim){
      const x=px(s.x)+wrap(s.aim.x-s.x)*scale,y=ry(s.aim.y)
      ctx.strokeStyle='#ffed9e';ctx.lineWidth=1.6;ctx.setLineDash([7,7])
      line(ctx,px(s.x),ry(s.y),x,y);ctx.setLineDash([])
      circle(ctx,x,y,6);ink(ctx,'#ffdf9a',2)
      line(ctx,x-10,y,x+10,y);line(ctx,x,y-10,x,y+10)
    }
    ctx.restore()
  }
  function captain(s,small){
    const x=px(s.x),y=ry(s.y)
    const time=reduced?0:clock
    if(s.fog){
      const mist=ctx.createRadialGradient(x,y,10,x,y,Math.max(w/2,h/2))
      mist.addColorStop(0,'#ccedea28');mist.addColorStop(1,'#c6d9dcdf')
      ctx.fillStyle=mist;ctx.fillRect(0,0,w,h)
    }
    ctx.save();ctx.translate(x,y)
    const a=s.angle*Math.PI/180,dx=Math.sin(a)/Math.cos(s.y*Math.PI/180),dy=-Math.cos(a)*stretch
    const radius=small?29:42
    circle(ctx,0,0,radius)
    ctx.fillStyle='#072e402c';ctx.fill();ink(ctx,'#d7f3ee77',1)
    ctx.save();ctx.rotate(Math.atan2(dx,-dy))
    if(s.moving){
      for(let i=0;i<7;i++){
        const t=(time*1.6+i/7)%1
        ctx.globalAlpha=1-t
        ctx.strokeStyle='#e4fff9';ctx.lineWidth=2
        for(const k of [-1,1])line(ctx,k*(5+t*12),t*60,k*(7+t*12),t*60+4)
      }
    }
    ctx.globalAlpha=1
    ctx.beginPath();ctx.moveTo(0,-radius-12);ctx.lineTo(7,-radius+4);ctx.lineTo(0,-radius);ctx.lineTo(-7,-radius+4);ctx.closePath()
    ctx.fillStyle='#ffdd67';ctx.fill();ink(ctx,'#4b2c16',1.6);ctx.restore()
    if(fleet.sailing())fleetArt.escort(ctx,dx,dy,small?.68:1,time)
    const sc=small ? .29 : .415
    ctx.translate(0,sc*55);ctx.scale(sc,sc);sailingShip(ctx,time,s.angle)
    ctx.restore()
  }
  function draw(){
    if(!w)return
    const free=!!trip.manual,s=S.sea
    if(free)track(s)
    if(!dirty&&trip.phase==='map'&&lastHover===hover&&(reduced||clock-lastPaint<.085))return
    lastPaint=clock;lastHover=hover
    if(dirty)background()
    ctx.drawImage(base,0,0,w,h)
    const sailing=!free&&trip.phase!=='map', r=free?null:sailing?trip.route:selection
    if(free)wake(s)
    if(r)drawRoute(r,sailing?trip.progress:0)
    const here=harbors[S.port],small=w<530
    const labelSize=small?11:13
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold '+labelSize+'px "Noto Sans CJK SC",sans-serif'
    const used=free?[[w-58,0,w,213],[w*.12,h-43,w*.88,h],[px(s.x)-27,ry(s.y)-36,px(s.x)+27,ry(s.y)+30]]:trip.phase==='map'?[[w-55,0,w,211],[w-134,h-38,w,h]]:[[w-134,h-38,w,h]]
    function label(id,color,force=false,below=false){
      const p=harbors[id],x=px(p.x),y=ry(p.y)
      if(x<0||x>w||y<0||y>h)return
      const name=p.name, a=ctx.measureText(name).width+14, v=labelSize+9
      const bounds=below?[[0,12],[10,-v/2],[-10,-v/2],[0,-v-11]]:[[0,-v-9],[0,10],[10,-v/2],[-10,-v/2]]
      for(const [u,d] of bounds){
        const X=clamp(x+u-(u<0?a:u>0?0:a/2),3,w-a-3),Y=y+d
        if(Y<3||Y+v>h-3||used.some(z=>!(X>z[2]+4||X+a<z[0]-4||Y>z[3]+2||Y+v<z[1]-2)))continue
        if(!force&&targets.some(q=>q.id!==id&&q.x>X-5&&q.x<X+a+5&&q.y>Y-5&&q.y<Y+v+5))continue
        used.push([X,Y,X+a,Y+v])
        ctx.fillStyle=force?'#0a1f32fa':'#08243cdd'
        ctx.beginPath();ctx.roundRect(X,Y,a,v,4);ctx.fill();ink(ctx,color,force?1.4:.8)
        ctx.fillStyle=color;ctx.fillText(name,X+a/2,Y+v/2)
        targets.push({x:X,y:Y,id,a,v})
        break
      }
    }
    targets=[]
    const marked=[]
    harbors.forEach((p,id)=>{
      const x=px(p.x),y=ry(p.y)
      if(x<0||x>w||y<0||y>h)return
      const major=(free?id===s.goal:id===S.port)||id===hover||id===r?.id
      const active=free||!sailing&&!r&&voyageUI.matches(id)
      const radius=major?5.4:Math.min(4.6,(small?2:2.8)+zoom*.27)
      ctx.globalAlpha=!major&&!active ? .53 : 1
      const tint=free?realms.hostile(id)?'#ff765c':null:voyageUI.political()?realms.nation(realms.owner(id)).color:null
      ctx.fillStyle=tint||(major?'#ffb136':active?(S.visited.includes(id)?'#83ffff':p.supply?'#8aefba':'#fff1bf'):'#708da9')
      ctx.beginPath()
      if(p.supply){ctx.rect(x-radius,y-radius,radius*2,radius*2)}
      else ctx.arc(x,y,radius,0,Math.PI*2)
      ctx.fill();ink(ctx,'#102d40',1.3)
      ctx.globalAlpha=1
      if(expedition.active(id)&&(active||major)){
        ctx.beginPath()
        for(const dx of [-1,1]){
          ctx.moveTo(x+dx*4,y-15);ctx.lineTo(x-dx*4,y-7)
        }
        ink(ctx,'#48231c',4);ink(ctx,'#ffd154',2)
      }
      if(major)marked.push({x,y})
      if(!sailing&&(r||active||id===S.port))targets.push({x,y,id})
    })
    for(const p of marked){circle(ctx,p.x,p.y,8);ink(ctx,'#ffdb76',2)}
    if(hover>=0&&!sailing)label(hover,'#fff4c6',true)
    if(r&&r.id!==hover)label(r.id,'#ffe098',true)
    if(free){
      flotilla.paint(ctx,px,ry,w,h,used)
      if(s.goal>=0&&s.goal!==hover)label(s.goal,'#ffe196',true)
      for(const {id} of targets.slice())if(id!==hover&&id!==s.goal&&used.length<18&&zoom>2)label(id,'#fff3ce')
      if(s.pursuit){
        const d=clamp((s.pursuit-s.miles)/36,0,1)
        const x=px(s.x),y=ry(s.y)
        const side=x<w/2?1:-1
        ctx.save()
        ctx.translate(x+side*(37+d*(small?49:86)),y+(y<h/2?31:-24))
        ctx.scale(side*.42,.42)
        navalArt.ship(ctx,0,0,1,0,reduced?0:clock,1,0,realms.rival())
        ctx.restore()
      }
      captain(s,small);return
    }
    if(hover!==S.port)label(S.port,'#ffda7d',true,true)
    if(!sailing&&!r){
      const names=zoom<2.4?['里斯本','开普敦','马尼拉','檀香山','里约热内卢','长崎','悉尼','纽约','果阿','亚丁','布宜诺斯艾利斯','旧金山','伦敦','上海']:[]
      let ids=names.map(s=>ports.indexOf(s))
      if(zoom>=2.4)ids=voyageUI.ids
      for(const id of ids){
        if(id<0||id===hover||id===S.port||!voyageUI.matches(id))continue
        if(used.length>Math.max(small?6:10,Math.min(32,zoom*4)))break
        label(id,'#fff1c9')
      }
    }
    const ship=sailing?navigation.position(r.path,trip.progress):here
    ctx.save();ctx.translate(px(ship.x),ry(ship.y)-3)
    const sc=small ? .215 : .305
    if(fleet.sailing()&&sailing){
      const other=navigation.position(r.path,Math.min(1,trip.progress+.0002))
      fleetArt.escort(ctx,other.x-ship.x,(ship.y-other.y)*stretch,small?.53:.78,reduced?0:clock)
    }
    ctx.scale(sc,sc);vessel(ctx,0,0,reduced?0:clock,ship.left);ctx.restore()
  }
  function adjust(factor,x=w/2,y=h/2){
    const z=clamp(zoom*factor,1,100),d=1-zoom/z
    camera(cx+(x-w/2)*d/scale,cy-(y-h/2)*d/scale/stretch,z)
  }
  const fingers=new Map()
  let dragging=false,origin=null
  const pos=e=>{const a=canvas.getBoundingClientRect();return {x:e.clientX-a.left,y:e.clientY-a.top}}
  function near(p,radius){
    let best=radius,id=-1
    for(const q of targets){
      if(q.a){if(p.x>=q.x&&p.x<=q.x+q.a&&p.y>=q.y&&p.y<=q.y+q.v)return q.id;continue}
      const d=Math.hypot(p.x-q.x,p.y-q.y)
      if(d<best){id=q.id;best=d}
    }
    return id
  }
  const interactive=()=>(trip?.phase==='map'||trip?.phase==='free')&&!dialog.open
  canvas.onpointerdown=e=>{
    if(!interactive()||e.button!==0)return
    const p=pos(e)
    if(!fingers.size){origin=p;dragging=false}else dragging=true
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p)
  }
  canvas.onpointermove=e=>{
    if(!interactive())return
    const p=pos(e),old=fingers.get(e.pointerId)
    if(!old){
      hover=near(p,10);canvas.style.cursor=hover>=0||trip.manual&&flotilla.hit(p)>=0?'pointer':'grab';return
    }
    fingers.set(e.pointerId,p)
    if(!dragging&&Math.hypot(origin.x-p.x,origin.y-p.y)<5)return
    dragging=true;hover=-1
    if(trip.manual)following=false
    if(fingers.size===1)camera(cx+(old.x-p.x)/scale,cy+(p.y-old.y)/scale/stretch,zoom)
    else{
      const q=Array.from(fingers.values()).find(a=>a!==p)
      const d=Math.hypot(old.x-q.x,old.y-q.y)
      if(d>5)adjust(Math.hypot(p.x-q.x,p.y-q.y)/d,(p.x+q.x)/2,(p.y+q.y)/2)
    }
  }
  canvas.onpointerup=e=>{
    if(!fingers.delete(e.pointerId)||dragging||!interactive())return
    const p=pos(e),id=near(p,e.pointerType==='touch'?17:11)
    if(trip.manual){
      const boat=flotilla.hit(p)
      if(boat>=0&&id<0)return flotilla.actions('see'+boat)
      helm.aim({x:wrap(cx+(p.x-w/2)/scale),y:cy-(p.y-h/2)/scale/stretch},id);return
    }
    if(id>=0)destination(id)
    else if(zoom<100)adjust(2,p.x,p.y)
  }
  canvas.onpointercancel=e=>fingers.delete(e.pointerId)
  canvas.onpointerleave=()=>{hover=-1}
  canvas.onwheel=e=>{
    if(!interactive())return
    e.preventDefault()
    const {x,y}=pos(e);adjust(e.deltaY<0?1.42:1/1.42,x,y)
  }
  new ResizeObserver(size).observe(canvas)
  function control(key){
    if(trip?.manual&&key==='home')return centerShip(S.sea)
    if(trip?.manual&&key==='reset')following=false
    if(key==='home')camera(harbors[S.port].x,harbors[S.port].y,8)
    if(key==='reset')camera(0,11,1)
    if(key==='route')frameRoute(selection)
    if(key==='plus'||key==='minus')adjust(key==='plus'?1.8:1/1.8)
    hover=-1
  }
  return {draw,size,frameRoute,region,control,centerShip,followShip}
})()
