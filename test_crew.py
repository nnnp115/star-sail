"""Playwright integration checks for officers, wages and cumulative progress."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8301/'
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    p=browser.new_page(viewport={'width':1366,'height':768},has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(24000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url[:100])) if r.status>=400 else None)
    ev=p.evaluate
    def load():
        p.context.set_offline(False)
        p.goto(url,timeout=45000)
        p.wait_for_selector('#splash',state='detached')
        if ev('!!window.STAR_ASSETS'):
            p.context.set_offline(True)
    def check(expr):
        assert ev(expr), (expr,ev('[S.crew,S.money,S.day,S.room,S.port,S.diary.slice(0,3)]'),errors)
    def button(key):
        return p.locator('[data-act="'+key+'"]:visible').last
    def click(*keys):
        for k in keys:
            button(k).click()
    def crew(*keys):
        click(*['crew:'+k for k in keys])
    def sign(person,role):
        if not ev("!!document.querySelector('.cr-recruits')"):
            crew('hire')
        crew('inspect-'+str(person),'sign-'+str(person)+'-'+str(role))
        ev("act('crew:sign-"+str(person)+"-"+str(role)+"')")
    def view(w,h):
        p.set_viewport_size({'width':w,'height':h})
        check("document.documentElement.scrollWidth<=innerWidth+1 && $('box').scrollWidth<=$('box').clientWidth+1")
    load()
    ev("""()=>{
      S=blank();delete S.crew;S.stock[0]=1;S.cost[0]=18;S.rep=33;S.capacity=25;S.cardRecord={win:3}
      S.fleet.owned=[1];save();save(SLOT)
    }""")
    load()
    check("crew.count()===0 && crew.wages()===0 && load(SLOT).crew.slots.length===4 && S.cardRecord.win===3 && S.rep===33 && S.fleet.owned[0]===1 && fleet.capacity()===25")
    p.keyboard.press('c')
    p.wait_for_selector('#crew-panel')
    check("document.querySelectorAll('.cr-card.empty').length===4")
    view(320,568)
    p.locator('.cr-tabs [data-act="crew:hire"]').tap()
    p.wait_for_selector('.cr-recruits')
    check("S.room===2 && S.money===500 && document.querySelectorAll('.cr-recruits .cr-face').length===3")
    for w,h in [(320,568),(375,667),(812,375),(1366,768)]:
        view(w,h)
        check("Array.from(document.querySelectorAll('.cr-face')).every(x=>x.naturalWidth===64)")
    crew('inspect-0','choose-0-2')
    check('crew.count()===0 && S.money===500')
    click('close','recruit')
    p.wait_for_selector('.cr-recruits')
    click('close')
    p.wait_for_function("near==='recruit'")
    p.keyboard.press('e')
    p.wait_for_selector('.cr-recruits')
    sign(0,0)
    click('close','speak')
    p.wait_for_selector('[data-act="crew:hire"]')
    sign(1,1)
    sign(3,3)
    check('crew.count()===3 && S.money===205 && crew.wages()===4 && fleet.stats().guns===7 && fleet.stats().armor===3 && sellPrice(0)===17')
    crew('inspect-0','choose-0-1','move-0-1')
    check('S.crew.slots.join()==="1,0,,3" && fleet.stats().armor===1 && fleet.stats().guns===4')
    crew('inspect-0','choose-0-0','move-0-0')
    click('close','patrol:board','patrol:drill','duel:0')
    p.wait_for_selector('#fightOrders button:enabled')
    check('patrol.current().hp===93 && patrol.current().enemy===29 && S.hull===100 && S.money===205')
    click('duel:exit','close')
    print('PASS V0.7 migration, three hiring entrances, no duplicate payments, reassignment and actual battle orders')
    ev("encounters.choose=()=> 'rescue'")
    click('sail','course:1')
    check("$('passage').innerText.includes('−12 金币')")
    click('depart','skip','choice:help','skip')
    p.wait_for_function('!trip && S.port===1')
    check('S.money===189 && S.day===5 && S.crew.records[0].xp===4 && S.crew.records[0].loyal===79')
    load()
    click('door:0')
    p.wait_for_function('S.room===0')
    click('speak','market')
    rate=ev('Math.floor(price(0)*.95)')
    click('sell:0','deal')
    check(f'S.money===189+{rate} && !S.stock[0]')
    click('close','crew:open')
    sign(2,2)
    check("crew.count()===4 && crew.wages()===5 && fleet.stats().speed===15 && S.crew.slots.join()==='0,1,2,3'")
    for w,h in [(320,568),(375,667),(844,390),(1366,768)]:
        view(w,h)
        check("document.querySelectorAll('.cr-grid .cr-face').length===4")
    crew('hire','inspect-4')
    check('crew.count()===4 && document.querySelectorAll(".cr-option:disabled").length===4')
    click('close')
    check("""()=>{
      const to=ports.indexOf('广州'),r=navigation.plan(1,to),days=navigation.routes(1).list[to].days
      return r.days===Math.round(days/1.15) && r.days<days && r.days===navigation.schedule(1)[to].days
    }""")
    before=ev('S.money')
    click('map','free')
    check("""()=>{
      const speed=helm.weather(S.sea).speed
      S.crew.slots[2]=null
      const solo=helm.weather(S.sea).speed;S.crew.slots[2]=2
      return Math.abs(speed/solo-1.15)<1e-8
    }""")
    click('helm:dock')
    check(f'S.money==={before} && S.day===5')
    click('map','free')
    ev("Object.assign(S.sea,{days:1,part:.25,miles:190});S.day++;save()")
    load()
    click('helm:menu')
    check("$('box').innerText.includes('预计靠港支付 10 金币')")
    click('helm:close','helm:dock')
    load()
    check(f'S.money==={before-10} && S.day===7 && S.crew.records[0].xp===6 && S.crew.records[2].xp===2 && fleet.stats().guns===9')
    print('PASS trade payout, delay pay, automatic and free sailing bonuses, mid-voyage resume, experience and promotion')
    click('crew:open')
    crew('inspect-0','gift-0')
    check('S.crew.records[0].loyal===91 && fleet.stats().armor===4')
    crew('inspect-2','release-2','dismiss-2')
    check('crew.count()===3 && fleet.stats().speed===0')
    ev("S.money=0")
    crew('hire','inspect-2')
    assert button('crew:sign-2-2').is_disabled()
    ev("act('crew:sign-2-2')")
    check('crew.count()===3 && !S.money')
    ev("S.money=90")
    crew('hire')
    sign(2,2)
    check('crew.count()===4 && !S.money && S.crew.records[2].xp===2')
    click('close','map','free')
    ev("S.sea.miles=200;S.sea.days=1;S.day++;S.supplies=0;helm.action('tow')")
    check('!trip && S.money===0 && crew.debt()===15 && S.crew.records[2].xp===3')
    load()
    check('crew.debt()===15 && S.crew.records[2].loyal===62')
    ev('crew.settle(1);update()')
    check('crew.debt()===20 && S.crew.records[2].loyal===47 && fleet.stats().speed===7')
    click('crew:open')
    assert button('crew:pay').is_disabled()
    crew('inspect-2')
    assert button('crew:release-2').is_disabled()
    ev('S.money=7')
    crew('open','pay')
    check('S.money===0 && crew.debt()===13')
    ev('S.money=60')
    crew('open','pay')
    check('crew.debt()===0 && S.money===47 && fleet.stats().speed===15')
    ev('S.money=500;crew.settle(55);save();save(SLOT)')
    load()
    check("S.money===225 && crew.bonus(3)===9 && load(SLOT).crew.records[2].xp===59")
    check("values.every((v,j)=>v.every((x,i)=>sellPrice(i,j)<=price(i,j)))")
    print('PASS dismissal, rehiring, loyalty, rescue, partial and full debt collection, capped sale price')
    ev('S=blank();enter(2);crew.action("hire")')
    sign(3,3)
    click('close')
    ev('S.hull=20;S.money=0;update()')
    click('patrol:board','patrol:pick0','patrol:take','map','course:1')
    check("$('passage').innerText.includes('可能欠薪')")
    click('depart','skip','duel:begin')
    for _ in range(2):
        click('duel:0')
        p.wait_for_selector('#fightOrders button:enabled')
    check("S.fight.result==='loss'")
    days=ev("Math.ceil(trip.n*S.fight.progress)")
    load()
    click('duel:finish')
    load()
    check(f'!trip && S.hull===0 && S.port===0 && S.day==={days+3} && crew.debt()==={days+2} && S.crew.records[3].xp==={days}')
    print('PASS salary warning and defeat after reload, exactly one settlement including two towing days')
    p.set_viewport_size({'width':320,'height':568})
    check("""()=>{
      S=blank();scene()
      const ids=new Set()
      for(const [i,h] of harbors.entries()){
        S.port=i;enter(2)
        const board=document.querySelector('[data-act="recruit"]'),r=board.getBoundingClientRect()
        if(!board.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Board '+h.name)
        board.click()
        for(let n=0;n<100&&path.length;n++)step(.05)
        const list=crew.candidates()
        if(!dialog.open||new Set(list).size!==3||!document.querySelector('.dealer-sign')||!$('cabinet'))throw Error(h.name)
        for(const id of list){
          if(!document.querySelector('[data-act="crew:inspect-'+id+'"]'))throw Error('Officer '+h.name)
          ids.add(id)
        }
        closeBox()
      }
      return ids.size===12 && harbors.length===221
    }""")
    assert not errors,errors
    print('PASS recruitment, three candidates, dealer and arcade across 221 ports',url)
    browser.close()
