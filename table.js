"use strict";

// 一局最多三轮。两人从同一副牌摸牌，各自的小丑牌用过后本局不可再用。
const tideRules=(()=>{
 const labels=['散牌','一对','两对','三条','顺子','同花','葫芦','四条','同花顺']
 const bases=[0,24,48,70,92,112,138,165,200]
 const jokers=[
   {name:'赤帆',desc:'每张红牌 +6'},
   {name:'夜鸦',desc:'每张黑牌 +6'},
   {name:'双星',desc:'同点每多一张 +14'}
 ]
 const value=id=>id%13+2
 const suit=id=>Math.floor(id/13)
 function score(hand,joker=-1){
   const ranks=hand.map(value).sort((a,b)=>a-b)
   const unique=[...new Set(ranks)]
   const freq=unique.map(r=>ranks.filter(n=>n===r).length).sort((a,b)=>b-a)
   const straight=unique.length===5&&(ranks[4]-ranks[0]===4||(ranks[3]===5&&ranks[4]===14))
   const flush=hand.every(id=>suit(id)===suit(hand[0]))
   const kind=straight&&flush?8:freq[0]===4?7:freq[0]===3&&freq[1]===2?6:flush?5:
     straight?4:freq[0]===3?3:freq[1]===2?2:freq[0]===2?1:0
   const red=hand.filter(id=>suit(id)%2===1).length
   const extra=[red*6,(5-red)*6,(5-unique.length)*14]
   const points=total(ranks),bonus=extra[joker]||0,base=bases[kind]
   return {kind,points,bonus,base,extra,name:labels[kind],sum:points+base+bonus}
 }
 function shuffle(){
   const deck=Array.from({length:52},(_,i)=>i)
   for(let i=51;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     const tmp=deck[i];deck[i]=deck[j];deck[j]=tmp
   }
   return deck
 }
 // 洛奇只看自己的牌。保留成型的牌、对子或只缺一张的顺子和同花。
 function discard(hand){
   const s=score(hand)
   if(s.kind>=4)return []
   const numbered=hand.map((_,i)=>i)
   const many=numbered.filter(i=>hand.some((n,j)=>j!==i&&value(n)===value(hand[i])))
   if(many.length)return numbered.filter(i=>!many.includes(i))
   for(let suitId=0;suitId<4;suitId++){
     const off=numbered.filter(i=>suit(hand[i])!==suitId)
     if(off.length===1)return off
   }
   for(let start=10;start>=1;start--){
     const missing=numbered.filter(i=>{
       const v=start===1&&value(hand[i])===14?1:value(hand[i])
       return v<start||v>start+4
     })
     if(missing.length===1)return missing
   }
   return numbered.sort((a,b)=>value(hand[a])-value(hand[b])).slice(0,3)
 }
 function deal(b){
   const deck=shuffle()
   b.round++
   b.me=deck.splice(0,5)
   b.rival=deck.splice(0,5)
   const draws=discard(b.rival)
   for(const i of draws)b.rival[i]=deck.pop()
   b.rivalDraws=draws.length
   const {extra}=score(b.rival)
   b.rivalJoker=[0,1,2].filter(i=>!b.rivalUsed.includes(i)).sort((i,j)=>extra[j]-extra[i])[0]
   b.replacements=deck.slice(0,3)
   b.pick=[];b.swapped=false;b.joker=-1;b.stage='draw'
 }
 return {labels,bases,jokers,score,discard,deal}
})()

