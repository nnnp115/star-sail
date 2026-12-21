"use strict";
const $=s=>document.getElementById(s)
const view=$('view'),g=view.getContext('2d'),stage=$('stage'),dialog=$('modal')
const ports=['晴湾港','白松港','琥珀港'],maps=['haven','north','amber']
const shops=['交易所','总督府','酒馆','旅店','造船厂','码头']
const arts=['market','hall','tavern','inn','yard','anchor']
const people=['商人 · 哈桑','总督 · 奥雷尔','酒馆老板 · 罗莎','旅店老板 · 玛塔','船匠 · 布鲁诺','港务官 · 埃里克','领航员 · 伊芙']
const items=['橄榄油','葡萄酒','羊毛','木材','香料','丝绸']
const values=[[18,24,52,36,83,89],[40,47,24,16,94,76],[35,55,50,39,44,48]]
const stars=[[396,498],[1016,345],[935,817]]
const days=[[0,3,2],[3,0,4],[2,4,0]]
const AUTO='starsail-03-auto',SLOT='starsail-03-save'
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const point=(x,y)=>({x,y})
const total=arr=>arr.reduce((a,b)=>a+b,0)
const blank=()=>({
 version:3,port:0,day:1,room:-1,player:{x:768,y:565,dir:0},
 money:500,stock:[0,0,0,0,0,0],cost:[0,0,0,0,0,0],capacity:20,supplies:12,hull:100,
 rep:0,step:0,visited:[0],voyages:0,
 diary:['第 1 天 · 星帆号停靠在晴湾港。总督正在招募船长。']
})
function load(key){
 try{const s=JSON.parse(localStorage.getItem(key));if(s&&s.version===3&&ports[s.port]&&s.player&&s.stock.length===6)return s}catch{}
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
function utilities(){
 $('utilities').innerHTML=[[muted?'mute':'sound',muted?'静音':'音乐','music'],['save','存档','save'],['help','帮助','help'],['full','全屏','full']].map(([ico,t,k])=>'<button data-act="'+k+'" title="'+(k==='music'?(muted?'开启音乐':'关闭音乐'):t)+'" aria-label="'+t+'">'+lineIcon(ico)+(k==='full'?'':'<span>'+t+'</span>')+'</button>').join('')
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
 if(S.step===3)return ['逐星商人','走访三港并攒下 1200 金币。']
 return ['自由航行','航海委托已完成，继续探索三港。']
}
function hud(){
 const rank=S.rep>=100?'传奇船长':S.rep>=50?'远洋船长':S.rep>=20?'商船船长':'见习船长'
 $('captain').innerHTML=face(0)+'<div><strong>里昂·维加</strong><small><span class="level">Lv.'+(1+Math.floor(S.rep/20))+'</span>'+rank+'</small></div>'
 $('stats').innerHTML=stat('gold','金币',S.money)+stat('cargo','货舱',total(S.stock),S.capacity)+stat('supply','补给',S.supplies,15,S.supplies<4)+stat('hull','船体',S.hull,100,S.hull<30)
 $('quest').innerHTML='<strong>'+icon('paper')+' '+quest()[0]+'</strong><span>'+quest()[1]+'</span>'
 $('controls').innerHTML=btn(icon('cargo')+'货舱','cargo')+btn(icon('log')+'日志','log')+btn(icon('map')+'海图','map')+btn(icon('sail')+'出航','sail','primary')
 $('location').innerHTML=icon('anchor')+(trip?'星辉海域':ports[S.port]+(S.room<0?'':' · '+shops[S.room]))+'<span>'+icon('sun')+'第 '+S.day+' 天</span>'
}
function update(){
 if(S.step===3&&S.visited.length===3&&S.money>=1200){
 S.step=4;S.rep+=50;entry('完成全部委托，获授逐星勋章！');chime();toast('全部委托达成！声望 +50')
 }
 hud();save()
}
function stop(){path=[];intent=null;keys.clear();walk=false}
function doors(){
 const y=S.port===1?372:346
 return [point(272,y),point([768,789,783][S.port],y),point(1266,y),point(180,663),point(1354,663),point(754,917)]
}
const guest=()=>S.room<0?point(496,548):point(768,541)
const exitDoor=point(768,927)
const cabinet=point(1085,647),stand=point(942,686)
function marker(label,x,y,act,cls=''){
 return '<button class="place '+cls+'" style="left:'+x/15.36+'%;top:'+y/10.24+'%" data-act="'+act+'">'+label+'</button>'
}
function scene(){
 $('shell').classList.remove('underway')
 stop();near='';$('hint').classList.remove('show');$('toast').classList.remove('show')
 const inside=S.room>=0
 stage.classList.toggle('room',inside&&!trip)
 const bg=$('scenery')
 bg.style.backgroundImage='url('+resource(trip?'sea':inside?'rooms':maps[S.port])+')'
 bg.style.backgroundPosition=inside&&!trip?(S.room%3*50)+'% '+(S.room<3?0:100)+'%':'center'
 let h=''
 if(!inside){
 doors().forEach((d,i)=>{
 h+=marker(icon(arts[i])+shops[i],d.x,i===5?843:d.y-(i>2?135:134),'door:'+i)
 })
 h+=marker('···',guest().x,guest().y-120,'speak','person')
 }else{
 h+=marker(people[S.room].split(' · ')[0],768,360,'speak')
 if(S.room===2&&!trip){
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
function closeBox(){arcade.close();dialog.close();near='';trade=null;course=-1;keys.clear()}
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
 const y=S.port===1?372:346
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
 if(a==='arcade'&&S.room===2&&!trip)go(stand,key)
 if(a==='speak'){let q=guest();go(point(q.x,q.y+(S.room<0?85:144)),key)}
}
function perform(key){
 stop()
 if(key==='speak'){S.player.dir=2;talk(S.room<0?6:S.room)}
 else if(key==='arcade'&&S.room===2&&!trip){S.player.dir=1;arcade.open()}
 else if(key==='leave')leave()
 else if(key.startsWith('door:'))enter(+key.split(':')[1])
}
function interact(){
 if(dialog.open||trip)return
 if(near)perform(near)
 else toast(S.room<0?'靠近建筑或居民，按 E 互动':'走近人物交谈，或从下方出门')
}
function proximity(){
 let p=S.player,found='',label=''
 if(S.room===2&&dist(p,cabinet)<209){found='arcade';label='使用游艺机'}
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
 return values[port][i]+(day===1?0:((day*3+i*5+port*2)%7)-3)
}
const sellPrice=(i,port=S.port,d=S.day)=>Math.floor(price(i,port,d)*.9)
const avg=i=>S.stock[i]?S.cost[i]/S.stock[i]:0
function market(){
 const t=items.map((it,i)=>'<tr><td>'+it+'</td><td>'+S.stock[i]+'</td><td>'+price(i)+'</td><td>'+sellPrice(i)+'</td><td>'+btn('买入','buy:'+i)+'</td><td>'+btn('卖出','sell:'+i,'',!S.stock[i])+'</td></tr>').join('')
 show('交易所 · '+ports[S.port],'<div class="dim">'+icon('gold')+' '+S.money+' 金币　'+icon('cargo')+' '+total(S.stock)+' / '+S.capacity+'</div><table><thead><tr><th>货物</th><th>持有</th><th>买价</th><th>卖价</th><th colspan="2">交易</th></tr></thead><tbody>'+t+'</tbody></table><p class="dim">价格每日更新。每箱占一格货舱，货舱内可查看买入均价。</p>'+row(btn('返回交谈','talk'),btn('查看货舱','cargo')), 'market',true)
}
function order(i,buy){
 const cost=buy?price(i):sellPrice(i)
 const max=buy?Math.min(Math.floor(S.money/cost),S.capacity-total(S.stock)):S.stock[i]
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
 const t=items.map((it,i)=>'<tr><td>'+it+'</td><td>'+S.stock[i]+'</td><td>'+(S.stock[i]?avg(i).toFixed(1):'—')+'</td><td>'+sellPrice(i)+'</td></tr>').join('')
 show('星帆号 · 货舱','<div class="dim">已装载 '+total(S.stock)+' / '+S.capacity+' 箱　船长声望 '+S.rep+'</div><table><thead><tr><th>货物</th><th>数量</th><th>均价</th><th>本港卖价</th></tr></thead><tbody>'+t+'</tbody></table>'+ (S.step===1?'<p>'+icon('paper')+' 总督的密封信件（不占货舱）</p>':'')+row(btn('关闭','close'),btn(S.room===0?'找商人':'前往交易所','visit:0','primary')),'cargo')
}
function log(){
 const [title,detail]=quest()
 const more=['总督府在广场正北。点一下招牌就能自动走进去。','从码头或「出航」前往白松港，报酬 120 金币。','琥珀港出产香料。交付后获得 260 金币。','已到访 '+S.visited.length+' / 3 港，持有 '+S.money+' / 1200 金币。','你成为了三港闻名的船长，星帆号的故事还在继续。'][S.step]
 show('航海日志','<div class="notice"><b>'+title+'</b><br>'+detail+'<br><small>'+more+'</small></div><p>第 '+S.day+' 天　航行 '+S.voyages+' 次　声望 '+S.rep+'</p><div class="entries">'+S.diary.map(e=>'<p class="dim">'+e+'</p>').join('')+'</div>'+row(btn('关闭','close'),btn('查看海图','map','primary')),'log')
}
function speech(i,text,opts){
 show(i===6?'广场':shops[i],'<div class="speech">'+face(i+1)+'<div><strong>'+people[i]+'</strong><p>'+text+'</p></div></div>'+opts,arts[i]||'map')
}
function talk(i){
 const back=opt('结束交谈','close')
 const space=15-S.supplies,repair=100-S.hull
 let msg,choices
 switch(i){
 case 0:msg='今天刚到了一船好货！'+['橄榄油和葡萄酒，往北运很划算。','本地的羊毛和木材，在南方很抢手。','香料和丝绸是我们港口的特产。'][S.port];choices=[opt('买卖货物','market'),opt('查看货舱','cargo')];break
 case 1:{
 const job=S.step
 msg=['里昂，能替我送一封信去白松港吗？交到那里的总督手上，就能领到 120 金币。',S.port===1?'是晴湾港送来的信！快交给我吧。':'白松港在海图的东北方，记得把信交给那里的总督。','晴湾港正筹办庆典。带 3 箱香料去那里，换 260 金币的酬劳吧。','走遍三港，攒下 1200 金币。你会成为群岛最出色的商人。','三港都在传唱星帆号的故事。愿星光永远为你引路！'][job]
 choices=[]
 if(job===0)choices.push(opt('接下送信委托','accept'))
 if(job===1&&S.port===1)choices.push(opt('交付信件','deliver','+120 金币'))
 if(job===2&&S.port===0)choices.push(opt('交付 3 箱香料','spice','+260 金币'))
 choices.push(opt('查看航海日志','log'));break}
 case 2:msg='航海人都知道，风向会变，行情也一样。来打听消息，还是给船上添点吃的？';choices=[opt('打听商路','rumor','免费'),opt('买 3 份干粮','snack','6 金币',space<3),opt('去右侧的游艺机','arcade','金币游戏')];break
 case 3:msg='楼上能听见潮声。睡个好觉，明天再看行情吧。住宿还送两份早餐。';choices=[opt('休息一晚','rest','8 金币'),opt('帮厨一天','work','+18 金币')];break
 case 4:msg='星帆号的船体耐久还有 '+S.hull+'。每次出海前都要好好检查船板。';choices=[opt('修复船体','repair',repair?repair+' 金币':'已完好',!repair),opt('扩建货舱','expand',S.capacity<40?'加 5 格 · 160 金币':'已满级',S.capacity>=40),opt('亲手修船','patch','1 天 · +25 耐久',!repair)];break
 case 5:msg='航行每天消耗一份补给和两点耐久。海上可能遇到风浪，至少留 20 点耐久再走。';choices=[opt('选择目的港','sail'),opt('补满物资','refill',space?space*2+' 金币':'已补满',!space),opt('搬运货物一天','dockjob','+3 补给 · +10 金币')];break
 case 6:msg='我是伊芙，正在为这片海域绘图。第一次出海？先去总督府接封信，再去交易所挑几箱特产。';choices=[opt('查看海图','map'),opt('请教航行方法','help')];break
 }
 speech(i,msg,options(...choices,back))
}
function service(k){
 const gap=15-S.supplies,fix=100-S.hull
 const changes={
 accept:[0,'接下送信委托。请将信件送到白松港总督府。',()=>{S.step=1}],
 deliver:[-120,'信已送达！获得 120 金币和 20 声望。下一份委托要在晴湾港交付 3 箱香料。',()=>{S.step=2;S.rep+=20}],
 spice:[-260,'庆典物资已交付！获得 260 金币和 30 声望。',()=>{S.step=3;S.rep+=30;S.cost[4]=Math.round(avg(4)*(S.stock[4]-3));S.stock[4]-=3}],
 snack:[6,'购入 3 份干粮。',()=>S.supplies+=3],
 rest:[8,'在旅店住了一晚，补充了早餐。新一天的货价已更新。',()=>{S.day++;S.supplies=Math.min(S.supplies+2,15)}],
 work:[-18,'帮厨一天，赚了 18 金币。',()=>S.day++],
 repair:[fix,'船体修复如新。',()=>S.hull=100],
 patch:[0,'花了一天修船，耐久恢复至 '+Math.min(100,S.hull+25)+'。',()=>{S.hull=Math.min(100,S.hull+25);S.day++}],
 expand:[160,'扩建完成！货舱可装 '+(S.capacity+5)+' 箱。',()=>S.capacity+=5],
 refill:[gap*2,'已补满物资，共 15 份。',()=>S.supplies=15],
 dockjob:[-10,'在码头忙了一天，获得 10 金币和干粮。',()=>{S.day++;S.supplies=Math.min(15,S.supplies+3)}]
 }
 if(k==='spice'&&S.stock[4]<3)return feedback('需要 3 箱香料。去琥珀港的交易所看看吧。')
 const [fee,msg,change]=changes[k]
 if(fee>S.money)return feedback('金币不足，可以去旅店帮厨或去码头搬货。')
 S.money-=fee;change();entry(msg);update();chime()
 speech(S.room,msg,options(opt('继续交谈','talk'),opt('结束交谈','close')))
}
function rumor(){
 let best={gain:-Infinity}
 items.forEach((it,i)=>ports.forEach((p,j)=>{
 const to=sellPrice(i,j,S.day+days[S.port][j]),gain=to-price(i)
 if(j!==S.port&&gain>best.gain)best={it,i,p,to,gain}
 }))
 const {it,i,p,to}=best
 speech(2,'今天这里的'+it+'只卖 '+price(i)+' 金币。现在出发，预计到'+p+'能卖 '+to+' 金币一箱。别错过啦！',options(opt('查看海图','map'),opt('继续交谈','talk')))
}

// 海图模式只在抵达时结算，关闭页面不会丢失航行前的存档。
function chart(){
 closeBox();stop();save()
 trip={to:-1,progress:0,choice:null,phase:'map'}
 scene()
 $('location').innerHTML=icon('map')+'星辉海域<span>'+icon('sun')+'第 '+S.day+' 天</span>'
 $('places').innerHTML=ports.map((name,i)=>marker(icon('anchor')+name+(i===S.port?' · 当前位置':' · '+days[S.port][i]+'天'),[310,1150,1190][i],[410,248,702][i],'course:'+i,'route')).join('')+'<div class="banner">选择目的港<button data-act="backmap">返回港口</button></div>'
}
function backMap(){closeBox();trip=null;scene()}
function destination(j){
 if(j===S.port){toast('你已经在'+ports[j]+'了');return}
 const n=days[S.port][j],t=items.map((it,i)=>{
 const v=sellPrice(i,j,S.day+n),p=price(i)
 return '<tr><td>'+it+'</td><td>'+p+'</td><td>'+v+'</td><td class="'+(v>p?'pos':'neg')+'">'+(v>p?'+':'')+(v-p)+'</td></tr>'
 }).join('')
 course=j
 const issue=S.hull<20?'耐久低于 20，请到造船厂修船。':S.supplies<n?'补给不足，请到码头补给。':''
 show(ports[S.port]+' → '+ports[j],'<div>航程 <b>'+n+' 天</b>　补给 −'+n+'　船体 −'+n*2+'</div><table><thead><tr><th>货物</th><th>本港买价</th><th>预计卖价</th><th>每箱差价</th></tr></thead><tbody>'+t+'</tbody></table><p class="dim">按今天出发、准时抵达估算。途中遇到风浪可能延迟。</p>'+(issue?'<p class="neg">'+issue+'</p>':'')+row(btn('重选','close'),issue?btn('返回港口','backmap','primary'):btn('扬帆起航','depart','primary')),'sail',true)
}
function depart(){
 const j=course,n=days[S.port][j]
 if(j<0||j===S.port||S.hull<20||S.supplies<n)return
 closeBox();note(330,.65);note(493,.67,.065,.28)
 trip={to:j,progress:0,choice:null,phase:'sail',n}
 sailingText()
}
function sailingText(){
 $('shell').classList.add('underway')
 $('places').innerHTML='<div class="banner">'+icon('sail')+'驶向'+ports[trip.to]+'　<span id="progress">0%</span><button data-act="skip">快进</button></div>'
}
function eventAtSea(){
 trip.phase='event'
 if(S.voyages%2===0){
 show('海上相遇','<div class="speech">'+face(7)+'<p>一艘渔船的缆绳断了。船员正挥着红布求救，我们要停下来帮忙吗？</p></div>'+options(opt('停船帮忙','choice:help','多用 1 天 · 声望 +8',S.supplies<=trip.n),opt('指引附近的巡逻船','choice:pass','维持航程')),'anchor')
 }else{
 show('风暴来临','<div class="speech">'+face(6)+'<p>西边的乌云追上来了！船长，是要减速绕开风暴，还是迎着浪头冲过去？</p></div>'+options(opt('收帆绕行','choice:detour','多用 1 天',S.supplies<=trip.n),opt('顶风前进','choice:storm','耐久 −10')),'sail')
 }
}
function continueTrip(choice){closeBox();trip.choice=choice;trip.phase='sail';sailingText()}
function arrive(){
 const {choice,to,n}=trip
 const delay=Number(choice==='help'||choice==='detour')
 const food=n+delay
 S.day+=food;S.supplies=Math.max(0,S.supplies-food)
 S.hull=Math.max(0,S.hull-n*2-(choice==='storm'?10:0))
 S.rep+=2+(choice==='help'?8:0);S.voyages++
 S.port=to;if(!S.visited.includes(to))S.visited.push(to)
 S.player={x:756,y:744,dir:2};S.room=-1
 const text='抵达'+ports[to]+'，航行 '+food+' 天。'+(choice==='help'?'渔民向你致谢，声望额外 +8。':choice==='storm'?'风浪额外损耗 10 点耐久。':'')
 entry(text);trip=null;scene();update();toast(text);chime()
}
function shipTick(dt){
 if(trip.phase==='sail'){
 trip.progress=Math.min(1,trip.progress+dt/(reduced?1.5:5))
 if(trip.progress>=.48&&!trip.choice){trip.progress=.5;eventAtSea()}
 else if(trip.progress>=1){arrive();return}
 $('progress').textContent=Math.round(trip.progress*100)+'%'
 }
 const [x,y]=stars[S.port],j=trip.to
 const p=trip.progress
 let X=x,Y=y
 g.save();g.lineWidth=6;g.strokeStyle='#ffea99';g.setLineDash([13,15]);g.shadowBlur=5;g.shadowColor='#081725'
 const targets=j<0?[0,1,2].filter(i=>i!==S.port):[j]
 targets.forEach(i=>{
 const [u,v]=stars[i],a=(x+u)/2-(S.port&&i?185:0),b=(y+v)/2+(S.port&&i?0:76)
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,u,v);g.stroke()
 if(j!==-1){X=x*(1-p)**2+2*a*p*(1-p)+u*p*p;Y=y*(1-p)**2+2*b*p*(1-p)+v*p*p}
 })
 g.restore();vessel(g,X,Y+47,clock,j>=0&&stars[j][0]<x)
}
function showSave(){
 const s=load(SLOT)
 show('航海存档','<p>当前进度　<b>'+ports[S.port]+' · 第 '+S.day+' 天</b></p><div class="notice">手动存档<br>'+(s?ports[s.port]+' · 第 '+s.day+' 天 · '+s.money+' 金币':'<small>暂无存档</small>')+'</div>'+options(opt(s?'覆盖手动存档':'保存当前进度','store'),opt('读取手动存档','restore','›',!s),opt('重新开始','reset'))+'<p class="dim">自动保存与手动存档分别保存在本机当前浏览器中。清除网站数据将移除存档。</p>','log')
}
function help(){
 show('航海手册','<p><b>港口漫步</b><br>点地面自动走动，点招牌或门口自动进入。进屋后，点击人物交谈，点击下方门口离开。</p><p><b>键盘</b><br>WASD 或方向键移动，靠近后按 E、空格或回车互动。Esc 关闭菜单或走向出口。M 查看海图。</p><p><b>酒馆游艺机</b><br>点击酒馆右侧的机器，或靠近它按 E。可选老虎机、骰宝和轮盘，使用船长的游戏金币。每局在下注时结算，结果保存在日志中。</p><p><b>第一次出海</b><br>去总督府接信，再去交易所买几箱橄榄油。点「出航」，选白松港。到港后去交易所卖货，再到总督府交信。</p><p><b>船只与补给</b><br>每天消耗 1 份补给、2 点耐久。海况可能改变航期。码头能补给，造船厂能修船，没钱可以打工。</p>'+row(btn('继续冒险','close','primary'))+'<p class="dim">星帆物语 · 港城漫步　V0.3.1 酒馆游艺机</p>'+(window.STAR_ASSETS?'':'<a download href="star-sail-v0.3.html">下载单文件离线版</a>'),'log')
}
function confirmLoad(key){
 if(key==='store'&&!load(SLOT))return storeGame()
 const desc={store:'用当前进度覆盖旧的手动存档？',restore:'读取手动存档？当前自动进度会被替换。',reset:'从晴湾港重新开始？手动存档会保留。'}
 show('确认操作','<p>'+desc[key]+'</p>'+row(btn('取消','save'),btn('确认','confirm:'+key,'primary')),'log')
}
function storeGame(){if(save(SLOT)){closeBox();toast('已保存手动存档')}else feedback('保存失败，请允许浏览器存储网站数据。')}
function visit(i){
 closeBox();if(trip){trip=null;scene()}
 if(S.room===i){headTo('speak');return}
 if(S.room>=0)leave()
 headTo('door:'+i)
}
function act(key){
 const [k,val]=key.split(':'),n=+val
 if(k==='music')return toggleMusic()
 if(k==='full'){
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('当前浏览器不允许全屏'))
 else toast('可横屏游玩或添加到手机主屏幕')
 return
 }
 if(trip&&trip.phase!=='map'&&!['skip','choice'].includes(k))return
 note(420,.075,.03)
 switch(k){
 case 'close':closeBox();break
 case 'save':showSave();break
 case 'store':case 'restore':case 'reset':confirmLoad(k);break
 case 'confirm':
 if(val==='store')return storeGame()
 S=val==='reset'?blank():load(SLOT)||S;trip=null;closeBox();scene();save();toast(val==='reset'?'新的航程开始了':'已读取存档');break
 case 'cargo':cargo();break
 case 'log':log();break
 case 'help':help();break
 case 'door':case 'leave':case 'speak':headTo(key);break
 case 'arcade':if(dialog.open)closeBox();headTo('arcade');break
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
 case 'course':destination(n);break
 case 'backmap':backMap();break
 case 'depart':depart();break
 case 'choice':continueTrip(val);break
 case 'skip':if(trip?.phase==='sail')trip.progress=trip.choice?1:.5;break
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
 if(trip){
 if(trip.phase==='map'){
 const choice=[[277,405],[1154,232],[1196,715]].findIndex(([x,y])=>Math.hypot((p.x-x)/280,(p.y-y)/204)<1)
 if(choice>=0)destination(choice)
 }
 return
 }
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
dialog.addEventListener('cancel',e=>{e.preventDefault();if(trip?.phase!=='event')closeBox()})
dialog.addEventListener('click',e=>{if(e.target===dialog&&trip?.phase!=='event')closeBox()})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||dialog.open)return
 const k=e.key.toLowerCase()
 if(k==='escape'){
 if(trip?.phase==='map')backMap()
 else if(!trip&&S.room>=0)headTo('leave')
 else stop()
 return
 }
 if(trip)return
 if(k==='m'&&!e.repeat)return chart()
 if(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
 e.preventDefault();path=[];intent=null;keys.add(k)
 }else if(['e',' ','enter'].includes(k)){
 if(e.target.closest('button')&&k!=='e')return
 e.preventDefault();if(!e.repeat)interact()
 }
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('pagehide',()=>save())
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();save();ac?.suspend()}else if(!muted)ac?.resume()})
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
 requestAnimationFrame(frame)
}
utilities();$('clickTip').insertAdjacentHTML('afterbegin',lineIcon('mouse'))
scene();save();requestAnimationFrame(frame)
const images=['haven','rooms','faces','north','amber','sea'].map(k=>{let m=new Image();m.src=resource(k);return m})
Promise.all([images[S.room>=0?1:[0,3,4][S.port]].decode(),images[2].decode()]).then(()=>$('splash').remove()).catch(()=>{$('splash').innerHTML='地图载入失败，请刷新页面。'})
