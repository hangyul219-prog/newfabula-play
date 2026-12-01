# theme screen transitions: player view change plays the WebGL transition with a fresh snapshot, overlay removed after it ends, battle-start path; frames saved per theme; offline
# usage: python -I -X utf8 tests/transition_test.py [theme|all] [outdir]
import json,sys,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parent;src=(D/'gf_shot.py').read_text(encoding='utf-8');g={'__file__':str(D/'gf_shot.py'),'sys':sys};exec(src[:src.index('def run(')].replace("OUT.mkdir(exist_ok=True)",""),g)
TH=sys.argv[1] if len(sys.argv)>1 else 'all';OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else D/'shots');OUT.mkdir(exist_ok=True);R=[]
def ok(lab,c,info=''):R.append(bool(c));print('OK  ' if c else 'FAIL',lab,'' if c else info,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for th in (['metaphor','ff','octo'] if TH=='all' else [TH]):
        pg=b.new_page(viewport={'width':1280,'height':720});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:'transition' in m.text and errs.append(m.text))
        pg.goto(g['U']);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':json.dumps('GM'),'fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(th),'fu.play.tab':json.dumps('combat')})
        pg.reload();g['boot'](pg);pg.evaluate((D/'t_auto.js').read_text(encoding='utf-8'));pg.evaluate(g['FIG'])
        pg.evaluate("()=>{T.reset();CH.c1.sprite='t-h';CH.c2.sprite='t-h2';CH.c3.sprite='t-h';CH.c1.owner='P1';CH.c1.full='t-h';for(const e of P.combat.enemies)e.img='t-f';saveC();saveP()}")
        # GM window: battle start banner brings the transition along
        pg.wait_for_timeout(1500);ok(f'{th}: battle-start plays the transition',pg.evaluate("()=>{TR.info=null;FXP.banner({ev:'battle-start'});return TR.info?.th===document.documentElement.dataset.theme&&!!document.getElementById('tr-cv')}"));pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT/f'tr_battle_{th}.png'));pg.wait_for_timeout(1800)
        pg.evaluate("()=>{P.view='combat';saveP();localStorage.setItem('fu.role','pl');localStorage.setItem('fu.user','P1')}")
        pg.reload();g['boot'](pg);pg.evaluate(g['FIG']);pg.evaluate("()=>render()");pg.wait_for_timeout(3000)
        fresh=pg.evaluate("()=>{TR.info=null;P.view='stage';render();return TR.info?.hasS===1}")
        ok(f'{th}: view change plays it with a fresh snapshot of the outgoing view',fresh)
        for ms in (120,300,330):
            pg.wait_for_timeout(ms);pg.screenshot(path=str(OUT/f'tr_{th}_{ms}.png'))
        pg.wait_for_timeout(1500)
        ok(f'{th}: overlay removed after it ends',pg.evaluate("()=>!TR.run&&!document.getElementById('tr-cv')&&!document.getElementById('gf-wipe')"))
        # fixed moments of the effect for the eye (headless frames are too slow to catch it in real time); outgoing view = stage, back to combat
        pg.evaluate("()=>{P.view='combat';render()}");pg.wait_for_timeout(2500)
        for k in (.15,.3,.45,.6,.75,.9):
            pg.evaluate("k=>{TR.end();TR.at=k;TR.snap();TR.play()}",k);pg.wait_for_timeout(500);pg.screenshot(path=str(OUT/f'trf_{th}_{int(k*100):02d}.png'))
        pg.evaluate("()=>{TR.at=null;TR.end()}")
        ok(f'{th}: no page errors',not errs,errs);pg.close()
    b.close()
print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
