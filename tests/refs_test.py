# Image-reference check: every field where the sheet or play tool stores an image id must be found by ASSETS.refs,
# or the room cleanup deletes that picture (2026-11-27: battle motions were deleted this way).
# Adding a new image field? Add it to CHARS/PLAY below. Offline only; never touches Firebase.
# usage: python -I -X utf8 tests/refs_test.py [index.html ...]   (default: this repo's and ../newbula-sheet's)
import pathlib,sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
FILES=[pathlib.Path(a) for a in sys.argv[1:]] or [ROOT/'index.html',ROOT.parent/'newbula-sheet'/'index.html']
JS=r"""()=>{
 const chars={c1:{id:'c1',portrait:'ic01',full:'ic02',sprite:'ic03',cutin:'ic04',
   stand:[{img:'ic05',label:'기본'}],sprites:[{img:'ic06'}],motions:{atk:'ic07',spell:'ic08',hit:'ic09',study:'ic10'}}};
 const play={npcs:[{id:'n1',face:'ip01',faceSrc:'ip02',imgs:[{img:'ip03'}]}],scenes:[{id:'s1',img:'ip04'}],
   map:{img:'ip05'},combat:{bg:'ip06'},stage:{bg:'ip07'}};
 const audio={bgm:{list:[{id:'a1',src:'idb:ia01'}]}};
 const fx=[{id:'f1',type:'cutin',img:'if01',t:Date.now(),dur:5}];
 const want={chars:['ic01','ic02','ic03','ic04','ic05','ic06','ic07','ic08','ic09','ic10'],play:['ip01','ip02','ip03','ip04','ip05','ip06','ip07'],audio:['ia01'],fx:['if01']};
 const got={chars:ASSETS.refs(chars),play:ASSETS.refs(play),audio:ASSETS.refs(audio),fx:ASSETS.effects(fx,new Set())};
 const out=Object.entries(want).map(([k,ids])=>{const miss=ids.filter(i=>!got[k].has(i));return[k,!miss.length,miss.join(',')]});
 const urls=ASSETS.refs({c:{portrait:'https://x/y.png',img:'data:image/png;base64,AA'}});out.push(['urls are not ids',urls.size===0,[...urls].join(',')]);
 return out}"""
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    for f in FILES:
        pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f.as_uri());pg.evaluate("()=>{localStorage.clear();localStorage.setItem('fu.fbcfg','offline')}");pg.reload();pg.wait_for_function("()=>typeof ASSETS==='object'")
        for name,ok,info in pg.evaluate(JS):
            print('PASS' if ok else 'FAIL',f.parent.name,name,info if not ok else '');bad+=not ok
        if errs:print('page errors:',errs[:3]);bad+=1
        pg.close()
    b.close()
sys.exit(1 if bad else 0)
