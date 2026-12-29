"""Run against the web build or the standalone game served over HTTP."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as engine:
    b=engine.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    p=b.new_page(viewport={'width':1366,'height':768},has_touch=True)
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:92]) if r.status>=400 else None)
    p.goto(url,timeout=45000)
    def click(a):
        p.locator('[data-act="'+a+'"]:visible').last.click()
    def check(s):
        assert p.evaluate(s), (s,errors)
    def wait(s):
        p.wait_for_function(s)
    p.wait_for_selector('#splash',state='detached')
    # Older auto saves and manual saves contain only the original six goods.
    p.evaluate("""()=>{
      const s=blank()
      s.stock=[2,0,0,0,0,0];s.cost=[36,0,0,0,0,0];s.money=464;s.step=1
      localStorage.setItem(SLOT,JSON.stringify(s))
      S=s;save()
    }""")
    p.reload(timeout=45000)
    p.wait_for_selector('#splash',state='detached')
    check('S.money===464 && S.stock[0]===2 && S.stock.length===12 && load(SLOT).cost.length===12 && load(SLOT).cost[0]===36')
    if p.evaluate('!!window.STAR_ASSETS'):
        p.context.set_offline(True)
    count=p.evaluate("""()=>{
      if(harbors.length!==atlas.ports||new Set(ports).size!==ports.length)throw Error('Bad port index')
      let n=0
      for(let i=0;i<ports.length;i++){
        const h=harbors[i]
        if(atlas.points[i][0]!==h.x||atlas.points[i][1]!==h.y)throw Error('Rebuild atlas')
        if(values[i].length!==items.length||!values[i].every(v=>v>0))throw Error('Bad market')
        S.port=i
        if(!doors().every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)))throw Error('Bad town')
        for(let j=0;j<ports.length;j++){
          if(j===i)continue
          const r=navigation.course(i,j)
          if(!Number.isFinite(r.miles)||!r.days||r.wear>100||r.path[0].t!==0||r.path.at(-1).t!==1)
             throw Error(ports[i]+' to '+ports[j])
          if(r.path.slice(1).some((p,k)=>Math.abs(p.x-r.path[k].x)>180 || p.t<=r.path[k].t))throw Error('Jump')
          if(r.miles!==navigation.routes(j).list[i].miles)throw Error('Asymmetric route')
          n++
        }
      }
      const route=(u,v)=>navigation.course(ports.indexOf(u),ports.indexOf(v)).path
      if(!route('里斯本','广州').some(p=>p.y<-34))throw Error('Missing Cape')
      if(!route('上海','旧金山').some(p=>p.x>180))throw Error('Missing dateline')
      if(!route('巴拿马城','波托韦洛').some(p=>p.y<-53))throw Error('Crossed Panama')
      S.port=0
      return n
    }""")
    print('PASS pairs',count,'legacy saves, markets, old trade routes, date line')
    click('map')
    p.locator('[data-act="atlas:plus"]').tap()
    check("parseFloat($('magnification').textContent)>1")
    click('atlas:reset')
    # Tap the southern tip of Africa on the overview to open the actual chart marker.
    p.wait_for_function("document.getElementById('magnification').textContent==='1×'")
    area=p.locator('#ocean').bounding_box()
    p.locator('#ocean').tap(position={'x':area['width']*(.5+18.32/360),
                                     'y':area['height']/2+(11+33.88)*area['width']*1.35/360})
    wait("ports[voyageUI.picked()]==='开普敦'")
    click('close')
    p.select_option('#kind',label='补给港')
    check("voyageUI.ids.length===31 && voyageUI.ids.every(i=>harbors[i].supply)")
    p.select_option('#kind',value='')
    p.fill('#findPort','中国')
    check('voyageUI.ids.length>=10')
    p.fill('#findPort','Guangzhou')
    check("voyageUI.ids.length===1 && ports[voyageUI.ids[0]]==='广州'")
    p.locator('.harbor').tap()
    click('atlas:prices')
    check("document.querySelectorAll('#box tbody tr').length===10")
    click('close')
    for w,h in [(375,667),(320,568),(844,390),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        check("document.documentElement.scrollWidth<=innerWidth+1 && $('passage').scrollWidth<=$('passage').clientWidth+1")
        check("document.querySelector('[data-act=depart]').getBoundingClientRect().bottom <= $('passage').getBoundingClientRect().bottom+1")
    p.set_viewport_size({'width':390,'height':844})
    plan=p.evaluate("navigation.plan(0,ports.indexOf('广州'))")
    p.evaluate("encounters.choose=()=> 'rescue'")
    click('depart')
    click('skip')
    click('choice:help')
    click('skip')
    wait("!trip&&ports[S.port]==='广州'")
    check(f"S.money===464-{plan['cost']} && S.day==={plan['days']+2} && S.supplies===0 && S.hull==={100-plan['wear']}")
    check('S.visited.length===2 && S.stock[0]===2 && S.step===1')
    click('door:0');wait('S.room===0');click('speak');click('market');click('buy:6');click('deal')
    check('S.stock[6]===1')
    click('close');click('leave')
    wait("S.room===-1")
    click('door:2');p.locator('#cabinet').tap();p.wait_for_selector('#arcade:visible')
    click('close')
    click('map')
    p.fill('#findPort','旧金山')
    p.locator('.harbor').tap()
    p.evaluate("encounters.choose=()=> 'storm'")
    click('depart');click('skip');click('choice:detour');click('skip')
    wait("!trip&&ports[S.port]==='旧金山'")
    check("S.visited.length===3 && coreCount()===1 && load(AUTO).stock[6]===1")
    p.context.set_offline(False)
    p.reload(timeout=45000)
    p.wait_for_selector('#splash',state='detached')
    check("ports[S.port]==='旧金山' && S.stock[6]===1")
    p.evaluate("S.step=3;S.money=1200;S.visited.push(1,2);update()")
    check("S.step===4 && S.visited.length===5")
    p.evaluate("S.money=0;S.hull=5;update()")
    click('sail')
    p.fill('#findPort','晴湾港');p.locator('.harbor').tap()
    check("!document.querySelector('[data-act=depart]') && !!document.querySelector('.caution')")
    p.evaluate("act('depart')")
    check("trip.phase==='map' && S.money===0")
    click('backmap')
    check('!trip && !dialog.open')
    assert not errors,errors
    print('PASS two long voyages, search, costs, events, controls, quest, trade, arcade, reload',url)
    b.close()
