"use strict";
// 发现编号写入存档，新增地点只追加。图鉴按实地考察日记录，文物单独记录去向。
const expedition=(()=>{
 const kinds=['古代遗迹','珍稀动物','自然奇观']
 const sites=[
  ['晴湾港','潮汐星台',0,'isle','潮水一退，星台的影子就指向了海底的石阶。','铜盘上刻着四季的星轨。最外圈的缺口，恰好对着晴湾的灯塔。','黄铜星盘'],
  ['琥珀港','玳瑁浅滩',1,'isle','礁湖里有一块会游泳的花纹石，涨潮才露面。','一只玳瑁潜入珊瑚丛。背甲的鳞片层层交叠，像透光的琥珀。'],
  ['雷克雅未克','北境极光',2,'frost','长夜里别忙着点灯，峡湾上空偶尔会落下绿纱。','翠色的光带忽明忽暗，冰面也跟着亮起。我们在星图上描下了光弧。'],
  ['斯德哥尔摩','龙首船冢',0,'pine','松林深处的土丘里，曾有人挖出一排铜钉。','船板虽已朽坏，船首镶嵌的琥珀仍透着火光。龙纹沿船舷一直游向船尾。','琥珀龙首扣'],
  ['亚历山大','白石灯塔',0,'dune','旧防波堤上堆着白石，石上有往来商船的名字。','石础间藏着一只油壶，壶身描绘着三层高塔，塔顶的火篮依稀可辨。','彩绘陶油壶'],
  ['开普敦','黑足企鹅',1,'isle','礁石边总有驴叫声，但岸上找不到一头驴。','一群黑足企鹅摇摇摆摆走向海边。胸前的斑点，每一只都不同。'],
  ['马哈赞加','冠狐猴林',1,'jungle','林间的白影跳得比桅杆还远，头上戴着一顶黑帽。','冠狐猴抱着幼崽在枝间飞跃，落地时直起身子，侧跳着钻进了灌木。'],
  ['马累','蓝泪海湾',2,'isle','夜里有船拖着一条蓝色的尾巴。水手说是星星落进了海。','桨尖轻轻一拨，浮游生物发出冷蓝微光，满湾碎星沿着浪尖奔跑。'],
  ['特尔纳特','云顶火山',2,'jungle','丁香林的尽头，山峰整夜都在吞吐红云。','清晨，火山锥投下细长的影子。雾气散去，灰烬中竟长着嫩绿的新芽。'],
  ['泉州','双塔古渡',0,'pine','两个塔影在溪水里交会的地方，曾是商人的渡口。','古渡的石缝里嵌着一方旧印，底部刻有远洋商号的船形徽记。','青瓷船印'],
  ['汉加罗阿','长耳石阵',0,'isle','石像向着岛心站成一排，背后却有一条通往海边的小路。','石阵旁的旧道铺满火山岩。路旁有一枚黑曜石挂坠，映出了整片晚霞。','黑曜石坠'],
  ['檀香山','座头鲸群',1,'isle','冬日从海岬望去，海上会突然升起几道白烟。','母鲸和幼鲸一同跃出水面。尾鳍下的白色花纹，是辨认它们的好记号。'],
  ['努克','漂流冰宫',2,'frost','有一座蓝色拱门，今早比昨天更靠近河口了。','巨大冰山裂成拱形。从岸上看，日光穿过层层密冰，变成了深邃的蓝色。'],
  ['伯利兹城','珊瑚蓝洞',2,'isle','礁盘中央的水深得看不见底，连最老的渔夫也绕着走。','珊瑚礁围着一圈近乎完美的深蓝。放尽测深索，铅锤仍在下沉。'],
  ['里约热内卢','巨嘴鸟谷',1,'jungle','树梢挂着一个会动的橙子，山风一吹就不见了。','一只巨嘴鸟用长喙摘下果实，仰头一抛，稳稳地吞进嘴里。'],
  ['卡亚俄','云阶神殿',0,'dune','沙色山谷里有一条长阶，每一级都朝着落日。','高台上发掘出一面金片，背面刻着一组细密的绳结图案。','太阳金饰']
 ].map(([port,name,kind,biome,rumor,story,relic],id)=>({
   id,port,at:harbors.findIndex(h=>h.name===port),name,kind,biome,rumor,story,relic,
   cost:id===0?20:id===1?28:40+id*3,points:id<2?10:20,price:140+id*24
 }))
 const byPort=new Map(sites.map(s=>[s.at,s]))
 const fresh=()=>({maps:{},fame:0})
 const state=()=>S.expedition
 const record=s=>state().maps[s.id]
 const done=s=>!!record(s)?.day
 const owned=s=>!!record(s)&&!done(s)
 const active=id=>{const s=byPort.get(id);return s&&owned(s)?s:null}
 const count=()=>sites.filter(done).length
 const rank=()=>['实习探险家','海岸寻踪者','远洋考察家','环球博物家','传奇探险家'][[20,80,180,300].filter(n=>state().fame>=n).length]
 const hintAt=id=>active(id)?' · 可登陆探险':''
 const sign=()=>icon('map')+'探险<span>'+(active(S.port)?'可登陆':count()+' / '+sites.length)+'</span>'
 const button=(text,key,primary=false,disabled=false)=>btn(text,'exp:'+key,primary?'primary':'',disabled)
 const draw=(title,body,wide=false)=>show(title,'<section id="exp-panel">'+body+'</section>','map',wide)
 const badge=s=>done(s)?'已发现':owned(s)?(record(s).camp?'考察中':'已购图'):s.at===S.port?'本港':''
 const distance=s=>s.at===S.port?'本港':navigation.routes(S.port).list[s.at].miles+' 海里'
 function nearest(list){
   const routes=navigation.routes(S.port).list
   return list.slice().sort((a,b)=>routes[a.at].miles-routes[b.at].miles)
 }
 function open(){
   const n=count(),local=active(S.port),inHand=sites.filter(owned)
   const next=local||nearest(inHand)[0]
   const ready=local&&(S.supplies||record(local).camp)
   const cards=sites.map(s=>{
     const tag=badge(s)
     return '<button class="xp-card '+(done(s)?'found':owned(s)?'mapped':'')+'" data-act="exp:site-'+s.id+'">'+
      expeditionArt.picture(s)+(tag?'<em>'+tag+'</em>':'')+'<span>'+(done(s)?s.name:s.port)+'</span></button>'
   }).join('')
   draw('秘境寻踪 · 发现物图鉴',
    '<div class="xp-rank"><b>'+rank()+'</b><span>探险声望 '+state().fame+'</span><strong>发现 '+n+' / '+sites.length+'</strong></div>'+
    '<div class="xp-grid">'+cards+'</div>'+
    '<div class="xp-tip">'+(next?'藏宝图 '+inHand.length+' 张 · '+next.name+'在'+next.port+(local&&!record(local).camp?' · 登陆需 1 份补给':''):n===sites.length?'图鉴已集齐 · 点击插画重温每一段探险。':'点击港名查看线索，或向酒馆老板打听附近的秘境。')+'</div>'+
    row(button('酒馆情报','rumors',!next&&n<sites.length),button('宝物箱','treasures'),next?button(local?ready?'登陆探险':'查看补给':'规划航线',(local?ready?'land-':'site-':'route-')+next.id,true):''),true)
 }
 function visitRoom(room,key){
   if(S.room===room)return false
   closeBox()
   if(S.room>=0)leave()
   go(doors()[room],'explore:'+key)
   return true
 }
 function rumors(){
   if(visitRoom(2,'rumors'))return
   const leads=nearest(sites.filter(s=>!record(s))).slice(0,3)
   draw('罗莎的藏宝图',
     '<div class="speech">'+face(3)+'<div><strong>酒馆老板 · 罗莎</strong><p>'+
     (leads.length?'消息免费。挑一处听听看，喜欢再买图。图鉴里还可以挑别的港口。':'图都卖给你了，记得回来讲讲你的见闻。')+'</p></div></div>'+
     '<div class="xp-rank"><b>'+ports[S.port]+'酒馆</b><strong>'+icon('gold')+' '+S.money+'</strong></div>'+
     '<div class="xp-leads">'+leads.map(s=>'<button data-act="exp:site-'+s.id+'">'+expeditionArt.picture(s)+
     '<span>'+s.port+' · '+kinds[s.kind]+'<small>'+distance(s)+'　图价 '+s.cost+' 金币</small></span>›</button>').join('')+'</div>'+
     row(button('发现物图鉴','open'),btn('继续交谈','talk')))
 }
 function site(s,justFound=false){
   const m=record(s),here=s.at===S.port,fee=m?.camp?0:1
   let text='',cta=''
   if(done(s)){
     text='<p>'+s.story+'</p><div class="xp-tip">第 '+m.day+' 天发现 · 探险声望 +'+s.points+
       (s.relic?'　'+relicInfo(s):'　获考察金 '+(s.cost+75)+' 金币')+'</div>'
     if(justFound)text+='<p class="pos">'+rank()+' · 发现 '+count()+' / 16'+(count()===16?'　环球图鉴已集齐！':'')+'</p>'
     if(s.relic&&!m.sold)cta=button(m.valued?'查看宝物':'前往鉴定','item-'+s.id,true)
     else cta=button('打听情报','rumors')
   }else if(!m){
     text='<p>「'+s.rumor+'」</p><div class="xp-tip">藏宝图 '+s.cost+' 金币　·　持有 '+S.money+' 金币'+(S.money<s.cost?'　余额不足':'')+'</div>'
     cta=inTavern()?button('购买藏宝图','buy-'+s.id,true,S.money<s.cost):button('去酒馆购图','ask-'+s.id,true)
   }else{
     text='<p>'+s.rumor+'</p><div class="xp-tip">'+(m.camp?'上次已找到 '+m.camp.step+' / 3 处标记，可免费继续。':'首次登陆消耗 1 份补给，中途离开保留进度。')+
     (here?'　现有 '+S.supplies+' 份':'　从'+ports[S.port]+'出发')+'</div>'
     cta=here?(S.supplies<fee?btn('去码头补给','visit:5','primary'):button(fee?'登陆探险':'继续考察','land-'+s.id,true)):button('规划航线','route-'+s.id,true)
   }
   draw((justFound?'新发现':done(s)?'发现物':m?'藏宝图':'探险情报')+' · '+s.name,
     '<div class="xp-hero">'+expeditionArt.picture(s)+'</div><div class="xp-rank"><b>'+kinds[s.kind]+'</b> '+s.port+'<strong>'+distance(s)+'</strong></div>'+text+
     row(button('返回图鉴','open'),!m&&inTavern()?button('其他情报','rumors'):'',cta))
 }
 function relicInfo(s){
   const m=record(s)
   return m.sold?s.relic+' · 已出售':m.valued?s.relic+' · '+s.price+' 金币':'未鉴定文物'
 }
 function treasures(){
   const list=sites.filter(s=>s.relic&&done(s)&&!record(s).sold)
   draw('船长的宝物箱','<div class="xp-rank"><b>珍藏 '+list.length+' 件</b><strong>'+icon('gold')+' '+S.money+'</strong></div>'+
     (list.length?'<div class="xp-leads">'+list.map(s=>'<button data-act="exp:item-'+s.id+'">'+expeditionArt.picture(s)+'<span>'+s.name+'<small>'+relicInfo(s)+'</small></span>›</button>').join('')+'</div>':
     '<p>宝物箱还是空的。探索古代遗迹，把文物带回船上吧。</p>')+
     '<p class="dim">文物不占货舱。各港交易所都能鉴定和收购，出售后图鉴仍保留记录。</p>'+row(button('发现物图鉴','open'),btn('收起','close')))
 }
 function item(s,selling=false){
   const m=record(s)
   if(!s.relic||!done(s)||m.sold)return
   const market=S.room===0
   const desc=selling?'确认以 '+s.price+' 金币出售？售出后无法购回，图鉴将永久保留。':
     m.valued?'估价 '+s.price+' 金币。可以留在宝物箱收藏，也可在交易所出售。':'商人哈桑可为这件文物鉴定，鉴定费 10 金币。'+(S.money<10?'金币不足。':'')
   draw(m.valued?s.relic:'未鉴定文物','<div class="xp-hero">'+expeditionArt.picture(s)+'</div>'+
     '<div class="xp-rank"><b>'+s.name+'</b><strong>'+icon('gold')+' '+S.money+'</strong></div><p>'+desc+'</p>'+
     row(button(selling?'取消':'保留收藏',selling?'item-'+s.id:'treasures'),
       !market?button('前往交易所','shop-'+s.id,true):m.valued?button(selling?'确认出售':'出售文物',(selling?'sell-':'offer-')+s.id,true):button('鉴定 · 10 金币','value-'+s.id,true,S.money<10)))
 }

 // 15 × 9 地块。岛上的三座石碑位置固定，通道按地点生成。
 const W=15,H=9,index=(x,y)=>y*W+x,xy=i=>[i%W,Math.floor(i/W)]
 const steps=[1,-1,W,-W],symbols=['太阳','弯月','星辰']
 const adjacent=(p,q)=>steps.includes(p-q)&&Math.abs(p%W-q%W)<=1
 let field
 function island(s){
   const cells=Array(W*H).fill('sea')
   const posts=[index(3,2+s.id%3),index(7,1+s.id%2),index(11,2+(s.id+1)%3)]
   const order=[[1,0,2],[2,1,0],[0,2,1],[1,2,0],[0,1,2],[2,0,1]][s.id%6]
   for(let y=0;y<=7;y++)for(let x=0;x<W;x++){
     const a=(x*13+y*17+s.id*31)%11
     if(y===7&&Math.abs(x-7)>2||y===0&&(x<3||x>11)||y===1&&(x<1||x>13))continue
     cells[index(x,y)]=y===0||x<1||x>13||y===1||a<3?'tree':a===3?'rock':'grass'
   }
   const start=index(7,7),road=(x,y)=>cells[index(x,y)]='road'
   for(let y=2;y<=7;y++)road(7,y)
   for(const [i,p] of posts.entries()){
     const [x,y]=xy(p)
     const bend=5+(s.id+i)%2
     for(let col=Math.min(x,7);col<=Math.max(x,7);col++)road(col,bend)
     for(let row=y;row<=bend;row++)road(x,row)
     for(let dx of [-1,1])cells[p+dx]='grass'
     cells[p]='post'
   }
   return {cells,posts,order,start}
 }
 const walkable=i=>['road','grass'].includes(field.cells[i])
 function land(s){
   if(s.at!==S.port||!owned(s))return
   const m=record(s),layout=island(s)
   if(!m.camp){
     if(S.supplies<1)return site(s)
     S.supplies--
     m.camp={pos:layout.start,dir:2,step:0}
     entry('登陆'+s.name+'，消耗 1 份补给。')
   }
   if(S.room>=0)leave()
   stop();update()
   draw(s.name+' · '+s.port,
    '<div id="xp-clue" role="status"></div><canvas id="trail" width="360" height="216" tabindex="0" aria-label="考察地图，点地面行走，点石碑调查。也可以用方向键和 E。"></canvas>'+
    '<div class="xp-bar">'+button('返回海岸','open')+'<small>点击行走或调查 · 方向键 / E</small>'+button('调查','inspect',true)+'</div>',true)
   const canvas=$('trail')
   field={...layout,s,c:m.camp,canvas,route:[],target:-1,tick:0,paint:0}
   field.bg=expeditionArt.terrain(field)
   canvas.onclick=event=>{
     const b=canvas.getBoundingClientRect()
     const u=(event.clientX-b.left)*W/b.width,v=(event.clientY-b.top)*H/b.height
     // 石碑高出地块顶部，按完整轮廓响应点击。
     const post=field.posts.find(p=>{
       const [x,y]=xy(p)
       return Math.abs(x+.5-u)<.62&&v>=y-.75&&v<=y+1
     })
     if(u>=0&&u<W&&v>=0&&v<H)routeTo(post??index(Math.floor(u),Math.floor(v)))
   }
   canvas.focus({preventScroll:true})
   clue();frame(performance.now())
 }
 // 晴湾港直接教认图案，其他地点可随时翻看译文。
 const riddles=[
   ['东升西落，晒干风帆','正午把影子压到脚下','晨曦里从海平面升起','有我在，百星隐去','融雪的金轮悬在天上'],
   ['缺一口的银盘','无桅的小舟挂在夜空','每月由圆归缺','借白昼的光照亮潮汐','两角朝天，状如银钩'],
   ['北方那一点，领我归航','天河里闪烁的碎钻','无数明灯缀满夜幕','连缀成斗，指引北方','夜航时用六分仪丈量它']
 ]
 function clue(msg=''){
   const {s,c,order}=field,k=order[c.step],direct=!s.id||field.translated===c.step
   const hint=direct?['图角画着','碑文指向','最后寻找'][c.step]+symbols[k]+'碑':riddles[k][(s.id+c.step)%5]
   $('xp-clue').innerHTML='<b>线索 '+(c.step+1)+' / 3</b><span>'+hint+'</span><small>'+(msg||(direct?'找对石碑，读出暗号':''))+'</small>'+
     (direct?'':'<button data-act="exp:translate">译文</button>')
 }
 function inspect(post=-1){
   const {s,c,posts,order}=field
   field.route=[];field.target=-1
   if(post<0)post=posts.findIndex(p=>adjacent(p,c.pos))
   if(post<0||!adjacent(posts[post],c.pos))return clue('先靠近石碑')
   c.dir=facing(posts[post]-c.pos)
   if(post!==order[c.step])return clue(order.indexOf(post)<c.step?'这座已经读过了':'碑文与线索不符')
   c.step++
   if(c.step<3){note(784);clue('找到'+symbols[post]+'碑！');save();return}
   const m=record(s)
   m.day=S.day;delete m.camp
   const before=rank()
   state().fame+=s.points
   if(!s.relic)S.money+=s.cost+75
   entry('在'+s.port+'发现'+s.name+'，探险声望 +'+s.points+'，'+(s.relic?'获得一件未鉴定文物。':'获得考察金 '+(s.cost+75)+' 金币。'))
   if(rank()!==before)entry('探险家晋升为'+rank()+'。')
   field=null;update();chime();site(s,true)
 }
 function routeTo(end){
   const {c,posts}=field
   const post=posts.indexOf(end)
   field.route=[];field.target=-1
   if(post<0&&!walkable(end))return clue('这里无法通行')
   const queue=[c.pos],prev=new Map([[c.pos,null]])
   for(const p of queue){
     if(post>=0?adjacent(p,end):p===end){
       for(let q=p;q!==c.pos;q=prev.get(q))field.route.unshift(q)
       field.target=post;field.tick=0
       if(!field.route.length&&post>=0)inspect(post)
       else clue(post>=0?'前往'+symbols[post]+'碑':'')
       return
     }
     for(const d of steps){
       const q=p+d
       if(walkable(q)&&adjacent(p,q)&&!prev.has(q)){queue.push(q);prev.set(q,p)}
     }
   }
   clue('这里无法通行')
 }
 const facing=d=>d===W?0:d===-W?2:d
 function move(pos){
   const c=field.c
   c.dir=facing(pos-c.pos)
   if(walkable(pos)&&adjacent(c.pos,pos)){
     c.pos=pos;field.movingUntil=performance.now()+140;save()
   }else clue('前方有阻挡')
 }
 function key(e){
   const k=e.key.toLowerCase(),d={d:1,arrowright:1,a:-1,arrowleft:-1,w:-W,arrowup:-W,s:W,arrowdown:W}[k]
   if(d){
     e.preventDefault();field.target=-1;field.route=[]
     if(!e.repeat||performance.now()>=field.tick){
       move(field.c.pos+d);field.tick=performance.now()+85
     }
   }else if(k==='e'||['enter',' '].includes(k)&&!e.target.closest('button')){
     e.preventDefault();if(!e.repeat)inspect()
   }
 }
 function frame(t){
   if(!field||field.canvas!==$('trail'))return
   if(field.route.length&&t>=field.tick){
     move(field.route.shift());field.tick=t+96
     if(!field.route.length&&field.target>=0)inspect(field.target)
     if(!field)return
   }
   if(t<field.paint)return
   field.paint=t+33
   expeditionArt.paint(field,reduced?0:t/1000,!reduced&&field.movingUntil>t)
 }
 function action(key){
   if(trip||S.sea||S.fight)return
   if(key==='open')return open()
   if(key==='rumors')return rumors()
   if(key==='treasures')return treasures()
   if(key==='translate'&&dialog.open&&$('trail')&&field){field.translated=field.c.step;return clue()}
   if(key==='inspect'&&dialog.open&&$('trail')&&field)return inspect()
   const [cmd,id]=key.split('-'),s=sites[+id]
   if(!s)return
   const m=record(s)
   if(cmd==='site')return site(s)
   if(cmd==='ask'&&!m){if(!visitRoom(2,'site-'+id))site(s);return}
   if(cmd==='land')return land(s)
   if(cmd==='route'&&owned(s)&&S.port!==s.at){chart();destination(s.at);return}
   if(cmd==='item')return item(s)
   if(cmd==='shop'&&done(s)&&s.relic&&!m.sold){if(!visitRoom(0,'item-'+id))item(s);return}
   // 仅处理当前可见的交易，防止旧按钮重复扣款或重复领取。
   if(!dialog.open||!Array.from(document.querySelectorAll('#exp-panel button:enabled')).some(b=>b.dataset.act==='exp:'+key))return
   if(cmd==='buy'&&inTavern()&&!m&&S.money>=s.cost){
     S.money-=s.cost;state().maps[s.id]={}
     entry('用 '+s.cost+' 金币买到'+s.port+'的藏宝图。')
     update();chime();return site(s)
   }
   if(S.room!==0||!s.relic||!m?.day||m.sold)return
   if(cmd==='value'&&!m.valued&&S.money>=10){
     S.money-=10;m.valued=true;entry('花费 10 金币鉴定出'+s.relic+'。')
     update();chime();item(s)
   }else if(cmd==='offer'&&m.valued)item(s,true)
   else if(cmd==='sell'&&m.valued){
     m.sold=true;S.money+=s.price;entry('售出'+s.relic+'，获得 '+s.price+' 金币。')
     update();chime();treasures();$('feedback').textContent='售出'+s.relic+'，获得 '+s.price+' 金币。'
   }
 }
 return {fresh,sign,active,hintAt,action,key,frame}
})()
