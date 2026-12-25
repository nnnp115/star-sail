"use strict";
const voyageUI=(()=>{
 const ids=[],visible=new Set()
 const root=document.getElementById('voyage')
 let picked=-1
 function open(){
   $('shell').classList.add('charting')
   root.hidden=false
   picked=-1
   const regions=[...new Set(harbors.map(p=>p.region))]
   $('book').innerHTML='<div class="book-title">'+icon('log')+'港口名录 <small>到访 '+S.visited.length+' / '+ports.length+'</small></div>'+
     '<div class="lookup"><input id="findPort" type="search" autocomplete="off" aria-label="搜索港口或国家" placeholder="搜索港名或国家">'+
     '<div><select id="region" aria-label="海域"><option value="">全部海域</option>'+regions.map(s=>'<option>'+s+'</option>').join('')+
     '</select><select id="kind" aria-label="港口类型"><option value="">全部港口</option><option>补给港</option><option>已到访</option><option>未到访</option></select></div></div>'+
     '<div id="found"></div><div id="portList"></div>'
   $('findPort').oninput=()=>filter(true)
   $('findPort').onkeydown=e=>{if(e.key==='Enter'&&ids.length&&!e.isComposing)destination(ids[0])}
   $('kind').onchange=$('region').onchange=()=>filter(true)
   $('return').innerHTML=lineIcon('exit')+'返回港口'
   $('origin').innerHTML=icon('anchor')+' '+ports[S.port]
   $('resources').innerHTML=icon('gold')+S.money+icon('supply')+S.supplies+icon('hull')+S.hull
   $('chartDay').textContent='第 '+S.day+' 天'
   $('book').hidden=false;$('passage').hidden=true
   globe.size();globe.frameRoute(null);filter(false)
 }
 function filter(move){
   const q=$('findPort').value.toLowerCase().trim(),reg=$('region').value,k=$('kind').value
   const routes=navigation.routes(S.port).list
   ids.length=0;visible.clear()
   harbors.forEach((h,i)=>{
     if(i===S.port||reg&&h.region!==reg)return
     if(k==='补给港'&&!h.supply||k==='已到访'&&!S.visited.includes(i)||k==='未到访'&&S.visited.includes(i))return
     if(q&&![h.name,h.country,h.region,h.alias].some(s=>s.toLowerCase().includes(q)))return
     visible.add(i);ids.push(i)
   })
   ids.sort((a,b)=>Number(ports[b]===q)-Number(ports[a]===q)||routes[a].miles-routes[b].miles)
   $('found').innerHTML='<span>可选 '+ids.length+' 港</span><span>航程由近到远</span>'
   $('portList').innerHTML=ids.map(i=>{
     const p=harbors[i],r=routes[i]
     return '<button data-act="course:'+i+'" class="harbor'+(p.supply?' depot':'')+'">'+
      '<span class="buoy"></span><span><b>'+p.name+'</b><small>'+p.country+(p.supply?' · 补给港':'')+(S.visited.includes(i)?' · 已访':'')+'</small></span>'+
      '<span>'+r.days+' 天<small>'+r.miles+' 海里</small></span></button>'
   }).join('')||'<p class="empty">没有匹配的目的港<br>当前所在港为'+ports[S.port]+'</p>'+btn('清除筛选','atlas:clear')
   $('portList').scrollTop=0
   if(move){
     if((reg||q)&&ids.length)globe.region(ids)
     else globe.control('reset')
   }
 }
 function close(){
   root.hidden=true
   $('shell').classList.remove('charting')
   $('book').innerHTML=$('passage').innerHTML=''
   picked=-1
 }
 function list(){
   picked=-1
   $('book').hidden=false;$('passage').hidden=true
   globe.frameRoute(null)
   if(($('region').value||$('findPort').value)&&ids.length)globe.region(ids)
 }
 function info(r){
   const p=harbors[r.id]
   return '<div class="book-title">'+icon('anchor')+p.name+'</div>'+
    '<div class="loc">'+p.country+' · '+p.region+'</div>'+
    '<div class="route-stat"><span>海里<b>'+r.miles+'</b></span><span>航行天数<b>'+r.days+'</b></span><span>耐久消耗<b>'+r.wear+'</b></span></div>'
 }
 function preview(r){
   const p=harbors[r.id]
   picked=r.id
   $('book').hidden=true;$('passage').hidden=false
   $('passage').innerHTML='<button class="reselect" data-act="close">‹　重选目的港</button>'+info(r)+
     '<div class="products">'+(S.visited.includes(r.id)?'已到访':'未到访')+'　当地特产 · <b>'+items[p.special]+'</b>'+(p.supply?'<br>补给港 · 干粮半价':'')+'</div>'+
     '<div class="manifest"><div>所需补给 <b>'+r.days+' 份</b></div><div>船上现有 <b>'+S.supplies+' 份</b></div>'+
     (r.extra?'<div>加购 '+r.extra+' 份 <b>−'+r.cost+' 金币</b></div>':'')+'</div>'+
     (r.issue?'<div class="caution">'+r.issue+'</div>':'<div class="description">'+(r.days>=15?'远航装载额外干粮，预留一天应急补给。':'如遇风浪，绕行将多消耗一天补给。')+'</div>')+
     '<div class="ship-actions">'+btn('比较货价','atlas:prices')+
     (r.issue?btn('回港整备','backmap','primary'):btn(icon('sail')+(r.cost?'购粮并启航':'扬帆起航'),'depart','primary'))+'</div>'
   $('passage').scrollTop=0
   globe.frameRoute(r)
 }
 function prices(){
   const r=navigation.routes(S.port).list[picked]
   const t=items.map((it,i)=>{
     const v=sellPrice(i,picked,S.day+r.days),p=price(i)
     return '<tr><td>'+it+'</td><td>'+p+'</td><td>'+v+'</td><td class="'+(v>p?'pos':'neg')+'">'+(v>p?'+':'')+(v-p)+'</td></tr>'
   }).join('')
   show(ports[S.port]+' → '+ports[picked],'<div>预计第 '+(S.day+r.days)+' 天到港，遇风浪可能延迟。</div><table><thead><tr><th>货物</th><th>本港买价</th><th>预计卖价</th><th>每箱差价</th></tr></thead><tbody>'+t+'</tbody></table>'+row(btn('返回航线','close','primary')),'cargo',true)
 }
 function sailing(){
   $('shell').classList.add('underway')
   $('passage').innerHTML=info(trip.route)+
     '<div class="position-readout"><span id="locator"></span><span id="coords"></span></div>'+
     '<div class="sail-progress">'+icon('sail')+'<strong id="progress">0%</strong></div>'+
     '<progress id="journey" value="0" max="1"></progress><p class="loc" id="remaining"></p>'+
     '<p class="description">'+(trip.choice?{help:'渔船已脱险，耽搁一天。',pass:'巡逻船前去救援，继续航行。',storm:'驶出风暴，耐久额外损耗 10。',detour:'绕开风暴，航程增加一天。'}[trip.choice]:'星帆号已离岸，沿海图上的航线前进。')+'</p>'+
     btn('快进','skip','primary')
 }
 function control(key){
   if(trip?.phase!=='map')return
   if(key==='clear'){
     $('kind').value=$('findPort').value=$('region').value=''
     filter(true)
   }else if(key==='prices')prices()
   else globe.control(key)
 }
 return {ids,open,close,list,preview,sailing,control,matches:id=>visible.has(id),picked:()=>picked}
})()

