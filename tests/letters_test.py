# stage lines: every letter must end up visible (ff: a 1ms steps(1,end) reveal left some letters transparent, depending on the line's length)
# usage: python -I -X utf8 tests/letters_test.py [theme] [shot.png]
import json,sys,pathlib
from playwright.sync_api import sync_playwright
TH=sys.argv[1] if len(sys.argv)>1 else 'ff';U=(pathlib.Path(__file__).parent.parent/'index.html').as_uri();R=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--disable-3d-apis']);pg=b.new_page(viewport={'width':1280,'height':720})
    pg.goto(U);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':'GM','fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(TH),'fu.play.tab':json.dumps('stage'),'fu.tut.seen':'1'});pg.reload();pg.wait_for_timeout(2500)
    for _ in range(8):
        if not pg.evaluate("()=>{const t=document.getElementById('title');return !!t&&t.isConnected&&getComputedStyle(t).display!=='none'}"):break
        pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    for i,n in enumerate([5,40,90,160,240,330,430]):
        r=pg.evaluate("""async([i,n])=>{P.npcs=[{id:'x',name:'프리마',imgs:[]}];P.stage.lines=[{id:'q'+i,who:'n:x',name:'프리마',text:('"프리마가 아니라니! '+'Lorem ipsum dolor sit amet '.repeat(20)).slice(0,n-1)+'!',t:Date.now()}];stShown=null;renderStage();
          const L=[...document.querySelectorAll('#dtext .sw')],hid=()=>L.filter(e=>getComputedStyle(e).opacity!=='1').map(e=>e.textContent),t0=hid().length;await new Promise(r=>setTimeout(r,1800));return[L.length,t0,hid()]}""",[i,n])
        R.append((f'{r[0]} letters, hidden at first {r[1]}, still hidden {r[2]}',r[0]==n and r[1]>=n-2 and not r[2]))
    if len(sys.argv)>2:pg.evaluate("()=>document.querySelector('#stagein .dlg').scrollIntoView({block:'center'})");pg.wait_for_timeout(300);pg.screenshot(path=sys.argv[2])
    b.close()
for t,ok in R:print('PASS' if ok else 'FAIL',TH,t)
sys.exit(0 if all(ok for _,ok in R) else 1)
