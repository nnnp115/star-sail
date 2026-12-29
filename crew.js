"use strict";

// 岗位表保存航海士编号，履历独立保存，换岗或解约不会丢失历练。
const crew=(()=>{
 const roles=['副官','炮手','瞭望员','会计师']
 const effects=['减伤','炮击','航速','卖价']
 const people=[
   {name:'薇拉',title:'海峡领航官',fee:100,wage:1,skills:[5,3,2,1],quote:'听我号令，迎着浪头转舵。'},
   {name:'巴托',title:'赤礁炮长',fee:115,wage:2,skills:[2,5,1,3],quote:'别急，浪尖上那一炮才打得准。'},
   {name:'诺尔',title:'追风少年',fee:90,wage:1,skills:[2,3,5,1],quote:'桅顶的位置留给我，云背后有风。'},
   {name:'苏绫',title:'丝路掌柜',fee:80,wage:1,skills:[1,2,3,5],quote:'卖丝绸，得等到晚市点灯。'},
   {name:'赫曼',title:'北海老水手',fee:140,wage:2,skills:[5,4,3,2],quote:'我在浮冰里掌了三十年舵。'},
   {name:'萨菲',title:'群岛猎手',fee:100,wage:1,skills:[1,4,3,2],quote:'顺着飞鱼的方向瞄准，绝不会错。'},
   {name:'澪',title:'观星师',fee:130,wage:2,skills:[4,1,5,3],quote:'海图上没有的路，星星会告诉你。'},
   {name:'拉维',title:'香料行商',fee:135,wage:2,skills:[3,2,4,5],quote:'胡椒值多少，闻闻风就知道。'},
   {name:'阿黛拉',title:'远洋护卫',fee:90,wage:1,skills:[4,2,1,3],quote:'我会让每个人都平安回家。'},
   {name:'格岚',title:'独眼神炮手',fee:150,wage:2,skills:[4,5,2,3],quote:'看得清那面旗就能打断它的桅杆。'},
   {name:'阿玛',title:'信风向导',fee:85,wage:1,skills:[1,2,4,3],quote:'燕鸥回巢前，咱们就能靠岸。'},
   {name:'洛伦',title:'商会书记',fee:95,wage:1,skills:[3,1,2,4],quote:'账本翻到最后一页，是回家的船票。'}
 ]
 const fresh=()=>({slots:[null,null,null,null],records:{}})
 const slots=()=>S.crew.slots
 const aboard=()=>slots().filter(id=>id!==null)
 const record=id=>S.crew.records[id]||{xp:0,loyal:75,due:0}
 const debt=()=>total(aboard().map(id=>record(id).due))
 const wages=()=>total(aboard().map(id=>people[id].wage))
 const milestones=[0,5,15,30,50]
 const level=id=>milestones.filter(x=>record(id).xp>=x).length
 function candidates(port=S.port){
   if(port<3)return [[0,1,3],[2,4,7],[5,6,8]][port]
   // 每港三种专长，固定人选，读档不用重掷。
   return [0,1,2].map(i=>(port+i)%4+4*((Math.floor(port/4)+i)%3))
 }
 function bonus(role,id=slots()[role]){
   if(id===null)return 0
   const {loyal}=record(id)
   const skill=people[id].skills[role]+level(id)-1+(loyal>=90?1:0)
   const value=[Math.ceil(skill/2),Math.floor(skill*1.5),skill*3,Math.min(9,skill)][role]
   return loyal<50?Math.floor(value/2):value
 }
 const effect=(role,id)=>role===3?'卖价 '+(90+bonus(role,id))+'%':effects[role]+' +'+bonus(role,id)+(role===2?'%':'')
 // 与航行结算在同一次存档中落盘。拖航期间照付薪资，但不增加航海经验。
 function settle(days,towed=0){
   if(!days||!aboard().length)return ''
   const xp=days-towed,up=[],bill=wages()*days
   const paid=Math.min(bill,S.money)
   let budget=paid,remaining=bill
   for(const id of aboard()){
     const r=record(id),before=level(id),amount=people[id].wage*days
     const share=Math.round(budget*amount/remaining)
     budget-=share;remaining-=amount
     r.xp+=xp
     if(level(id)>before)up.push(people[id].name+' Lv.'+level(id))
     r.due+=amount-share
     r.loyal=clamp(r.loyal+(share<amount?-15:r.due?0:Math.min(xp,5)),0,100)
   }
   S.money-=paid
   entry('出海 '+days+' 天，支付薪资 '+paid+' 金币'+(debt()?'，尚欠 '+debt()+' 金币':'')+'。每人经验 +'+xp+'。'+
     (bill>paid?'未足额领薪的船员忠诚度 −15。':'')+(up.length?'晋升至 '+up.join('、')+'。':''))
   return ' · '+(debt()?'欠薪 '+debt():'薪资 −'+paid)+(up.length?' · '+up.length+' 人升级':'')
 }
 function settleDebt(){
   const paid=Math.min(S.money,debt())
   if(!paid)return
   let budget=paid
   for(const id of aboard()){
     const r=record(id),share=Math.min(r.due,budget)
     if(!share)continue
     budget-=share;r.due-=share
     if(!r.due)r.loyal=Math.min(100,r.loyal+10)
   }
   S.money-=paid
   report('补发薪资 '+paid+' 金币。'+(debt()?'还欠 '+debt()+' 金币。':'欠薪已全部结清。'))
 }
 function report(text){
   entry(text);update();chime();roster(text)
 }
 const button=(text,key,cls='',off=false)=>btn(text,'crew:'+key,cls,off)
 const portrait=id=>'<img alt="" class="cr-face" src="'+crewArt.face(id)+'">'
 const insignia=role=>'<img alt="" class="cr-icon" src="'+crewArt.badge(role)+'">'
 const meter=(value,max)=>'<i class="cr-meter"><i style="width:'+Math.min(100,100*value/max)+'%"></i></i>'
 function progress(id){
   const {loyal,xp}=record(id),lv=level(id),next=milestones[lv],from=milestones[lv-1]
   return '<div class="cr-progress"><span>经验 <b>'+(next?xp+' / '+next:'满级')+'</b></span>'+meter(next?xp-from:1,next?next-from:1)+
     '<span>忠诚 <b class="'+(loyal<50?'neg':'pos')+'">'+loyal+'</b></span>'+meter(loyal,100)+'</div>'
 }
 const badge=id=>'<span class="cr-level">Lv.'+level(id)+'</span>'
 function header(title,body){
   show(title+'<span class="fl-wallet">'+icon('gold')+S.money+' 金币</span>','<div id="crew-panel">'+body+'</div>',inTavern()?'tavern':'sail',true)
 }
 function tabs(hire){
   return '<div class="cr-tabs"><button data-act="crew:open" aria-pressed="'+!hire+'">船员名册　'+aboard().length+' / 4</button>'+
      '<button data-act="crew:hire" aria-pressed="'+hire+'">'+(inTavern()?'酒馆招募':'前往酒馆招募')+'</button></div>'
 }
 function roster(message=''){
   const pay=Math.min(debt(),S.money)
   const cards=slots().map((id,k)=>{
     const title='<div class="cr-job">'+insignia(k)+roles[k]+'</div>'
     if(id===null)return '<section class="cr-card empty">'+title+'<div class="cr-vacancy">'+insignia(k)+'</div>'+
       '<strong>虚位以待</strong><div class="cr-effect">'+['抵御炮火','加强炮击','提高航速','提高卖价'][k]+'</div>'+
       '<div class="cr-filler"></div>'+button('招募','hire')+'</section>'
     const p=people[id],r=record(id)
     return '<section class="cr-card">'+title+'<div class="cr-image">'+portrait(id)+badge(id)+'</div><strong>'+p.name+'</strong>'+
       '<div class="cr-effect">'+effect(k)+'</div>'+progress(id)+
       (r.due?'<span class="neg">欠薪 '+r.due+' 金币</span>':'<small>日薪 '+p.wage+' 金币</small>')+
       button('管理','inspect-'+id)+'</section>'
   }).join('')
   header('星帆号 · 船员',tabs(false)+'<div class="cr-grid">'+cards+'</div>'+
     '<div class="cr-ledger"><span>出海日薪　<b>'+wages()+' 金币</b></span>'+
     (debt()?'<span class="neg">欠薪 '+debt()+'</span>'+button('补发 '+pay+' 金币','pay','primary',!pay):
      '<small>靠港结算 · 留港免薪</small>')+'</div>'+
     '<div class="cr-info" role="status">'+(message||(!aboard().length?'去酒馆邀请航海士上船。每个岗位限一人，可以自由调换。':
      debt()?'补发时优先结清前面的岗位。个人欠薪结清后，忠诚度 +10。':'每航行一天获得 1 经验。点击管理可调换岗位、犒赏或解约。'))+'</div>')
 }
 function recruit(){
   const list=candidates()
   const cards=list.map(id=>{
     const p=people[id],role=id%4,joined=slots().includes(id)
     return '<section class="cr-card"><div class="cr-image">'+portrait(id)+badge(id)+'</div>'+
       '<div class="cr-name"><strong>'+p.name+'</strong><small>'+p.title+'</small></div>'+
       '<div class="cr-job">'+insignia(role)+roles[role]+'<span class="cr-effect">'+effect(role,id)+'</span></div>'+
       '<q>'+p.quote+'</q><small>日薪 '+p.wage+' 金币</small>'+
       (joined?button('已入队 · 管理','inspect-'+id):button(icon('gold')+p.fee+'　'+(aboard().length===4?'查看':'招募'),'inspect-'+id,aboard().length===4?'':'primary'))+'</section>'
   }).join('')
   const routes=navigation.routes(S.port).list
   const next=S.port===0&&!slots().includes(2)?1:ports.map((_,i)=>i).sort((a,b)=>routes[a].miles-routes[b].miles)
     .find(i=>i!==S.port&&candidates(i).some(id=>!list.includes(id)&&!slots().includes(id)))
   const other=candidates(next).find(id=>!list.includes(id)&&!slots().includes(id))
   header(ports[S.port]+' · 酒馆',tabs(true)+'<div class="cr-grid cr-recruits">'+cards+'</div>'+
     '<div class="cr-info">'+(aboard().length===4?'船员已满，解约后才能签下新同伴。':'选好岗位再签约。')+
     '听说'+roles[other%4]+'<b> '+people[other].name+' </b>在'+ports[next]+'的酒馆。'+'</div>')
 }
 function inspect(id,role){
   const p=people[id],r=record(id),current=slots().indexOf(id),newcomer=current<0
   if(newcomer&&(!inTavern()||!candidates().includes(id)))return
   const best=roles.map((_,k)=>k).filter(k=>slots()[k]===null)
   // 不同岗位的加成单位不同，默认选择空缺岗位中最擅长的一个。
   if(role===undefined)role=newcomer?(best.sort((a,b)=>p.skills[b]-p.skills[a])[0]??id%4):current
   const other=slots()[role],full=newcomer&&!best.length,swap=other!==null&&other!==id
   const selectors=roles.map((name,k)=>{
     const owner=slots()[k]
     return '<button class="cr-option" data-act="crew:choose-'+id+'-'+k+'" aria-pressed="'+(k===role)+'" '+(newcomer&&owner!==null?'disabled':'')+'>'+
       insignia(k)+'<span>'+name+'<small>'+(owner===null?'空缺':owner===id?'现任':people[owner].name)+'</small></span>'+
       '<span class="cr-effect">'+effect(k,id)+'</span></button>'
   }).join('')
   const price=newcomer?full?'四个岗位都已有船员，请先解约。':S.money<p.fee?'招募还差 '+(p.fee-S.money)+' 金币。':
     '签约后余 '+(S.money-p.fee)+' 金币，船员日薪合计 '+(wages()+p.wage)+' 金币。':
     other===id?'选中其他岗位即可调任。'+(r.due?'解约前请结清欠薪 '+r.due+' 金币。':''):
     swap?people[other].name+' 将改任'+roles[current]+'，'+effect(current,other)+'。':roles[current]+' 将空缺。'
   const controls=newcomer?button('确认签约 · '+p.fee+' 金币','sign-'+id+'-'+role,'primary',full||swap||S.money<p.fee):
     (current!==role?button(swap?'确认互换':'确认调任','move-'+id+'-'+role,'primary'):
       button('解约','release-'+id,'',!!r.due)+button('犒赏 · 20 金币','gift-'+id,'primary',S.money<20||r.loyal>=100))
   header(newcomer?'航海士 · 签约':'航海士 · 任命',
     '<div class="cr-detail"><div><div class="cr-image">'+portrait(id)+badge(id)+'</div>'+progress(id)+'</div>'+
     '<div><div class="cr-name"><strong>'+p.name+'</strong><small>'+p.title+' · 日薪 '+p.wage+' 金币</small></div>'+
     '<q>'+p.quote+'</q><div class="cr-options">'+selectors+'</div>'+
     '<div class="cr-info">卖价按买价的比例计算，基础为 90%。忠诚满 90 时能力提升，低于 50 时加成减半。犒赏可增加 10 忠诚。</div></div></div>'+
     '<div class="cr-info">'+price+'</div>'+row(button('返回',newcomer?'hire':'open'),controls))
 }
 function action(key){
   if(trip||S.sea||patrol.current())return
   if(key==='open')return roster()
   if(key==='hire'){
     if(inTavern())return recruit()
     closeBox();if(S.room>=0)leave()
     return go(doors()[2],'recruit')
   }
   if(!dialog.open||!$('crew-panel'))return
   if(key==='pay')return settleDebt()
   const [cmd,n,k]=key.split('-'),id=Number(n),role=Number(k),p=people[id]
   if(!p)return
   const current=slots().indexOf(id),r=record(id)
   if(cmd==='inspect')return inspect(id)
   if(cmd==='choose'&&roles[role])return inspect(id,role)
   // 所有扣款动作都校验当前页面和最新余额，防止连击重复处理。
   if(!$('crew-panel').querySelector('[data-act="crew:'+key+'"]:enabled'))return
   if(cmd==='sign'&&inTavern()&&candidates().includes(id)&&current<0&&slots()[role]===null&&S.money>=p.fee){
     S.money-=p.fee;slots()[role]=id;S.crew.records[id]=r
     return report(p.name+' 加入星帆号，担任'+roles[role]+'。签约花费 '+p.fee+' 金币。')
   }
   if(current<0)return
   if(cmd==='move'&&roles[role]&&role!==current){
     const other=slots()[role]
     slots()[current]=other;slots()[role]=id
     return report(p.name+' 改任'+roles[role]+'。'+(other!==null?people[other].name+' 改任'+roles[current]+'。':''))
   }
   if(cmd==='gift'&&r.loyal<100&&S.money>=20){
     S.money-=20;r.loyal=Math.min(100,r.loyal+10)
     return report('花费 20 金币犒赏'+p.name+'，忠诚度升至 '+r.loyal+'。')
   }
   if(r.due)return
   if(cmd==='release'){
     const place=ports[candidates().includes(id)?S.port:ports.findIndex((_,i)=>candidates(i).includes(id))]
     return header('确认解约','<div class="cr-info">与 <b>'+p.name+'</b> 解约后，失去'+roles[current]+'的'+effect(current)+' 加成，签约费不退。<br>日后可在'+place+'酒馆重新招募，保留经验与忠诚度。</div>'+
       row(button('取消','inspect-'+id),button('确认解约','dismiss-'+id,'primary')))
   }
   if(cmd==='dismiss'){
     slots()[current]=null
     report('与'+p.name+'解约，'+roles[current]+'岗位空缺。')
   }
 }
 return {fresh,bonus,candidates,wages,debt,settle,action,count:()=>aboard().length}
})()
