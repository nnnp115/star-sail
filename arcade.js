"use strict";

// 三种游戏共用的单局规则。倍数包含本金，结算与动画分开。
const games = (() => {
  const titles = ['老虎机', '骰宝', '轮盘']
  const symbols = ['红七', '帆船', '船锚', '酒杯', '金币']
  const prizes = [20, 8, 5, 4, 3]
  const wheel = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,
                 24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
  const color = n => n === 0 ? '绿' : wheel.indexOf(n)%2 ? '红' : '黑'

  function randomInt(count) {
    // 拒绝超出整倍数区间的值，使每一格的概率一致。
    const limit = 256 - 256 % count
    const byte = new Uint8Array(1)
    do { crypto.getRandomValues(byte) } while (byte[0] >= limit)
    return byte[0] % count
  }

  function slots(values) {
    const [a,b,c] = values
    const mult = a === b && b === c ? prizes[a] : a === b || b === c ? 2 : 0
    return {values, mult, detail:values.map(i => symbols[i]).join(' / ')}
  }
  function dice(values, pick) {
    const [a,b,c] = values, sum = a+b+c
    const triple = a === b && b === c
    const match = triple ? '围骰' : sum > 10 ? '大' : '小'
    const mult = match === pick ? triple ? 32 : 2 : 0
    return {values, mult, detail:values.join('+')+'＝'+sum+' · '+match}
  }
  function roulette(n, pick) {
    const hit = [color(n), n===0 ? '' : n%2 ? '单' : '双'].includes(pick)
    const mult = pick===n ? 36 : hit ? 2 : 0
    return {values:[n], mult, detail:color(n)+' '+n}
  }
  function draw(mode, pick) {
    if (mode === 0) return slots(Array.from({length:3}, () => randomInt(5)))
    if (mode === 1) return dice(Array.from({length:3}, () => 1+randomInt(6)), pick)
    return roulette(randomInt(37), pick)
  }
  return {titles, symbols, prizes, wheel, color, draw, slots, dice, roulette}
})()

