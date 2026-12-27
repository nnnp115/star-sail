"use strict";

// 海里和转向点使用同一条航路。跨换日线时将经度展开到相邻的世界副本。
const navigation=(()=>{
  const oldDays=[[0,3,2],[3,0,4],[2,4,0]]
  const {points,lanes}=atlas, adj=points.map(()=>[])
  const wrap=x=>x-360*Math.floor((x+180)/360)
  const rad=Math.PI/180
  function distance([a,b],[c,d]){
    const h=Math.sin((d-b)*rad/2)**2+Math.cos(b*rad)*Math.cos(d*rad)*Math.sin((c-a)*rad/2)**2
    return 6880.13*Math.asin(Math.sqrt(h))
  }
  for(const [u,v] of lanes){
    const d=distance(points[u],points[v])
    adj[u].push([v,d]);adj[v].push([u,d])
  }
  const cache=new Map()
  const wear=days=>2*Math.min(8,days)+Math.ceil(Math.max(0,days-8)/4)
  function routes(from){
    if(cache.has(from))return cache.get(from)
    const dist=new Float64Array(points.length).fill(Infinity)
    const prev=new Int32Array(points.length).fill(-1)
    const queue=new Set([from])
    dist[from]=0
    while(queue.size){
      let u=-1
      for(const i of queue)if(u<0||dist[i]<dist[u])u=i
      queue.delete(u)
      for(const [v,d] of adj[u]){
        if(dist[u]+d>=dist[v])continue
        dist[v]=dist[u]+d;prev[v]=u;queue.add(v)
      }
    }
    const list=harbors.map((h,i)=>{
      const miles=Math.max(i===from?0:1,Math.round(dist[i]))
      const days=from<3&&i<3?oldDays[from][i]:Math.ceil(miles/165)
      return {id:i,miles,days,wear:wear(days)}
    })
    const result={list,dist,prev}
    cache.set(from,result)
    return result
  }
  // 缓存中只存基础航程，编队改变后依当前航速重算天数和耐久。
  function adjusted(r,speed){
    if(!speed||!r.days)return r
    const days=Math.max(1,Math.round(r.days*100/(100+speed)))
    return {...r,days,wear:wear(days)}
  }
  function schedule(from){
    const speed=fleet.stats().speed
    return routes(from).list.map(r=>adjusted(r,speed))
  }
  function course(from,to){
    const {list,dist,prev}=routes(from)
    const path=[]
    for(let k=to;k>=0;k=prev[k]){
      const [x,y]=points[k]
      path.push({x,y,t:dist[k]/(dist[to]||1)})
    }
    path.reverse()
    for(let i=1;i<path.length;i++)path[i].x=path[i-1].x+wrap(path[i].x-path[i-1].x)
    return {...adjusted(list[to],fleet.stats().speed),path}
  }
  function position(path,t){
    const j=path.findIndex(p=>p.t>=t)
    const i=j<0?path.length-1:Math.max(1,j), a=path[i-1], b=path[i]
    const f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
    return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,left:b.x<a.x}
  }
  // 长航程超出常规舱位的干粮在码头装船，途中优先吃掉，另留一日应急。
  function plan(from,to){
    const r=course(from,to)
    const extra=Math.max(0,r.days+(r.days>=15?1:0)-S.supplies)
    const cost=extra*(harbors[from].supply?1:2)
    const issue=S.hull<Math.max(20,r.wear)?'船体耐久不足，请到造船厂修船。':
      S.money<cost?'购粮还差 '+(cost-S.money)+' 金币，可先去码头搬货。':''
    return {...r,extra,cost,issue}
  }
  return {routes,course,plan,position,wrap,schedule}
})()
