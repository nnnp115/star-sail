"""Playwright regression checks for manual navigation and sea encounters."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8301/'
with sync_playwright() as engine:
    b=engine.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    p=b.new_page(viewport={'width':1310,'height':788},has_touch=True)
    p.set_default_timeout(18000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:92]) if r.status>=400 else None)
    def click(a):
        p.locator('[data-act="'+a+'"]:visible').last.click()
    def check(s):
        assert p.evaluate(s), (s,errors)
    def wait(s):
        p.wait_for_function(s)
    def start():
        p.context.set_offline(False)
        p.goto(url,timeout=45000)
        p.wait_for_selector('#splash',state='detached')
        if p.evaluate('!!window.STAR_ASSETS'):
            p.context.set_offline(True)
    def reset():
        click('save');click('reset');click('confirm:reset')
        check('!trip && !S.sea && S.port===0')
    start()
    check("!pilotage.clear({x:-10,y:40},{x:-6,y:40}) && pilotage.clear({x:179.9,y:0},{x:-179.9,y:0})")
    check("!pilotage.clear({x:-21,y:69},{x:-21,y:71})")
    accessible=p.evaluate("""()=>{
      const portsWithExit=new Set()
      for(const [a,b] of atlas.lanes){
        const pt=i=>({x:atlas.points[i][0],y:atlas.points[i][1]})
        if(a<ports.length&&pilotage.clear(pt(a),pt(b)))portsWithExit.add(a)
        if(b<ports.length&&pilotage.clear(pt(b),pt(a)))portsWithExit.add(b)
      }
      return ports.filter((_,i)=>!portsWithExit.has(i)||pilotage.nearest(harbors[i]).dock!==i)
    }""")
    assert not accessible,accessible
    print('PASS coastline, date line, 221 harbor approaches')
    p.keyboard.press('m')
    p.fill('#findPort','琥珀港');p.locator('.harbor').tap()
    click('free')
    check("trip.phase==='free' && S.sea.goal===2 && !S.sea.moving")
    click('helm:menu');click('helm:pack');click('helm:cat');click('helm:lime')
    click('helm:close')
    check("S.money===432 && S.sea.extra===10 && S.cat && S.lime===1")
    check("helm.weather(S.sea).speed>helm.weather({...S.sea,angle:270}).speed")
    # Take the actual chart marker, force a guaranteed event and reload mid-decision.
    p.evaluate("()=>{S.sea.next=70;encounters.choose=()=> 'storm'}")
    click('helm:rate3')
    area=p.locator('#ocean').bounding_box()
    scale=area['width']*float(p.locator('#magnification').inner_text()[:-1])/360
    p.locator('#ocean').tap(position={'x':area['width']/2+4.4*scale,'y':area['height']/2+3*scale*1.35})
    wait("trip.phase==='event' && S.sea.pending==='storm'")
    p.keyboard.press('Escape')
    check("dialog.open && S.sea.aim.x===harbors[2].x && S.sea.miles>=70 && !S.sea.moving")
    event_miles=p.evaluate('S.sea.miles')
    start()
    check("S.sea.pending==='storm' && trip.phase==='event' && dialog.open")
    assert p.evaluate('S.sea.miles')==event_miles
    click('choice:storm')
    check("!S.sea.pending && S.hull===90 && S.diary[0].includes('暴风雨')")
    p.evaluate("act('choice:storm')")
    check("S.hull===90 && !S.sea.moving")
    p.keyboard.press('Space')
    wait("!S.sea.moving && pilotage.nearest(S.sea).dock===2")
    check('S.sea.miles>250 && S.sea.days>=1 && S.sea.extra<10')
    p.keyboard.press('e')
    check("!trip && !S.sea && S.port===2 && S.voyages===1 && S.visited.includes(2) && load(AUTO).port===2")
    check("S.supplies===12 && S.money===452-2*(S.day-1) && S.hull===90-Math.floor((S.day-1)/2)")
    print('PASS sailing, event reload, resume, arrival and provisioning')
    reset()
    click('map');click('free')
    for w,h in [(390,844),(320,568),(844,390),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        check("document.documentElement.scrollWidth<=innerWidth+1 && $('helm').scrollWidth<=$('helm').clientWidth+1")
        check("['wheel','moor','pin','anchor'].every(id=>$(id).getBoundingClientRect().bottom<=innerHeight+1)")
    p.keyboard.press('m')
    p.fill('#pinSearch','Guangzhou')
    p.locator('#pinList button').tap()
    check("ports[S.sea.goal]==='广州' && !S.sea.moving")
    p.evaluate("S.sea.next=10000")
    for i in range(8):
        p.locator('[data-act="helm:turn'+str(i)+'"]').tap()
        check(f"S.sea.angle==={45*i} && S.sea.moving")
    p.keyboard.down('w');p.keyboard.press('d');p.keyboard.up('w')
    check("S.sea.angle===45 && S.sea.moving")
    p.keyboard.press('ArrowRight')
    wait("S.sea.miles>60 && S.sea.x>-20.7")
    p.keyboard.press('Space')
    check("S.sea.angle===90 && !S.sea.moving")
    anchored=p.evaluate('S.sea')
    p.wait_for_timeout(300)
    assert p.evaluate('S.sea')==anchored
    click('save');click('store')
    check("!dialog.open && !!load(SLOT).sea")
    p.keyboard.press('d')
    wait("S.sea.x>load(SLOT).sea.x+.05")
    click('save');click('restore');click('confirm:restore')
    assert p.evaluate('S.sea')==anchored
    reset()
    click('save');click('restore');click('confirm:restore')
    assert p.evaluate('S.sea')==anchored
    print('PASS 8 headings, hold course, anchor, search, manual saves, mobile layout')
    p.evaluate("encounters.present('fog')")
    click('choice:slow')
    check("S.sea.fog===1 && helm.weather(S.sea).speed*2===helm.weather({...S.sea,fog:0}).speed")
    p.evaluate("S.sea.part=.99;helm.keyboard('d');helm.tick(.1);helm.pause()")
    check("S.sea.fog>.95 && S.sea.fog<1 && S.sea.days>=1")
    p.evaluate("S.lime=1;encounters.present('sick')")
    click('choice:lime')
    check("S.lime===0 && !dialog.open")
    check("""()=>{
      const rand=Math.random
      function optionsAt(day,y){
        const pool=new Set()
        for(let i=0;i<100;i++){
          Math.random=()=>i/100
          pool.add(encounters.choose({x:85,y},day,null))
        }
        return pool
      }
      try{
        S.cat=false
        const early=optionsAt(29,3),mid=optionsAt(30,45),late=optionsAt(60,47)
        S.cat=true
        return early.has('calm')&&!early.has('fog')&&!early.has('rats')&&mid.has('fog')&&
          mid.has('rats')&&!mid.has('sick')&&late.has('sick')&&!optionsAt(70,45).has('rats')
      }finally{Math.random=rand}
    }""")
    # Even at the minimum resources each card has a usable option.
    p.evaluate("S.money=0;S.supplies=1;S.sea.extra=0")
    check("""()=>{
      for(const key in encounters.cards){
        S.realms.flag=key==='intercept'?0:-1
        encounters.present(key)
        if(trip.card!==key)return false
        if(!document.querySelector('#box button:enabled'))return false
        closeBox()
      }
      S.realms.flag=-1
      return Object.keys(encounters.cards).length===13
    }""")
    p.evaluate("encounters.present('raider')")
    click('choice:run')
    p.evaluate("S.sea.part=.99;S.sea.next=10000")
    p.keyboard.press('d')
    wait("trip.phase==='distress'")
    p.keyboard.press('Escape')
    check("dialog.open && S.supplies===0")
    click('helm:tow')
    check("!S.sea && S.port===0 && S.money===0 && S.diary[0].includes('获救返港')")
    click('map');click('free');click('helm:dock')
    check("!trip && !dialog.open")
    print('PASS 13 events, prevention, fog duration and rescue with no gold')
    # A ship with the last ration spent in a foreign anchorage can still land.
    p.evaluate("act('map');act('free');Object.assign(S.sea,{x:harbors[2].x,y:harbors[2].y,miles:280});save()")
    start()
    check("!dialog.open && !$('moor').disabled && S.supplies===0")
    click('helm:dock')
    check('S.port===2 && !trip')
    assert not errors,errors
    print('PASS last ration docking',url)
    b.close()
