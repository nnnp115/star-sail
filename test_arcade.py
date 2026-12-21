"""Test the tavern games on a served copy of the game in an isolated browser."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000/'

with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, has_touch=True)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.status, r.url[:100])) if r.status >= 400 else None)
    p.set_default_timeout(10000)
    p.goto(url, timeout=45000)
    p.wait_for_selector('#splash', state='detached')
    standalone = p.evaluate('!!window.STAR_ASSETS')
    if standalone:
        p.context.set_offline(True)

    def click(action):
        p.locator('[data-act="' + action + '"]:visible').last.click()

    def check(expr):
        assert p.evaluate(expr), (expr, errors, p.evaluate('S.diary.slice(0,3)'))

    def balance(coins):
        check(f'S.money === {coins} && JSON.parse(localStorage.getItem(AUTO)).money === {coins}')

    def opened():
        p.wait_for_selector('#arcade:visible')
        check("S.room===2 && dist(S.player,cabinet)<209")

    def settle():
        p.wait_for_function("document.querySelector('#outcome').textContent.includes('返还')")
        check("Number(document.getElementById('bank').innerText) === S.money")

    # Exhaust the small sample spaces without touching the player's coins.
    returns = p.evaluate("""() => {
        let slots = 0, dice = [0,0,0], wheel = [0,0,0,0,0];
        for(let i=0;i<125;i++)
            slots+=games.slots([i%5,Math.floor(i/5)%5,Math.floor(i/25)]).mult
        for(let i=0;i<216;i++){
            const d=[1+i%6,1+Math.floor(i/6)%6,1+Math.floor(i/36)];
            ['小','大','围骰'].forEach((v,j)=>dice[j]+=games.dice(d,v).mult)
        }
        for(let i=0;i<=36;i++){
            ['红','黑','单','双',0].forEach((v,j)=>wheel[j]+=games.roulette(i,v).mult);
            if (games.roulette(i,i).mult!==36) throw Error('missing '+i)
        }
        return [slots,dice,wheel,new Set(games.wheel).size]
    }""")
    assert returns == [120, [210, 210, 192], [36, 36, 36, 36, 36], 37], returns
    check("games.slots([0,1,0]).mult===0 && games.slots([3,1,1]).mult===2")
    check("games.dice([3,3,3],'小').mult===0 && games.roulette(0,'双').mult===0")
    print('Verified payouts across 125 slot combinations, 216 dice rolls and 37 wheel positions')

    click('door:2')
    p.wait_for_selector('#cabinet')
    p.wait_for_function("document.querySelector('#cabinet img').naturalWidth>0")
    p.locator('#cabinet').tap()
    opened()
    balance(500)
    # Stub the draw only inside this test page. Repeated activations must settle once.
    p.evaluate('games.draw=()=>games.slots([0,0,0])')
    click('play:bet')
    p.evaluate("act('play:bet');act('play:mode-1')")
    check("document.querySelector('.reels') && S.diary.length===2")
    balance(690)
    settle()
    check("document.querySelector('#outcome').textContent.includes('净赢 190')")
    click('play:mode-1')
    click('play:stake-25')
    click('play:pick-大')
    p.evaluate("games.draw=(m,pick)=>games.dice([6,6,6],pick)")
    click('play:bet')
    settle()
    balance(665)
    check("document.querySelectorAll('.die i').length===18 && S.diary[0].includes('围骰')")
    click('play:pick-围骰')
    click('play:bet')
    settle()
    balance(1440)

    click('play:mode-2')
    p.select_option('#number', '0')
    click('play:stake-5')
    p.evaluate("games.draw=(m,pick)=>games.roulette(0,pick)")
    click('play:bet')
    settle()
    balance(1615)
    check("document.querySelector('.pocket').innerText==='0' && S.diary[0].includes('单号 0')")
    click('play:pick-红')
    click('play:bet')
    p.keyboard.press('Escape')
    p.wait_for_function('!dialog.open')
    balance(1610)
    p.wait_for_function("near==='arcade'")
    p.keyboard.press('e')
    opened()
    # Close a round by reloading immediately. It must also stay settled.
    p.evaluate('games.draw=()=>games.slots([2,1,0])')
    click('play:bet')
    balance(1600)
    p.context.set_offline(False)
    p.reload(timeout=45000)
    p.wait_for_selector('#splash', state='detached')
    if standalone:
        p.context.set_offline(True)
    balance(1600)
    check("S.diary.length===7 && S.diary[0].includes('老虎机') && S.diary[1].includes('轮盘')")
    print('Verified bets, repeated clicks, close, keyboard entry, reload and autosave')

    p.set_viewport_size(dict(width=375, height=667))
    p.evaluate("S.port=1; enter(2)")
    click('speak')
    p.locator('#box [data-act="arcade"]').tap()
    opened()
    p.evaluate('window.beforeBet=S.money')
    click('play:bet')
    settle()
    check('S.money===beforeBet-10+Number(S.diary[0].match(/返还 ([0-9]+)/)[1])')
    check("S.diary[0].includes('白松港酒馆')")
    for w, h in [(320, 568), (375, 667), (844, 390), (1280, 720)]:
        p.set_viewport_size(dict(width=w, height=h))
        for mode in [0, 1, 2]:
            click('play:mode-'+str(mode))
            check("document.getElementById('box').scrollWidth<=document.getElementById('box').clientWidth+1")
            check("document.querySelector('.bet-row').getBoundingClientRect().bottom<=innerHeight")
    click('close')
    p.evaluate('S.money=1; S.port=2; enter(2)')
    p.locator('.machine-label').click()
    opened()
    check("document.querySelectorAll('.stakes .btn:disabled').length===5")
    p.evaluate("games.draw=()=>games.slots([0,1,2]);act('play:stake-100')")
    click('play:bet')
    settle()
    balance(0)
    check("S.diary[0].includes('琥珀港酒馆') && document.querySelector('.bet-row .primary').disabled")
    p.evaluate("act('play:bet')")
    balance(0)
    click('close')
    click('leave')
    p.wait_for_function('S.room===-1')
    click('door:3')
    p.wait_for_function('S.room===3')
    check("!document.querySelector('#cabinet')")
    click('speak')
    click('work')
    balance(18)
    assert not errors, errors
    print('PASS', url, 'Three ports, touch, NPC, responsive layout, low funds and recovery')
    browser.close()
