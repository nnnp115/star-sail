"use strict";

// 海岸按两度网格编入索引。直接检查船走过的线段，快进时也不能穿过小岛。
const pilotage=(()=>{
 const grid=new Map()
 function cells(x1,y1,x2,y2,visit){
   for(let x=Math.floor(Math.min(x1,x2)/2);x<=Math.floor(Math.max(x1,x2)/2);x++)
     for(let y=Math.floor(Math.min(y1,y2)/2);y<=Math.floor(Math.max(y1,y2)/2);y++)
       if(visit(x*1000+y))return true
   return false
 }
 for(const ring of atlas.shore)for(let i=2;i<ring.length;i+=2){
   const line=[ring[i-2]/100,ring[i-1]/100,ring[i]/100,ring[i+1]/100]
   cells(...line,key=>{
     if(!grid.has(key))grid.set(key,[])
     grid.get(key).push(line)
   })
 }
 function clear(a,b){
   if(b.y>70||b.y< -60)return false
   const dx=navigation.wrap(b.x-a.x),dy=b.y-a.y
   function blocked(x){
     return cells(x,a.y,x+dx,b.y,key=>{
       for(const [l,m,r,n] of grid.get(key)||[]){
         const u=r-l,v=n-m,det=dx*v-dy*u
         if(Math.abs(det)<1e-12)continue
         const t=((l-x)*v-(m-a.y)*u)/det
         const s=((l-x)*dy-(m-a.y)*dx)/det
         if(t>=0&&t<=1&&s>=0&&s<=1)return true
       }
       return false
     })
   }
   if(blocked(a.x))return false
   if(a.x+dx>180)return !blocked(a.x-360)
   if(a.x+dx< -180)return !blocked(a.x+360)
   return true
 }
 const rad=Math.PI/180
 function offset(a,b){
   const x=navigation.wrap(b.x-a.x)*Math.cos(a.y*rad),y=b.y-a.y
   return {miles:Math.hypot(x,y)*60,angle:(Math.atan2(x,y)/rad+360)%360}
 }
 function nearest(s){
   let best=Infinity,id=-1,dock=-1,range=Infinity
   for(let i=0;i<harbors.length;i++){
     const d=offset(s,harbors[i]).miles
     if(d<best){id=i;best=d}
     if(d<=22&&d<range&&clear(s,harbors[i])){dock=i;range=d}
   }
   return {id,dock,best}
 }
 return {clear,offset,nearest}
})()

