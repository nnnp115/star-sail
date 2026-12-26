"""Local browser tests for the tavern card duel, including escrow and resumption."""
import os
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8301/'
with sync_playwright() as pl:
    browser=pl.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url[:60]) if r.status>=400 else None)
    p.set_default_timeout(17000)
    def check(expr):
        assert p.evaluate(expr),(expr,errors,p.evaluate('[S.money,S.table,S.diary.slice(0,2)]'))
    def load():
        p.context.set_offline(False)
        p.goto(url,timeout=45000)
        p.wait_for_selector('#splash',state='detached',timeout=30000)
        if p.evaluate('!!window.STAR_ASSETS'):
            p.context.set_offline(True)
    def button(k):
        return p.locator('[data-act="'+k+'"]:visible').last
    def click(k):
        button(k).click()
    def money(n):
        check(f'S.money==={n} && load(AUTO).money==={n}')
    def rig(result):
        # Isolate payout fixtures from actual random deals. The tie has identical
        # values and suit colors, but the cards belong to separate suits.
        p.evaluate("""result=>{
          const t=S.table
          const high=[8,9,10,11,12], low=[0,14,29,44,6]
          t.me=result<0?low:high
          t.rival=result===0?high.map(n=>n+26):result>0?low:high
          t.rivalJoker=t.round-1
        }""",result)
    def round_at(n,result):
        rig(result)
        click('table:joker'+str(n-1))
        click('table:reveal')
        check(f"S.table.outcome==={result}")
    def dealer():
        click('dealer');p.wait_for_selector('#tideTable')
        check("S.room===2 && dist(dealer,S.player)<191 && dialog.open")
    load()
    check("""()=>{
      if(window.STAR_ASSETS)return !document.querySelector('script[src],link[rel=stylesheet]')
      const assets=[...document.querySelectorAll('script[src],link[rel=stylesheet]')]
      const versions=assets.map(el=>new URL(el.src||el.href).searchParams.get('v'))
      return !!versions[0] && versions.every(v=>v===versions[0])
    }""")
    check("""()=>{
      const hands=[
        [0,14,30,45,8],[0,13,30,45,8],[0,13,30,43,8],[0,13,26,45,8],
        [0,14,28,42,4],[1,2,3,4,7],[2,15,28,3,16],[1,14,27,40,7],[8,9,10,11,12]]
      return hands.every((h,i)=>tideRules.score(h).kind===i) &&
        tideRules.score([12,13,27,41,3]).kind===4 &&
        tideRules.score([12,13,27,41,3]).points===28 &&
        tideRules.score(hands[6],2).bonus===42 &&
        tideRules.score(hands[8],1).bonus===30 &&
        tideRules.score(hands[8],0).bonus===0 &&
        tideRules.discard(hands[8]).length===0
    }""")
    check("""()=>{
      for(let i=0;i<2500;i++){
        const t={round:i%3,rivalUsed:[0,1].slice(0,i%3)}
        tideRules.deal(t)
        if(new Set([...t.me,...t.rival,...t.replacements]).size!==13 ||
           t.rivalUsed.includes(t.rivalJoker)||t.rivalDraws>3)return false
      }
      return true
    }""")
    print('PASS 9 hand classes, low ace, 3 bonuses, 2500 deals and NPC choices')
    click('door:2');p.wait_for_function('S.room===2')
    check("!!document.querySelector('.dealer-sign') && !!$('cabinet')")
    dealer()
    check("document.querySelectorAll('.tokens button').length===6")
    click('table:bet25');click('table:rules');click('table:rules')
    money(500);click('table:deal')
    p.evaluate("act('table:deal');act('table:bet100');act('table:reveal')")
    money(475)
    check("S.table.stake===25 && S.table.stage==='draw' && S.table.round===1")
    check("document.querySelectorAll('#tideTable .turned').length===4")
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        p.set_viewport_size({'width':w,'height':h})
        check("document.documentElement.scrollWidth<=innerWidth+1 && $('box').scrollWidth<=$('box').clientWidth+1")
        check("document.querySelector('#tideTable .handcard').getBoundingClientRect().width>34")
        check("document.querySelector('#tideTable .row').getBoundingClientRect().bottom<=innerHeight+1")
    before=p.evaluate('S.table')
    button('table:card0').tap()
    p.keyboard.press('2');p.keyboard.press('3');p.keyboard.press('4')
    check("S.table.pick.join()==='0,1,2'")
    p.keyboard.press('w')
    check("S.table.joker===1")
    p.keyboard.press('r')
    check("S.table.swapped && !S.table.pick.length")
    hand=p.evaluate('S.table')
    assert hand['me']==before['replacements']+before['me'][3:]
    p.evaluate("act('table:card0');act('table:swap')")
    assert p.evaluate('S.table')==hand
    load();money(475)
    assert p.evaluate('S.table')==hand
    check("dialog.open && !!$('tideTable')")
    p.keyboard.press('Escape')
    check("!dialog.open && !S.table.seated")
    p.wait_for_function("near==='dealer'")
    p.keyboard.press('e');p.wait_for_selector('#tideTable')
    assert p.evaluate('S.table')==hand
    click('table:reveal')
    p.evaluate("act('table:reveal')")
    check("S.table.stage==='shown' && S.table.used.length===1 && !document.querySelector('#tideTable .turned')")
    click('table:next')
    check("S.table.round===2 && !S.table.swapped")
    assert button('table:joker1').is_disabled()
    p.evaluate("act('table:joker1')")
    check("S.table.joker===-1")
    print('PASS NPC walk, E, touch, 4 sizes, swap limit, suspended stake and reload')
    click('close');click('leave');p.wait_for_function('S.room===-1')
    # Carry the hand through a real automatic voyage, then restore inside the new tavern.
    suspended=p.evaluate('S.table.me')
    p.evaluate("encounters.choose=()=> 'rescue'")
    click('sail');click('course:1');click('depart');click('skip');click('choice:pass');click('skip')
    p.wait_for_function("!trip && S.port===1")
    click('door:2');p.wait_for_function("S.room===2")
    load()
    p.locator('.dealer-sign .place').tap();p.wait_for_selector('#tideTable')
    assert p.evaluate('S.table.me')==suspended
    money(475)
    click('close')
    click('speak');p.wait_for_function('dialog.open')
    click('dealer');p.wait_for_selector('#tideTable')
    money(475)
    check("S.table.round===2 && S.port===1")
    click('table:joker0');click('table:reveal')
    if p.evaluate("S.table.stage==='shown'"):
        click('table:next');click('table:joker2');click('table:reveal')
    check("S.table.stage==='done' && S.money===475+S.table.paid")
    balance=p.evaluate('S.money')
    load();money(balance)
    p.evaluate("act('table:reveal');act('table:reveal')")
    money(balance)
    click('table:again')
    check('!S.table')
    click('close')
    print('PASS bartender, cross-port continuation, natural finish and payout once')
    # Win, loss, draw. The initial deduction must never be posted twice.
    p.evaluate('S.money=100;S.cardRecord={win:0,loss:0,draw:0};update()')
    for result in [1,0,-1]:
        dealer()
        click('table:bet100');click('table:deal')
        money(0)
        for i in range(1,4):
            round_at(i,result)
            if p.evaluate("S.table.stage==='done'"):break
            money(0);click('table:next')
        assert i==(3 if result==0 else 2)
        money(100+100*result)
        check("S.diary[0].includes('净收益') && S.table.stage==='done'")
        p.evaluate("act('table:next');act('table:reveal');act('table:deal')")
        money(100+100*result)
        click('close')
        if result==1:p.evaluate('S.money=100;update()')
    check("S.cardRecord.win===1 && S.cardRecord.draw===1 && S.cardRecord.loss===1")
    dealer()
    check("document.querySelectorAll('.tokens button:disabled').length===6")
    assert button('table:deal').is_disabled()
    p.evaluate("act('table:deal')")
    money(0)
    click('close')
    p.evaluate("S.money=3;update()")
    dealer();check("document.querySelectorAll('.tokens button:disabled').length===5")
    p.evaluate("act('table:bet100');act('table:deal')")
    money(2)
    check("S.table.stake===1")
    click('close');click('arcade');p.wait_for_selector('#arcade:visible')
    check("S.table.stake===1 && !S.table.seated")
    click('close')
    print('PASS wins, losses, ties, zero funds, small stakes, arcade coexistence',url)
    # Seed the boat at each anchorage. Use the normal docking, pathfinding,
    # NPC and table handlers, advancing walking steps without waiting for frames.
    p.set_viewport_size({'width':320,'height':568})
    count=p.evaluate("""async ()=>{
      const walkTo=(element)=>{
        element.click()
        for(let n=0;n<100&&path.length;n++)step(.05)
      }
      const clickable=(node)=>{
        const r=node.getBoundingClientRect()
        return r.width>0 && r.height>0 && node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }
      const hand=S.table.me.join(),balance=S.money
      for(const [i,h] of harbors.entries()){
        helm.start()
        Object.assign(S.sea,{x:h.x,y:h.y})
        helm.action('dock')
        if(trip||S.port!==i||S.room!==-1||document.querySelector('.dealer-sign'))throw Error('Dock '+h.name)
        walkTo(document.querySelector('[data-act="door:2"]'))
        const npc=document.querySelector('.dealer-sign')
        if(S.room!==2||!npc||!$('cabinet')||document.querySelectorAll('.dealer-sign').length!==1)throw Error('Tavern '+h.name)
        const pic=npc.querySelector('img'),figure=npc.querySelector('.dealer-figure'),label=npc.querySelector('.place')
        await pic.decode()
        if(!pic.naturalWidth||!clickable(figure)||!clickable(label))throw Error('Hidden dealer '+h.name)
        walkTo(i%2?figure:label)
        if(!dialog.open||!$('tideTable')||S.table.me.join()!==hand||S.money!==balance)throw Error('Resume '+h.name)
        closeBox()
      }
      return harbors.length
    }""")
    assert count==221,count
    assert not errors,errors
    print('PASS docking, visible dealer, interaction and preserved stake at',count,'ports')
    browser.close()
