"use strict";
// 每个港口的三支船队使用现有航道。航位用游戏内的时间计算，存档只存任务和追击目标。
const flotilla=(()=>{
 const {offset,clear,nearest}=pilotage
 const kinds=['商船','海盗','皇家舰队'],colors=['#76f2c3','#ff927b','#90d6ff']
 const merchants=['金麦号','南风号','银铃号','飞鱼号','宝瓶号','赤霞号']

 const bearings=['北','东北','东','东南','南','西南','西','西北']
 const charts=new Map()
 const fresh=()=>({escorts:0,boardings:0})
 const range=32
 function routes(port){
   if(charts.has(port))return charts.get(port)
   const list=navigation.routes(port).list.filter(r=>r.id!==port&&r.miles>=200).sort((a,b)=>a.miles-b.miles)
   const selected=[]
   for(let i=0;i<3;i++){
     const first=port===0?[2,harbors.findIndex(h=>h.name==='蓬塔德尔加达'),1][i]:-1
     const candidate=list.find(r=>r.id===first)||list.find(r=>{
       const a=offset(harbors[port],harbors[r.id]).angle
       return selected.every(z=>Math.abs(navigation.wrap(a-z.angle))>60)&&r.miles<list[0].miles+600
     })||list.find(r=>selected.every(z=>z.id!==r.id))
     const route=navigation.course(port,candidate.id)
     selected.push({...route,angle:offset(harbors[port],harbors[route.id]).angle})
   }
   charts.set(port,selected)
   return selected
 }
 function newWatch(port){
   return {port,navy:realms.owner(port),pilot:null,pirate:patrol.target()?S.guard.contract:Math.min(2,Math.floor(S.guard.wins/3))}
 }
 function init(s){
   if(!s.watch)s.watch=newWatch(S.port)
 }
 function track(route,miles){
   const p=navigation.position(route.path,Math.min(1,miles/route.miles))
   p.x=navigation.wrap(p.x)
   return p
 }
 function contact(i,s=S.sea){
   const w=s?.watch||newWatch(S.port),p=s||harbors[w.port],route=routes(w.port)[i]
   const speed=[2,2.6,2.3][i],span=Math.min(230,route.miles-72)
   const age=s?s.days+s.part:0
   const leg=(span-[87,100,112][i]+age*24*speed)%(2*span)
   const inbound=leg<span
   const miles=48+Math.abs(span-leg)
   const pos=track(route,miles),d=offset(p,pos)
   const name=[merchants[w.port%merchants.length],patrol.pirateName(w.pirate),realms.shipName(w.navy)][i]
   const settled=[!!w.escort||w.failed,w.gone,w.pass][i]
   return {i,name,route,pos,miles,speed,settled,left:inbound?!pos.left:pos.left,
     distance:Math.round(d.miles),near:d.miles<=range&&clear(p,pos),bearing:bearings[Math.round(d.angle/45)%8],
     destination:inbound?ports[w.port]:ports[route.id],reward:90+Math.min(140,Math.round(route.miles/5))}
 }
 function active(){return !!S.sea&&trip?.phase==='free'&&!S.sea.pending&&!S.fight}
 const command=(t,k,primary=false,disabled=false)=>btn(t,'watch:'+k,primary?'primary':'',disabled)
 const navLabel=w=>realms.name(w.navy)+(w.navy===realms.rival()?' · 敌对':w.navy===realms.flag()?' · 友军':' · 中立')
 function image(i){
   const w=S.sea?.watch||newWatch(S.port)
   return horizon.picture(i,w.navy,w.pirate)
 }
 function panel(title,body,wide=false){
   if(active())helm.pause()
   show(title,'<section id="watch">'+body+'</section>','sail',wide)
 }
 function roster(){
   const s=S.sea,w=s?.watch||newWatch(S.port)
   const list=[0,1,2].map(i=>{
     const a=contact(i)
     const info=[w.escort?'护航中':w.failed?'委托结束':'招募护航',w.gone?'已离开':'可追击',w.pass?'已交涉':navLabel(w)][i]
     return '<button class="wt-card wt-'+i+'" data-act="watch:see'+i+'" '+(a.settled&&!(i===0&&w.escort)?'disabled':'')+'>'+
       image(i)+'<span><small>'+kinds[i]+' · '+info+'</small><strong>'+a.name+'</strong><span>'+
       (i===0&&w.escort?'前往'+ports[w.escort.to]:a.settled?'本航次已结束':a.bearing+' '+a.distance+' 海里')+'</span></span></button>'
   }).join('')
   const stats=S.maritime
   panel('海上霸业 · 船队瞭望',
     '<div class="wt-head"><b>'+ports[w.port]+'海域</b><span>护航 '+stats.escorts+'　白刃战胜利 '+stats.boardings+'</span></div>'+
     '<div class="wt-cards">'+list+'</div><p class="dim">'+(w.escort?'商船跟随你的尾流。送到'+ports[w.escort.to]+'可获 '+w.escort.reward+' 金币，改靠其他港口将失去报酬。':
       '选择一支船队，追至 32 海里内交涉。航行时船队沿海路移动，收帆后时间暂停。')+'</p>'+
     row(command('航行指南','help'),s?command('返回甲板','back'):btn('自由航行','free','primary')),true)
 }
 function guide(){
   panel('船队航行指南','<p><b>瞭望与追踪</b><br>港内或自由航行按 V 瞭望，也可以点海图上的船。选「追踪」自动掌舵。转向取消追踪，空格暂停或继续。遇到事件后可再次扬帆。</p>'+
    '<p><b>商船与护航</b><br>接下委托后商船跟随旗舰。途中若遇劫，击败海盗或缴费保全商船。撤退、绕行、战败、被拖航或改靠其他港口将失去报酬。</p>'+
    '<p><b>海盗与皇家舰队</b><br>海盗可交涉或迎战。近距炮战按 B 登船，击败敌方船长可多得 25 金币。向友军或中立舰队索取护航旗，可驱离一次普通海盗。敌军可缴税或迎战。</p>'+
    row(command('返回瞭望','open')))
 }
 function describe(i,msg=''){
   const s=S.sea,w=s?.watch||newWatch(S.port),a=contact(i)
   if(!i&&w.escort)return convoy()
   if(a.settled)return roster()
   const near=!!s&&a.near,enemy=i===2&&w.navy===realms.rival(),fee=w.navy===realms.flag()?0:12
   const title=['商队领航员 · 妮娜','海盗船长 · 杰罗',navLabel(w)][i]
   const story=['我们要运一批货去'+ports[a.route.id]+'。一路护送到港，商会付你 '+a.reward+' 金币。',
     '想过这条水道？留下 18 金币，或者用你的舰炮说话。',enemy?'这里是禁航区。交税，或接受拦截。':'挂上我们的护航旗，下次遇到普通海盗，巡舰会替你解围。'][i]
   const noSail=!S.hull||(!s||!s.miles)&&S.hull<20||!(S.supplies+(s?.extra||0))
   let choices
   if(!near){
     choices=row(command('返回瞭望','open'),command(noSail?'请先整备':s?'追踪船队':'出港追踪','follow'+i,true,noSail))
   }else if(i===0){
     const good=harbors[w.port].special,priceTag=price(good,w.port),full=total(S.stock)>=fleet.capacity()
     choices=options(opt('接受护航委托','watch:accept',patrol.target()?'需先完成悬赏':'+'+a.reward+' 金币',!!patrol.target()),
       opt('购买 3 份干粮','watch:food',w.food?'已购买':'9 金币',w.food||S.supplies>12||S.money<9),
       opt('购买一箱'+items[good],'watch:goods',w.goods?'已购买':full?'货舱已满':priceTag+' 金币',w.goods||full||S.money<priceTag),
       opt('结束交谈','watch:back'))
   }else if(i===1){
     choices=options(opt('迎战海盗','watch:attack','进入炮战'),opt('缴费通行','watch:bribe','18 金币',S.money<18),
       opt('升旗威慑','watch:scare','需声望 30',S.rep<30),opt('暂时离开','watch:back'))
   }else{
     choices=options(enemy?opt('缴税换取本航次通行','watch:tax','36 金币',S.money<36):
       opt('申请护航旗','watch:flag',fee?fee+' 金币':'友军免费',S.money<fee),
       enemy?opt('迎战巡舰','watch:challenge','功勋 +2'):'',opt('结束交谈','watch:back'))
   }
   panel(kinds[i]+' · '+a.name,'<div class="wt-hero">'+image(i)+'</div><div class="wt-head"><b>'+title+'</b><span>'+a.bearing+' '+a.distance+' 海里</span></div>'+
     '<p>'+story+'</p><div class="wt-note">'+(msg||(!near?'向'+a.destination+'方向航行 · '+a.speed+' 节　进入 32 海里可交涉':'金币 '+S.money+'　补给 '+S.supplies+' / 15　船长声望 '+S.rep))+'</div>'+choices)
 }
 function convoy(){
   const s=S.sea,w=s.watch,e=w.escort
   const rest=Math.round(offset(s,harbors[e.to]).miles)
   panel('商队护航 · '+ports[e.to],'<div class="wt-hero">'+image(0)+'</div><div class="wt-head"><b>'+contact(0).name+' · 随行</b><span>直线 '+rest+' 海里</span></div>'+
     '<p>护送到'+ports[e.to]+'可得 <b>'+e.reward+' 金币</b>和 <b>8 声望</b>。'+(e.safe?'已通过危险海域。':'途中有海盗出没。缴费或迎战都能保全商船。')+'</p>'+
     '<div class="wt-note">改靠其他港口或请求拖航会终止护航。</div>'+
     row(command('手动掌舵','manual'),nearest(s).dock===e.to?btn('靠港交付','helm:dock','primary'):command('沿航线护送','guide',true)))
 }
 function tell(msg){
   closeBox();entry(msg);helm.message(msg);save()
 }
 function actions(k){
   if((trip&&!active())||patrol.current())return
   if(k==='open')return roster()
   if(k==='help')return guide()
   if(/^see[012]$/.test(k))return describe(+k.at(-1))
   const s=S.sea,w=s?.watch
   // 拒绝已关闭的对话和已替换的按钮，防止重复结账。
   if(!dialog.open||!Array.from(document.querySelectorAll('#watch button:enabled')).some(el=>el.dataset.act==='watch:'+k))return
   if(/^follow[012]$/.test(k)){
     const id=+k.at(-1)
     if(contact(id).settled)return
     closeBox()
     if(!s)helm.start()
     if(active()&&!dialog.open)start(id)
     return
   }
   if(!s)return
   if(k==='back'){closeBox();return}
   if(k==='manual'){w.pilot=null;s.aim=null;closeBox();save();return}
   if(k==='guide'&&w.escort){closeBox();start(3);return}
   const i=['accept','food','goods'].includes(k)?0:['attack','bribe','scare'].includes(k)?1:2
   const a=contact(i)
   if(!a.near||a.settled)return
   if(!i){
     if(k==='accept'&&!patrol.target()){
       const to=a.route.id
       w.escort={to,reward:a.reward,ambush:s.miles+Math.max(15,offset(s,harbors[to]).miles*.38)}
       s.next=Math.max(s.next,w.escort.ambush+220)
       s.goal=to;w.pilot=null;s.aim=null
       entry('同意护送'+a.name+'前往'+ports[to]+'。');save();return convoy()
     }
     if(k==='food'&&!w.food&&S.money>=9&&S.supplies<=12){
       S.supplies+=3;S.money-=9;w.food=true
       entry('向'+a.name+'购买干粮，支出 9 金币。');save();return describe(0,'补给 +3　金币 −9')
     }
     const good=harbors[w.port].special,cost=price(good,w.port)
     if(k==='goods'&&!w.goods&&S.money>=cost&&total(S.stock)<fleet.capacity()){
       S.money-=cost;S.stock[good]++;S.cost[good]+=cost;w.goods=true
       entry('向'+a.name+'购买'+items[good]+'，支出 '+cost+' 金币。');save();return describe(0,items[good]+' +1　金币 −'+cost)
     }
   }else if(i===1){
     if(k==='attack'){w.gone=true;return combat('raider')}
     if(k==='bribe'&&S.money>=18){w.gone=true;S.money-=18;return tell('海盗收下 18 金币，转舵离开。')}
     if(k==='scare'&&S.rep>=30){w.gone=true;return tell('海盗认出了你的旗帜，主动退让。')}
   }else if(w.navy===realms.rival()){
     if(k==='challenge'){w.pass=true;return combat('intercept')}
     if(k==='tax'&&S.money>=36){
       w.pass=true;S.money-=36;s.intercepted=true;s.pursuit=0
       return tell('已缴税 36 金币，本航次获准通行。')
     }
   }else if(k==='flag'){
     const fee=w.navy===realms.flag()?0:12
     if(S.money<fee)return
     w.pass=true;w.protect=true;S.money-=fee
     tell('取得护航旗，可抵御一次非悬赏海盗。'+(fee?'支出 12 金币。':''))
   }
 }
 function combat(key){
   helm.pause();encounters.present(key)
 }
 function start(id){
   const s=S.sea
   s.watch.pilot=id
   helm.autopilot()
 }
 function stopPilot(s,msg){
   s.watch.pilot=null;s.aim=null;s.moving=false;helm.message(msg);save()
 }
 function steer(s){
   const w=s.watch,k=w.pilot
   if(k===null)return
   const a=contact(k===3?0:k)
   if(k!==3&&a.settled){stopPilot(s,'目标已离开');return}
   if(k!==3&&a.near){
     stopPilot(s,'进入交涉距离');describe(k);return
   }
   const target=k===3?harbors[w.escort.to]:a.pos
   if(clear(s,target)){s.aim={x:target.x,y:target.y};return}
   // 直线会穿过海岸时，选择航线上离目标最近的可见转向点。
   const candidates=a.route.path.map(p=>({x:navigation.wrap(p.x),y:p.y,t:p.t}))
     .sort((p,q)=>Math.abs(p.t-(k===3?1:a.miles/a.route.miles))-Math.abs(q.t-(k===3?1:a.miles/a.route.miles)))
   const point=candidates.find(p=>clear(s,p))
   if(!point||offset(s,point).miles<.03){stopPilot(s,'海岸阻隔，请手动绕行后再追踪');return}
   s.aim=point
 }
 function flag(w){
   if(!w.protect)return false
   w.protect=false;tell('升起护航旗，皇家舰队驱离了海盗。')
   return true
 }
 function advance(s,near){
   const w=s.watch,e=w.escort
   if(!e&&w.pilot===null&&near.id!==w.port&&near.best<180&&offset(s,harbors[w.port]).miles>540){
     const next=newWatch(near.id)
     next.protect=w.protect;next.pass=w.pass
     s.watch=next;save()
     return false
   }
   if(w.pilot!==null&&w.pilot!==3&&contact(w.pilot).near){
     const id=w.pilot;stopPilot(s,'进入交涉距离');describe(id);return true
   }
   if(e&&!e.safe&&!s.pursuit&&s.miles>=e.ambush&&near.dock<0){
     e.safe=true;s.next=Math.max(s.next,s.miles+220)
     if(!flag(w)){combat('raider');return true}
   }
   return false
 }
 function resolve(key,id,result){
   const w=S.sea.watch
   if(key==='intercept'&&w.navy===realms.rival())w.pass=true
   if(key==='raider'){
     w.gone=true
     if(w.escort&&(id==='run'||id==='hide'||id==='fight'&&result!=='win')){
       w.failed=true;w.escort=null;w.pilot=null;S.sea.aim=null
       entry('护航中断，商船离队。')
       return ' · 护航中断'
     }
   }
   return ''
 }
 function dock(s,to,rescue){
   const e=s.watch.escort
   if(!e)return ''
   if(rescue||e.to!==to){entry('未能护送商船到达'+ports[e.to]+'，委托终止。');return ' · 护航终止'}
   S.money+=e.reward;S.rep+=8;S.maritime.escorts++
   entry('商船安全到达'+ports[to]+'，护航报酬 '+e.reward+' 金币、声望 +8。')
   return ' · 护航 +'+e.reward+' 金币'
 }

 function status(s){
   const w=s.watch
   if(w.pilot!==null&&w.pilot!==3){
     const a=contact(w.pilot)
     return '追踪'+a.name+' · '+a.distance+' 海里'+(s.moving?'':' · 扬帆继续')
   }
   if(w.escort)return '护航至'+ports[w.escort.to]+' · '+(w.escort.safe?'已脱险':'警惕海盗')
   return ''
 }
 // 航标和旗帜在小屏上分开显示，细线连接实际航位。
 let hits=[]
 function paint(ctx,px,ry,width,height,used){
   const s=S.sea,w=s.watch,small=width<530,scale=small?.31:.42
   hits=[]
   const X=px(s.x),Y=ry(s.y),t=reduced?0:clock
   for(let i of [0,1,2]){
     const escort=!i&&w.escort,a=contact(i)
     if(!escort&&a.settled)continue
     const point=escort?s.trail.at(-3)||s.trail[0]:a.pos
     const x=px(point.x),y=ry(point.y)
     if(x<0||x>width||y<0||y>height)continue
     const focused=w.pilot===i||escort
     const text=escort?'护航':kinds[i],color=colors[i],size=small?11:13
     const bw=size*text.length+16
     let u=x,v=y
     const rad=i===0?2.35:i===1?-2.1:-.35
     for(let step=0;step<12;step++){
       if(Math.hypot(u-X,v-Y)>62&&!hits.some(h=>Math.abs(h.x-u)<68&&Math.abs(h.y-v)<67)
         &&v>35&&v<height-48&&u>bw/2&&u<width-bw/2)break
       u=clamp(x+Math.cos(rad+step*.67)*66,bw/2+2,width-bw/2-2)
       v=clamp(y+Math.sin(rad+step*.67)*66,37,height-50)
     }
     ctx.save()
     if(x!==u||y!==v){
       ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
       ctx.fillStyle=color;ctx.fillRect(x-2,y-2,4,4)
     }
     if(focused&&!escort){
       ctx.setLineDash([5,4]);ctx.strokeStyle='#ffda82';ctx.lineWidth=1.6
       ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(x,y);ctx.stroke()
       ctx.setLineDash([])
     }
     ctx.translate(u,v)
     ctx.fillStyle='#071f3990';ctx.beginPath();ctx.ellipse(0,0,19,4,0,0,7);ctx.fill()
     ctx.save();ctx.scale(scale*(a.left===!!i?1:-1),scale)
     ctx.drawImage(horizon.sprite(i,w.navy,w.pirate,t),-66,-104);ctx.restore()
     ctx.fillStyle=focused?'#54331a':'#081c30ee'
     ctx.fillRect(-bw/2,5,bw,size+7)
     ctx.lineWidth=1;ctx.strokeStyle=focused?'#ffda82':color;ctx.strokeRect(-bw/2,5,bw,size+7)
     ctx.font='bold '+size+'px "Noto Sans CJK SC", sans-serif'
     ctx.fillStyle=focused?'#ffda82':color;ctx.fillText(text,0,8+size/2)
     ctx.restore()
     hits.push({x:u,y:v,i,bw})
     used.push([u-bw/2,v-36,u+bw/2,v+28])
   }
 }
 function hit(p){
   return hits.find(h=>Math.abs(h.x-p.x)<=Math.max(h.bw/2,18)&&p.y>=h.y-36&&p.y<=h.y+25)?.i??-1
 }
 return {fresh,init,contact,actions,advance,steer,resolve,dock,status,paint,hit,flag}
})()