function chart(){
 closeBox();stop();save()
 trip={to:-1,progress:0,choice:null,phase:'map'}
 voyageUI.open()
}
function backMap(){closeBox();trip=null;voyageUI.close();scene()}
function destination(j){
 if(!harbors[j]||!trip||trip.phase!=='map')return
 if(document.activeElement===$('findPort'))$('findPort').blur()
 if(j===S.port){voyageUI.list();globe.control('home');return}
 voyageUI.preview(navigation.plan(S.port,j))
}
function depart(){
 const j=voyageUI.picked()
 if(j<0||j===S.port||trip?.phase!=='map')return
 const r=navigation.plan(S.port,j)
 if(r.issue)return voyageUI.preview(r)
 closeBox();note(330,.65);note(493,.67,.065,.28)
 trip={route:r,to:j,progress:0,choice:null,phase:'sail',n:r.days}
 globe.frameRoute(r);voyageUI.sailing()
}
function eventAtSea(){
 trip.phase='event'
 const spare=S.supplies+trip.route.extra>trip.n
 if(S.voyages%2===0){
 show('海上相遇','<div class="speech">'+face(7)+'<p>一艘渔船的缆绳断了。船员正挥着红布求救，我们要停下来帮忙吗？</p></div>'+options(opt('停船帮忙','choice:help','多用 1 天 · 声望 +8',!spare),opt('指引附近的巡逻船','choice:pass','维持航程')),'anchor')
 }else{
 show('风暴来临','<div class="speech">'+face(6)+'<p>西边的乌云追上来了！船长，是要减速绕开风暴，还是迎着浪头冲过去？</p></div>'+options(opt('收帆绕行','choice:detour','多用 1 天',!spare),opt('顶风前进','choice:storm','耐久 −10')),'sail')
 }
}
function continueTrip(choice){closeBox();trip.choice=choice;trip.phase='sail';voyageUI.sailing()}
function arrive(){
 const {choice,to,n,route}=trip
 const delay=Number(choice==='help'||choice==='detour'),food=n+delay
 S.day+=food;S.supplies=Math.max(0,S.supplies+route.extra-food);S.money-=route.cost
 S.hull=Math.max(0,S.hull-route.wear-(choice==='storm'?10:0))
 const first=!S.visited.includes(to)
 S.rep+=2+(choice==='help'?8:0)+(first&&to>=3?3:0);S.voyages++
 S.port=to;if(first)S.visited.push(to)
 S.player={x:756,y:744,dir:2};S.room=-1
 const text=(first&&to>=3?'首次到访':'抵达')+ports[to]+' · '+route.miles+' 海里 · '+food+' 天'
 entry(text+'。'+(route.cost?'途中补给支出 '+route.cost+' 金币。':'')+(choice==='help'?'渔民向你致谢，声望额外 +8。':choice==='storm'?'风浪额外损耗 10 点耐久。':''))
 trip=null;voyageUI.close();scene();update();toast(text);chime()
}
// 航行时报告最近的锚地，使用跨换日线的经差。
function reportPosition(){
 const p=navigation.position(trip.route.path,trip.progress)
 const x=navigation.wrap(p.x),y=p.y
 let nearest=0,min=Infinity
 for(let j=0;j<harbors.length;j++){
   const q=harbors[j]
   const d=Math.hypot(navigation.wrap(q.x-x)*Math.cos(y*Math.PI/180),q.y-y)
   if(d<min){nearest=j;min=d}
 }
 $('locator').textContent=min<5?ports[nearest]+'近海':y<-51?'南部大洋':x<-82||x>128?'太平洋':x>27?'印度洋':'大西洋'
 $('coords').textContent=Math.abs(y).toFixed(1)+'°'+(y<0?'S':'N')+'  '+Math.abs(x).toFixed(1)+'°'+(x<0?'W':'E')
 $('chartDay').textContent='第 '+(S.day+Math.floor(trip.n*trip.progress))+' 天'
}
function shipTick(dt){
 if(trip.phase==='sail'){
   trip.progress=Math.min(1,trip.progress+dt/(reduced?1.5:5+Math.min(8,trip.n/7)))
   if(trip.progress>=.48&&!trip.choice){trip.progress=.5;eventAtSea()}
   else if(trip.progress>=1){arrive();return}
   const percent=Math.round(trip.progress*100)+'%'
   if($('progress').textContent!==percent || !$('coords').textContent){
     $('progress').textContent=percent
     reportPosition()
   }
   $('journey').value=trip.progress
   $('remaining').textContent='距'+ports[trip.to]+'还有 '+Math.ceil(trip.route.miles*(1-trip.progress))+' 海里'
 }
 globe.draw()
}
