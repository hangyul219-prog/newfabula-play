# 3D dice: a real attack roll and every die size land on exactly the rolled faces, same tumble from the same event, canvas gone after the banner; frames per theme; offline (three.js from the CDN)
# usage: python -I -X utf8 tests/dice3d_test.py [theme|all] [outdir]
import json,sys,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parent;src=(D/'gf_shot.py').read_text(encoding='utf-8');g={'__file__':str(D/'gf_shot.py'),'sys':sys};exec(src[:src.index('def run(')].replace("OUT.mkdir(exist_ok=True)",""),g)
TH=sys.argv[1] if len(sys.argv)>1 else 'all';OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else D/'shots');OUT.mkdir(exist_ok=True);R=[]
def ok(lab,c,info=''):R.append(bool(c));print('OK  ' if c else 'FAIL',lab,'' if c else info,flush=True)
FACES="()=>D3.state().flat()"
def land(pg):
    # swiftshader runs a few frames a second: jump the roll to its end, then the next frame must show the rolled faces
    pg.wait_for_timeout(600);pg.evaluate("()=>{for(const s of D3.sets)s.t0-=5000}")
    try:pg.wait_for_function("()=>{const s=D3.state().flat();return s.length&&s.every(x=>x.face===x.r&&x.dot>.95)}",timeout=3500);return True
    except Exception:return False
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for th in (['metaphor','ff','octo'] if TH=='all' else [TH]):
        pg=b.new_page(viewport={'width':1600,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:'dice3d' in m.text and errs.append(m.text))
        pg.goto(g['U']);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':json.dumps('GM'),'fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(th),'fu.play.tab':json.dumps('combat'),'br.all':'0'})
        pg.reload();g['boot'](pg);pg.evaluate((D/'t_auto.js').read_text(encoding='utf-8'));pg.evaluate(g['FIG'])
        pg.evaluate("()=>{T.reset();CH.c1.sprite='t-h';CH.c2.sprite='t-h2';CH.c3.sprite='t-h';for(const e of P.combat.enemies)e.img='t-f';saveC();saveP();renderCombat()}")
        pg.wait_for_function("()=>!!D3.T",timeout=30000);pg.wait_for_timeout(500)
        pg.evaluate("()=>{T.open('레온');T.act('atk',T.W1?T.W1():0);T.tg('고블린 대장');T.dice([8,8],[7,8]);T.roll()}");pg.wait_for_timeout(300)
        # what another window does with the broadcast roll
        pg.wait_for_timeout(5000);pg.wait_for_timeout(0);print(pg.evaluate("()=>{const ev=LS.get('fu.fx',[]).filter(e=>e.type==='dice').at(-1);if(ev)FXP.dice({...ev,id:ev.id+'w'},false);return ev&&ev.dice}"))
        L=land(pg);st=pg.evaluate(FACES);pg.screenshot(path=str(OUT/f"d3_{th}_land.png"))
        ok(f'{th}: attack roll (as another window receives it) lands on the rolled faces',L and len(st)==2,st)
        ok(f'{th}: flat dice hidden while the solids show',pg.evaluate("()=>[...document.querySelectorAll('.dicefx.d3 .dd .die>svg')].every(s=>getComputedStyle(s).visibility==='hidden')"))
        pg.wait_for_timeout(3500);ok(f'{th}: canvas removed after the banner',pg.evaluate("()=>!document.getElementById('d3-cv')&&!D3.sets.length"))
        for dd in ([[4,3],[6,6]],[[10,7],[12,11]],[[20,20],[20,1]],[[10,10],[8,8]]):
            ev={'id':'t'+json.dumps(dd),'who':'검사','label':'주사위 확인','total':sum(r for _,r in dd),'dice':[{'d':a,'r':r} for a,r in dd]}
            pg.evaluate("ev=>FXP.dice(ev,true)",ev);L=land(pg);st=pg.evaluate(FACES)
            ok(f'{th}: {dd} ends on the rolled faces',L and len(st)==2,st)
            pg.screenshot(path=str(OUT/f'd3_{th}_{dd[0][0]}_{dd[1][0]}.png'))
            pg.wait_for_timeout(4000)
        # same event twice (= another window): identical pose at the same moment
        ev={'id':'same1','who':'검사','label':'동기 확인','total':9,'dice':[{'d':8,'r':4},{'d':10,'r':5}]}
        q=pg.evaluate("ev=>{const g=()=>JSON.stringify(D3.sets.at(-1).dice.map(x=>[x.ax.toArray().map(v=>+v.toFixed(5)),+x.spin.toFixed(5),+x.tw.toFixed(5)]));FXP.dice(ev,true);const a=g();FXP.dice({...ev},true);return [a,g()]}",ev)
        ok(f'{th}: same event -> same tumble',q[0]==q[1],q)
        ok(f'{th}: no page errors',not errs,errs);pg.close()
    b.close()
print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
