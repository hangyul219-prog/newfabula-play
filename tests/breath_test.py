# breathing mesh: mesh on a transparent sprite, plain bob on an opaque one, rest pose == source, inhale moves the head, hit bend, per-character off, stage standings; offline
# usage: python -I -X utf8 tests/breath_test.py [theme] [outdir]
import json,sys,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parent;src=(D/'gf_shot.py').read_text(encoding='utf-8');g={'__file__':str(D/'gf_shot.py'),'sys':sys};src=src[:src.index('def run(')];exec(src.replace("OUT.mkdir(exist_ok=True)",""),g)
TH=sys.argv[1] if len(sys.argv)>1 else 'metaphor';OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else D/'shots');OUT.mkdir(exist_ok=True);R=[]
def ok(lab,c,info=''):R.append(bool(c));print('OK  ' if c else 'FAIL',lab,'' if c else info,flush=True)
# compare a figure's canvas with the source drawn plainly into the same box (mean abs difference, 0..255)
CMP=r"""k=>{const e=[...BR.list.values()].find(x=>x.k===k);if(!e)return -1;const im=e.im,w=im.offsetWidth,h=im.offsetHeight,dpr=Math.min(2,devicePixelRatio||1),px=Math.round(h*.08),pt=Math.round(h*.05);
 const c=document.createElement('canvas');c.width=e.cv.width;c.height=e.cv.height;const g=c.getContext('2d'),[x,y,rw,rh]=BR.rect(e,w,h);g.drawImage(im,(x+px)*dpr,(y+pt)*dpr,rw*dpr,rh*dpr);
 const a=g.getImageData(0,0,c.width,c.height).data,b=e.ctx.getImageData(0,0,c.width,c.height).data;let s=0,n=0;for(let i=3;i<a.length;i+=4)if(a[i]>8||b[i]>8){s+=Math.abs(a[i]-b[i]);n++}return n?s/n:0}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':1600,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:'breath' in m.text and errs.append(m.text))
    pg.goto(g['U']);pg.evaluate("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}",{'fu.user':json.dumps('GM'),'fu.role':json.dumps('gm'),'fu.room':'','fu.fbcfg':'offline','fu.theme':json.dumps(TH),'fu.play.tab':json.dumps('combat')})
    pg.reload();g['boot'](pg);pg.evaluate((D/'t_auto.js').read_text(encoding='utf-8'));pg.evaluate(g['FIG'])
    pg.evaluate("""()=>{const c=document.createElement('canvas');c.width=160;c.height=260;const x=c.getContext('2d');x.fillStyle='#556';x.fillRect(0,0,160,260);x.fillStyle='#c33';x.fillRect(50,40,60,180);IMG.cache.set('t-o',c.toDataURL());
      T.reset();CH.c1.sprite='t-h';CH.c2.sprite='t-h2';CH.c3.sprite='t-h';P.combat.enemies.forEach((e,i)=>e.img=i?'t-f':'t-o');saveC();saveP();renderCombat()}""")
    pg.wait_for_timeout(2500)
    st=pg.evaluate("()=>BR.state()");print(st)
    ok('mesh active on transparent hero sprites',any(s['mode']=='deform' and not s['foe'] for s in st),st)
    ok('opaque art: no deformation (bob only)',any(s['mode']=='bob' for s in st),st)
    ok('img kept as invisible click layer',pg.evaluate("()=>[...document.querySelectorAll('#units .bob>img.br-img')].every(i=>getComputedStyle(i).opacity==='0'&&i.nextElementSibling?.classList.contains('br-cv'))"))
    ok('CSS bob idle off where mesh is on',pg.evaluate("()=>[...document.querySelectorAll('#units .bob.br-host')].every(b=>getComputedStyle(b).animationName==='none')"))
    k=pg.evaluate("()=>BR.state().find(s=>s.mode==='deform'&&!s.foe).k")
    pg.evaluate("k=>{for(const e of BR.list.values())e.ph=0;BR.at=0}",k);pg.wait_for_timeout(400)
    d0=pg.evaluate(CMP,k);ok('rest pose equals the source picture',0<=d0<6,d0)
    T=pg.evaluate("k=>[...BR.list.values()].find(x=>x.k===k).T",k);pg.evaluate("t=>BR.at=t",T/4);pg.wait_for_timeout(400)
    d1=pg.evaluate(CMP,k);ok('inhale changes the figure',d1>d0+3,(d0,d1))
    pg.locator(f'#units [data-k="{k}"]').screenshot(path=str(OUT/f'breath_in_{TH}.png'))
    pg.evaluate("()=>BR.at=0");pg.wait_for_timeout(300);pg.locator(f'#units [data-k="{k}"]').screenshot(path=str(OUT/f'breath_rest_{TH}.png'))
    pg.evaluate("()=>BR.at=null")
    hb=pg.evaluate("k=>{const e=[...BR.list.values()].find(x=>x.k===k),el=e.im.closest('.spr');HFX.hit(el,{k,pc:true,max:30},-20,'physical',false,false);return !!e.bend&&e.bend.dir===-1}",k)
    ok('hit bends the hero away (HFX still drives the shake)',hb)
    pg.wait_for_timeout(120);pg.locator(f'#units [data-k="{k}"]').screenshot(path=str(OUT/f'breath_hit_{TH}.png'))
    pg.wait_for_timeout(1600);ok('bend springs back',pg.evaluate("k=>![...BR.list.values()].find(x=>x.k===k).bend",k))
    pg.evaluate("k=>BR.setOff(k,true)",k);ok('per-character off removes the mesh',pg.evaluate("k=>!BR.state().some(s=>s.k===k)&&!document.querySelector('#units [data-k=\"'+k+'\"] .br-cv')",k))
    pg.evaluate("k=>BR.setOff(k,false)",k)
    # click on a sprite still selects it (the img is the hit layer)
    pg.locator(f'#units [data-k="{k}"] .bob>img').click(force=True);pg.wait_for_timeout(300)
    ok('click on the figure still reaches the sprite',pg.evaluate("k=>typeof SEL==='undefined'||SEL===k||document.querySelector('#units [data-k=\"'+k+'\"]').classList.contains('sel')",k))
    # stage standing
    pg.evaluate("()=>{CH.c1.full='t-h';CH.c1.stand=[];saveC();P.stage.slots=[{who:'c:c1',expr:0},null,null,null];P.stage.lines.push({id:'br1',who:'c:c1',text:'숨쉬기 확인',t:Date.now()+NET.skew});saveP();document.querySelector('#tabs [data-tab=\"stage\"]')?.click();tab='stage';renderStage()}")
    pg.wait_for_timeout(2500)
    ok('stage standing breathes',pg.evaluate("()=>!!document.querySelector('#stagein .bre>.br-cv')&&BR.state().some(s=>s.k==='c:c1'&&s.mode==='deform')"),pg.evaluate("()=>BR.state()"))
    pg.screenshot(path=str(OUT/f'breath_stage_{TH}.png'))
    # reduced motion: everything off
    pg.emulate_media(reduced_motion='reduce');pg.wait_for_timeout(1200);ok('prefers-reduced-motion turns it off',pg.evaluate("()=>BR.list.size===0&&!document.querySelector('.br-cv')"))
    ok('no page errors',not errs,errs);b.close()
print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
