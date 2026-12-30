"use strict";
const $=s=>document.getElementById(s)
const view=$('view'),g=view.getContext('2d'),stage=$('stage'),dialog=$('modal')
const ports=harbors.map(h=>h.name),maps=['haven','north','amber']
const skin=i=>i<3?i:harbors[i].y>45||harbors[i].y<-39?1:Math.abs(harbors[i].y)<25?2:i%3
const depotRate=()=>harbors[S.port].supply?1:2
const coreCount=()=>[0,1,2].filter(i=>S.visited.includes(i)).length
const shops=['交易所','总督府','酒馆','旅店','造船厂','码头']
const arts=['market','hall','tavern','inn','yard','anchor']
const people=['商人 · 哈桑','总督 · 奥雷尔','酒馆老板 · 罗莎','旅店老板 · 玛塔','船匠 · 布鲁诺','港务官 · 埃里克','领航员 · 伊芙']
const items=['橄榄油','葡萄酒','羊毛','木材','香料','丝绸','茶叶','可可','蔗糖','白银','青花瓷','航海钟']
const sources=items.map((_,i)=>harbors.filter(p=>p.special===i))
const values=harbors.map((h,id)=>{
 const local=[[18,24,52,36,83,89,82,65,41,116],[40,47,24,16,94,76,89,79,49,109],[35,55,50,39,44,48,60,56,42,112]]
 const rare=[140+id*13%35,205+id*17%45]
 if(id<3)return local[id].concat(rare)
 // 产地价格最低，其余商品随距主要供应地的远近浮动。
 return [18,23,22,15,41,47,35,32,19,75].map((base,i)=>{
   if(h.special===i)return base+id%5
   const d=Math.min(...sources[i].map(origin=>Math.hypot(navigation.wrap(origin.x-h.x)*.82,origin.y-h.y)))
   return Math.round(base*(1.31+Math.min(.85,d/75))+((id+1)*17+i*11)%10)
 }).concat(rare)
})
const AUTO='starsail-03-auto',SLOT='starsail-03-save'
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const point=(x,y)=>({x,y})
const total=arr=>arr.reduce((a,b)=>a+b,0)
const blank=()=>({
 version:3,maritime:flotilla.fresh(),expedition:expedition.fresh(),realms:realms.fresh(),crew:crew.fresh(),fleet:fleet.fresh(),guard:patrol.fresh(),port:0,day:1,room:-1,player:{x:768,y:565,dir:0},
 money:500,stock:items.map(()=>0),cost:items.map(()=>0),capacity:20,supplies:12,hull:100,
 rep:0,step:0,visited:[0],voyages:0,
 diary:['第 1 天 · 星帆号停靠在晴湾港。总督正在招募船长。']
})
function load(key){
 try{
   const s=JSON.parse(localStorage.getItem(key))
   if(!s||s.version!==3||!ports[s.port]||!s.player||![6,10,items.length].includes(s.stock.length)||s.cost.length!==s.stock.length)return
   while(s.stock.length<items.length){s.stock.push(0);s.cost.push(0)}
   if(!s.guard)s.guard=patrol.fresh()
   if(!s.fleet)s.fleet=fleet.fresh()
   if(!s.crew)s.crew=crew.fresh()
   if(!s.realms)s.realms=realms.fresh()
   if(!s.maritime)s.maritime=flotilla.fresh()
   if(!s.expedition)s.expedition=expedition.fresh()
   return s
 }catch{}
}
let S=load(AUTO)||blank(),path=[],intent=null,keys=new Set(),walk=false,near='',trade=null,trip=null,course=-1
let toastId,lastSave=0,lastFrame=0,clock=0,moved=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let ac,muted=true,track,beat=0
function note(f,d=.13,v=.044,delay=0,wave='triangle'){
 if(!ac||muted)return
 const n=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime+delay
 n.type=wave;n.frequency.value=f;n.connect(a);a.connect(ac.destination)
 a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+.012)
 a.gain.exponentialRampToValueAtTime(.0001,t+d);n.start(t);n.stop(t+d+.02)
}
function chime(){[523,659,784].forEach((n,i)=>note(n,.23,.07,i*.085))}
function music(){
 const tune=[4,7,9,11,9,7,4,2,0,4,7,4,5,9,12,9,7,5,2,5,9,7,4,2,0,2,4,7,5,2,0,-5]
 let i=beat++%32
 note(261.63*2**(tune[i]/12),.44,.029)
 if(i%4===0)note(130.81*2**([0,-3,0,5,-5,0,5,-5][i/4]/12),1,.046)
}
function toggleMusic(){
 if(!ac){try{ac=new AudioContext()}catch{return toast('浏览器暂不支持音频')}}
 ac.resume();muted=!muted;clearInterval(track)
 if(!muted){music();track=setInterval(music,305)}
 utilities()
}
function save(key=AUTO){
 let ok=true
 try{localStorage.setItem(key,JSON.stringify(S))}catch{ok=false}
 $('saved').textContent=ok?'进度已保存':'无法保存进度'
 $('saved').classList.toggle('error',!ok)
 lastSave=performance.now();moved=false;return ok
}
function entry(text){S.diary.unshift('第 '+S.day+' 天 · '+text);S.diary.length=Math.min(40,S.diary.length)}
function toast(s){clearTimeout(toastId);$('toast').textContent=s;$('toast').classList.add('show');toastId=setTimeout(()=>{ $('toast').classList.remove('show') },2600)}
function fleetIndicator(){
 const nav=$('utilities').querySelector('[data-act="fleet:open"]')
 nav.dataset.count=1+S.fleet.active.length
 nav.title=fleet.sailing()?fleet.line():'舰队 · 造船与编队'
}
function utilities(){
 $('utilities').innerHTML=[['fleet','舰队','fleet:open'],['patrol','悬赏','patrol:board'],[muted?'mute':'sound',muted?'静音':'音乐','music'],['save','存档','save'],['help','帮助','help'],['full','全屏','full']].map(([ico,t,k])=>'<button data-act="'+k+'" title="'+(k==='music'?(muted?'开启音乐':'关闭音乐'):t)+'" aria-label="'+t+'">'+lineIcon(ico)+(k==='full'?'':'<span>'+t+'</span>')+'</button>').join('')
 fleetIndicator()
}
const btn=(text,key,cls='',disabled=false)=>'<button class="btn '+cls+'" data-act="'+key+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
const opt=(t,key,right='›',disabled=false)=>btn('<span>'+t+'</span><small>'+right+'</small>',key,'',disabled)
const options=(...a)=>'<div class="options">'+a.join('')+'</div>'
const row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const stat=(id,n,v,m=0,warn=false)=>'<div class="stat">'+icon(id)+'<span>'+n+'</span><b class="'+(warn?'warn':'')+'">'+v+(m?'<small> / '+m+'</small>':'')+'</b></div>'
function quest(){
 if(S.step===0)return ['初航的约定','前往总督府，拜访总督。']
 if(S.step===1)return ['北方来信',S.port===1?'进入白松港总督府交付信件。':'前往白松港，递交总督的信件。']
 if(S.step===2)return ['香料航线','把 3 箱香料交给晴湾港总督。']
 if(S.step===3)return ['逐星商人','走访星帆群岛三港并攒下 1200 金币。']
 return ['环球航行','已到访 '+S.visited.length+' / '+ports.length+' 港，继续探索世界。']
}
function hud(){
 fleetIndicator()
 $('realm-sign').innerHTML=realms.sign()
 $('explore-sign').innerHTML=expedition.sign()
 $('watch-sign').innerHTML=icon('sail')+'船队瞭望'
 const rank=S.rep>=100?'传奇船长':S.rep>=50?'远洋船长':S.rep>=20?'商船船长':'见习船长'
 $('shell').classList.toggle('on-hunt',!!patrol.target())
 $('captain').innerHTML=face(0)+'<div><strong>里昂·维加</strong><small><span class="level">Lv.'+(1+Math.floor(S.rep/20))+'</span>'+rank+'</small><span class="cr-link">'+(crew.debt()?'欠薪 '+crew.debt():'船员 '+crew.count()+' / 4')+'　›</span></div>'
 $('stats').innerHTML=stat('gold','金币',S.money)+stat('cargo','货舱',total(S.stock),fleet.capacity())+stat('supply','补给',S.supplies,15,S.supplies<4)+stat('hull','船体',S.hull,100,S.hull<30)
 $('quest').innerHTML='<strong>'+icon('paper')+' '+quest()[0]+'</strong><span>'+quest()[1]+'</span>'
 $('controls').innerHTML=btn(icon('cargo')+'货舱','cargo')+btn(icon('log')+'日志','log')+btn(icon('map')+'<span><span class="world-prefix">世界</span>海图</span>','map')+btn(icon('sail')+'出航','sail','primary')
 $('location').innerHTML=icon('anchor')+(trip?'星辉海域':ports[S.port]+(S.room<0?(S.port<3?'':' · '+harbors[S.port].country):' · '+shops[S.room]))+'<span>'+icon('sun')+'第 '+S.day+' 天</span>'
}
function update(){
 if(S.step===3&&coreCount()===3&&S.money>=1200){
 S.step=4;S.rep+=50;entry('完成全部委托，获授逐星勋章！');chime();toast('全部委托达成！声望 +50')
 }
 hud();save()
}
function stop(){path=[];intent=null;keys.clear();walk=false}
function doors(){
 const y=skin(S.port)===1?372:346
 return [point(272,y),point([768,789,783][skin(S.port)],y),point(1266,y),point(180,663),point(1354,663),point(754,917)]
}
const guest=()=>S.room<0?point(496,548):point(768,541)
const exitDoor=point(768,927)
const cabinet=point(1085,647),stand=point(942,686)
const dealer=point(482,637),seat=point(597,680)
const inTavern=()=>S.room===2&&!trip
function marker(label,x,y,act,cls=''){
 return '<button class="place '+cls+'" style="left:'+x/15.36+'%;top:'+y/10.24+'%" data-act="'+act+'">'+label+'</button>'
}
function scene(){
 $('shell').classList.remove('underway')
 stop();near='';$('hint').classList.remove('show');$('toast').classList.remove('show')
 const inside=S.room>=0
 stage.classList.toggle('room',inside&&!trip)
 const bg=$('scenery')
 bg.style.backgroundImage='url('+resource(trip?'sea':inside?'rooms':maps[skin(S.port)])+')'
 bg.style.filter=inside||S.port<3?'':'hue-rotate('+(S.port%9*3-11)+'deg) saturate('+(85+S.port%5*7)+'%)'
 bg.style.backgroundPosition=inside&&!trip?(S.room%3*50)+'% '+(S.room<3?0:100)+'%':'center'
 let h=''
 if(!inside){
 doors().forEach((d,i)=>{
 h+=marker(icon(arts[i])+shops[i],d.x,i===5?843:d.y-(i>2?135:134),'door:'+i)
 })
 h+=marker('···',guest().x,guest().y-120,'speak','person')
 }else{
 h+=marker(people[S.room].split(' · ')[0],768,360,'speak')
 if(inTavern()){
   // 每次进入酒馆就将洛奇和名牌作为一个按钮挂到场景，点击任一处都能走到牌桌。
   h+='<button class="dealer-sign" data-act="dealer" style="left:'+dealer.x/15.36+'%;top:'+dealer.y/10.24+'%">'+
      '<span class="place">♠ 牌手洛奇</span><span class="dealer-figure">'+tableArt.dealerSprite()+'</span></button>'
   h+=marker(icon('paper')+'招募',456,838,'recruit','cr-sign')
   h+=marker('★ 游艺机',cabinet.x,390,'arcade','machine-label')
   h+='<button id="cabinet" data-act="arcade" aria-label="使用酒馆游艺机" style="left:'+cabinet.x/15.36+'%;top:'+cabinet.y/10.24+'%"><img alt="" draggable="false" src="'+resource('machine')+'"></button>'
 }
 h+=marker(lineIcon('exit')+'离开',768,1002,'leave','exit')
 }
 $('places').innerHTML=h;hud()
}
function show(title,body,ico='paper',wide=false){
 stop();$('hint').classList.remove('show');near=''
 dialog.classList.toggle('wide',wide)
 $('box').innerHTML='<h2 id="heading">'+icon(ico)+title+'<button data-act="close" class="close" aria-label="关闭">×</button></h2>'+body+'<div id="feedback" role="status"></div>'
 if(!dialog.open)dialog.showModal()
 $('box').scrollTop=0
}
function closeBox(){table.leave();arcade.close();dialog.close();near='';trade=null;course=-1;keys.clear()}
function feedback(s){$('feedback').textContent=s;note(195)}
function enter(i){
 S.room=i;S.player={x:768,y:818,dir:2};scene();save();note(330);note(493,.2,.04,.07)
}
function leave(){
 const i=S.room;if(i<0)return
 const d=doors()[i];S.room=-1
 S.player={x:d.x,y:i===5?742:i>2?675:Math.min(391,d.y+39),dir:i===5?2:0}
 scene();save();note(293)
}
// 可走区域由连通矩形构成。用可见路点构图，寻最短无碰撞路径。
function zones(){
 if(S.room>=0)return [[S.room===2?550:512,477,S.room===2?986:1024,923],[709,850,829,946]]
 const y=skin(S.port)===1?372:346
 return [[206,y,1372,394],[384,y,1114,681],[128,657,1408,687],[732,676,785,965]]
}
function legal(x,y,areas){return areas.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)}
function closest(p){
 let best,score=Infinity
 for(const [l,t,r,b] of zones()){
 const q=point(clamp(p.x,l,r),clamp(p.y,t,b)),n=dist(q,p)
 if(n<score){best=q;score=n}
 }
 return best
}
function plan(start,end){
 const areas=zones()
 const clear=(p,q)=>{
 const n=Math.ceil(dist(p,q)/4)
 for(let i=0;i<n;i++)if(!legal(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n,areas))return false
 return true
 }
 if(clear(start,end))return [end]
 const points=[start,end,...[[387,390],[1111,390],[387,663],[1111,663],[754,675],[768,888]].map(([x,y])=>point(x,y)).filter(p=>legal(p.x,p.y,areas))]
 const score=points.map(()=>Infinity),prev=[],seen=new Set();score[0]=0
 for(;;){
 let k=-1
 points.forEach((p,i)=>{if(!seen.has(i)&&score[i]<Infinity&&(k<0||score[i]<score[k]))k=i})
 if(k<0)return []
 if(k===1)break
 seen.add(k)
 points.forEach((p,i)=>{
 const s=score[k]+dist(points[k],p)
 if(s<score[i]&&clear(points[k],p)){score[i]=s;prev[i]=k}
 })
 }
 const out=[]
 for(let i=1;i!==0;i=prev[i])out.unshift(points[i])
 return out
}
function go(p,act=null){stop();path=plan(S.player,closest(p));intent=act}
function headTo(key){
 const [a,n]=key.split(':')
 if(a==='door')go(doors()[+n],key)
 if(a==='leave')go(exitDoor,key)
 if(a==='arcade'&&inTavern())go(stand,key)
 if(a==='dealer'&&inTavern())go(seat,key)
 if(a==='recruit'&&inTavern())go(point(581,858),key)
 if(a==='speak'){let q=guest();go(point(q.x,q.y+(S.room<0?85:144)),key)}
}
function perform(key){
 stop()
 if(key==='speak'){S.player.dir=2;talk(S.room<0?6:S.room)}
 else if(key==='dealer'&&inTavern()){S.player.dir=-1;table.open()}
 else if(key==='arcade'&&inTavern()){S.player.dir=1;arcade.open()}
 else if(key.startsWith('explore:')){const task=key.slice(8);enter(task.startsWith('item-')?0:2);expedition.action(task)}
 else if(key==='council'){enter(1);realms.action('open')}
 else if(key==='recruit'){if(!inTavern())enter(2);crew.action('hire')}
 else if(key==='leave')leave()
 else if(key.startsWith('shipyard:')){
   const order=key.slice(9)
   enter(4);fleet.inspect(+order.at(-1),order.startsWith('buy'))
 }
 else if(key.startsWith('door:'))enter(+key.split(':')[1])
}
function interact(){
 if(dialog.open||trip)return
 if(near)perform(near)
 else toast(S.room<0?'靠近建筑或居民，按 E 互动':'走近人物交谈，或从下方出门')
}
function proximity(){
 let p=S.player,found='',label=''
 if(inTavern()&&dist(p,cabinet)<209){found='arcade';label='使用游艺机'}
 else if(inTavern()&&dist(p,dealer)<191){found='dealer';label=S.table?'继续牌局':'与洛奇打牌'}
 else if(inTavern()&&dist(p,point(456,858))<165){found='recruit';label='招募航海士'}
 else if(dist(p,guest())<(S.room<0?116:164)){found='speak';label='交谈'}
 else if(S.room>=0){
 if(dist(p,exitDoor)<90){found='leave';label='离开'}
 }else doors().forEach((d,i)=>{if(dist(p,d)<97){found='door:'+i;label='进入'+shops[i]}})
 if(found===near)return
 near=found
 $('hint').innerHTML=found?'<kbd>E</kbd>'+label:''
 $('hint').classList.toggle('show',!!found)
 $('hint').style.bottom=S.room>=0?'14%':found==='door:5'?'2%':'5%'
}
function step(dt){
 if(dialog.open||trip){walk=false;return}
 const p=S.player,has=(a,b)=>Number(keys.has(a)||keys.has(b))
 let dx=has('d','arrowright')-has('a','arrowleft'),dy=has('s','arrowdown')-has('w','arrowup')
 const l=Math.hypot(dx,dy),o=point(p.x,p.y)
 if(l){
 const a=zones(),s=dt*425/l
 if(legal(p.x+dx*s,p.y,a))p.x+=dx*s
 if(legal(p.x,p.y+dy*s,a))p.y+=dy*s
 if(S.room>=0&&dy>0&&p.y>=924&&Math.abs(p.x-768)<64){leave();return}
 if(S.room<0){
 const i=doors().findIndex((d,j)=>Math.abs(p.x-d.x)<48&&(j===5?dy>0&&p.y>=d.y:dy<0&&Math.abs(p.y-d.y)<22))
 if(i>=0){enter(i);return}
 }
 }else if(path.length){
 const q=path[0],d=dist(p,q),s=Math.min(1,dt*540/(d||1))
 dx=q.x-p.x;dy=q.y-p.y;p.x+=dx*s;p.y+=dy*s
 if(s===1){p.x=q.x;p.y=q.y;path.shift();if(!path.length&&intent){perform(intent);return}}
 }
 walk=dist(p,o)>.01
 if(walk){p.dir=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):dy>0?0:2;moved=true}
 else if(moved&&performance.now()-lastSave>200)save()
 proximity()
}

