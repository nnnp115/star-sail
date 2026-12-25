"""Run with Python Playwright and Chromium against a served game or the offline HTML file."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True)
    p = browser.new_page(viewport={'width':1366,'height':768})
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(str(r.status)+' '+r.url[:130]) if r.status>=400 else None)
    p.set_default_timeout(10000)
    p.goto(url,timeout=45000)
    p.wait_for_selector('#splash',state='detached',timeout=20000)
    def click(k):
        p.locator('[data-act="'+k+'"]:visible').last.click()
    def wait(expr):
        p.wait_for_function(expr)
    def check(expr):
        assert p.evaluate(expr), (expr,p.evaluate('JSON.stringify(S)'),errors)
    def room(i):
        click('door:'+str(i))
        wait('S.room==='+str(i))
        click('speak')
        wait('dialog.open')
    def leave():
        if p.evaluate("dialog.open"):
            click('close')
        click('leave')
        wait('S.room===-1')
    def sail(i,choice):
        # Exercise a specific voyage decision independent of random weather.
        p.evaluate("kind=>encounters.choose=()=>kind", 'storm' if choice=='storm' else 'rescue')
        click('sail')
        click('course:'+str(i))
        click('depart')
        click('skip')
        click('choice:'+choice)
        click('skip')
        wait('!trip&&S.port==='+str(i))
    def deal(key,extra=0):
        click(key)
        for _ in range(extra):click('more')
        click('deal')
    print("assets",p.evaluate("images.map(i=>i.naturalWidth)"),flush=True)
    check('images.every(i=>i.naturalWidth>1000)')
    print('routes',p.evaluate("""()=>{
      const initial=S.port;let count=0;
      for(let k=0;k<3;k++){
        S.port=k;
        const points=[...doors(),point(768,565),point(496,633),point(768,960)];
        for(let i=0;i<6;i++){
          enter(i); leave(); points.push(S.player);
          if(!legal(S.player.x,S.player.y,zones()))throw Error('invalid exit '+i)
        }
        for(let start of points)for(let end of points){
          let route=plan(start,end),a=start;
          if(!route.length)throw Error('unreachable '+JSON.stringify([start,end]));
          for(let b of route){
            for(let i=0;i<=500;i++)if(!legal(a.x+(b.x-a.x)*i/500,a.y+(b.y-a.y)*i/500,zones()))throw Error('collision '+JSON.stringify([a,b]));
            a=b
          }
          count++;
        }
      }
      S=blank();scene();save();return count
    }"""),flush=True)
    p.keyboard.down('d')
    wait("S.player.x>840")
    p.keyboard.up('d')
    room(1);click('accept');leave()
    check('S.step===1')
    room(0);click('market');deal('buy:0')
    check('S.money===482 && S.stock[0]===1')
    click('close')
    p.keyboard.down('a');wait('S.player.x<695');p.keyboard.up('a')
    p.keyboard.press('Escape');wait('S.room===-1')
    click('save');click('store')
    sail(1,'pass')
    check('S.day===4&&S.supplies===9&&S.hull===94')
    room(1);click('deliver');leave()
    check('S.step===2&&S.money===602')
    room(0);click('market');deal('sell:0');leave()
    check('S.stock[0]===0&&S.money===602+sellPrice(0)')
    print('delivery and trade passed',flush=True)
    room(2);click('rumor');click('talk');click('snack');leave()
    room(3);click('work');click('talk');click('rest');leave()
    room(4);click('repair');click('talk');click('expand');leave()
    check('S.hull===100&&S.day===6&&S.capacity===25')
    room(5);click('refill');leave()
    check('S.supplies===15')
    sail(2,'storm');check('S.hull===82&&S.day===10')
    room(0);click('market');deal('buy:4',2);leave()
    sail(0,'help')
    room(1);click('spice');leave()
    check('S.step===3&&S.stock[4]===0&&S.visited.length===3&&S.day===13')
    p.reload(timeout=45000)
    p.wait_for_selector('#splash',state='detached',timeout=20000)
    wait('S.step===3')
    click('save');click('restore');click('confirm:restore')
    check('S.step===1&&S.money===482&&S.stock[0]===1')
    print('all 6 interiors, 3 ports, services, quests, saves passed',flush=True)
    for w,h in [(1440,900),(1366,768),(1280,720),(1024,768),(844,390),(390,844),(375,667),(320,568)]:
        p.set_viewport_size(dict(width=w,height=h))
        print((w,h),p.evaluate('[document.documentElement.scrollWidth,document.documentElement.scrollHeight]'))
        check('document.documentElement.scrollWidth<=innerWidth+1')
    p.wait_for_function("document.querySelector('#controls button')!==null")
    click('map');click('course:1');click('close');click('backmap')
    click('save');click('reset');click('confirm:reset')
    check("S.money===500&&S.step===0")
    assert not errors,errors
    print("PASS",url)
    browser.close()
