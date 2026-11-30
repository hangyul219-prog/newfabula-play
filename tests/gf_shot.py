# game-feel captures: what a PLAYER sees on combat / stage / map (and the GM console) per theme; offline, never touches Firebase
# usage: python -I -X utf8 tests/gf_shot.py [theme|all] [outdir]
import json,sys,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).parent;TH=sys.argv[1] if len(sys.argv)>1 else 'metaphor'
OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else D/'shots');OUT.mkdir(exist_ok=True)
U=(D.parent/'index.html').as_uri()
FIG=r"""
(()=>{const fig=(col)=>{const c=document.createElement('canvas');c.width=160;c.height=260;const g=c.getContext('2d');g.fillStyle=col;
  g.beginPath();g.arc(80,50,28,0,7);g.fill();g.fillRect(52,80,56,100);g.fillRect(54,178,20,80);g.fillRect(86,178,20,80);return c.toDataURL()};
 IMG.cache.set('t-h',fig('#3a6ea5'));IMG.cache.set('t-h2',fig('#a5683a'));IMG.cache.set('t-f',fig('#7a2a3a'))})()
"""
def boot(pg):
    pg.wait_for_timeout(2500)
    for _ in range(8):
        if not pg.evaluate("()=>{const t=document.getElementById('title');return !!t&&t.isConnected&&getComputedStyle(t).display!=='none'}"):break
        pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    o=pg.get_by_text('오프라인으로만 쓰기')
    if o.count() and o.first.is_visible():o.first.click();pg.wait_for_timeout(800)
    if pg.get_by_text('CHOOSE YOUR HERO').count():pg.keyboard.press('Enter');pg.wait_for_timeout(1200)
def run(p,th):
    b=p.chromium.launch(channel='msedge',headless=True);pg=b.new_page(viewport={'width':1600,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(U);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':json.dumps('GM'),'fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(th),'fu.play.tab':json.dumps('combat')})
    pg.reload();boot(pg)
    pg.evaluate((D/'t_auto.js').read_text(encoding='utf-8'));pg.evaluate(FIG)
    pg.evaluate("()=>{T.reset();CH.c1.sprite='t-h';CH.c2.sprite='t-h2';CH.c3.sprite='t-h';CH.c1.owner='P1';CH.c1.full='t-h';CH.c1.zenit=3374;for(const e of P.combat.enemies)e.img='t-f';saveC();saveP();document.querySelector('#tabs [data-tab=\"combat\"]')?.click();renderCombat()}")
    pg.wait_for_timeout(1500);pg.screenshot(path=str(OUT/f'gf_gm_combat_{th}.png'))
    # the player's own window: same saved data, player role
    for v in ['combat','stage','map']:
        pg.evaluate("v=>{P.view=v;saveP();localStorage.setItem('fu.role','pl');localStorage.setItem('fu.user','P1')}",v)
        pg.reload();boot(pg);pg.evaluate(FIG);pg.evaluate("()=>{render()}");pg.wait_for_timeout(1800)
        pg.screenshot(path=str(OUT/f'gf_pl_{v}_{th}.png'))
    pg.keyboard.press('Escape');pg.wait_for_timeout(900);pg.screenshot(path=str(OUT/f'gf_pl_esc_{th}.png'))
    b.close();print(th,'errors:',errs[:5])
with sync_playwright() as p:
    for th in (['metaphor','ff','octo'] if TH=='all' else [TH]):run(p,th)