const table=(()=>{
 const {score,jokers}=tideRules
 const {portrait,card,badge,name}=tableArt
 const bets=[1,5,10,25,50,100]
 let stake=10,rules=false,showing=false
 const command=(key,title,style='',off=false)=>btn(title,'table:'+key,style,off)
 const purse=()=>'<span class="wallet">'+icon('gold')+' '+S.money+' 金币</span>'
 function open(){
   if(trip||S.room!==2)return
   rules=false;showing=true
   if(S.table){S.table.seated=true;save()}
   else stake=bets.includes(S.lastStake)&&S.money>=S.lastStake?S.lastStake:S.money>=10?10:S.money>=5?5:1
   render()
 }
 function leave(){
   if(!showing)return
   showing=false;rules=false
   if(S.table){
     if(S.table.stage==='done')delete S.table
     else {S.table.seated=false;toast('洛奇会留着这局牌，回到酒馆可继续。')}
     save()
   }
 }
 function start(){
   if(S.table||!bets.includes(stake)||stake>S.money)return
   const b={round:0,stake,won:0,lost:0,used:[],rivalUsed:[],seated:true}
   tideRules.deal(b)
   S.money-=stake;S.lastStake=stake;S.table=b
   entry('与洛奇开局，押下 '+stake+' 枚金币。')
   update()
 }
 function reveal(b){
   if(b.stage!=='draw'||b.pick.length||!jokers[b.joker]||b.used.includes(b.joker))return
   const a=score(b.me,b.joker).sum,r=score(b.rival,b.rivalJoker).sum
   b.used.push(b.joker);b.rivalUsed.push(b.rivalJoker)
   b.outcome=Math.sign(a-r)
   if(a>r)b.won++
   if(a<r)b.lost++
   b.stage='shown'
   if(b.round===3||b.won===2||b.lost===2){
     b.stage='done'
     const win=Math.sign(b.won-b.lost)
     b.paid=b.stake*(1+win)
     S.money+=b.paid
     const record=S.cardRecord??={win:0,loss:0,draw:0}
     record[win>0?'win':win<0?'loss':'draw']++
     const net=win*b.stake
     entry('潮汐牌局 · 对战洛奇 '+b.won+' 比 '+b.lost+'，押注 '+b.stake+'，返还 '+b.paid+'，净收益 '+(net>0?'+':'')+net+' 金币。')
     if(win>0)chime();else note(win<0?164:330,.25)
     update()
   }else save()
 }
 function action(key){
   if(!showing||!dialog.open||!$('tideTable')||trip||S.room!==2)return
   let swapped=[]
   const b=S.table
   if(key==='rules')rules=!rules
   else if(rules)return
   else if(!b){
     if(key==='deal')start()
     else if(key.startsWith('bet')&&bets.includes(+key.slice(3))&&+key.slice(3)<=S.money)stake=+key.slice(3)
     else return
   }else if(b.stage==='shown'&&key==='next'){
     tideRules.deal(b);save()
   }else if(b.stage==='done'&&key==='again'){
     stake=S.money>=b.stake?b.stake:1
     delete S.table;save()
   }else if(b.stage==='draw'){
     if(/^card[0-4]$/.test(key)&&!b.swapped){
       const i=+key.slice(-1)
       if(b.pick.includes(i))b.pick=b.pick.filter(v=>v!==i)
       else if(b.pick.length<3)b.pick.push(i)
       else return feedback('一次最多换三张，点亮的牌可以取消。')
     }else if(/^joker[0-2]$/.test(key)&&!b.used.includes(+key.slice(-1))){
       b.joker=+key.slice(-1)
     }else if(key==='swap'&&!b.swapped&&b.pick.length){
       swapped=b.pick.slice()
       b.pick.sort((a,c)=>a-c).forEach((i,k)=>{b.me[i]=b.replacements[k]})
       b.pick=[];b.swapped=true
     }else if(key==='reveal')reveal(b)
     else return
     save()
   }else return
   render()
   if(!reduced){
     const fan=(node,i)=>node.animate([
       {opacity:0,translate:'-25% -14%',rotate:'-9deg'},{opacity:1,translate:'0 0',rotate:'0deg'}
     ],{duration:230,delay:i*38,easing:'ease-out',fill:'backwards'})
     if(key==='deal'||key==='next')document.querySelectorAll('#tideTable .playing-row > *').forEach(fan)
     if(key==='swap')swapped.forEach((id,i)=>fan(document.querySelectorAll('#tideTable .own .playing')[id],i))
     if(key==='reveal'){
       document.querySelectorAll('#tideTable .rival .playing').forEach((el,i)=>{
         if(i)el.animate([{transform:'perspective(280px) rotateY(90deg)'},{transform:'perspective(280px) rotateY(0)'}],
           {duration:235,delay:i*48,fill:'backwards',easing:'ease-out'})
       })
     }
   }
 }
 function key(e){
   if(!showing||rules||S.table?.stage!=='draw')return
   const k=e.key.toLowerCase()
   if(/^[1-5]$/.test(k))action('card'+(Number(k)-1))
   if(['q','w','e'].includes(k))action('joker'+'qwe'.indexOf(k))
   if(k==='r')action('swap')
 }
 function lobby(){
   const rec=S.cardRecord||{win:0,loss:0,draw:0}
   const chips=bets.map(n=>'<button data-act="table:bet'+n+'" aria-label="'+n+' 金币" aria-pressed="'+(stake===n&&n<=S.money)+'" '+(n>S.money?'disabled':'')+'>'+n+'</button>').join('')
   const line=S.money?'一人五张牌，每轮再请一位小丑助阵。你出多少金币，我就跟多少。':'钱袋空啦。先去码头搬货或去旅店帮厨，赚了金币再来找我吧。'
   return '<div class="cardhost"><span class="mug">'+portrait()+'</span><div><strong>酒馆牌手 · 洛奇</strong><p>'+line+'</p></div></div>'+
     '<div class="betfelt"><div class="t-line"><strong>选择赌注</strong>'+purse()+'</div><div class="tokens">'+chips+'</div>'+
     '<div class="stakes-note">最多三轮 · 胜局净赚 '+(S.money?stake:0)+'，负局损失 '+(S.money?stake:0)+'，平局退注</div></div>'+
     '<div class="t-line record"><span>战绩　'+rec.win+' 胜　'+rec.loss+' 负　'+rec.draw+' 平</span><span>仅限游戏金币</span></div>'+
     row(btn('离开牌桌','close'),command('deal',S.money?'押 '+stake+' 金币开局':'金币不足','primary',stake>S.money))
 }
 function guide(){
   return '<div class="tableGuide"><p>双方各押相同的游戏金币。每轮分高者拿一面旗，先拿两旗即胜。三轮后旗多者胜，旗数相同退注。获胜收下双方赌注，失败失去本局赌注。</p>'+
    '<p>每轮共用一副新洗的 52 张牌，各拿五张。洛奇先换好牌并选定小丑，只亮一张明牌。你可点选 1 至 3 张换一次，也可不换。选好一张小丑后亮牌，每种小丑每局只能用一次。</p>'+
    '<b>得分 = 五张点数之和 + 牌型分 + 小丑加分</b><p>J、Q、K、A 分别为 11、12、13、14 点。A 可以和 2 到 5 组成顺子。只算最高牌型，同分双方均不得旗。</p>'+
    '<div class="paygrid">'+tideRules.labels.map((s,i)=>'<span>'+s+' <b>+'+tideRules.bases[i]+'</b></span>').join('')+'</div>'+
    '<p>赤帆每张红牌加 6，夜鸦每张黑牌加 6。双星给每组相同点数的第二张起各加 14 分，例如一对加 14，两对或三条加 28。</p>'+
    '<p class="dim">数字 1 至 5 选牌，R 换牌，Q / W / E 选小丑。关闭可暂离，到任意酒馆找洛奇继续。金币无法充值或提现。</p></div>'+
    row(command('rules','返回牌桌','primary'))
 }
 function rundown(s){
   return '<span class="sum"><strong>'+s.name+'</strong>　'+s.points+' + '+s.base+' + '+s.bonus+' = <b>'+s.sum+' 分</b></span>'
 }
 function layout(b){
   const shown=b.stage!=='draw'
   const me=score(b.me,b.joker),other=score(b.rival,b.rivalJoker)
   const flags=n=>'<span class="flags" aria-label="'+n+' 旗">'+[0,1].map(i=>'<i class="'+(i<n?'lit':'')+'">⚑</i>').join('')+'</span>'
   const rival=b.rival.map((id,i)=>card(shown||i===0?id:null)).join('')
   const hand=b.me.map((id,i)=>{
     if(shown||b.swapped)return card(id)
     const pressed=b.pick.includes(i)
     return '<button class="handcard" aria-pressed="'+pressed+'" aria-label="'+name(id)+(pressed?'，待换':'')+'" data-act="table:card'+i+'">'+card(id)+'</button>'
   }).join('')
   const cards=jokers.map((j,i)=>{
     const used=b.used.includes(i)
     return '<button class="trick t'+i+'" aria-pressed="'+(b.joker===i)+'" data-act="table:joker'+i+'" '+(used?'disabled':'')+'>'+
       badge(i)+'<span><strong>'+j.name+'</strong><small>'+j.desc+'</small></span><b>'+(used?'已用':'+'+me.extra[i])+'</b></button>'
   }).join('')
   const mine=b.joker<0?'未选小丑':jokers[b.joker].name+' +'+me.bonus
   const theirs=jokers[b.rivalJoker].name+' +'+other.bonus
   const slot='<div class="t-line roundline"><span>第 '+b.round+' / 3 轮　赌注 '+b.stake+'</span>'+purse()+'</div>'
   const a='<div class="seatline"><strong>洛奇 '+flags(b.lost)+'</strong>'+(shown?rundown(other):'<span class="rivalinfo">已换 '+b.rivalDraws+' 张　'+theirs+'</span>')+'</div>'
   const c='<div class="seatline"><strong>你 '+flags(b.won)+'</strong>'+rundown(me)+'</div>'
   const center=shown?'<div class="comparison">洛奇 '+theirs+' <b>'+(b.outcome>0?'本轮获胜':b.outcome<0?'本轮失利':'本轮平手')+'</b> 你 '+mine+'</div>':
     '<div class="comparison"><span>'+(b.swapped?'已换牌':b.pick.length?'待换 '+b.pick.length+' 张':'点选手牌可换一次')+'</span><b>'+mine+'</b></div>'
   const felt='<section class="tidecloth">'+a+'<div class="playing-row rival">'+rival+'</div>'+center+'<div class="playing-row own">'+hand+'</div>'+c+'</section>'
   if(shown){
     const done=b.stage==='done',net=b.paid-b.stake
     const label=done?net>0?'胜局':net<0?'负局':'平局':'当前旗数'
     const info=done?'返还 '+b.paid+' 金币 · 净收益 '+(net>0?'+':'')+net:'先得两旗或三轮后领先即胜'
     const result='<div class="t-line verdict" aria-live="polite"><strong>'+label+'　'+b.won+' 比 '+b.lost+'</strong><span class="'+(net<0?'neg':'pos')+'">'+info+'</span></div>'
     const comment=done?net>0?'这袋金币归你。下次我可要留一手了。':net<0?'承让，船长。下回见到对子，记得留着双星。':'旗数一样，各自拿回赌注吧。':
       b.outcome>0?'好牌！接下来，看你还剩哪位小丑。':b.outcome<0?'这一旗我收下了。下一轮，咱们换副新牌。':'同分，谁也没拿到旗。再来一轮。'
     const speech='<div class="table-speech"><span class="mug">'+portrait()+'</span><span><strong>洛奇</strong>　'+comment+'</span></div>'
     return slot+felt+speech+result+row(btn(done?'离开牌桌':'暂离','close'),done?command('again','重新选注','primary'):command('next','下一轮','primary'))
   }
   const hint=b.pick.length?'先换牌或取消选择':b.joker<0?'选一张小丑牌':'可直接亮牌'
   return slot+felt+'<div class="trickline"><strong>小丑牌</strong><span>每张限用一次</span><b>'+hint+'</b></div><div class="tricks">'+cards+'</div>'+
     row(command('swap',b.swapped?'已换牌':'换牌　'+b.pick.length+' / 3','',b.swapped||!b.pick.length),command('reveal','亮牌比点','primary',b.joker<0||b.pick.length>0))
 }
 function render(){
   const b=S.table
   show('潮汐牌局','<div id="tideTable" class="'+(b&&!rules?'contest':'')+'">'+(rules?guide():b?layout(b):lobby())+'</div>','rum',!!b||rules)
   const close=$('heading').querySelector('.close')
   close.insertAdjacentHTML('beforebegin','<button class="how" data-act="table:rules">'+(rules?'返回牌桌':'玩法')+'</button>')
   close.setAttribute('aria-label',b&&b.stage!=='done'?'暂离牌桌':'关闭')
   if(b&&b.stage!=='done')close.title='暂离，稍后可继续'
 }
 return {open,leave,action,key}
})()