// 同一日的报价固定，跨日按周期变化。每种商品按实际购入均价核算。
function price(i,port=S.port,day=S.day){
 const value=i>=10&&realms.available(i,port)?[88,132][i-10]:values[port][i]
 const raw=value+(day===1?0:((day*3+i*5+port*2)%7)-3)
 if(!realms.specialty(i,port)||!realms.available(i,port))return raw
 return Math.floor(raw*(100-realms.discount(port,day))/100)
}
const sellPrice=(i,port=S.port,d=S.day)=>Math.floor(price(i,port,d)*(90+crew.bonus(3))/100)
const avg=i=>S.stock[i]?S.cost[i]/S.stock[i]:0
function market(){
 const t=items.map((it,i)=>!realms.visible(i)?'':'<tr><td>'+it+'</td><td>'+S.stock[i]+'</td><td>'+(realms.available(i)?price(i):'—')+'</td><td>'+sellPrice(i)+'</td><td>'+btn('买入','buy:'+i,'',!realms.available(i))+'</td><td>'+btn('卖出','sell:'+i,'',!S.stock[i])+'</td></tr>').join('')
 show('交易所 · '+ports[S.port],'<div class="dim">'+icon('gold')+' '+S.money+' 金币　'+icon('cargo')+' '+total(S.stock)+' / '+fleet.capacity()+(realms.discount()?'　特产折扣 '+realms.discount()+'%':'')+'</div><table><thead><tr><th>货物</th><th>持有</th><th>买价</th><th>卖价</th><th colspan="2">交易</th></tr></thead><tbody>'+t+'</tbody></table><p class="dim">'+(crew.bonus(3)?'会计师议价，卖价为买价的 '+(90+crew.bonus(3))+'%。':'')+'价格每日更新。每箱占一格货舱，货舱内可查看买入均价。</p>'+row(btn('返回交谈','talk'),btn('查看货舱','cargo')), 'market',true)
}
function order(i,buy){
 if(!items[i]||buy&&!realms.available(i))return
 const cost=buy?price(i):sellPrice(i)
 const max=buy?Math.min(Math.floor(S.money/cost),fleet.capacity()-total(S.stock)):S.stock[i]
 if(max<=0)return feedback(buy?(S.money<cost?'金币不足。':'货舱已满。'):'没有该货物。')
 trade={i,buy,cost,max,n:1}
 show((buy?'买入':'卖出')+' · '+items[i],'<p>每箱 <b>'+cost+'</b> 金币　持有 '+S.stock[i]+' 箱</p>'+row(btn('−','less'),'<div class="qty" id="units"></div>',btn('＋','more'),btn('全部','max'))+'<p><input type="range" min="1" max="'+max+'" id="slider" aria-label="交易数量" value="1"></p><div class="notice" id="summary"></div>'+row(btn('返回','market'),btn(buy?'确认买入':'确认卖出','deal','primary')),'cargo')
 $('slider').oninput=e=>quantity(+e.target.value)
 quantity(1)
}
function quantity(n){
 const {i,max,cost,buy}=trade
 n=trade.n=clamp(n,1,max);$('units').textContent=n+' 箱';$('slider').value=n
 const profit=Math.round((cost-avg(i))*n)
 $('summary').innerHTML=(buy?'支出':'收入')+' <b>'+cost*n+'</b> 金币　余额 '+(S.money+(buy?-1:1)*cost*n)+(buy?'':'<br>这笔交易的盈亏 <span class="'+(profit>=0?'pos':'neg')+'">'+(profit>=0?'+':'')+profit+'</span>')
}
function deal(){
 const {i,buy,n,cost,max}=trade
 if(n>max||n<1)return
 const profit=Math.round((cost-avg(i))*n)
 S.cost[i]=buy?S.cost[i]+cost*n:Math.round(avg(i)*(S.stock[i]-n))
 S.stock[i]+=buy?n:-n;S.money+=(buy?-1:1)*cost*n
 const text=(buy?'买入':'卖出')+n+' 箱'+items[i]+(buy?'，花费 ':'，获得 ')+cost*n+' 金币。'
 if(!buy&&profit>0)S.rep+=Math.ceil(profit/50)
 trade=null;entry(text);chime();update();market();$('feedback').textContent=text
}
function cargo(){
 const t=items.map((it,i)=>!realms.visible(i)?'':'<tr><td>'+it+'</td><td>'+S.stock[i]+'</td><td>'+(S.stock[i]?avg(i).toFixed(1):'—')+'</td><td>'+sellPrice(i)+'</td></tr>').join('')
 show(fleet.title()+' · 货舱','<div class="dim">已装载 '+total(S.stock)+' / '+fleet.capacity()+' 箱　船长声望 '+S.rep+'</div><table><thead><tr><th>货物</th><th>数量</th><th>均价</th><th>本港卖价</th></tr></thead><tbody>'+t+'</tbody></table>'+ (S.step===1?'<p>'+icon('paper')+' 总督的密封信件（不占货舱）</p>':'')+row(btn('关闭','close'),btn(S.room===0?'找商人':'前往交易所','visit:0','primary')),'cargo')
}
function log(){
 const [title,detail]=quest()
 const more=['总督府在广场正北。点一下招牌就能自动走进去。','从码头或「出航」前往白松港，报酬 120 金币。','琥珀港出产香料。交付后获得 260 金币。','群岛到访 '+coreCount()+' / 3 港，持有 '+S.money+' / 1200 金币。','你成为了三港闻名的船长，星帆号的故事还在继续。'][S.step]
 show('航海日志','<div class="notice"><b>'+title+'</b><br>'+detail+'<br><small>'+more+'</small></div><p>第 '+S.day+' 天　航行 '+S.voyages+' 次　声望 '+S.rep+'<br>全球已到访 '+S.visited.length+' / '+ports.length+' 港，探索 '+new Set(S.visited.map(i=>harbors[i].region)).size+' 个海域'+'</p><div class="entries">'+S.diary.map(e=>'<p class="dim">'+e+'</p>').join('')+'</div>'+row(btn('关闭','close'),btn('查看海图','map','primary')),'log')
}
function speech(i,text,opts){
 show(i===6?'广场':shops[i],'<div class="speech">'+face(i+1)+'<div><strong>'+people[i]+'</strong><p>'+text+'</p></div></div>'+opts,arts[i]||'map')
}
function talk(i){
 const back=opt('结束交谈','close')
 const space=15-S.supplies,repair=realms.repair()
 let msg,choices
 switch(i){
 case 0:msg=S.port>=3?ports[S.port]+'的特产是'+items[harbors[S.port].special]+'，今天每箱 '+price(harbors[S.port].special)+' 金币。要带几箱出海吗？':'今天刚到了一船好货！'+['橄榄油和葡萄酒，往北运很划算。','本地的羊毛和木材，在南方很抢手。','香料和丝绸是我们港口的特产。'][S.port];choices=[opt('买卖货物','market'),opt('宝物鉴定与出售','exp:treasures'),opt('查看货舱','cargo')];break
 case 1:{
 const job=S.step
 msg=['里昂，能替我送一封信去白松港吗？交到那里的总督手上，就能领到 120 金币。',S.port===1?'是晴湾港送来的信！快交给我吧。':'在海图中搜索白松港，记得把信交给那里的总督。','晴湾港正筹办庆典。带 3 箱香料去那里，换 260 金币的酬劳吧。','走遍晴湾、白松、琥珀三港，攒下 1200 金币。你会成为群岛最出色的商人。','三港都在传唱星帆号的故事。愿星光永远为你引路！'][job]
 choices=[]
 if(job===0)choices.push(opt('接下送信委托','accept'))
 if(job===1&&S.port===1)choices.push(opt('交付信件','deliver','+120 金币'))
 if(job===2&&S.port===0)choices.push(opt('交付 3 箱香料','spice','+260 金币'))
 choices.push(opt('世界势力与港口投资','realm:open',realms.name(realms.flag())),opt('海盗悬赏','patrol:board',patrol.target()?.name||'可演练'),opt('查看航海日志','log'));break}
 case 2:msg='航海人都知道，风向会变，行情也一样。来打听消息，还是给船上添点吃的？';choices=[opt('招募航海士','crew:hire','船员 '+crew.count()+' / 4'),opt('藏宝图与探险情报','exp:rumors','免费打听'),opt('打听商路','rumor','免费'),opt('买 3 份干粮','snack','6 金币',space<3),opt('找左侧的牌手洛奇','dealer',S.table?'继续牌局':'双人对战'),opt('去右侧的游艺机','arcade','金币游戏')];break
 case 3:msg='楼上能听见潮声。睡个好觉，明天再看行情吧。住宿还送两份早餐。';choices=[opt('休息一晚','rest','8 金币'),opt('帮厨一天','work','+18 金币')];break
 case 4:msg='旗舰星帆号的耐久还有 '+S.hull+'。每次出海前都要好好检查船板。';choices=[opt('购船与编队','fleet:open','随行 '+(1+S.fleet.active.length)+' / 3 艘'),opt('战舰改装','patrol:refit','舰炮与装甲'),opt('修复船体','repair',repair?repair+' 金币':'已完好',!repair),opt('扩建旗舰货舱','expand',S.capacity<40?'加 5 格 · 160 金币':'已满级',S.capacity>=40),opt('亲手修船','patch','1 天 · +25 耐久',!repair)];break
 case 5:msg=(depotRate()===1?'这里是补给港，干粮只收半价。':'')+'航行每天消耗一份补给。出航前可以加购干粮，记得检查船体耐久。';choices=[opt('选择目的港','sail'),opt('海岸探险','exp:open',expedition.active(S.port)?'可登陆':'查看图鉴'),opt('自由航行','free','亲自掌舵'),opt('船队瞭望','watch:open','交涉与护航'),opt('补满物资','refill',space?space*depotRate()+' 金币':'已补满',!space),opt('搬运货物一天','dockjob','+3 补给 · +10 金币')];break
 case 6:msg='我是伊芙，正在为这片海域绘图。第一次出海？先去总督府接封信，再去交易所挑几箱特产。';choices=[opt('查看海图','map'),opt('请教航行方法','help')];break
 }
 speech(i,msg,options(...choices,back))
}
function service(k){
 const gap=15-S.supplies
 const changes={
 accept:[0,'接下送信委托。请将信件送到白松港总督府。',()=>{S.step=1}],
 deliver:[-120,'信已送达！获得 120 金币和 20 声望。下一份委托要在晴湾港交付 3 箱香料。',()=>{S.step=2;S.rep+=20}],
 spice:[-260,'庆典物资已交付！获得 260 金币和 30 声望。',()=>{S.step=3;S.rep+=30;S.cost[4]=Math.round(avg(4)*(S.stock[4]-3));S.stock[4]-=3}],
 snack:[6,'购入 3 份干粮。',()=>S.supplies+=3],
 rest:[8,'在旅店住了一晚，补充了早餐。新一天的货价已更新。',()=>{S.day++;S.supplies=Math.min(S.supplies+2,15)}],
 work:[-18,'帮厨一天，赚了 18 金币。',()=>S.day++],
 repair:[realms.repair(),'船体修复如新。',()=>S.hull=100],
 patch:[0,'花了一天修船，耐久恢复至 '+Math.min(100,S.hull+25)+'。',()=>{S.hull=Math.min(100,S.hull+25);S.day++}],
 expand:[160,'扩建完成！货舱可装 '+(fleet.capacity()+5)+' 箱。',()=>S.capacity+=5],
 refill:[gap*depotRate(),'已补满物资，共 15 份。',()=>S.supplies=15],
 dockjob:[-10,'在码头忙了一天，获得 10 金币和干粮。',()=>{S.day++;S.supplies=Math.min(15,S.supplies+3)}]
 }
 if(k==='spice'&&S.stock[4]<3)return feedback('需要 3 箱香料。去琥珀港的交易所看看吧。')
 if(!Object.hasOwn(changes,k))return
 const [fee,msg,change]=changes[k]
 if(fee>S.money)return feedback('金币不足，可以去旅店帮厨或去码头搬货。')
 S.money-=fee;change();entry(msg);update();chime()
 speech(S.room,msg,options(opt('继续交谈','talk'),opt('结束交谈','close')))
}
function rumor(){
 const timetable=navigation.schedule(S.port)
 let best={gain:-Infinity}
 items.forEach((it,i)=>ports.forEach((p,j)=>{
 if(!realms.available(i))return
 const r=timetable[j],to=sellPrice(i,j,S.day+r.days),gain=(to-price(i))/Math.max(3,r.days)
 if(j!==S.port&&gain>best.gain)best={it,i,p,to,gain}
 }))
 const {it,i,p,to}=best
 speech(2,'今天这里的'+it+'只卖 '+price(i)+' 金币。现在出发，预计到'+p+'能卖 '+to+' 金币一箱。别错过啦！',options(opt('查看海图','map'),opt('继续交谈','talk')))
}

