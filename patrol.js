"use strict";

// 悬赏、船厂改装与炮战共用一份船况。演练完全隔离，不写入航海存档。
const patrol=(()=>{
 const foes=[
   {name:'赤鳍号',level:'轻型快船',hp:56,power:10,range:1,miles:55,gold:90,rep:8,
    pattern:['shot','volley','load','close'],clue:'红帆快船专挑商船下手。防住第二轮齐射，再用蓄力炮还击。'},
   {name:'暮鸦号',level:'快速巡洋舰',hp:92,power:15,range:2,miles:80,gold:170,rep:14,
    pattern:['close','guard','volley','open','shot'],clue:'紫帆船善于抢占近身位置。敌人加固船舷时，接舷突袭可以绕过防御。'},
   {name:'黑潮号',level:'重型战列舰',hp:144,power:20,range:2,miles:110,gold:300,rep:24,
    pattern:['guard','volley','open','shot','close','volley','shot'],clue:'黑帆旗舰火力凶猛。先去船厂加固装甲，留意连续两轮的攻势。'}
 ]
 const ranges=['近距','中距','远距']
 const intents={shot:'炮击',volley:'重炮齐射',close:'抢近开火',open:'拉远射击',load:'装填火炮',guard:'加固船舷'}
 const gear={
   guns:{name:'舰炮',price:[90,180],info:'每级炮击伤害 +5'},
   armor:{name:'装甲',price:[80,150],info:'每级抵消 3 点伤害'}
 }
 let selected=0,drill=null,fx=null,lastFrame=-1
 const fresh=()=>({wins:0,cleared:[],contract:-1,guns:0,armor:0})
 const current=()=>drill||S.fight
 const target=()=>foes[S.guard.contract]
 const crossed=()=>lineIcon('patrol')
 function board(index){
   if(trip||S.fight)return
   const m=S.guard
   selected=index??(target()?m.contract:foes.findIndex((_,i)=>!m.cleared.includes(i)))
   if(!foes[selected])selected=0
   const f=foes[selected],active=m.contract===selected,done=m.cleared.includes(selected)
   const cards=foes.map((q,i)=>{
     const taken=m.contract===i,cleared=m.cleared.includes(i)
     return '<button data-act="patrol:pick'+i+'" aria-pressed="'+(i===selected)+'" class="warrant w'+i+'">'+
       '<span class="pennant">'+crossed()+'</span><strong>'+q.name+'</strong><small>'+q.level+'</small>'+
       '<b>'+(cleared?'已领赏':taken?'追击中':q.gold+' 金币')+'</b></button>'
   }).join('')
   const terms=active?'已接令 · 下次自动航行，或自由航行 '+f.miles+' 海里后遭遇。':
     done?'已领过这艘船的悬赏。可以反复演练。':target()?'当前正在追击'+target().name+'，可在对应悬赏中撤销。':
      '下次自动航行，或自由航行 '+f.miles+' 海里后遭遇。获胜另加 '+f.rep+' 声望。'
   const orders=active?row(btn('撤销悬赏','patrol:cancel'),btn('自由出击','free','primary'),btn('选择航线','map','primary')):
     row(btn('前往造船厂','visit:4'),btn('接下悬赏','patrol:take','primary',done||!!target()))
   show('海盗悬赏','<section id="board">'+
     '<div class="fleet-line"><span>'+icon('hull')+' 船体 '+S.hull+'　舰炮 Lv.'+(m.guns+1)+'　装甲 Lv.'+(m.armor+1)+'</span><span>胜场 '+m.wins+'　领赏 '+m.cleared.length+'/3</span></div>'+
     (fleet.sailing()?'<div class="fl-brief">'+fleet.line()+'　每战可协同齐射一次</div>':'')+
     '<div class="warrants">'+cards+'</div>'+
     '<div class="brief"><div><strong>'+f.name+'</strong>　敌舰耐久 '+f.hp+'</div><p>'+f.clue+'</p><small>'+terms+'</small></div>'+
     '<button class="btn practice" data-act="patrol:drill">'+crossed()+' 海战演练 <small>满耐久 · 无消耗 · 不计战绩</small></button>'+orders+'</section>','paper',true)
 }
 function refit(){
   if(trip||S.room!==4)return
   const m=S.guard
   show('战舰改装','<div class="notice">'+icon('gold')+' 可用金币 '+S.money+'　'+icon('hull')+' 船体耐久 '+S.hull+'</div>'+
     options(...Object.entries(gear).map(([key,g])=>{
       const level=m[key],fee=g.price[level]
       return opt('<strong>'+g.name+' Lv.'+(level+1)+'</strong><br><small>'+g.info+'</small>','patrol:'+key,fee?fee+' 金币':'已满级',!fee||S.money<fee)
     }),opt('返回船厂','talk'),opt('查看悬赏','patrol:board')),'yard')
 }
 function orders(key){
   if(trip||current())return
   const m=S.guard
   if(key==='board')return board()
   if(key==='refit')return refit()
   if(key.startsWith('pick'))return board(+key.slice(4))
   if(key==='drill')return begin(true)
   if(key==='take'&&!target()&&!m.cleared.includes(selected)){
     m.contract=selected;entry('接下悬赏，追击'+target().name+'。');update();board(selected);return
   }
   if(key==='cancel'&&target()&&selected===m.contract){
     entry('撤销了对'+target().name+'的追击。');m.contract=-1;update();board(selected);return
   }
   if(S.room===4&&Object.hasOwn(gear,key)){
     const g=gear[key],cost=g.price[m[key]]
     if(!cost||S.money<cost)return
     S.money-=cost;m[key]++
     entry(g.name+'提升至 Lv.'+(m[key]+1)+'，花费 '+cost+' 金币。')
     chime();update();refit()
   }
 }
 const adversary=b=>b.rival>=0?realms.shipName(b.rival):foes[b.kind].name
 function raider(){
   if(trip.card==='intercept'){
     const id=realms.rival()
     trip.foe=realms.rank()>=3?1:0
     return '<div class="raider-line">'+realms.name(id)+' · '+realms.shipName(id)+'　耐久 '+foes[trip.foe].hp+'　战利品 65 金币</div>'+
        btn(crossed()+' 迎战巡舰','duel:begin','primary engage')
   }
   if(!foes[trip.foe])trip.foe=target()?S.guard.contract:Math.min(2,Math.floor(S.guard.wins/3))
   const f=foes[trip.foe]
   const gold=target()?f.gold:[35,55,85][trip.foe]
   return '<div class="raider-line">'+f.name+'　耐久 '+f.hp+'　'+(target()?'悬赏':'战利品')+' '+gold+' 金币</div>'+
     btn(crossed()+' 迎战'+f.name,'duel:begin','primary engage')
 }
 function begin(training){
   if(current()||(!training&&(trip?.phase!=='event'||!['raider','intercept'].includes(trip.card))))return
   const kind=training?selected:trip.foe,f=foes[kind]
   const rival=!training&&trip.card==='intercept'?realms.rival():-1
   const contract=!training&&rival<0&&S.guard.contract===kind
   const b={kind,contract,rival,hp:training?100:S.hull,enemy:f.hp,max:f.hp,range:f.range,turn:1,charged:false,
     startHull:training?100:S.hull,result:'',gold:rival>=0?65:contract?f.gold:[35,55,85][kind],rep:contract?f.rep:5,
     log:'全帆逼近到近距后，可按 B 登船白刃战。'}
   if(training)drill=b
   else{
     if(!trip.manual){b.to=trip.to;b.progress=trip.progress}
     trip.phase='battle';S.fight=b;save()
   }
   fx=null;screen()
 }
 function resume(){
   const b=S.fight
   if(!b)return
   if(!S.sea){
     chart()
     const route=navigation.plan(S.port,b.to)
     trip={to:b.to,n:route.days,route,progress:b.progress,threshold:b.progress,phase:'battle',choice:null}
     globe.frameRoute(route);voyageUI.sailing();globe.draw()
   }
   trip.phase='battle';trip.card=b.rival>=0?'intercept':'raider';trip.foe=b.kind
   fx=null;screen()
 }
 function intent(b){
   const f=foes[b.kind],plan=f.pattern
   const key=plan[(b.turn-1)%plan.length]
   const base={shot:f.power,volley:f.power*2,guard:0,load:0,open:f.power-4,close:f.power-4}[key]
   const harm=Math.max(0,base-3*S.guard.armor-fleet.stats().armor)
   const text=key==='guard'?'炮击伤害减半':key==='load'?'本轮不攻击':'预计伤害 '+harm
   return {key,harm,text:intents[key]+' · '+text}
 }
 function moves(b){
   const foe=intent(b)
   const power=[28,20,12][b.range]+S.guard.guns*5+fleet.stats().guns+(b.charged?16:0)
   const rate=foe.key==='guard'? .5:1
   const fire=Math.floor(power*rate)
   const half=Math.floor(foe.harm/2)
   const orders=[
    {name:b.charged?'蓄力炮击':'舷炮射击',info:'造成 '+fire+' 伤害',hit:fire,hurt:foe.harm},
    {name:'防御装填',info:'受伤 '+Math.min(2,foe.harm)+' · 下炮 +16',hit:0,hurt:Math.min(2,foe.harm)},
    b.range?{name:'全帆逼近',info:'近一档 · 受伤 '+half,hit:0,hurt:half,step:-1}:
     {name:'接舷突袭',info:'破防 · 伤害 36',hit:36,hurt:foe.harm},
    b.range<2?{name:'拉开距离',info:'远一档 · 受伤 '+half,hit:0,hurt:half,step:1}:
     {name:'安全撤离',info:'立即结束战斗',hit:0,hurt:0,escape:true}
   ]
   if(fleet.sailing()){
     const hit=Math.floor((power+S.fleet.active.length*10)*rate)
     orders.push({name:'协同齐射',info:b.volley?'本场已用':'造成 '+hit+' 伤害 · 每战一次',hit,hurt:foe.harm,disabled:b.volley})
   }
   return orders
 }
 function move(i){
   const b=current()
   if(!b||b.result||fx)return
   const a=moves(b)[i],foe=intent(b)
   if(!a||a.disabled)return
   const lastRange=b.range
   if(a.escape)b.result='escape'
   else{
     if(i===1)b.charged=true
     if(i===0||i===4)b.charged=false
     if(i===4)b.volley=true
     b.range+=a.step||0
     b.enemy=Math.max(0,b.enemy-a.hit)
     if(!b.enemy)b.result='win'
     else{
       b.hp=Math.max(0,b.hp-a.hurt)
       if(!b.hp)b.result='loss'
       if(foe.key==='close')b.range=Math.max(0,b.range-1)
       if(foe.key==='open')b.range=Math.min(2,b.range+1)
     }
   }
   b.log=a.name+(a.hit?' 命中 −'+a.hit:'')+'　·　'+(b.enemy?intents[foe.key]+(a.hurt?' 我方 −'+a.hurt:''):'敌舰降旗')
   if(!b.result)b.turn++
   if(!drill)save()
   const fire=!!a.hit,counter=!!a.hurt&&!!b.enemy
   if(fire)note(78,.26,.09,0,'sawtooth')
   if(counter)note(62,.25,.08,.36,'sawtooth')
   if(!fire&&!counter)note(288,.12,.03)
   if(reduced||a.escape)return status()
   fx={volley:i===4,range:lastRange,start:performance.now(),length:fire||counter?770:320,fire,counter}
   for(const el of $('fightOrders').querySelectorAll('button'))el.disabled=true
   $('signal').textContent=a.name+'…'
 }
 function screen(){
   if(current()?.melee)return boarding.open(current())
   const b=current(),title=drill?'海战演练':b.rival>=0?'巡舰拦截':b.contract?'悬赏追击':'遭遇海盗'
   show(title,'<section id="battle"><div class="fleet-line battle-stripe"><strong>'+crossed()+title+'</strong><span id="round"></span>'+
     (drill?'<button data-act="duel:exit">退出演练 ×</button>':'<span>'+icon('gold')+' '+b.gold+' 金币</span>')+'</div>'+
     '<div id="duelHUD"></div><canvas id="duelScene" width="480" height="154" aria-label="星帆号与'+adversary(b)+'交战"></canvas>'+
     '<div id="report" aria-live="polite"></div><div id="fightOrders"></div></section>','sail',true)
   $('heading').querySelector('.close').remove()
   status();frame(performance.now(),true)
 }
 function status(){
   const b=current(),win=b.result==='win',loss=b.result==='loss'
   const gauge=(title,hp,max,side)=>'<div class="gauge '+side+'"><div><strong>'+title+'</strong><span>'+hp+' / '+max+'</span></div>'+
     '<div class="rail"><i style="width:'+100*hp/max+'%"></i></div></div>'
   $('round').textContent='第 '+b.turn+' 回合'
   $('duelHUD').innerHTML=gauge(fleet.title(),b.hp,100,'ally')+(b.range===0&&!b.result&&!b.boarded?'<button id="boardNow" data-act="duel:board" title="登船白刃战 (B)">登船白刃战</button>':'<b>'+ranges[b.range]+'</b>')+gauge(adversary(b),b.enemy,b.max,'foe')
   if(b.result){
     const title=win?b.captured?'白刃战获胜，已含夺旗奖励':'敌舰降旗，海战获胜':loss?'船体受损，战斗失利':'成功摆脱追击'
     const loot=drill?'本次为演练，船况、金币和战绩不变。':loss?'救援船将拖你返航，耗时 2 天，最多收取 30 金币。':
       (win?(b.contract?'悬赏':'战利品')+' +'+b.gold+' 金币　声望 +'+b.rep+(b.rival>=0?'　功勋 +2':'')+'　':'')+(b.startHull===b.hp?'船体无损':'船体耐久 −'+(b.startHull-b.hp))
     $('report').innerHTML='<strong class="'+(loss?'neg':'pos')+'">'+title+'</strong><span>'+loot+'</span>'
     $('fightOrders').innerHTML=drill?row(btn('返回悬赏','duel:exit'),btn('再练一次','duel:again','primary')):
       row(btn(loss?'请求救援':win?'领取奖励并继续':'继续航行','duel:finish','primary'))
     if(win)chime()
   }else{
     $('report').innerHTML='<strong id="signal">敌方将'+intent(b).text+'</strong><span>'+b.log+'</span>'
     $('fightOrders').innerHTML='<div class="tactics'+(fleet.sailing()?' with-fleet':'')+'">'+moves(b).map((a,i)=>
       btn('<strong><kbd>'+(i+1)+'</kbd>'+a.name+'</strong><small>'+a.info+'</small>','duel:'+i,i===0?'primary':i===4?'combined':'',a.disabled)).join('')+'</div>'
   }
 }
 function frame(t,force=false){
   if(current()?.melee)return boarding.frame(t,current(),force)
   const canvas=$('duelScene'),b=current()
   if(!canvas||!b||!dialog.open)return
   if(fx&&t-fx.start>=fx.length){fx=null;status();force=true}
   if(!force&&(reduced||t-lastFrame<32))return
   lastFrame=t
   navalArt.draw(canvas,reduced?0:t/1000,{...b,fx})
 }
 function finish(){
   const b=S.fight
   if(!b?.result||fx||trip?.phase!=='battle')return
   const won=b.result==='win',loss=b.result==='loss'
   const reward={hull:b.hp-b.startHull,money:won?b.gold:0,rep:won?b.rep:0}
   const msg=(won?'击败':loss?'败于':'摆脱')+adversary(b)+(won?'，获得 '+b.gold+' 金币，声望 +'+b.rep:'')+(reward.hull?'，耐久 −'+(-reward.hull):'，船体无损')+'。'
   if(loss&&!S.sea)return rescue(b,msg)
   if(S.sea)settle()
   encounters.finish(b.rival>=0?'intercept':'raider','fight',reward,msg,b.result)
 }
 // 自动航行在靠港前保留战果。刷新后可从战报继续，无法重复领取。
 function settle(){
   const b=S.fight
   if(!b)return
   if(b.result==='win'){
     if(b.captured)S.maritime.boardings++
     if(b.rival>=0)realms.victory()
     else S.guard.wins++
     if(b.contract){
       if(!S.guard.cleared.includes(b.kind))S.guard.cleared.push(b.kind)
       S.guard.contract=-1
     }
   }
   delete S.fight
 }
 function rescue(b,msg){
   const days=Math.ceil(trip.n*b.progress)
   S.hull=0
   const food=Math.max(0,days-S.supplies)*depotRate()
   S.supplies=Math.max(0,S.supplies-days)
   S.money-=food
   const charge=Math.min(30,S.money)
   S.money-=charge;S.day+=days+2
   entry(msg+'救援船拖回'+ports[S.port]+'，拖航费 '+charge+' 金币，途中购粮 '+food+' 金币。')
   S.room=-1;S.player={x:756,y:744,dir:2}
   const pay=crew.settle(days+2,2)
   settle();closeBox();trip=null;voyageUI.close();scene();update()
   toast('获救返港 · 请先到造船厂修船'+pay)
 }
 function action(key){
   if(key==='begin')return begin(false)
   if(!current())return
   if(drill&&(key==='exit'||key==='again')){
     drill=null;fx=null
     if(key==='again')return begin(true)
     return board(selected)
   }
   if(current().melee)return boarding.action(current(),key,screen)
   if(key==='board'&&!fx)return boarding.begin(current())
   if(key==='finish')return finish()
   if(/^[0-4]$/.test(key))move(+key)
 }
 return {fresh,board,orders,action,frame,resume,settle,raider,target,current,pirateName:i=>foes[i].name}
})()
