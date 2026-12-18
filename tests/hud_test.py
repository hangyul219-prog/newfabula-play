# game HUD: turn order, target marker + foe card, skill call, boss bar, results screen, per theme; offline, never touches Firebase
# usage: python -I -X utf8 tests/hud_test.py [theme|all] [outdir]
import json,os,sys,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).parent;TH=sys.argv[1] if len(sys.argv)>1 else 'metaphor'
OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else D/'shots');OUT.mkdir(exist_ok=True)
U=(D.parent/'index.html').as_uri();fails=[]
def ok(c,m):
    print(('  ok ' if c else '  FAIL ')+m)
    if not c:fails.append(m)
def boot(pg):
    pg.wait_for_timeout(2500)
    for _ in range(8):
        if not pg.evaluate("()=>{const t=document.getElementById('title');return !!t&&t.isConnected&&getComputedStyle(t).display!=='none'}"):break
        pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    o=pg.get_by_text('오프라인으로만 쓰기')
    if o.count() and o.first.is_visible():o.first.click();pg.wait_for_timeout(800)
def run(p,th):
    b=p.chromium.launch(channel=os.environ.get('E2E_CHANNEL','msedge'),headless=True);pg=b.new_page(viewport={'width':1600,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(U);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':json.dumps('GM'),'fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(th),'fu.play.tab':json.dumps('combat')})
    pg.reload();boot(pg);pg.evaluate((D/'t_auto.js').read_text(encoding='utf-8'))
    pg.evaluate("""()=>{T.reset();const e=P.combat.enemies[0];e.villain=10;e.up=2;e.reveal=true;P.combat.acted={};saveC();saveP();
      document.querySelector('#tabs [data-tab="combat"]')?.click();SEL='e:'+e.id;renderCombat()}""");pg.wait_for_timeout(1200)
    print(th)
    ok(pg.evaluate("()=>document.querySelectorAll('#hud-order .ho-chip').length")>=5,'turn order shows every living unit')
    ok(pg.evaluate("()=>!!document.querySelector('#units .spr.sel .bob .hud-ret img[src^=\"data:\"]')"),'target marker sits on the selected foe')
    if th=='metaphor':ok(pg.evaluate('''()=>{const r=document.querySelector('#units .spr.sel .hud-ret'),b=r.parentNode.getBoundingClientRect(),q=r.getBoundingClientRect();return q.left<b.left&&q.right>b.right&&q.top<b.top&&q.bottom>b.bottom&&q.width<b.width*2}'''),'target brackets wrap the sprite figure')
    ok(pg.evaluate("()=>document.querySelectorAll('#hud-foe .hf-aff img').length")==2,'foe card shows both studied affinities')
    ok(pg.evaluate("()=>!!document.querySelector('#hud-boss .hb-bar img[src^=\"data:\"]')"),'villain gets the boss bar')
    pg.screenshot(path=str(OUT/f'hud_{th}_1.png'))
    # a unit acts: its chip moves to the end and dims
    pg.evaluate("()=>{P.combat.acted['c:c1']=1;saveP();renderCombat()}");pg.wait_for_timeout(700)
    ok(pg.evaluate("()=>{const L=[...document.querySelectorAll('#hud-order .ho-chip')];return L.at(-1).dataset.k==='c:c1'&&L.at(-1).classList.contains('acted')}"),'spent chip dims and moves to the end')
    # the boss is hit: bar shrinks, lag bar follows later
    pg.evaluate("()=>{const e=P.combat.enemies[0];e.hp=Math.round(e.maxHp*.2);saveC();renderCombat()}");pg.wait_for_timeout(150)
    ok(pg.evaluate("()=>document.getElementById('hud-boss').classList.contains('hit')&&document.getElementById('hud-boss').classList.contains('low')"),'boss bar shakes and turns low')
    pg.wait_for_timeout(1200);ok(pg.evaluate("()=>Math.abs(parseFloat(document.querySelector('.hb-lag').style.width)-20)<1"),'lag bar drains to the new HP')
    # a killing blow undone at once: the bar must come back, not be removed by the fading one's timer
    pg.evaluate("()=>{const e=P.combat.enemies[0],hp=e.hp;e.hp=0;renderCombat();e.hp=hp;renderCombat()}");pg.wait_for_timeout(700)
    ok(pg.evaluate("()=>!!document.querySelector('#hud-boss:not(.out)')"),'boss bar survives an undone kill')
    # skill call banner (every window plays it from the FX bus)
    pg.evaluate("()=>FXB.emit({type:'hudcall',side:'ally',who:'레온',name:'그림자 일격',en:'SKILL'})");pg.wait_for_timeout(450)
    ok(pg.evaluate("()=>document.querySelector('.hud-call b')?.textContent==='그림자 일격'"),'skill call shows the name');pg.screenshot(path=str(OUT/f'hud_{th}_2.png'))
    pg.wait_for_timeout(1700);ok(pg.evaluate("()=>!document.querySelector('.hud-call')"),'skill call clears itself')
    # results screen
    pg.evaluate("()=>HUD.result({round:4,win:true,rows:[{id:'c1',n:'레온',d:120,t:30,down:0},{id:'c2',n:'미라',d:80,t:12,down:1}]})");pg.wait_for_timeout(2600)
    ok(pg.evaluate("()=>document.querySelector('#modal .hv-row em').textContent==='120'"),'results count up to the final numbers')
    ok(pg.evaluate("()=>document.querySelector('#modal .hv-row').classList.contains('mvp')"),'top damage dealer is MVP');pg.screenshot(path=str(OUT/f'hud_{th}_3.png'))
    pg.click('#modal .hud-vic');pg.wait_for_timeout(300);ok(pg.evaluate("()=>!document.querySelector('#modal .hud-vic')"),'clicking closes the results')
    # another window replaces the results: its first key press is not eaten
    ok(pg.evaluate("()=>{HUD.result({rows:[]});document.getElementById('modal').innerHTML='<input id=qk>';const e=new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true});document.getElementById('qk').dispatchEvent(e);document.getElementById('modal').innerHTML='';return !e.defaultPrevented}"),'results let go of keys once replaced')
    # a window already open (a half-written NPC) is not painted over by the results
    pg.evaluate("()=>{document.getElementById('modal').innerHTML='<div id=draft></div>';FXP.record({rows:[]})}");pg.wait_for_timeout(3500)
    ok(pg.evaluate("()=>!!document.getElementById('draft')&&!document.querySelector('#modal .hud-vic')"),'results keep an open window intact')
    pg.evaluate("()=>{document.getElementById('modal').innerHTML=''}")
    # effects off: no banner
    pg.evaluate("()=>{VOL.fx=false;FXB.emit({type:'hudcall',side:'foe',who:'x',name:'y'})}");pg.wait_for_timeout(200)
    ok(pg.evaluate("()=>!document.querySelector('.hud-call')"),'effects off: no banner')
    pg.evaluate("()=>{byId('hud-order').innerHTML='';renderCombat()}");pg.wait_for_timeout(1100)
    ok(pg.evaluate("()=>!document.querySelector('#hud-order .ho-chip.in')"),'effects off: new chips lose their new mark')
    # the player's own game screen: unstudied foes keep their numbers and affinities hidden
    pg.evaluate("()=>{VOL.fx=true;CH.c1.owner='P1';P.combat.enemies[1].reveal=false;saveC();saveP();localStorage.setItem('fu.role','pl');localStorage.setItem('fu.user','P1')}")
    pg.reload();boot(pg);pg.evaluate("()=>{byId('pcpick')?.remove();SEL='e:'+P.combat.enemies[1].id;render()}");pg.wait_for_timeout(1500)
    ok(pg.evaluate("()=>document.querySelector('#hud-foe .hf-hp em')?.textContent.includes('?')&&!document.querySelector('#hud-foe .hf-aff img')"),'player: unstudied foe stays hidden')
    pg.screenshot(path=str(OUT/f'hud_{th}_pl.png'))
    ok(not errs,'no page errors '+str(errs[:3]));b.close()
with sync_playwright() as p:
    for th in (['metaphor','ff','octo'] if TH=='all' else [TH]):run(p,th)
print('FAILED' if fails else 'all passed',len(fails))
sys.exit(1 if fails else 0)