function showSave(){
 const s=load(SLOT)
 const where=state=>state.sea?'海上 · 离'+ports[state.port]+'已航行 '+Math.round(state.sea.miles)+' 海里':ports[state.port]
 show('航海存档','<p>当前进度　<b>'+where(S)+' · 第 '+S.day+' 天</b></p><div class="notice">手动存档<br>'+(s?where(s)+' · 第 '+s.day+' 天 · '+s.money+' 金币':'<small>暂无存档</small>')+'</div>'+options(opt(s?'覆盖手动存档':'保存当前进度','store'),opt('读取手动存档','restore','›',!s),opt('重新开始','reset'))+'<p class="dim">自动保存与手动存档分别保存在本机当前浏览器中。清除网站数据将移除存档。</p>','log')
}
function help(){
 show('航海手册','<p><b>港口漫步</b><br>点地面自动走动，点招牌或门口自动进入。进屋后，点击人物交谈，点击下方门口离开。</p><p><b>键盘</b><br>WASD 或方向键移动，靠近后按 E、空格或回车互动。Esc 关闭菜单或走向出口。M 查看海图。</p><p><b>海上霸业</b><br>在港口或自由航行时按 V 瞭望船队。点击海图上的船只，追到 32 海里内进行交涉。可向商船买货、接受护航，向友好的舰队申请护航旗，或追击海盗。按方向键接管航向，空格收帆或继续追踪。海战逼近到近距后按 B 登船，观察敌方架势，以突刺、格挡和佯攻取胜。</p><p><b>秘境寻踪</b><br>点击左下角「探险」或按 X 打开图鉴。先去酒馆打听消息，购买晴湾港藏宝图。抵达目标港后消耗 1 份补给登陆。点击石碑自动前往调查，或用方向键移动、靠近按 E。暂时离开可免费续探。在交易所鉴定文物，可留作收藏或确认出售。自由航行接近已购图的锚地时可从船务登陆。</p><p><b>列国风云</b><br>在港口点右上方的势力旗帜或按 G 前往总督府。四国分别提供航速、炮击、贸易折扣或减伤。初始中立，首次效忠免费。改投他国需 80 金币，各国功勋分别保留。投入建设获得 1 点功勋，击败敌国巡舰获得 2 点。达到 2、5、10、18 点时依次升为骑士、男爵、伯爵和公爵。</p><p><b>发展港口</b><br>投资商业每级增加 3% 特产折扣，二级和三级解锁青花瓷、航海钟，货物可运到其他港口卖出。工业每级减少 10% 修船费用，二级和三级解锁星驰号、金龙号。每 10% 本国份额增加 1% 特产折扣，每次晋爵再加 2%。</p><p><b>贸易主导权</b><br>每次建设争取最多 20 个百分点，赞助商会争取 10 个百分点。份额最高的国家主导本港，同分时原主导国优先。每 30 天向初始分布回调 5 个百分点。海图点「势力」查看分布。自动航行进出敌港会遭巡舰拦截，悬赏优先。自由航行靠近敌港会被追击。可交费、避战或迎战。</p><p><b>四海同伴</b><br>在港口点击船长头像或按 C 管理船员。前往任一酒馆招募航海士，选好岗位再签约。副官减少海战伤害，炮手增强炮击，瞭望员提升航速，会计师提高卖价占买价的比例。满编四人，换岗免费。</p><p><b>成长与薪资</b><br>航行一天获得 1 经验，累计 5、15、30、50 点升级。每次靠港结算本航次薪资，拖航两天照付但无经验。按时付薪且无欠款，忠诚每天 +1，单次最多 +5。未领足薪资会降 15，欠款可在名册补发。满 90 时能力提升，低于 50 加成减半。</p><p><b>群星舰队</b><br>在港口点顶部的舰队按钮或按 F。选船后自动前往造船厂，确认才会扣款。最多两艘僚船随行，留港的船可在任意港口重新编入，出售返还六成。舰队共用货舱、补给和耐久。纵列加速，横列增强炮击，护卫减少受伤。每场海战按 5 可发动一次协同齐射，每艘僚船额外增加 10 点炮击。</p><p><b>海盗悬赏</b><br>点顶部双剑或拜访总督，选一艘敌舰免费演练。接令后可以选择自动航线或亲自出击。战胜目标可领一次赏金，脱身后仍可追击。去造船厂升级舰炮和装甲。</p><p><b>回合海战</b><br>按 1 至 4 下达常规指令，编有僚船时可按 5 协同齐射。我方先动，击败敌船即可阻止还击。防御装填可抵挡齐射，下一炮增加 16 点伤害，不可叠加。近距能接舷破防，远距可安全撤离。</p><p><b>自由航行</b><br>从海图或码头选择自由航行。用方向键、WASD 或八向舵盘改向，松开后保持航向。点海面可沿直线驶向该点，途经陆地会收帆。空格收放帆，M 标记目的港，E 靠港。雾中和无风带航速降低。</p><p><b>船务</b><br>出发港可购买远航干粮、船猫和青柠汁。每航行一天消耗一份干粮，每两天扣一点耐久。海上自动保存，遇险时可请求拖航。</p><p><b>潮汐牌局</b><br>在任一港口的酒馆，点击左侧的洛奇或他的名牌，也可以找酒馆老板带路。每局最多三轮，点选至多三张换牌，再选一张小丑牌加分，双方亮牌比分。每种小丑每局限用一次。胜利净赚所押金币，平局退还本金。临时离席后可回到任意酒馆续玩。</p><p><b>酒馆游艺机</b><br>点击酒馆右侧的机器，或靠近它按 E。可选老虎机、骰宝和轮盘，使用船长的游戏金币。每局在下注时结算，结果保存在日志中。</p><p><b>世界海图</b><br>拖动看海图，用滚轮、双指或加减键缩放。点击港口或在名录中搜索港名、国家或地区，选港后可比较货价。第一次到访群岛外的港口额外获得 3 声望。港名采用古今通称，地区沿用现代地理名称。</p><p><b>第一次出海</b><br>去总督府接信，再去交易所买几箱橄榄油。点「出航」，选白松港。到港后去交易所卖货，再到总督府交信。</p><p><b>船只与补给</b><br>每天消耗 1 份补给。远航可在启程时加购干粮，补给港半价。航程、耐久消耗与购粮费用在海图中预览。</p>'+row(btn('继续冒险','close','primary'))+'<p class="dim">星帆物语 · 海上霸业　V1.1</p>'+(window.STAR_ASSETS?'':'<a download href="star-sail-v1.1.html">下载单文件离线版</a>'),'log')
}
function confirmLoad(key){
 if(key==='store'&&!load(SLOT))return storeGame()
 const desc={store:'用当前进度覆盖旧的手动存档？',restore:'读取手动存档？当前自动进度会被替换。',reset:'从晴湾港重新开始？手动存档会保留。'}
 show('确认操作','<p>'+desc[key]+'</p>'+row(btn('取消','save'),btn('确认','confirm:'+key,'primary')),'log')
}
function storeGame(){
 if(!save(SLOT))return feedback('保存失败，请允许浏览器存储网站数据。')
 closeBox()
 if(S.sea)helm.message('已保存手动存档')
 else toast('已保存手动存档')
}
function loadConfirmed(val){
 if(val==='store')return storeGame()
 const progress=val==='reset'?blank():load(SLOT)
 if(!progress)return feedback('没有可用的存档。')
 closeBox()
 if(S.sea)helm.exitSea()
 else {trip=null;voyageUI.close()}
 S=progress;scene()
 if(S.sea){helm.enterSea();helm.message('已读取海上存档，当前已收帆')}
 else toast(val==='reset'?'新的航程开始了':'已读取存档')
 save()
}
function visit(i){
 closeBox();if(trip){trip=null;voyageUI.close();scene()}
 if(S.room===i){headTo('speak');return}
 if(S.room>=0)leave()
 headTo('door:'+i)
}
function act(key){
 const [k,val]=key.split(':'),n=+val
 if(k==='watch')return flotilla.actions(val)
 if(k==='duel')return patrol.action(val)
 if(k==='patrol')return patrol.orders(val)
 if(k==='music')return toggleMusic()
 if(k==='full'){
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('当前浏览器不允许全屏'))
 else toast('可横屏游玩或添加到手机主屏幕')
 return
 }
 if(!trip||trip.phase==='map'||trip.phase==='free'){
   if(k==='save'){if(S.sea)helm.pause();return showSave()}
   if(['store','restore','reset'].includes(k))return confirmLoad(k)
   if(k==='confirm')return loadConfirmed(val)
 }
 if(trip?.manual){
   if(k==='choice')encounters.resolve(val)
   else if(k==='helm')helm.action(val)
   else if(k==='atlas'&&trip.phase==='free')globe.control(val)
   else if(k==='close'&&trip.phase==='free')closeBox()
   else if(k==='help'&&trip.phase==='free'){helm.pause();help()}
   return
 }
 if(trip&&trip.phase!=='map'&&!['skip','choice'].includes(k))return
 note(420,.075,.03)
 switch(k){
 case 'close':if(trip?.phase==='map'&&!dialog.open)voyageUI.list();else closeBox();break
 case 'atlas':voyageUI.control(val);break
 case 'cargo':cargo();break
 case 'fleet':fleet.action(val);break
 case 'realm':realms.action(val);break
 case 'exp':expedition.action(val);break
 case 'crew':crew.action(val);break
 case 'log':log();break
 case 'help':help();break
 case 'recruit':case 'door':case 'leave':case 'speak':headTo(key);break
 case 'arcade':case 'dealer':if(dialog.open)closeBox();headTo(k);break
 case 'table':table.action(val);break
 case 'play':arcade.action(val);break
 case 'talk':talk(S.room<0?6:S.room);break
 case 'visit':visit(n);break
 case 'market':market();break
 case 'buy':case 'sell':order(n,k==='buy');break
 case 'less':quantity(trade.n-1);break
 case 'more':quantity(trade.n+1);break
 case 'max':quantity(trade.max);break
 case 'deal':deal();break
 case 'rumor':rumor();break
 case 'map':case 'sail':chart();break
 case 'free':helm.start(voyageUI.picked());break
 case 'course':destination(n);break
 case 'backmap':backMap();break
 case 'depart':depart();break
 case 'choice':encounters.resolve(val);break
 case 'skip':if(trip?.phase==='sail')trip.progress=trip.choice?1:trip.threshold;break
 default:service(k)
 }
}

