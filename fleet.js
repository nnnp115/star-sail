"use strict";

// 舰队只保存船籍、出航顺序和阵型。容量、航速和火力由当前编队计算。
const fleet=(()=>{
 const ships=[
   {name:'丰穗号',type:'远洋商船',cost:180,hold:14,skill:'货舱 +14 箱',desc:'宽腹深舱，适合装运大宗货物。'},
   {name:'飞鱼号',type:'领航快船',cost:220,hold:4,speed:20,skill:'货舱 +4 · 航速 +20%',desc:'领航员会为全队寻找顺风航道。'},
   {name:'赤隼号',type:'护航炮舰',cost:280,hold:2,guns:8,skill:'货舱 +2 · 炮击 +8',desc:'舷侧重炮随旗舰开火，增加每次炮击的威力。'},
   {name:'星驰号',type:'特制邮船',cost:360,hold:10,speed:15,skill:'货舱 +10 · 航速 +15%'},
   {name:'金龙号',type:'重型战列舰',cost:520,hold:6,guns:12,armor:3,skill:'货舱 +6 · 炮击 +12 · 减伤 3'}
 ]
 const forms=[
   {name:'纵列',skill:'航速 +10%',speed:10},
   {name:'横列',skill:'炮击 +4',guns:4},
   {name:'护卫',skill:'减伤 3',armor:3}
 ]
 const fresh=()=>({owned:[],active:[],form:0})
 function stats(active=S.fleet.active){
   const formation=active.length?forms[S.fleet.form]:{}
   const nation=realms.bonus()
   let hold=S.capacity,speed=nation.speed+(formation.speed||0),guns=nation.guns+(formation.guns||0),armor=nation.armor+(formation.armor||0)
   for(const i of active){
     hold+=ships[i].hold
     speed+=ships[i].speed||0
     guns+=ships[i].guns||0
     armor+=ships[i].armor||0
   }
   return {hold,speed:speed+crew.bonus(2),guns:guns+crew.bonus(1),armor:armor+crew.bonus(0)}
 }
 const capacity=()=>stats().hold
 const sailing=()=>S.fleet.active.length>0
 const title=()=>sailing()?'星帆舰队':'星帆号'
 const line=()=>forms[S.fleet.form].name+'阵 · '+S.fleet.active.map(i=>ships[i].name).join('、')
 const actionButton=(label,key,style='',off=false)=>btn(label,'fleet:'+key,style,off)
 const wallet=()=>'<span class="fl-wallet">'+icon('gold')+S.money+' 金币</span>'
 function formations(){
   return '<div class="fl-forms" aria-label="舰队阵型">'+forms.map((f,i)=>
     '<button data-act="fleet:form'+i+'" aria-pressed="'+(S.fleet.form===i)+'" '+(sailing()?'':'disabled')+'>'+
     '<i class="fl-shape shape-'+i+'"><i></i><i></i><i></i></i><strong>'+f.name+'</strong><small>'+f.skill+'</small></button>'
   ).join('')+'</div>'
 }
 function card(ship,i){
   const {owned,active}=S.fleet,has=owned.includes(i),on=active.includes(i)
   const controls=has?row(actionButton(on?'留港':'编入','toggle'+i,on?'':'primary'),actionButton('出售','sell'+i)):
     actionButton(icon('gold')+ship.cost+' · 购船','buy'+i,'primary')
   const status=has?(on?'随行':'待命'):''
   return '<article class="fl-card fl-'+i+(on?' fl-atsea':'')+'">'+
     '<div class="fl-picture">'+fleetArt.icon(i)+(status?'<span>'+status+'</span>':'')+'</div>'+
     '<div class="fl-detail"><div><strong>'+ship.name+'</strong><small>'+ship.type+'</small></div>'+
     '<div class="fl-skill">'+ship.skill+'</div></div>'+controls+'</article>'
 }
 function open(msg=''){
   const {active}=S.fleet,{hold,speed,guns,armor}=stats()
   const caption=msg||(!sailing()?'购入第一艘僚船后即可选择阵型，最多两艘僚船随行。':
     '每场海战可用一次协同齐射。'+(active.length===2?'编队已满，新船将在港口待命。':'待命船可在任意港口重新编入。'))
   const place=ports[S.port]+(S.room===4?' · 造船厂':'')
   show('星帆舰队','<section id="fl-panel">'+
     '<div class="fl-scene"><canvas id="fl-sea" width="480" height="154" aria-label="星帆号'+(active.length?'与'+active.map(i=>ships[i].name).join('、'):'')+'"></canvas>'+
     '<span class="fl-port">'+icon('anchor')+place+'</span><span class="fl-count">旗舰 · 星帆号　'+(1+active.length)+' / 3 艘</span></div>'+
     '<div class="fl-totals">'+[['货舱',total(S.stock)+' / '+hold],['航速','+'+speed+'%'],['炮击','+'+guns],['减伤',armor+' 点']].map(([name,val])=>'<div>'+name+' <b>'+val+'</b></div>').join('')+'</div>'+
     '<div class="fl-sub"><strong>舰队阵型</strong><small>'+(sailing()?'靠港可自由调整':'需要僚船')+'</small></div>'+formations()+
     '<div class="fl-sub"><strong>船坞</strong><small>'+(S.room===4?'船匠 · 布鲁诺':'购售时会自动前往造船厂')+'</small></div>'+
     '<div class="fl-list">'+ships.map((s,i)=>realms.shipyard(i)||S.fleet.owned.includes(i)?card(s,i):'').join('')+'</div>'+
     '<div class="fl-note" role="status">'+caption+'</div></section>','sail',true)
   $('heading').querySelector('.close').insertAdjacentHTML('beforebegin',wallet())
   fleetArt.frame($('fl-sea'),0)
 }
 function reject(text){
   const note=document.querySelector('.fl-note')
   if(!note)return feedback(text)
   note.textContent=text
   note.classList.add('neg')
   note.scrollIntoView({block:'nearest'})
 }
 function proposal(i,buy){
   const {active}=S.fleet,ship=ships[i]
   const join=buy&&active.length<2
   const next=join?[...active,i]:buy?active:active.filter(id=>id!==i)
   const fee=buy?ship.cost:-Math.floor(ship.cost*.6)
   const deficit=total(S.stock)-stats(next).hold
   const issue=buy&&!realms.shipyard(i)?'请在工业达到 '+(i-1)+' 级的港口购买。':deficit>0?'请先卖出至少 '+deficit+' 箱货物，避免货舱超载。':
     fee>S.money?'还差 '+(fee-S.money)+' 金币。':''
   return {next,fee,issue,join}
 }
 function inspect(i,buy){
   const ship=ships[i],{next,fee,issue,join}=proposal(i,buy)
   const before=stats(),after=stats(next)
   const rows=[['余额',S.money,S.money-fee],['货舱',before.hold,after.hold],['航速',before.speed+'%',after.speed+'%'],['炮击',before.guns,after.guns],['减伤',before.armor,after.armor]]
   const what=buy?'购入':'出售',key=(buy?'buy':'sell')+i
   const effect=buy?(join?'交付后立即编入舰队，采用'+forms[S.fleet.form].name+'阵。':'编队已满，交付后将留港待命。'):'船厂按原价六成回购，成交后从船册移除。'
   show('造船厂 · '+what+'船只','<section id="fl-deal" data-order="'+key+'">'+
     '<div class="fl-contract fl-'+i+'"><div class="fl-picture">'+fleetArt.icon(i)+'</div>'+
     '<div><strong>'+ship.name+' · '+ship.type+'</strong><div class="fl-skill">'+ship.skill+'</div><small>'+ship.desc+'</small></div></div>'+
     '<div class="fl-changes">'+rows.filter(([,a,b])=>a!==b).map(([name,a,b])=>'<div><span>'+name+'</span>'+a+'<span>→</span><b>'+b+'</b></div>').join('')+'</div>'+
     '<p class="'+(issue?'neg':'dim')+'">'+(issue||effect)+'</p>'+
     row(actionButton('返回船坞','open'),actionButton('确认'+what+' · '+Math.abs(fee)+' 金币','confirm'+key,'primary',!!issue))+'</section>','yard')
 }
 function action(key){
   if(trip||S.sea||patrol.current())return
   if(key==='open')return open()
   const {owned,active}=S.fleet
   const match=/^(form|toggle|buy|sell|confirmbuy|confirmsell)([0-4])$/.exec(key)
   if(!match||!dialog.open)return
   const op=match[1],i=+match[2],ship=ships[i],has=owned.includes(i),on=active.includes(i)
   if(op==='form'||op==='toggle'){
     if(!$('fl-panel'))return
     if(op==='form'){
       if(!sailing()||i===S.fleet.form)return
       S.fleet.form=i
       save();open('已切换为'+forms[i].name+'阵，'+forms[i].skill+'。');return
     }
     if(!has)return
     if(!on&&active.length>=2)return reject('两艘僚船都在随行。请先让其中一艘留港。')
     const next=on?active.filter(n=>n!==i):[...active,i]
     const deficit=total(S.stock)-stats(next).hold
     if(deficit>0)return reject('货舱不足，请先卖出至少 '+deficit+' 箱货物。')
     S.fleet.active=next
     const msg=ship.name+(on?'留港待命，可在任意港口重新编入。':'编入舰队。')
     entry(msg);update();open(msg);return
   }
   const buy=op.endsWith('buy')
   if(has===buy||buy&&!realms.shipyard(i))return
   if(!op.startsWith('confirm')){
     if(!$('fl-panel'))return
     if(S.room===4)return inspect(i,buy)
     closeBox()
     if(S.room>=0)leave()
     go(doors()[4],'shipyard:'+key)
     return
   }
   if(S.room!==4||$('fl-deal')?.dataset.order!==key.slice(7))return
   const {next,fee,issue,join}=proposal(i,buy)
   if(issue)return reject(issue)
   S.money-=fee
   S.fleet.owned=buy?[...owned,i]:owned.filter(n=>n!==i)
   S.fleet.active=next
   const msg=buy?'花费 '+fee+' 金币购入'+ship.name+(join?'，已加入舰队。':'，留港待命。'):
     '售出'+ship.name+'，收回 '+(-fee)+' 金币。'
   entry(msg);chime();update();open(msg)
 }
 return {fresh,capacity,stats,sailing,title,line,action,inspect}
})()
