"use strict";

// 四国是虚构的贸易势力。港口的地理信息与原有存档顺序保持不变。
const realms=(()=>{
 const nations=[
   {name:'苍澜王国',motto:'长风领航',perk:'舰队航速 +10%',ship:'苍翼号',color:'#64c5ff',sea:'西欧、北海与北美东岸'},
   {name:'赤日帝国',motto:'烈火齐鸣',perk:'舰队炮击 +4',ship:'炎冠号',color:'#ff7760',sea:'地中海、加勒比与南美东岸'},
   {name:'翡翠公国',motto:'远洋商会',perk:'特产折扣 +6%',ship:'森隼号',color:'#5ce0a2',sea:'非洲、印度洋与东南亚'},
   {name:'月影联邦',motto:'银月护航',perk:'舰队减伤 +2',ship:'弦月号',color:'#d6a2ff',sea:'东亚、大洋洲与美洲西岸'}
 ]
 const homes=harbors.map((h,i)=>{
   if(i<3)return i
   if(['西欧与北海','波罗的海','北美大西洋岸'].includes(h.region))return 0
   if(['地中海与黑海','加勒比海','南美大西洋岸'].includes(h.region))return 1
   if(['西非与南非','东非与红海','印度洋与波斯湾','东南亚'].includes(h.region))return 2
   return 3
 })
 const titles=['见习使节','骑士','男爵','伯爵','公爵'],levels=[0,2,5,10,18]
 const fresh=()=>({flag:-1,last:-1,merit:[0,0,0,0],ports:{},wins:0})
 const state=()=>S.realms
 const flag=()=>state().flag
 const rival=()=>flag()<0?-1:flag()^1
 const rank=(id=flag())=>id<0?0:levels.filter(x=>state().merit[id]>=x).length-1
 const title=()=>flag()<0?'自由船长':titles[rank()]
 const name=id=>nations[id]?.name||'中立'
 const nation=id=>nations[id]
 const local=(id=S.port)=>state().ports[id]||{trade:0,yard:0}
 const start=id=>nations.map((_,i)=>i===homes[id]?60:i===(homes[id]^1)?20:10)
 // 份额始终合计 100。以最近投资日为锚点计算复苏，查看海图不会写入存档。
 function shares(id,day=S.day){
   const base=start(id),port=local(id)
   if(!port.shares)return base
   const list=port.shares.slice()
   let recovery=Math.floor((day-port.day)/30)*5
   while(recovery>0){
     const from=list.findIndex((x,i)=>x>base[i]),to=list.findIndex((x,i)=>x<base[i])
     if(from<0||to<0)break
     const n=Math.min(recovery,list[from]-base[from],base[to]-list[to])
     list[from]-=n;list[to]+=n;recovery-=n
   }
   return list
 }
 function leader(list,id){
   const max=Math.max(...list)
   return list[homes[id]]===max?homes[id]:list.indexOf(max)
 }
 const owner=(id=S.port,day=S.day)=>local(id).shares?leader(shares(id,day),id):homes[id]
 const hostile=id=>owner(id)===rival()
 const risk=to=>flag()>=0&&!patrol.target()&&(hostile(S.port)||hostile(to))
 const shipName=id=>nations[id].ship
 const bonus=()=>({speed:flag()===0?10:0,guns:flag()===1?4:0,armor:flag()===3?2:0})
 const specialty=(i,port)=>i>=10||i===harbors[port].special
 const available=(i,port=S.port)=>i<10||local(port).trade>=i-8
 const visible=i=>available(i)||S.stock[i]>0
 const shipyard=i=>i<3||local().yard>=i-1
 const repair=()=>Math.ceil((100-S.hull)*(100-10*local().yard)/100)
 function discount(port=S.port,day=S.day){
   const domestic=flag()<0?0:Math.floor(shares(port,day)[flag()]/10)+rank()*2+(flag()===2?6:0)
   return 3*local(port).trade+domestic
 }
 function award(points){
   if(flag()<0)return ''
   const previous=rank()
   state().merit[flag()]+=points
   const msg=rank()>previous?'晋封'+title()+'！':''
   if(msg)entry(name(flag())+'授勋，'+msg)
   return msg
 }
 function victory(){
   state().wins++
   award(2)
   entry('击退'+name(rival())+'巡舰，'+name(flag())+'功勋 +2。')
 }
 const branches={
   trade:{label:'商业',steps:['特产折扣 +3%','解锁青花瓷','解锁航海钟'],cost:[60,100,160]},
   yard:{label:'工业',steps:['修船费用 −10%','解锁星驰号','解锁金龙号'],cost:[80,120,180]},
   guild:{label:'商会赞助',cost:[50]}
 }
 function quote(kind){
   const port=local(),level=port[kind]||0,cost=branches[kind].cost[level]
   const list=shares(S.port),id=flag()
   if(id<0||!cost||kind==='guild'&&list[id]===100)return
   const before=list[id],amount=kind==='guild'?10:20
   for(let k=0;k<amount&&list[id]<100;k++){
     const rest=list.map((n,i)=>i===id?-1:n),other=rest.indexOf(Math.max(...rest))
     list[other]--;list[id]++
   }
   return {list,cost,before,level,after:list[id],leader:leader(list,S.port),merit:kind==='guild'?0:1}
 }
 function invest(kind){
   const q=quote(kind)
   if(!q||S.money<q.cost)return
   const port=local(),old=owner()
   S.money-=q.cost
   state().ports[S.port]={...port,shares:q.list,day:S.day}
   if(kind!=='guild')local()[kind]++
   const promotion=award(q.merit)
   const text=ports[S.port]+branches[kind].label+'支出 '+q.cost+' 金币，'+name(flag())+'份额 '+q.before+'% → '+q.after+'%。'+
     (old!==q.leader?'主导权转归'+name(q.leader)+'。':'')+promotion
   entry(text);chime();update();portView(text)
 }
 const fee=id=>id<0||state().last<0||id===state().last?0:80
 function pledge(id){
   if(id===flag()||S.money<fee(id))return
   const cost=fee(id)
   S.money-=cost;state().flag=id
   if(id>=0)state().last=id
   const text=id<0?'降下国旗，恢复中立身份。':'宣誓效忠'+name(id)+'，获授'+title()+'。'+(cost?'改旗支出 '+cost+' 金币。':'')
   entry(text);chime();update()
   if(id<0)flags()
   else portView(text)
 }
 const button=(label,key,style='',off=false)=>btn(label,'realm:'+key,style,off)
 const crest=(id,cls='')=>'<img src="'+realmArt.flag(id)+'" alt="" class="rl-flag '+cls+'">'
 function sign(){
   const id=flag()
   return crest(id<0?owner():id)+'<b>势力</b><span>'+(id<0?'中立':title())+'</span>'
 }
 function panel(body,tab=''){
   const tabs=tab?'<div class="rl-tabs">'+[['port','港口投资'],['flags','四国效忠'],['map','势力海图']].map(([key,label])=>
      '<button data-act="realm:'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>').join('')+'</div>':''
   show(ports[S.port]+' · 总督府<span class="fl-wallet">'+icon('gold')+S.money+' 金币</span>',
      '<section id="rl-panel">'+tabs+body+'</section>','hall',true)
 }
 function flags(){
   const counts=nations.map(()=>0)
   harbors.forEach((_,i)=>counts[owner(i)]++)
   const cards=nations.map((n,i)=>{
     const current=i===flag()
     return '<article class="rl-nation'+(current?' rl-current':'')+'" style="--tone:'+n.color+'">'+
       '<div class="rl-banner">'+crest(i)+'</div><strong>'+n.name+'</strong>'+
       '<b>'+n.perk+'</b><small>主导 '+counts[i]+' 港</small>'+
       '<div class="rl-enemy">敌对 · '+name(i^1)+'</div>'+
       button(current?'已效忠':i===rival()?'改旗':flag()<0?'选择效忠':'改旗','ask-'+i,current?'':'primary',current)+'</article>'
   }).join('')
   panel('<div class="rl-factions">'+cards+'</div>'+
     '<div class="rl-note">'+(flag()<0?'中立时可以自由贸易。选择效忠后才能替该国投资，敌国巡舰也会开始追击。':
       name(flag())+' · '+title()+'　功勋 '+state().merit[flag()]+'　击退巡舰 '+state().wins+' 次。')+'</div>'+
       (flag()<0?'':row(button('恢复中立','neutral'),button('本港投资','port','primary'))),'flags')
 }
 function confirmFlag(id){
   const n=nations[id],cost=fee(id)
   const intro=id===-1?'不再享有效忠加成，也不会被敌国巡舰追击。各国功勋、港口发展与已购船只保留。':
     n.sea+'是传统势力范围。效忠后获得<b> '+n.perk+'</b>，驶入或离开'+name(id^1)+'主导的港口时会遭遇巡舰。'
   panel('<div class="rl-contract">'+crest(id<0?flag():id)+'<div><strong>'+(id<0?'恢复中立':n.name+' · '+n.motto)+'</strong>'+
     '<p>'+intro+'</p><small>首次效忠和重返原国免费。改投别国需 80 金币，功勋按国家分别保留。</small></div></div>'+
     row(button('返回','flags'),button((id<0?'确认中立':'宣誓效忠')+(cost?' · 80 金币':''),id<0?'leave':'join-'+id,'primary',S.money<cost)))
 }
 function branch(kind){
   const b=branches[kind],lv=local()[kind],cost=b.cost[lv],trade=kind==='trade'
   return '<section class="rl-branch"><strong>'+icon(trade?'market':'yard')+b.label+' Lv.'+lv+
     '<span class="rl-bars">'+[1,2,3].map(i=>'<i class="'+(i<=lv?'filled':'')+'"></i>').join('')+'</span></strong>'+
     '<div class="rl-unlocks">'+b.steps.map((text,i)=>'<span class="'+(lv>i?'pos':'')+'">'+(lv>i?'✓':'Lv.'+(i+1))+'　'+(i===0&&lv>1?(trade?'特产折扣 +'+(3*lv)+'%':'修船费用 −'+(10*lv)+'%'):text)+'</span>').join('')+'</div>'+
     button(cost?'投资 · '+cost+' 金币':'建设完成','plan-'+kind,'primary',!cost||flag()<0)+
     (trade?btn('前往交易所','visit:0'):btn('查看船坞','fleet:open'))+'</section>'
 }
 function portView(msg=''){
   const id=flag(),list=shares(S.port),lead=owner(),next=levels[rank()+1]
   const track=id<0?'效忠后可参与投资':title()+'　功勋 '+state().merit[id]+(next?' / '+next+' → '+titles[rank()+1]:' · 最高爵位')
   const notice=hostile(S.port)?'敌港 · 小心巡舰':id===lead?'本国主导':'贸易港'
   const bars=list.map((n,i)=>'<div style="width:'+n+'%;background:'+nations[i].color+'"></div>').join('')
   const legend=list.map((n,i)=>'<span><i style="background:'+nations[i].color+'"></i>'+name(i).slice(0,2)+' <b>'+n+'%</b></span>').join('')
   const sponsor=id<0?button('选择效忠','flags','primary'):button('赞助商会','plan-guild','',list[id]===100)
   const info=msg||(local().shares?'每次建设获 1 点功勋。下次份额回调在第 '+(S.day+30-(S.day-local().day)%30)+' 天，最多回调 5 个百分点。':
     '投资提升发展等级，增加最多 20 个百分点和 1 点功勋。每 30 天回调 5 个百分点。')
   panel('<div class="rl-harbor" style="background-image:url('+realmArt.harbor(lead)+')">'+crest(lead)+
     '<div><strong>'+name(lead)+'主导</strong><span>'+notice+'</span></div></div>'+
     '<div class="rl-person"><span>'+name(id)+' · '+track+'</span><b>特产折扣 '+discount()+'%</b></div>'+
     '<div class="rl-shares"><div>'+bars+'</div><div>'+legend+'</div></div>'+
     '<div class="rl-build">'+branch('trade')+branch('yard')+'</div>'+
     '<div class="rl-bottom"><div role="status">'+info+'</div>'+sponsor+'</div>','port')
 }
 function confirmPlan(kind){
   const q=quote(kind)
   if(!q)return
   const port=local(),b=branches[kind]
   const rows=[['投资后余额',S.money,S.money<q.cost?'不足':S.money-q.cost],['贸易份额',q.before+'%',q.after+'%'],['主导国',name(owner()),name(q.leader)]]
   if(q.merit)rows.push(['本国功勋',state().merit[flag()],state().merit[flag()]+q.merit])
   const text=kind==='guild'?'争取最多 10 个百分点的份额，不改变等级和功勋。':'升至 Lv.'+(port[kind]+1)+' · '+b.steps[port[kind]]
   panel('<div class="rl-contract">'+crest(flag())+'<div><strong>'+name(flag())+' · '+b.label+'</strong><p>'+text+'</p></div></div>'+
     '<div class="fl-changes">'+rows.map(([label,a,c])=>'<div><span>'+label+'</span>'+a+'<span>→</span><b>'+c+'</b></div>').join('')+'</div>'+
     '<p class="rl-note">'+(S.money<q.cost?'还差 '+(q.cost-S.money)+' 金币。':'建设仅适用于'+ports[S.port]+'。'+(kind==='yard'?'每级降低 10% 修船费用。':'每 10% 本国份额增加 1% 特产折扣。'))+'</p>'+
     row(button('取消','port'),button('确认投资 · '+q.cost+' 金币','fund-'+kind,'primary',S.money<q.cost)))
 }
 function action(key){
   if(trip||S.sea||patrol.current())return
   if(key==='open'){
     if(S.room===1)return flag()<0?flags():portView()
     closeBox();if(S.room>=0)leave()
     return go(doors()[1],'council')
   }
   if(S.room!==1||!dialog.open||!$('rl-panel'))return
   const active=$('rl-panel').querySelectorAll('button:enabled')
   if(!Array.from(active).some(el=>el.dataset.act==='realm:'+key))return
   const [op,k]=key.split('-')
   if(op==='flags')return flags()
   if(op==='port')return portView()
   if(op==='map'){chart();return voyageUI.politics(true)}
   if(op==='ask'||op==='neutral')return confirmFlag(op==='neutral'?-1:+k)
   if(op==='join'||op==='leave')return pledge(op==='leave'?-1:+k)
   if(op==='plan')return confirmPlan(k)
   if(op==='fund')return invest(k)
 }
 return {fresh,flag,name,nation,nations,owner,hostile,risk,rival,shipName,rank,title,shares,bonus,available,visible,specialty,shipyard,repair,discount,victory,sign,action}
})()
