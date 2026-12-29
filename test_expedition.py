"""Browser regression for the discovery atlas, field controls and artifact economy."""
import os
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8301/'
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    p=browser.new_page(viewport={'width':1366,'height':768},has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url[:95])) if r.status>=400 else None)
    ev=p.evaluate
    def load():
        p.context.set_offline(False)
        p.goto(url)
        p.wait_for_selector('#splash',state='detached')
        if ev('!!window.STAR_ASSETS'):
            p.context.set_offline(True)
    def check(s):
        assert ev(s),(s,ev('[S.money,S.port,S.supplies,S.expedition,trip?.phase]'),errors)
    def click(*keys):
        for key in keys:
            p.locator('[data-act="'+key+'"]:visible').last.click()
    def sizes():
        for w,h in [(320,568),(375,667),(844,390),(1366,768)]:
            p.set_viewport_size({'width':w,'height':h})
            check("document.documentElement.scrollWidth<=innerWidth+1 && $('box').scrollWidth<=$('box').clientWidth+1")
    def tap(x,y):
        box=p.locator('#trail').bounding_box()
        p.touchscreen.tap(box['x']+box['width']*(x+.5)/15,box['y']+box['height']*(y+.5)/9)

    load()
    ev("delete S.expedition;S.money=510;S.day=8;S.realms.ports[0]={trade:1,yard:0};save();save(SLOT)")
    load()
    check("S.day===8&&S.money===510&&S.realms.ports[0].trade===1&&S.expedition.fame===0&&load(SLOT).expedition.fame===0")
    p.keyboard.press('x')
    sizes()
    check("document.querySelectorAll('.xp-card').length===16")
    click('exp:rumors','exp:site-0')
    check("inTavern()&&$('heading').innerText.includes('潮汐星台')")
    click('exp:buy-0')
    ev("act('exp:buy-0')")
    check("S.money===490&&expedition.active(0).id===0")
    click('exp:land-0')
    sizes()
    p.keyboard.press('ArrowUp')
    check("S.expedition.maps[0].camp.pos===97&&S.supplies===11")
    p.keyboard.press('e')
    check("!S.expedition.maps[0].camp.step")
    tap(3,2)
    p.wait_for_function("$('xp-clue').innerText.includes('不符')")
    check("S.expedition.maps[0].camp.step===0")
    tap(7,1)
    p.wait_for_function("S.expedition.maps[0].camp.step===1")
    pos=ev("S.expedition.maps[0].camp.pos")
    p.keyboard.press('Escape')
    load()
    click('exp:open','exp:site-0','exp:land-0')
    check(f"S.expedition.maps[0].camp.pos==={pos}&&S.supplies===11")
    tap(3,2)
    p.wait_for_function("S.expedition.maps[0].camp.step===2")
    tap(11,3)
    p.wait_for_function("S.expedition.maps[0].day===8")
    check("S.expedition.fame===10&&S.money===490&&!expedition.active(0)")
    click('exp:item-0','exp:shop-0','exp:value-0')
    ev("act('exp:value-0');act('exp:sell-0')")
    check("S.money===480&&S.room===0&&S.expedition.maps[0].valued")
    click('exp:offer-0','exp:item-0')
    check("S.money===480&&!S.expedition.maps[0].sold")
    click('exp:offer-0','exp:sell-0')
    ev("act('exp:sell-0');act('exp:land-0')")
    check("S.money===620&&S.expedition.maps[0].sold&&S.expedition.fame===10&&!$('trail')")
    print('PASS V0.9 migration, tavern, walking, wrong clue, reload, treasure appraisal, cancellation and one sale')

    ev("closeBox();enter(2);talk(2);S.money=0")
    click('exp:rumors','exp:site-1')
    check("document.querySelector('[data-act=\"exp:buy-1\"]').disabled")
    ev("act('exp:buy-1');S.money=500;act('exp:site-1')")
    check("!expedition.active(2)")
    click('exp:buy-1','exp:route-1')
    check("trip.phase==='map'&&voyageUI.picked()===2&&$('passage').textContent.includes('可登陆探险')")
    click('free')
    ev("act('helm:explore')")
    check("trip.manual&&S.port===0")
    ev("Object.assign(S.sea,{x:harbors[2].x,y:harbors[2].y});S.supplies=0")
    click('helm:menu','helm:explore')
    check("!trip&&!S.sea&&S.port===2&&S.voyages===1&&!S.expedition.maps[1].camp&&!$('trail')")
    ev("S.supplies=1;act('exp:land-1');act('exp:open');act('exp:land-1')")
    check("$('trail')&&S.supplies===0")
    print('PASS route preview, manual docking range, zero supplies and free resumption')

    result=ev("""()=>{
      closeBox();S=blank();S.money=4000;S.supplies=30;S.room=2
      for(let i=0;i<ports.length;i++){
        S.port=i;talk(2)
        if(!dialog.querySelector('[data-act="exp:rumors"]'))throw Error('Tavern '+i)
        act('exp:rumors')
        if(!dialog.querySelector('.xp-leads button'))throw Error('Missing rumors at '+ports[i])
      }
      const regions=new Set()
      for(let id=0;id<16;id++){
        S.room=2;act('exp:site-'+id);act('exp:buy-'+id)
        S.port=ports.findIndex((_,p)=>expedition.active(p)?.id===id)
        regions.add(harbors[S.port].region)
        act('exp:land-'+id)
        const m=S.expedition.maps[id]
        for(let j=0;j<3;j++){
          if(id)act('exp:translate')
          const clue=$('xp-clue').querySelector('span').textContent
          const k=['太阳','弯月','星辰'].findIndex(t=>clue.includes(t))
          const x=[3,7,11][k],y=[2+id%3,1+id%2,2+(id+1)%3][k]
          const el=$('trail'),b=el.getBoundingClientRect()
          el.dispatchEvent(new MouseEvent('click',{clientX:b.left+b.width*(x+.5)/15,clientY:b.top+b.height*(y+.48)/9}))
          for(let n=0;n<32&&m.camp?.step===j;n++)expedition.frame(performance.now()+n*150)
          if(j<2?m.camp.step!==j+1:!m.day)throw Error('Blocked '+id+' clue '+j)
        }
        const gold=S.money
        act('exp:land-'+id);act('exp:inspect')
        if(S.money!==gold||$('trail'))throw Error('Duplicate reward')
      }
      act('exp:open');save(SLOT)
      return [regions.size,S.supplies,S.expedition.fame,dialog.querySelectorAll('.xp-card.found').length,load(SLOT).expedition.fame]
    }""")
    assert result==[14,14,300,16,300],(result,errors)
    sizes()
    assert not errors,errors
    print('PASS 221 taverns, 14 regions, all 48 clues, fame, permanent records and four viewport sizes')
    browser.close()
