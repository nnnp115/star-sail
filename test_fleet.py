"""Fleet integration tests against a local server or a standalone file."""
import os
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8301/'
with sync_playwright() as engine:
    b=engine.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    p=b.new_page(viewport={'width':1366,'height':768},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url[:100])) if r.status>=400 else None)
    p.set_default_timeout(26000)
    def load():
        p.context.set_offline(False)
        p.goto(url,timeout=45000)
        p.wait_for_selector('#splash',state='detached')
        if p.evaluate('!!window.STAR_ASSETS'):
            p.context.set_offline(True)
    def check(s):
        assert p.evaluate(s), (s,errors,p.evaluate('[S.fleet,S.money,S.port,S.room,S.day,S.hull,S.fight]'))
    def button(k):
        return p.locator('[data-act="'+k+'"]:visible').last
    def click(k):
        button(k).click()
    def order(key):
        click('fleet:'+key)
        click('fleet:confirm'+key)
        p.evaluate('k=>act("fleet:confirm"+k)',key)
    def visit(i):
        click('door:'+str(i));p.wait_for_function('S.room==='+str(i));click('speak')
        p.wait_for_function('dialog.open')
    def leave():
        click('close');click('leave');p.wait_for_function('S.room===-1')
    def view(w,h):
        p.set_viewport_size({'width':w,'height':h})
        check("document.documentElement.scrollWidth<=innerWidth+1")
        check("$('box').scrollWidth<=$('box').clientWidth+1")
    load()
    p.evaluate("""()=>{
      const s=blank();S=s;delete s.fleet
      s.money=2600;s.capacity=25;s.guard.guns=1;s.stock[0]=2;s.cost[0]=36;s.cardRecord={win:2,draw:1,loss:0}
      localStorage.setItem(AUTO,JSON.stringify(s));localStorage.setItem(SLOT,JSON.stringify(s))
    }""")
    load()
    check('fleet.capacity()===25 && !fleet.sailing() && S.cardRecord.win===2 && load(SLOT).fleet.active.length===0')
    p.keyboard.press('f')
    for w,h in [(320,568),(360,640),(390,844),(430,920),(844,390),(1366,768)]:
        view(w,h)
        check("document.querySelectorAll('.fl-card').length===3 && !!$('fl-sea')")
    check("S.money===2600 && S.guard.guns===1 && document.querySelector('[data-act=\"fleet:form0\"]').disabled")
    button('fleet:buy0').tap()
    p.wait_for_selector('#fl-deal')
    check("S.room===4 && S.money===2600")
    click('fleet:open')
    order('buy0')
    check("S.money===2420 && fleet.capacity()===39 && S.capacity===25")
    click('close');click('speak');click('expand')
    check("S.capacity===30 && fleet.capacity()===44 && S.money===2260")
    leave()
    visit(0);click('market');click('buy:0');click('max');click('deal')
    check("S.stock[0]===44 && S.money===1504")
    leave()
    click('fleet:open');click('fleet:toggle0')
    check("fleet.capacity()===44 && document.querySelector('.fl-note').textContent.includes('14 箱')")
    click('fleet:sell0')
    p.wait_for_selector('#fl-deal')
    assert button('fleet:confirmsell0').is_disabled()
    p.evaluate("act('fleet:confirmsell0')")
    check("fleet.capacity()===44 && S.money===1504 && S.stock[0]===44")
    leave()
    visit(0);click('market');click('sell:0');click('max');click('deal')
    check("S.money===2208 && !S.stock[0]")
    leave()
    print('PASS legacy fleet migration, real shipyard, trading limits, overload and duplicate transactions')
    visit(4);click('fleet:open')
    order('buy1');order('buy2')
    check("S.money===1708 && S.fleet.owned.length===3 && S.fleet.active.join()==='0,1' && fleet.stats().speed===30")
    click('fleet:toggle2')
    check("S.fleet.active.join()==='0,1'")
    click('fleet:toggle0');click('fleet:toggle2')
    check("fleet.stats().guns===8 && fleet.capacity()===36")
    order('sell0')
    check("S.money===1816 && S.fleet.owned.join()==='1,2'")
    click('fleet:form1')
    check("fleet.stats().guns===12 && fleet.stats().speed===20")
    click('close');click('save');click('store');click('confirm:store');load()
    check("S.fleet.form===1 && load(SLOT).fleet.owned.length===2 && fleet.capacity()===36")
    click('patrol:board');click('patrol:drill')
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        view(w,h)
        check("$('fightOrders').getBoundingClientRect().bottom<=innerHeight+1")
    p.keyboard.press('5')
    p.wait_for_selector('#fightOrders button:enabled')
    check('patrol.current().result==="win" && patrol.current().volley && !S.fight')
    click('duel:exit');click('close')
    click('fleet:open');click('fleet:form2');click('close')
    click('patrol:board');click('patrol:pick1');click('patrol:take')
    click('map');click('course:1');click('depart');click('skip');click('duel:begin')
    click('duel:4');p.wait_for_selector('#fightOrders button:enabled')
    check("S.fight.hp===92 && S.fight.enemy===47 && S.fight.volley")
    load()
    assert button('duel:4').is_disabled()
    p.evaluate("act('duel:4');act('fleet:form0')")
    check("S.fight.turn===2 && S.fleet.form===2")
    click('duel:0');click('duel:0')
    click('duel:finish');click('skip')
    p.wait_for_function('!trip && S.port===1')
    check("!S.fight && S.money===1986 && S.guard.wins===1 && S.fleet.form===2")
    print('PASS reserves, refit, sale value, formations, real battle, damage, save/reload, volley cooldown and bounty')
    click('save');click('restore');click('confirm:restore')
    check('S.port===0 && S.guard.wins===0 && S.money===1816')
    click('fleet:open');click('fleet:form0');click('close')
    check("""()=>{
      const to=ports.indexOf('广州'),r=navigation.plan(0,to),base=navigation.routes(0).list[to]
      return r.days===Math.round(base.days/1.3)&&r.days<base.days&&r.days===navigation.schedule(0)[to].days&&r.wear<base.wear
    }""")
    click('map');click('free')
    check("""()=>{
      const speed=helm.weather(S.sea).speed
      const active=S.fleet.active;S.fleet.active=[]
      const solo=helm.weather(S.sea).speed;S.fleet.active=active
      return Math.abs(speed/solo-1.3)<1e-8
    }""")
    click('helm:dock');click('sail');click('course:1')
    check("document.querySelector('.route-stat').innerText.includes('2') && navigation.plan(0,1).days===2")
    p.evaluate("encounters.choose=()=> 'rescue'")
    click('depart');click('skip');click('choice:pass');click('skip')
    p.wait_for_function("!trip&&S.port===1")
    check("S.day===3 && S.hull===96 && S.supplies===10")
    click('save');click('reset');click('confirm:reset')
    check('fleet.capacity()===20 && !fleet.sailing() && !S.fleet.owned.length && S.money===500')
    click('fleet:open');order('buy2');order('buy1')
    check('S.money===0')
    click('fleet:buy0')
    assert button('fleet:confirmbuy0').is_disabled()
    p.evaluate("act('fleet:confirmbuy0')")
    check('S.money===0 && S.fleet.owned.length===2')
    assert not errors,errors
    print('PASS free and automatic speed, itinerary, manual save, reset, insufficient funds',url)
    b.close()