document.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]')
 if(button&&!button.disabled){act(button.dataset.act);if(!dialog.open&&document.activeElement===button)button.blur()}
})
$('hint').onclick=interact
view.addEventListener('pointerdown',e=>{
 if(e.button!==0||dialog.open)return
 const b=view.getBoundingClientRect(),p=point((e.clientX-b.x)/b.width*1536,(e.clientY-b.y)/b.height*1024)
 if(trip)return
 view.focus({preventScroll:true})
 if(Math.abs(p.x-guest().x)<70&&p.y>=guest().y-152&&p.y<guest().y+14)return headTo('speak')
 if(S.room>=0){
 if(p.y>906&&Math.abs(p.x-768)<130)return headTo('leave')
 }else{
 const i=doors().findIndex((d,j)=>j===5?((p.y>760&&Math.abs(p.x-d.x)<65)||(p.y>714&&p.y<927&&p.x>870&&p.x<1300)):Math.abs(p.x-d.x)<(j>2?147:215)&&p.y<=d.y+5&&p.y>d.y-(j>2?286:350))
 if(i>=0)return headTo('door:'+i)
 }
 go(p)
})
dialog.addEventListener('cancel',e=>{
 e.preventDefault()
 if(patrol.current()&&!S.fight)return patrol.action('exit')
 if(!patrol.current()&&!['event','distress','battle'].includes(trip?.phase))closeBox()
})
dialog.addEventListener('click',e=>{if(e.target===dialog&&!patrol.current()&&!['event','distress','battle'].includes(trip?.phase))closeBox()})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return
 if(dialog.open){
   if($('trail'))return expedition.key(e)
   if($('tideTable')&&!e.repeat)table.key(e)
   if($('battle')&&e.key.toLowerCase()==='b'&&!e.repeat)patrol.action('board')
   if($('battle')&&/^[1-5]$/.test(e.key)&&!e.repeat)patrol.action(String(+e.key-1))
   return
 }
 const k=e.key.toLowerCase()
 if(trip?.manual){
   if(e.target.closest('button')&&k==='enter')return
   if([' ','enter','escape','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
   if(!e.repeat)helm.keyboard(k)
   return
 }
 if(k==='escape'){
 if(trip?.phase==='map'){if(voyageUI.picked()>=0)voyageUI.list();else backMap()}
 else if(!trip&&S.room>=0)headTo('leave')
 else stop()
 return
 }
 if(trip){if(trip.phase==='map'&&e.target.tagName!=='INPUT'&&['+','=','-'].includes(k))globe.control(k==='-'?'minus':'plus');return}
 if(k==='v'&&!e.repeat)return flotilla.actions('open')
 if(k==='x'&&!e.repeat)return expedition.action('open')
 if(k==='g'&&!e.repeat)return realms.action('open')
 if(k==='c'&&!e.repeat)return crew.action('open')
 if(k==='f'&&!e.repeat)return fleet.action('open')
 if(k==='m'&&!e.repeat)return chart()
 if(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
 e.preventDefault();path=[];intent=null;keys.add(k)
 }else if(['e',' ','enter'].includes(k)){
 if(e.target.closest('button')&&k!=='e')return
 e.preventDefault();if(!e.repeat)interact()
 }
})
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);helm.release(k)})
window.addEventListener('blur',()=>{keys.clear();helm.pause()})
window.addEventListener('pagehide',()=>save())
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();helm.pause();save();ac?.suspend()}else if(!muted)ac?.resume()})
function render(dt){
 g.clearRect(0,0,1536,1024)
 if(trip){shipTick(dt);return}
 const p=S.player
 if(!reduced&&S.room<0){
 for(let i=0;i<67;i++){
 const x=i*271%1536,y=799+i*49%218
 if(x>683&&x<1322&&y<934||x>668&&x<836||x<225&&y<870)continue
 const a=Math.sin(clock*2.6+i*12.35)
 if(a<.46)continue
 g.fillStyle='rgba(255,255,221,'+(a-.46)*1.52+')'
 g.fillRect(x-7,y,14,3);if(a>.92)g.fillRect(x-1,y-6,3,14)
 }
 }
 if(path.length){
 const q=path[path.length-1]
 g.strokeStyle='#92652a';g.lineWidth=5;g.beginPath();g.ellipse(q.x,q.y,25,10,0,0,Math.PI*2);g.stroke()
 g.strokeStyle='#ffffb5';g.lineWidth=3;g.stroke()
 }
 const npc=guest(),inside=S.room>=0
 const drawNpc=()=>actor(g,npc.x,npc.y,inside?S.room+1:7,0,clock,false,inside?5.6:3.8)
 if(p.y>=npc.y)drawNpc()
 actor(g,p.x,p.y,0,p.dir,clock,walk,inside?5:4,true)
 if(p.y<npc.y)drawNpc()
}
function frame(t){
 const dt=Math.min(.05,(t-lastFrame)/1000);lastFrame=t
 if(!document.hidden&&!dialog.open){clock+=dt;step(dt);render(dt)}
 else if(!document.hidden&&dialog.open&&$('trail'))expedition.frame(t)
 else if(!document.hidden&&dialog.open&&patrol.current())patrol.frame(t)
 else if(!document.hidden&&dialog.open&&!reduced&&$('fl-sea'))fleetArt.frame($('fl-sea'),t/1000)
 requestAnimationFrame(frame)
}
utilities();$('clickTip').insertAdjacentHTML('afterbegin',lineIcon('mouse'))
scene();if(S.sea)helm.enterSea();if(S.fight)patrol.resume();if(S.table?.seated&&inTavern())table.open();save();requestAnimationFrame(frame)
const images=['haven','rooms','faces','north','amber','sea'].map(k=>{let m=new Image();m.src=resource(k);return m})
Promise.all([images[S.room>=0?1:[0,3,4][skin(S.port)]].decode(),images[2].decode()]).then(()=>$('splash').remove()).catch(()=>{$('splash').innerHTML='地图载入失败，请刷新页面。'})