const arcade = (() => {
  const stakes = [1,5,10,25,50,100]
  const colors = {红:'#c4343c', 黑:'#112839', 绿:'#008364'}
  const playBtn = (label, key, active, off=false) =>
    '<button type="button" class="btn" data-act="play:'+key+'" aria-pressed="'+active+'"'+
    (off ? ' disabled' : '')+'>'+label+'</button>'
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3L21 12L6 21Z" fill="currentColor"/></svg>'
  const reelIcon = i => i ? icon(['','sail','anchor','tavern','gold'][i]) : '<span class="seven">7</span>'
  const pips = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
  let active = false, mode, stake, pick, chosen, last, timer
  const running = () => timer !== undefined

  function open() {
    active = true
    mode = 0
    stake = S.money>=10 ? 10 : S.money>=5 ? 5 : 1
    last = null
    chosen = 7
    pick = null
    show('酒馆游艺机', '<section id="arcade"></section>', 'gold')
    dialog.classList.add('arcade-box')
    $('heading').insertAdjacentHTML('afterbegin','<img class="cabinet-mini" alt="" src="'+resource('machine')+'">')
    $('heading').querySelector('.ico').remove()
    $('heading').querySelector('.close').insertAdjacentHTML('beforebegin','<span id="bank"></span>')
    display()
  }
  function close() {
    if (!active) return
    clearTimeout(timer)
    timer = undefined
    active = false
    dialog.classList.remove('arcade-box')
  }

  function reels(values) {
    const strip = values.map((i,col) =>
      '<div class="reel" role="img" aria-label="'+games.symbols[i]+'"><div>'+
      Array.from({length:11+col*3},(_,k) => '<span class="fruit">'+reelIcon((k+i)%5)+'</span>').join('')+
      '</div></div>').join('')
    return '<div class="reels">'+strip+'</div>'
  }
  const dots = n => pips[n-1].map(j =>
    '<i style="grid-area:'+(1+Math.floor(j/3))+'/'+(j%3+1)+'"></i>').join('')
  function hand(values) {
    return '<div class="dice">'+values.map(n =>
      '<div class="die" role="img" aria-label="'+n+' 点">'+dots(n)+'</div>'
    ).join('')+'</div>'
  }
  function disc(n) {
    const increment = 360/37
    const wedges = games.wheel.map((v,i) =>
      '<g transform="rotate('+(i*increment)+')"><path d="M-8.49 -99.65 L8.49 -99.65 L5 -59 L-5 -59Z" fill="'+colors[games.color(v)]+'" stroke="#eab863" stroke-width=".7"/>'+
      '<text x="0" y="-83" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff9da">'+v+'</text></g>'
    ).join('')
    const index = n===null ? 0 : games.wheel.indexOf(n)
    return '<div class="wheel"><div class="rotor" style="transform:rotate('+(-index*increment)+'deg)">'+
      '<svg viewBox="-103 -103 206 206" aria-hidden="true"><circle r="101" fill="#773f13" stroke="#f6bd65" stroke-width="4"/>'+wedges+
      '<circle r="59" fill="#301d19" stroke="#fcc46d" stroke-width="4"/><circle r="50" fill="#a86b2c" stroke="#61381d" stroke-width="7"/></svg>'+
      '</div><div class="pocket" style="background:'+(n===null?'#173748':colors[games.color(n)])+'">'+(n===null?'✦':n)+'</div></div>'
  }
  function slotTable() {
    return '<div class="payline">'+games.prizes.map((v,i) =>
      '<span aria-label="三个'+games.symbols[i]+'返还'+v+'倍">'+reelIcon(i)+' ×'+v+'</span>'
    ).join('')+'</div><div class="odds">上表为三连图案。相邻两个相同返还 2 倍，取最高一项。</div>'
  }
  function diceTable() {
    return '<div class="picks">'+['小','大','围骰'].map((a,i) =>
      playBtn(a+' <small>'+['4–10','11–17','三同点'][i]+'</small>', 'pick-'+a, pick===a)
    ).join('')+'</div><div class="odds">猜中大小返还 2 倍。三颗同点算围骰，只赔围骰 32 倍。</div>'
  }
  function wheelTable() {
    return '<div class="picks wheel-picks">'+['红','黑','单','双'].map(c=>
      playBtn((colors[c]?'<i style="background:'+colors[c]+'"></i>':'')+c,'pick-'+c,pick===c)
    ).join('')+playBtn('单号','pick-number',typeof pick==='number')+
      '<select aria-label="轮盘单号" id="number">'+Array.from({length:37},(_,i) =>
        '<option value="'+i+'"'+(i===chosen?' selected':'')+'>'+i+' '+games.color(i)+'</option>'
      ).join('')+'</select></div>'
  }
  function table(values) {
    if (mode===0) return '<div class="felt">'+reels(values||[1,0,2])+'</div>'+slotTable()
    if (mode===1) return '<div class="felt">'+hand(values||[2,5,3])+'</div>'+diceTable()
    return '<div class="felt roulette">'+disc(values?values[0]:null)+wheelTable()+
      '</div><div class="odds">红黑、单双返还 2 倍，单号返还 36 倍。0 只赔单号 0。</div>'
  }
  function display() {
    const output = $('arcade')
    const funds = S.money
    const summary = last ? '<b>'+last.detail+'</b><span>返还 '+last.paid+'　<span class="'+
      (last.net>0?'pos':'neg')+'">净'+(last.net>0?'赢 ':'亏 ')+Math.abs(last.net)+'</span></span>' :
      '<span>选好赌注后，点击下方按钮开始。</span>'
    $('bank').innerHTML=icon('gold')+' '+funds
    output.innerHTML='<div class="modes">'+games.titles.map((t,i) =>
      playBtn(t,'mode-'+i,i===mode)).join('')+'</div>'+table(last?.values)+
      '<div id="outcome" role="status">'+summary+'</div>'+
      '<div class="stakes">'+stakes.map(s=>playBtn(s,'stake-'+s,s===stake,s>funds)).join('')+'</div>'+
      '<div class="bet-row">'+btn('离开机器','close')+
      btn(arrow+'下注 '+stake+' 金币','play:bet','primary',funds<stake)+'</div>'+
      '<div class="odds">'+(funds===0?'金币用完了，可以去旅店帮厨或到码头搬货。':
        funds<stake?'金币不足，请选择更小的赌注。':'仅使用游戏金币。返还包含本金，每局自动保存。')+'</div>'
    const select = $('number')
    if(select)select.onchange=()=>{chosen=Number(select.value);action('pick-number')}
  }
  function action(key) {
    if (!active || running() || S.room!==2 || !dialog.open) return
    if (key==='bet') return play()
    const [cmd,value] = key.split('-')
    if (cmd==='mode') {
      if (mode===+value) return
      mode=+value
      pick=[null,'小','红'][mode]
    } else if(cmd==='stake') {
      if (!stakes.includes(+value)||+value>S.money) return
      stake=+value
    } else if(cmd==='pick') {
      pick=value==='number'?chosen:value
    } else return
    last=null
    display()
    const focus=$('arcade').querySelector('[data-act="play:'+key+'"]')
    if(focus)focus.focus({preventScroll:true})
  }

  function play() {
    if (!stakes.includes(stake)||S.money<stake) return
    const result = games.draw(mode,pick)
    const paid = result.mult*stake, net=paid-stake
    const wager = mode===0?'':typeof pick==='number'?'单号 '+pick:'押'+pick
    last = {...result, paid, net}
    // 每次点击只在此处结算一次；跳过或关闭动画不会重掷。
    S.money+=net
    entry(ports[S.port]+'酒馆 · '+games.titles[mode]+wager+'，下注 '+stake+'，开出 '+result.detail+'，返还 '+paid+'，净额 '+(net>0?'+':'')+net+' 金币。')
    update()
    const el=$('arcade')
    el.querySelectorAll('button:not([data-act="close"]),select').forEach(b=>b.disabled=true)
    el.querySelector('[data-act="play:bet"]').textContent='开奖中…'
    $('outcome').textContent=games.titles[mode]+'　·　'+wager+'　下注 '+stake+' 金币'
    const duration=reduced?260:[1460,1060,1920][mode]
    timer=setTimeout(()=>{
      timer=undefined
      display()
      if (net>0) chime()
      else note(185,.2,.06)
    },duration)
    if (reduced) return
    const felt=el.querySelector('.felt')
    const anim=(node,frames,d)=>node.animate(frames,{duration:d,fill:'forwards',easing:'cubic-bezier(.16,.62,.28,1)'})
    if (mode===0) {
      felt.innerHTML=reels(result.values)
      felt.querySelectorAll('.reel > div').forEach((node,i)=>{
        const count=node.children.length-1
        anim(node,[{transform:'translateY(-'+count*100+'%)'},{transform:'translateY(0)'}],duration-260*(2-i))
        note(330+110*i,.1,.05,(duration-260*(2-i))/1000)
      })
    } else if (mode===1) {
      const dice=felt.querySelectorAll('.die')
      // 三次弹跳逐渐减弱。只切换画面，最后一跳落在本局已结算的点数上。
      dice.forEach((node,i)=>{
        const n=result.values[i], turn=i===1?-1:1
        const roll=node.animate([0,1,2,3,4,5,6].map(k=>({
          transform:'translateY('+[0,-27,0,-15,0,-6,0][k]+'px) rotate('+(turn*k*120)+'deg)',
          easing:k%2?'ease-in':'ease-out'
        })),{duration:duration-60*i})
        let face=0
        function flip() {
          if(!active || !node.isConnected || roll.playState==='finished')return
          const t=roll.currentTime/(duration-60*i)
          const next=t<.75 ? (n+Math.floor(t*9))%6+1 : n
          if (next!==face){node.innerHTML=dots(next);face=next}
          if(t<.75)requestAnimationFrame(flip)
        }
        flip()
        note(170+50*i,.07,.05,i*.1,'square')
      })
    } else {
      const rotor=felt.querySelector('.rotor')
      const angle=games.wheel.indexOf(result.values[0])*360/37
      felt.querySelector('.pocket').textContent='✦'
      anim(rotor,[{transform:rotor.style.transform},{transform:'rotate('+(1440-angle)+'deg)'}],duration)
      for(let i=0;i<10;i++)note(460,.046,.026,.02+i*i*.02)
    }
  }
  return {open,close,action}
})()