const helm=(()=>{
 const directions=['北','东北','东','东南','南','西南','西','西北']
 const direction=a=>directions[Math.round((a%360+360)/45)%8]
 const rad=Math.PI/180, {wrap}=navigation,{clear,offset,nearest}=pilotage
 let dock=-1,notice='',noticeTime=0,held=new Set(),paintAt=0
 function weather(s){
   const t=(S.day+s.part)*.56
   const wind=wrap((Math.abs(s.y)<27?255:75)+38*Math.sin(t+s.x*rad)+21*Math.sin(s.y*.35))
   const current=wrap(90+125*Math.sin(s.x*.044)+s.y*.7)
   const strength=Math.round(13+6*Math.cos(t*.8+s.x*.13))
   const speed=(6.8+strength*.19*Math.cos((wind-s.angle)*rad)+1.25*Math.cos((current-s.angle)*rad))*(s.slow>0||s.fog>0 ? .5 : 1)*(1+fleet.stats().speed/100)
   return {wind,current,strength,speed}
 }
 function message(text){
   notice=text;noticeTime=clock+4.5;paintAt=0
 }
 function halt(text,keep=false){
   const s=S.sea
   if(!s)return
   s.moving=false;held.clear()
   if(!keep){s.aim=null;s.watch.pilot=null}
   if(text)message(text)
   paintAt=0
 }
 function pause(){
   if(!S.sea)return
   halt('',true);save()
 }
 function start(goal=-1){
   if(S.sea)return
   if(!trip)chart()
   if(trip.phase!=='map')return
   const {x,y}=harbors[S.port]
   S.sea={x,y,angle:90,moving:false,aim:null,goal,days:0,part:0,miles:0,extra:0,rate:1,
     hunt:patrol.target()?.miles||0,next:125+Math.random()*75,trail:[{x,y}],slow:0,fog:0,pending:null,previous:S.lastEncounter||null}
   enterSea()
 }
 function enterSea(){
   const s=S.sea
   flotilla.init(s)
   closeBox();stop()
   s.moving=false
   trip={phase:'free',manual:true}
   $('shell').classList.add('charting','manual')
   $('voyage').hidden=false;$('book').hidden=true;$('passage').hidden=true
   $('helm').hidden=false
   $('return').dataset.act='helm:menu'
   $('return').innerHTML=icon('log')+'船务'
   $('mapTitle').textContent='自由航行'
   $('chartTip').textContent='方向键或 WASD 改向　·　空格收帆　·　E 靠港　·　点击海面定向'
   $('legend').hidden=true
   $('deckNote').hidden=false
   $('ocean').setAttribute('aria-label','自由航行，点击海面设定航向，WASD 或方向键掌舵，空格停船，E 靠港')
   const wheel=directions.map((d,i)=>{
     const a=i*45*rad
     return '<button data-act="helm:turn'+i+'" aria-label="向'+d+'航行" style="left:'+(50+39*Math.sin(a))+'%;top:'+(50-39*Math.cos(a))+'%"><span style="transform:rotate('+i*45+'deg)">▲</span></button>'
   }).join('')
   $('helm').innerHTML='<div id="pilot"><div class="deck-head"><b id="bearing"></b><span id="knots"></span></div>'+
     '<div id="seaPos"></div><div id="conditions"><span id="wind"></span><span id="tide"></span></div>'+
     '<div id="range"></div></div>'+
     '<div id="wheel"><i id="needle"></i>'+wheel+'<button id="anchor" data-act="helm:toggle"></button></div>'+
     '<div id="orders"><div class="paces">'+[.5,1,3].map((v,i)=>btn(['慢速','常速','快进'][i],'helm:rate'+v)).join('')+'</div>'+
     '<button class="btn" id="pin" data-act="helm:pin">标记港口</button>'+
     '<button class="btn primary" id="moor" data-act="helm:dock">靠港</button></div>'
   dock=nearest(s).dock
   message(s.miles?'已收帆，选择方向继续航行':'按方向键或点海面启航 · 空格收帆')
   globe.size();globe.centerShip(s,true)
   refresh();globe.draw();save()
   if(S.fight)return
   if(s.pending)encounters.present(s.pending)
   else if(dock===S.port&&(S.hull<20||!fuel()))menu()
   else if(dock<0&&(!fuel()||!S.hull))distress()
 }
 function exitSea(){
   held.clear()
   $('shell').classList.remove('manual')
   $('helm').hidden=true;$('helm').innerHTML=''
   $('return').dataset.act='backmap'
   $('mapTitle').textContent='世界海图'
   $('chartTip').textContent='拖动平移 · 滚轮缩放 · 点击港口规划航线'
   $('legend').hidden=false;$('deckNote').hidden=true
   $('ocean').setAttribute('aria-label','世界海图，拖动平移，滚轮或双指缩放。也可从港口名录选择目的地。')
   delete S.sea
   trip=null
   voyageUI.close()
 }
 function fuel(){return S.supplies+S.sea.extra}
 function eat(n){
   const s=S.sea,pack=Math.min(s.extra,n)
   s.extra-=pack;S.supplies=Math.max(0,S.supplies-(n-pack))
 }
 function elapse(days){
   const s=S.sea
   s.slow=Math.max(0,s.slow-days);s.fog=Math.max(0,s.fog-days)
 }
 function nextDay(){
   const s=S.sea
   S.day++;s.days++;eat(1)
   if(s.days%2===0)S.hull=Math.max(0,S.hull-1)
 }
 function land(i,rescue=false){
   const s=S.sea
   if(!rescue&&i!==nearest(s).dock)return
   closeBox()
   if(s.part>1e-8&&!rescue)nextDay()
   const refund=s.extra*depotRate()
   S.money+=refund
   if(refund)entry('退还未拆的远航干粮，收回 '+refund+' 金币。')
   const first=!S.visited.includes(i)
   if(first)S.visited.push(i)
   if(i!==S.port&&!rescue){S.rep+=first&&i>=3?5:2;S.voyages++}
   S.port=i;S.player={x:756,y:744,dir:2};S.room=-1
   const text=(rescue?'获救返港 · ':first?'首次到访':'靠泊')+ports[i]+' · '+Math.round(s.miles)+' 海里 · '+s.days+' 天'
   if(s.miles>0||rescue)entry(text)
   const result=flotilla.dock(s,i,rescue)
   const pay=crew.settle(s.days,rescue?2:0)
   exitSea();scene();update();toast(text+result+pay+expedition.hintAt(S.port));chime()
 }
 function menu(){
   const s=S.sea
   halt('',true)
   const at=nearest(s).dock,home=at===S.port,price=depotRate()
   const cost=Math.min(30,S.money)
   const gear=home?'<div class="dim">出发港整备 · 剩余远航干粮靠港时原价退回</div>'+
    options(opt('加装 10 份干粮','helm:pack',10*price+' 金币',fuel()>110||S.money<10*price),
     opt('领养船猫','helm:cat',S.cat?'已在船上':'40 金币 · 预防鼠患',S.cat||S.money<40),
     opt('青柠汁 × 1','helm:lime','8 金币 · 防治坏血病',S.money<8||S.lime>=9)):''
   const status=S.hull<20&&home?'耐久低于 20，靠港后请去造船厂修船。':!fuel()?'干粮耗尽，请补充干粮或靠港。':'点海面直航，碰到海岸会收帆。距锚地 22 海里内可按 E 靠港。'
   show(fleet.title()+' · 船务','<div class="notice">金币 '+S.money+'　补给 '+fuel()+'　耐久 '+S.hull+'<br>船猫 '+(S.cat?'在船':'无')+'　青柠汁 '+(S.lime||0)+'　出海 '+s.days+' 天'+(crew.wages()?'<br>船员日薪 '+crew.wages()+' 金币 · 预计靠港支付 '+crew.wages()*(s.days+Number(s.part>1e-8))+' 金币':'')+(fleet.sailing()?'<br>'+fleet.line():'')+'</div><p class="dim">'+status+'</p>'+gear+
    options(opt('船队瞭望','watch:open',s.watch.escort?'护航中':'交涉与追踪'),expedition.active(at)?opt('登陆探险','helm:explore',ports[at]):'',opt('查看航海记录','helm:log'),home?opt('靠回'+ports[S.port],'helm:dock'):opt('请求拖回'+ports[S.port],'helm:rescue','最多 '+cost+' 金币 · 2 天'),opt('回到甲板','helm:close')),'sail')
   save()
 }
 function distress(forced=false){
   halt('',true)
   const cost=Math.min(30,S.money)
   show('请求海上救援','<p>'+(forced?'是否发出求援信号？':S.hull<=0?'船体已无法继续航行。':'干粮已经用尽。')+' 救援船将用两天拖你回'+ports[S.port]+'，收取 '+cost+' 金币。货物保留。</p>'+
     row(forced?btn('取消','helm:close'):'',btn('接受救援','helm:tow','primary')),'anchor')
   if(!forced){trip.phase='distress';$('heading').querySelector('.close').remove()}
   save()
 }
 function shop(key){
   const s=S.sea
   if(nearest(s).dock!==S.port)return
   if(key==='pack'&&fuel()<=110&&S.money>=10*depotRate()){s.extra+=10;S.money-=10*depotRate()}
   else if(key==='cat'&&!S.cat&&S.money>=40){S.cat=true;S.money-=40}
   else if(key==='lime'&&(S.lime||0)<9&&S.money>=8){S.lime=(S.lime||0)+1;S.money-=8}
   else return
   menu();refresh()
 }
 function pins(){
   halt('',true)
   show('标记目的港','<div class="lookup"><input type="search" id="pinSearch" placeholder="港名、国家或地区" aria-label="查找航标"></div>'+
    '<p class="dim">按直线距离排列。标记只指示方位，航向由你控制。</p><div class="entries" id="pinList"></div>'+row(btn('清除航标','helm:unpin'),btn('返回','helm:close')),'map')
   const list=harbors.map((p,i)=>({p,i,d:offset(S.sea,p)})).sort((a,b)=>a.d.miles-b.d.miles)
   function populate(){
     const q=$('pinSearch').value.toLowerCase().trim()
     $('pinList').innerHTML=list.filter(({p})=>(p.name+' '+p.country+' '+p.alias+' '+p.region).toLowerCase().includes(q))
      .map(({p,i,d})=>opt(p.name+' · '+p.country,'helm:goal'+i,direction(d.angle)+' '+Math.round(d.miles)+' 海里')).join('')||'没有匹配的港口'
     $('pinList').scrollTop=0
   }
   $('pinSearch').oninput=populate;populate()
 }
 function autopilot(){
   directionTo(S.sea.angle,S.sea.aim,true);save()
 }
 function directionTo(angle,aim=null,keep=false){
   const s=S.sea
   if(!fuel()||!S.hull){if(dock>=0)return menu();return distress()}
   if(S.hull<20&&dock===S.port&&!s.miles)return menu()
   if(!keep)s.watch.pilot=null
   s.angle=(angle+360)%360;s.moving=true;s.aim=aim
   notice='';paintAt=0;globe.followShip()
 }
 function aim(p,id){
   const s=S.sea
   if(!s||dialog.open)return
   if(id>=0){p=harbors[id];s.goal=id}
   const d=offset(s,p)
   if(d.miles<1||id>=0&&id===nearest(s).dock){halt(id>=0?'已进入锚地，按 E 靠港':'已收帆');return}
   directionTo(d.angle,{x:p.x,y:p.y})
 }
 function action(key){
   const s=S.sea
   if(!s||s.pending)return
   if(key==='tow'){
     const cost=Math.min(S.money,30)
     S.money-=cost;S.day+=2;s.days+=2
     entry('救援船拖航，支出 '+cost+' 金币。')
     return land(S.port,true)
   }
   if(trip.phase==='distress')return
   if(key==='menu')return menu()
   if(key==='close'){closeBox();refresh();return}
   if(key==='log')return show('航海记录','<div class="entries">'+S.diary.map(m=>'<p>'+m+'</p>').join('')+'</div>'+row(btn('返回船务','helm:menu')),'log')
   if(key==='pin')return pins()
   if(key==='rescue')return distress(true)
   if(key==='explore'){
     const target=expedition.active(nearest(s).dock)
     if(target){land(target.at);if(!trip)expedition.action('land-'+target.id)}
     return
   }
   if(key==='dock'){
     const i=nearest(s).dock
     if(i>=0)land(i);else message('靠近港口至 22 海里内才能停靠')
     return
   }
   if(['pack','cat','lime'].includes(key))return shop(key)
   if(key==='toggle')s.moving?halt('已收帆',true):directionTo(s.angle,s.aim,true)
   if(key.startsWith('rate'))s.rate=Number(key.slice(4))
   if(key.startsWith('turn'))directionTo(Number(key.slice(4))*45)
   if(key.startsWith('goal')||key==='unpin'){
     s.goal=key==='unpin'?-1:Number(key.slice(4));s.aim=null
     closeBox();globe.centerShip(s)
     message(s.goal<0?'已清除航标':'已标记'+ports[s.goal]+'，请掌舵')
   }
   refresh();save()
 }
 function keyboard(k){
   if(k==='v')return flotilla.actions('open')
   if(k===' '||k==='escape'||k==='e'||k==='m'||k==='enter'){
     action(k===' '?'toggle':k==='escape'?'menu':k==='m'?'pin':'dock')
     return
   }
   if(['+','=','-'].includes(k)){globe.control(k==='-'?'minus':'plus');return}
   if(!['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return
   held.add(k)
   const has=(a,b)=>Number(held.has(a)||held.has(b))
   const dx=has('d','arrowright')-has('a','arrowleft'),dy=has('w','arrowup')-has('s','arrowdown')
   if(dx||dy)directionTo(Math.atan2(dx,dy)/rad)
 }
 function resolve(key,e,text,id,battleResult){
   const s=S.sea
   text+=flotilla.resolve(key,id,battleResult)
   if(key==='intercept'){s.intercepted=true;s.pursuit=0}
   if(key==='raider')s.hunt=patrol.target()?s.miles+180:0
   s.pending=null;s.previous=key;S.lastEncounter=key;trip.phase='free'
   if(e.days){elapse(e.days);nextDay()}
   if(e.food>0){
     const stow=Math.min(e.food,15-S.supplies)
     S.supplies+=stow;s.extra+=e.food-stow
   }
   if(e.food<0)eat(-e.food)
   if(e.lime)S.lime+=e.lime
   S.hull=Math.max(0,S.hull+(e.hull||0))
   S.money+=e.money||0;S.rep+=e.rep||0
   if(e.slow)s.slow=Math.max(s.slow,e.slow)
   if(e.fog)s.fog=e.fog
   entry(text);message(text);save();refresh()
   if((!fuel()||!S.hull)&&nearest(s).dock<0)distress()
 }
 function refresh(){
   const s=S.sea,near=nearest(s),wind=weather(s)
   dock=near.dock
   const id=s.goal>=0?s.goal:near.id,goal=offset(s,harbors[id])
   const angle=a=>'<i style="transform:rotate('+a+'deg)">↑</i>'
   $('bearing').innerHTML=angle(s.angle)+direction(s.angle)+' '+(Math.round(s.angle)%360)+'°'
   $('knots').textContent=s.moving?wind.speed.toFixed(1)+' 节':'已收帆'
   $('seaPos').textContent=Math.abs(s.y).toFixed(2)+'°'+(s.y>=0?'N':'S')+'　'+Math.abs(s.x).toFixed(2)+'°'+(s.x>=0?'E':'W')
   $('wind').innerHTML='风 '+angle(wind.wind)+' '+wind.strength+' 节'
   $('tide').innerHTML='洋流 '+angle(wind.current)+' 1.3 节'
   $('range').innerHTML='<span>'+(s.goal>=0?'航标':'最近')+' · '+ports[id]+'</span><b>'+angle(goal.angle)+Math.round(goal.miles)+' 海里</b>'
   $('needle').style.transform='rotate('+s.angle+'deg)'
   $('anchor').textContent=s.moving?'收帆':'扬帆'
   for(const b of $('helm').querySelectorAll('.paces button'))b.classList.toggle('on',b.dataset.act==='helm:rate'+s.rate)
   $('moor').disabled=dock<0
   $('moor').textContent=dock<0?'靠港 · 22 海里内':'靠港 · '+ports[dock]
   $('pin').textContent=s.goal>=0?'更换航标':'标记港口'
   $('origin').innerHTML=icon('sail')+' '+Math.round(s.miles)+' 海里'
   $('resources').innerHTML=icon('gold')+S.money+icon('supply')+fuel()+icon('hull')+S.hull
   $('chartDay').textContent='第 '+S.day+' 天'
   $('watch-sea').textContent=(s.watch.escort?'护航中':s.watch.pilot!==null?'追踪中':'船队瞭望')+(s.watch.protect?' · 护航旗':'')
   const order=flotilla.status(s)
   $('deckNote').textContent=s.pursuit?realms.name(realms.rival())+'巡舰追击 · 距拦截 '+Math.ceil(Math.max(0,s.pursuit-s.miles))+' 海里':notice&&clock<noticeTime?notice:order?order:
     s.fog?'浓雾 · 能见度降低':s.slow?'减速航行中':dock>=0&&!s.moving?expedition.active(dock)?'已在'+ports[dock]+'锚地 · 船务可登陆探险':'已在'+ports[dock]+'锚地，可按 E 靠港':
     fuel()<=3?'补给仅剩 '+fuel()+' 份，请尽快靠港':
     s.hunt&&patrol.target()?'追击'+patrol.target().name+' · 约 '+Math.ceil(Math.max(0,s.hunt-s.miles))+' 海里':s.aim&&s.moving?'直航中 · 注意前方海岸':s.moving?'出海 '+s.days+' 天 · 保持航向':'轻触海面或舵盘继续航行'
   paintAt=clock+.14
 }
 function advance(dt){
   const s=S.sea
   flotilla.steer(s)
   if(!s.moving)return
   if(s.aim)s.angle=offset(s,s.aim).angle
   const speed=weather(s).speed
   const remaining=s.aim?offset(s,s.aim).miles:Infinity
   const distance=Math.min(remaining,speed*dt*6)
   const p={x:wrap(s.x+distance*Math.sin(s.angle*rad)/(60*Math.cos(s.y*rad))),y:s.y+distance*Math.cos(s.angle*rad)/60}
   if(!clear(s,p)){
     halt('前方是海岸或航区边界，请转向')
     note(157,.2);save();return
   }
   const elapsed=distance/(speed*24)
   s.x=p.x;s.y=p.y;s.miles+=distance;s.part+=elapsed;elapse(elapsed)
   if(offset(s,s.trail.at(-1)).miles>8){
     s.trail.push(p)
     if(s.trail.length>120)s.trail.shift()
   }
   if(s.part>=1){s.part-=1;nextDay();save()}
   const near=nearest(s),arrived=near.dock
   if(arrived!==dock){
     dock=arrived;paintAt=0
     if(dock>=0&&(s.watch.pilot===null||s.watch.pilot===3&&dock===s.watch.escort.to)){
       halt('进入'+ports[dock]+'锚地，按 E 靠港');chime();save()
     }
   }
   if(!fuel()||!S.hull){
     halt('无法航行，请立即靠港')
     if(dock<0)distress()
     return
   }
   if(flotilla.advance(s,near))return
   if(remaining<=distance+.01&&s.moving&&s.watch.pilot===null){halt('已到达指定海面');save()}
   // 一次出海至多一次巡舰拦截。港内和悬赏追击时不触发。
   if(!s.intercepted&&!s.pursuit&&dock<0&&!(s.watch.pilot===2&&s.watch.navy===realms.rival())&&!patrol.target()&&near.best<130&&realms.hostile(near.id)){
     s.pursuit=s.miles+36;paintAt=0;save()
   }
   if(s.pursuit&&s.miles>=s.pursuit&&dock<0){
     halt('',true);s.next=Math.max(s.next,s.miles+160)
     encounters.present('intercept');return
   }
   const chase=s.hunt&&patrol.target()&&s.miles>=s.hunt
   if(!s.pursuit&&(chase||s.miles>=s.next)&&dock<0){
     s.next=s.miles+350+Math.random()*480
     const key=chase?'raider':encounters.choose(s,s.days,s.previous)
     if(!chase&&key==='raider'&&!patrol.target()&&flotilla.flag(s.watch))return
     halt('',true);refresh();encounters.present(key)
   }
 }
 function tick(dt){
   const s=S.sea
   let remaining=dt*s.rate
   while(remaining>0&&s.moving&&!dialog.open){
     const d=Math.min(.025,remaining)
     advance(d);remaining-=d
   }
   if(clock>=paintAt)refresh()
   if(s.moving&&performance.now()-lastSave>1500)save()
   globe.draw()
 }
 return {autopilot,start,enterSea,exitSea,message,action,aim,keyboard,release:k=>held.delete(k),pause,resolve,tick,weather}
})()
