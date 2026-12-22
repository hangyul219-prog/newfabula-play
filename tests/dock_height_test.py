# 전투 화면의 캐릭터 창: 끌기, 휠, 누르기, 방향키로 높이를 바꾼다. usage: python3 tests/dock_height_test.py [theme]
import json,os,pathlib,sys
from playwright.sync_api import sync_playwright
T=sys.argv[1:] or ['ff','octo','metaphor'];R=[]
def ok(n,c,x=''):R.append(bool(c));print('OK  ' if c else 'FAIL',n,'' if c else x)
def boot(pg):
    pg.wait_for_timeout(2500)
    for _ in range(8):
        if not pg.evaluate("()=>{const t=document.getElementById('title');return !!t&&t.isConnected&&getComputedStyle(t).display!=='none'}"):break
        pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    o=pg.get_by_text('오프라인으로만 쓰기')
    if o.count() and o.first.is_visible():o.first.click();pg.wait_for_timeout(800)
    if pg.get_by_text('CHOOSE YOUR HERO').count():pg.keyboard.press('Enter');pg.wait_for_timeout(1200)
ROOT=pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b=p.chromium.launch() if os.environ.get('SX_CHROMIUM') else p.chromium.launch(channel='msedge')
    for t in T:
        for role in('gm','pl'):
            pg=b.new_page(viewport={'width':1920,'height':973});er=[];pg.on('pageerror',lambda e:er.append(str(e)[:200]))
            pg.goto((ROOT/'index.html').as_uri());E=pg.evaluate
            E("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':'"P1"','fu.role':role,'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(t),'fu.play.tab':'"combat"'});pg.reload();boot(pg)
            E((ROOT/'tests/t_auto.js').read_text(encoding='utf-8'));E("r=>{T.reset();CH.c1.owner='P1';saveC();saveP();localStorage.setItem('fu.role',r);localStorage.setItem('fu.user','P1')}",role);pg.reload();boot(pg)
            if E("()=>document.documentElement.classList.contains('gf')"):print('skip',t,role,'(full-screen mode)');pg.close();continue
            pg.locator('.bands .band').first.click();pg.wait_for_timeout(400)
            H=lambda:E("()=>document.getElementById('dock').offsetHeight");A=lambda:E("()=>document.getElementById('arena').offsetHeight")
            box=lambda:pg.locator('#dkbar').bounding_box();n=f'{t} {role}: '
            h0=H();ok(n+'starts low',h0<=973*.30,h0)
            q=box();x=q['x']+q['width']/2;y=q['y']+q['height']/2
            pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(x,y+80,steps=4);pg.mouse.up();h1=H();ok(n+'drag down lowers',h1<h0-60,(h0,h1))
            a0=A();pg.mouse.move(300,900);[pg.mouse.wheel(0,100) for _ in range(2)];pg.wait_for_timeout(150);h2=H();ok(n+'wheel down raises, field gives way',h2>h1 and A()<a0,(h1,h2,a0,A()))
            for _ in range(12):pg.mouse.wheel(0,120)
            pg.wait_for_timeout(200);L=E("()=>BU.dk.lim()");ok(n+'stops at the top',abs(H()-L['max'])<=1 and A()>=199,(H(),L,A()))
            pg.wait_for_timeout(300)
            E("()=>document.getElementById('dock').scrollTop=0")
            for _ in range(20):pg.mouse.wheel(0,-120)
            pg.wait_for_timeout(200);ok(n+'wheel up lowers to the bottom',abs(H()-L['min'])<=1,H())
            q=box();pg.mouse.click(q['x']+q['width']/2,q['y']+q['height']/2);ok(n+'click raises',abs(H()-E("()=>BU.dk.lim().max"))<=1,H())
            q=box();pg.mouse.click(q['x']+q['width']/2,q['y']+q['height']/2);ok(n+'click again returns low',H()<=973*.30,H())
            pg.focus('#dkbar');pg.keyboard.press('ArrowUp');h3=H();E("()=>render()");ok(n+'arrow key, and a redraw keeps the height',h3>h0 and H()==h3,(h3,H()))
            E("()=>{tab='npc';render();tab='combat';render()}");pg.wait_for_timeout(200);ok(n+'kept after leaving the page',abs(H()-h3)<=1,(h3,H()))
            pg.set_viewport_size({'width':1366,'height':768});pg.wait_for_timeout(200);v=E("()=>{const v=document.getElementById('view').getBoundingClientRect(),d=document.getElementById('dock').getBoundingClientRect();return [d.bottom-v.bottom,d.bottom-innerHeight]}");ok(n+'fits a small window',max(v)<=1,v)
            ok(n+'no page errors',not er,er);pg.close()
    b.close()
print(f'{sum(R)} / {len(R)}');sys.exit(not all(R))
