"use strict";

// 每个决定只结算一次。自动航行的变化暂存至进港，自由航行则立即记账。
const encounters=(()=>{
  const cards={
    rescue:['断缆的渔船','礁石旁有一面红旗在挥动。渔船失去了桅杆，潮水正把它推向碎石滩。',[
      ['help','放下小艇救人',{days:1,rep:8}],['pass','发信号呼叫巡逻船',{}]]],
    storm:['暴风雨','天边的黑云连成了一堵墙。浪头越过船舷，水手们正等着船长的号令。',[
      ['detour','降帆避风',{days:1}],['storm','压低帆面冲过风墙',{hull:-10}]]],
    fog:['海上浓雾','桅顶的瞭望手看不清前方。左舷隐约传来断断续续的钟声。',[
      ['wait','抛锚等雾散',{days:1}],['slow','敲钟缓行',{fog:1}]]],
    calm:['赤道无风带','帆布垂在桅杆上，海面光滑如镜。海鸟落在船舷上歇脚。',[
      ['wait','等下一阵风',{days:1}],['row','轮班划桨',{slow:1}]]],
    rats:['粮舱鼠患','饼干桶底散落着细小的木屑。趁老鼠还没咬穿其他粮袋，得立刻处置。',[
      ['clean','停船清理粮舱',{days:1}],['discard','丢弃受损粮袋',{food:-3}],['seal','拆下甲板木条封堵',{hull:-4}]]],
    sick:['坏血病','长久没有吃到鲜果，水手们开始牙龈出血，已经有人无力值夜。',[
      ['lime','分发青柠汁',{lime:-1}],['rest','减帆休整',{slow:3}],['aid','向过往商船购买鲜果',{money:-24}]]],
    glow:['桅顶的蓝火','雨后的夜里，桅杆尖端燃起一簇幽蓝的光。老水手说这是圣艾尔摩之火。',[
      ['sketch','停船绘下奇景',{days:1,rep:12}],['watch','把见闻记进日志',{rep:3}]]],
    phantom:['迷航的灯影','苍白的三桅帆船从薄雾中驶出。它的甲板空无一人，船尾灯却亮着。',[
      ['follow','循着灯影测绘暗礁',{hull:-4,rep:13}],['avoid','熄灯避让',{}]]],
    squid:['深海巨鱿','一道长长的黑影滑过船底，粗大的触腕缠住了船尾的缆绳。',[
      ['cut','斩断拖缆',{hull:-5}],['bait','抛下咸鱼引开它',{food:-2}]]],
    whale:['迁徙的鲸群','一道水柱冲出海面，成年座头鲸带着幼鲸从船头穿过。',[
      ['observe','随鲸群记录洋流',{days:1,rep:9}],['veer','绕开鲸群',{rep:2}]]],
    cask:['漂流物','一排密封木桶在右舷的海浪间浮沉。桶盖上有面包坊的印记。',[
      ['take','打捞干粮',{food:3}],['sell','转交附近渔船',{money:12}]]],
    intercept:['敌国巡舰拦截','信号旗升起，巡舰要求你停船受检。击退巡舰可得到 2 点功勋。',[
      ['duty','缴纳关税后通行',{money:-36}],['evade','强行突破封锁',{hull:-8}],['slip','借夜色脱身',{days:1}]]],
    raider:['桅杆上的黑旗','一艘挂着黑旗的快船正贴着风口追来。船尾的浪花越来越近。',[
      ['pay','交付通行费',{money:-18}],['run','张满风帆甩开它',{hull:-6,rep:5}],['hide','绕进背风水域',{days:1}]]]
  }
  function choose(pos,days,previous){
    const {x,y}=pos, lat=Math.abs(y)
    const pool=['rescue','cask','glow','whale','raider']
    if(lat>38)pool.push('fog','fog','phantom')
    if(lat<17)pool.push('calm','calm')
    if((x>38&&x<115&&lat<30)||lat>48)pool.push('squid','squid')
    if(lat>30||x>102||x< -45||x<12&&x> -24)pool.push('storm','storm')
    if(days>=30&&!S.cat)pool.push('rats','rats')
    if(days>=60)pool.push('sick','sick','sick')
    const choices=pool.filter(k=>k!==previous)
    return choices[Math.floor(Math.random()*choices.length)]
  }
  const names={days:'天',money:'金币',food:'补给',rep:'声望',hull:'耐久',lime:'青柠汁'}
  function summary(effect){
    const parts=Object.entries(effect).map(([key,n])=>{
      if(key==='fog'||key==='slow')return (key==='fog'?'雾中减速 ':'航速减半 ')+n+' 天'
      return key==='days'?'多用 '+n+' 天':names[key]+' '+(n>0?'+':'−')+Math.abs(n)
    })
    return parts.join(' · ')||'维持航程'
  }
  function available(e){
    const sea=S.sea
    const spare=sea?S.supplies+sea.extra:S.supplies+trip.route.extra-trip.n
    return spare+(e.food||0)>=(e.days||0)&&(S.lime||0)+(e.lime||0)>=0&&
      S.money+(e.money||0)>=(sea?0:trip.route.cost)
  }
  function cardFor(key){
    const card=cards[key]
    if(S.sea)return card
    // 自动航行用备用帆索抵消减速，有余粮时也可以停船休整。
    const spare=S.supplies+trip.route.extra-trip.n
    return [card[0],card[1],card[2].map(([id,label,e])=>{
      if(!e.slow&&!e.fog)return [id,label,e]
      return spare>0&&key==='sick'?[id,label,{days:1}]:[id,'动用备用帆索',{hull:-3}]
    })]
  }
  function present(key){
    if(key==='intercept'&&realms.rival()<0)key='raider'
    const [title,body,choices]=cardFor(key)
    const escort=key==='raider'&&S.sea?.watch?.escort
    trip.phase='event'
    trip.card=key
    if(S.sea){S.sea.pending=key;save()}
    show(title,'<canvas id="seascape" width="432" height="108" aria-hidden="true"></canvas><p>'+body+'</p>'+(escort?'<div class="notice">保护商船！战胜海盗或缴费可以保全商船，逃跑、战败或绕行会中断护航。</div>':'')+
     (key==='raider'||key==='intercept'?patrol.raider():'')+options(...choices.map(([id,label,e])=>opt(label,'choice:'+id,summary(e),!available(e)))),'sail')
    $('heading').querySelector('.close').remove()
    paint(key)
    note(294,.19,.055);note(392,.22,.05,.17)
  }
  function resolve(id){
    if(trip?.phase!=='event'||!cards[trip.card])return
    const [title,,choices]=cardFor(trip.card)
    const choice=choices.find(a=>a[0]===id)
    if(!choice||!available(choice[2]))return
    const [,label,e]=choice,key=trip.card
    const result=title+' · '+label+'，'+summary(e)
    finish(key,id,e,result)
  }
  function finish(key,id,e,result,battleResult){
    closeBox()
    trip.card=null;trip.foe=null
    if(S.sea){
      helm.resolve(key,e,result,id,battleResult)
    }else{
      trip.lastEncounter=key
      trip.choice=id
      trip.effect=e
      trip.report=result
      trip.phase='sail'
      voyageUI.sailing()
    }
  }
  function paint(k){
    const c=$('seascape').getContext('2d')
    c.scale(2,2)
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
    const night=['phantom','glow','storm','squid','raider'].includes(k)
    const sky=c.createLinearGradient(0,0,0,36)
    sky.addColorStop(0,night?'#091a34':'#3183a8')
    sky.addColorStop(1,night?'#60657f':'#ffcf82')
    rect(0,0,216,54,sky)
    const disc=(x,y,r,color)=>{
      for(let j=-r;j<=r;j++){
        const a=Math.round(Math.sqrt(r*r-j*j));rect(x-a,y+j,a*2+1,1,color)
      }
    }
    disc(165,17,9,night?'#c7eeef':'#ffe8a9')
    for(let j=0;j<44;j++)rect((j*71)%216,4+j*17%22,night?1:10,1,night?'#d6dced':'#ffe4b24d')
    rect(0,35,216,19,night?'#092640':'#115479')
    for(let j=0;j<82;j++)rect(j*31%212,35+(j*7)%19,2+j%8,1,j%3?'#568ea388':'#82d2dbb0')
    if(k==='glow'||k==='phantom')for(let j=0;j<6;j++)rect(30,3+j*3,6,18-j*3,'#58dff584')
    c.save();c.translate(42,41);c.scale(.22,.22);vessel(c,0,0,0,false);c.restore()
    if(k==='intercept'){
      c.save();c.translate(143,43);c.scale(.38,.38)
      navalArt.ship(c,0,0,1,0,0,1,0,realms.rival());c.restore()
    }
    if(['rescue','raider','phantom'].includes(k)){
      c.save();c.translate(144,42);c.scale(.19,.19)
      if(k==='phantom')c.globalAlpha=.48
      vessel(c,0,0,0,true);c.restore()
      if(k==='raider'){rect(146,17,10,6,'#051422');rect(150,18,3,3,'#ddd')}
    }
    if(k==='storm'){
      for(let j=0;j<60;j++)rect(j*47%216,j*17%50,1,5,'#b3c5e59c')
      for(let j=0;j<30;j++)rect(120-j*.67+(j>14?6:0),j,3,1,'#ffffcf')
    }
    if(k==='whale'||k==='squid'){
      for(let j=0;j<31;j++)rect(119+j,40-6*Math.sin(j*.105),1,Math.round(6*Math.sin(j*.105))+1,'#101b35')
      if(k==='whale')for(let j=0;j<12;j++)for(const s of [-1,1])rect(127+s*j*.7,32-1.3*j+.075*j*j,2,2,'#b6edfb')
      else for(let j=0;j<22;j++)for(const s of [-1,1])rect(105+50*(s+1)/2+4*Math.cos(j*.25),40-j,3,2,'#c87572')
    }
    if(['cask','rats','sick'].includes(k)){
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)rect(110+i*16,36+j*4-i*2,10,3,j===1?'#c68a45':'#e7b76f')
    }
    if(k==='fog')for(let i=0;i<12;i++)rect(i*51%170,10+i*3,92,6,'#cae4e563')
  }
  return {choose,present,resolve,finish,cards}
})()
