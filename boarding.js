"use strict";
// 白刃战只改变本场海战，钱款和战绩仍统一在 patrol.settle 与航行结算时入账。
const boarding=(()=>{
 const names=['突刺','格挡','佯攻'],counters=['克制佯攻','反击突刺','突破格挡']
 const reads=['压低剑尖，准备突刺','架剑护身，准备格挡','脚步虚浮，准备佯攻']
 const next=m=>(m.intent+(m.round%3===0?2:1))%3
 let effect=null,last=-1
 function begin(b){
   if(b.range!==0||b.boarded||b.result)return
   const spirit=36+crew.count()*2+Math.min(8,Math.floor(S.rep/10))
   const enemy=30+b.kind*10
   b.boarded=true
   b.melee={round:1,spirit,enemy,full:spirit,max:enemy,intent:(b.turn+b.kind)%3,
     log:'胜利多得 25 金币，败退损失 12 耐久。'}
   if(S.fight)save()
   open(b)
 }
 function open(b){
   effect=null
   const title=b.rival>=0?'巡舰舰长':'海盗船长'
   show('登船白刃战','<section id="battle"><div class="fleet-line battle-stripe"><strong>'+lineIcon('patrol')+'登船白刃战</strong><span id="round"></span><span>胜利 +25 金币</span></div>'+
    '<div id="duelHUD"></div><canvas id="swordDeck" width="384" height="144" aria-label="里昂与'+title+'在船上交锋"></canvas>'+
    '<div id="report" aria-live="polite"></div><div id="fightOrders"></div></section>','sail',true)
   $('heading').querySelector('.close').remove()
   status(b);frame(performance.now(),b,true)
 }
 function status(b){
   const m=b.melee
   const gauge=(name,hp,max,cls)=>'<div class="gauge '+cls+'"><div><strong>'+name+'</strong><span>'+hp+' / '+max+'</span></div>'+
    '<div class="rail"><i style="width:'+100*hp/max+'%"></i></div></div>'
   $('round').textContent='第 '+m.round+' 回合'
   $('duelHUD').innerHTML=gauge('里昂',m.spirit,m.full,'ally')+'<b>士气</b>'+gauge(b.rival>=0?'巡舰舰长':'海盗船长',m.enemy,m.max,'foe')
   $('report').innerHTML='<strong>'+(m.over?m.enemy?'对方逼退了登船队':'夺下敌舰旗帜':'对方'+reads[m.intent])+'</strong><span>'+m.log+'</span>'
   $('fightOrders').innerHTML=m.over?row(btn(m.enemy?'退回旗舰 · 耐久 −12':'接受降旗 · 额外 25 金币','duel:report','primary')):
     '<div class="tactics">'+names.map((n,i)=>btn('<strong><kbd>'+(i+1)+'</kbd>'+n+'</strong><small>'+counters[i]+'</small>','duel:'+i)).join('')+
     btn('<strong>撤回旗舰</strong><small>耐久 −12</small>','duel:withdraw')+'</div>'
 }
 function action(b,key,back){
   if(effect)return
   const m=b.melee
   if((key==='report'&&m.over)||(key==='withdraw'&&!m.over)){
     if(!m.enemy){
       b.enemy=0;b.result='win';b.gold+=25;b.captured=true
       b.log='登船获胜，敌方降旗。'
     }else{
       b.hp=Math.max(0,b.hp-12)
       if(!b.hp)b.result='loss'
       b.range=1;b.turn++;b.log='退回旗舰，损失 12 点耐久。'
     }
     delete b.melee
     if(S.fight)save()
     return back()
   }
   if(!/^[012]$/.test(key)||m.over)return
   const ours=+key,theirs=m.intent,win=ours===(theirs+1)%3,tie=ours===theirs
   const hit=win?14:tie?4:0,hurt=win?0:tie?4:12
   m.enemy=Math.max(0,m.enemy-hit)
   if(m.enemy)m.spirit=Math.max(0,m.spirit-hurt)
   m.over=!m.enemy||!m.spirit
   m.log=names[ours]+'对'+names[theirs]+' · '+(win?'敌方士气 −14':tie?'双方士气 −4':'我方士气 −12')
   if(!m.over){m.round++;m.intent=next(m)}
   if(S.fight)save()
   note(win?740:195,.16,.06)
   if(reduced){status(b);frame(performance.now(),b,true);return}
   effect={at:performance.now(),ours,theirs,hit,hurt}
   for(const button of $('fightOrders').querySelectorAll('button'))button.disabled=true
 }
 function frame(t,b,force=false){
   if(!$('swordDeck')||!dialog.open)return
   if(effect&&t-effect.at>=540){effect=null;status(b);force=true}
   if(!force&&(reduced||t-last<33))return
   last=t
   horizon.duel($('swordDeck'),b,b.melee,reduced?0:t/1000,effect)
 }
 return {begin,open,frame,action}
})()
