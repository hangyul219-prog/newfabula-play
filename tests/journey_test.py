# the journey: one travel day (drive, roll, what comes of it), who rolls, reload in the middle, the slider, the ready-made maps
# usage: python -I -X utf8 tests/journey_test.py [theme]      THREE_DIR=<folder with three.module.js + three.core.js> when the CDN can't be reached
import base64, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
D = pathlib.Path(__file__).parent; TH = sys.argv[1] if len(sys.argv) > 1 else 'metaphor'; U = (D.parent / 'index.html').as_uri(); TD = os.environ.get('THREE_DIR')
MAP = 'data:image/jpeg;base64,' + base64.b64encode((D.parent / 'tools/travel_paper/testmap.jpg').read_bytes()).decode()
SEED = """m=>{const C=(id,name)=>({id,name,lv:20,attr:{dex:8,ins:8,mig:8,wlp:8},classes:[],owner:'P1',hp:40,mp:40,ip:3,fp:1});
 if(!Object.keys(CH).length){try{CH.c1=C('c1','레온');CH.c2=C('c2','미라')}catch(e){}}P.party=['c1','c2'];saveC();
 IMG.cache.set('t-map',m);P.map.img='t-map';P.map.pins=[{id:'a',x:.1,y:.56,name:'리오네 항구',desc:'',kind:'town',hidden:false},{id:'b',x:.6,y:.42,name:'왕도 아스테리아',desc:'',kind:'town',hidden:false}];
 P.map.routes=[{id:'r1',pts:[[.1,.56],[.22,.52],[.34,.47],[.46,.44],[.6,.42]],days:4,step:0,prog:0,die:10,rolledStart:1}];P.map.party={x:.1,y:.56};P.map.toks=[];P.map.objs=[];P.map.tv=null;P.view='map';saveP();tab='map';render()}"""
R = []
def ok(lab, c, v=''): R.append(bool(c)); print('OK  ' if c else 'FAIL', lab, '' if c else json.dumps(v, ensure_ascii=False)[:300])
with sync_playwright() as p:
    b = p.chromium.launch(**({} if TD else {'channel': 'msedge'}), args=['--enable-unsafe-swiftshader'])
    cx = b.new_context(viewport={'width': 1100, 'height': 640}); errs = []
    if TD: cx.route('**/three@*/build/*', lambda r: r.fulfill(content_type='text/javascript', body=(pathlib.Path(TD) / r.request.url.split('/')[-1]).read_text(encoding='utf-8')))
    pg = cx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:300])); E = pg.evaluate; w = pg.wait_for_timeout
    def enter():
        w(2500)
        for _ in range(8):
            if not E("()=>{const t=document.getElementById('title');return !!t&&t.isConnected&&getComputedStyle(t).display!=='none'}"): break
            pg.keyboard.press('Enter'); w(1500)
        o = pg.get_by_text('오프라인으로만 쓰기')
        if o.count() and o.first.is_visible(): o.first.click(); w(700)
        E("m=>IMG.cache.set('t-map',m)", MAP)
    st = lambda s, t=30000: pg.wait_for_function("s=>(P.map.tv?.stage||'')===s", arg=s, timeout=t)
    fix = lambda n: E("n=>{if(!TL._d){TL._d=TL.day}TL.day=function(){TL._d();if(P.map.tv?.need&&!P.map.tv.who){P.map.tv.n=n;saveP()}}}", n)
    pg.goto(U); E("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}", {'fu.user': '"GM"', 'fu.role': 'gm', 'fu.room': '', 'fu.fbcfg': 'offline', 'fu.theme': json.dumps(TH), 'fu.play.tab': '"combat"'}); pg.reload(); enter()
    E(SEED, MAP); pg.wait_for_function("()=>TP.ctl?._S.car&&!TP.ctl._S.building", timeout=60000); w(1500)
    try: pg.wait_for_function("()=>TP.ctl._S.walkers.length===2", timeout=15000)
    except Exception: pass
    ok('the party walks beside the carriage', E("()=>TP.ctl._S.walkers.length") == 2, E("()=>[TP.ctl._S.walkers.length,pcs().length]"))
    fix(4); pg.click('[data-tl="day"]'); w(600)
    ok('a day starts: step, letterbox, drive', E("()=>P.map.routes[0].step===1&&!!P.map.tv&&!!document.querySelector('.mapwrap.tl-run')&&!!TP.ctl._S.drive"))
    ok('the result is not in the log before the roll is shown', E("()=>!LS.get('fu.log',[]).some(x=>/여행 1일째/.test(x.text||''))"))
    pg.click('[data-tl="skip"]'); st('show'); st(''); ok('a quiet day ends by itself and is logged once', E("()=>LS.get('fu.log',[]).filter(x=>/여행 1일째/.test(x.text||'')).length") == 1)
    w(700); ok('morning light is back', E("()=>TP.ctl._S.mixT===0&&!document.querySelector('.mapwrap.tl-run')"))
    fix(9); pg.click('[data-tl="day"]'); w(300); pg.click('[data-tl="skip"]'); st('choose'); ok('danger asks the GM', E("()=>!!document.querySelector('.tl-ask.danger')"))
    pg.click('[data-tl="pick"][data-k="clock"]'); pg.fill('#tlx-name', '무너지는 다리'); E("()=>renderMap()"); ok('typing survives a redraw', pg.input_value('#tlx-name') == '무너지는 다리', pg.input_value('#tlx-name'))
    pg.reload(); enter(); E("()=>{tab='map';render()}"); pg.wait_for_function("()=>!!document.querySelector('.tl-ask')", timeout=60000); ok('the question is still there after a reload', E("()=>P.map.tv.stage") == 'choose')
    pg.click('[data-tl="pick"][data-k="battle"]'); w(600); ok('battle: everyone is sent to the battle screen', E("()=>tab==='combat'&&P.view==='combat'&&!P.map.tv"))
    E("()=>{tab='map';P.view='map';saveP();render()}"); pg.wait_for_function("()=>TP.ctl?._S.car&&!TP.ctl._S.building", timeout=60000); w(800)
    fix(1); pg.click('[data-tl="day"]'); w(500); E("()=>{tab='combat';render()}"); st('choose', 40000); E("()=>{tab='map';render()}"); w(900); ok('leaving the map mid-drive does not lose the day', E("()=>P.map.routes[0].step===3&&!!document.querySelector('.tl-ask.find')"))
    pg.click('[data-tl="pick"][data-k="place"]'); pg.fill('#tlx-name', '달빛 온천'); pg.click('[data-k="place-ok"]'); w(500); q = E("()=>{const p=P.map.pins.at(-1),c=P.map.party;return [p.name,Math.hypot(p.x-c.x,p.y-c.y),p.x,p.y]}")
    ok('a discovery stands on the map, off the road', q[0] == '달빛 온천' and q[1] > .06 and .04 < q[2] < .96 and .08 < q[3] < .95, q)
    E("()=>{P.map.roller='pl';for(const c of pcs())c.owner='P1';saveC();saveP();renderMap()}"); pg.click('[data-tl="day"]'); w(300); who = E("()=>P.map.tv.who"); pg.click('[data-tl="skip"]'); pg.wait_for_function("()=>P.map.tv?.ask", timeout=20000)
    ok('a hero is asked to roll; nothing is rolled yet', who and E("()=>!P.map.tv.n")); w(400); pg.click('[data-tl="roll"]'); st('show'); n = E("()=>P.map.tv.n")
    pg.wait_for_function("()=>!P.map.tv||P.map.tv.stage==='choose'", timeout=30000); E("()=>{if(P.map.tv)TL.done()}"); w(300); ok('arrival', 1 <= n <= 10 and E("()=>P.map.routes[0].arrived===true&&P.map.routes[0].step===4"), n)
    E("()=>{Object.assign(P.map.routes[0],{step:0,prog:0,rolled:0,arrived:false});V.route='r1';saveP();routeStep(3)}"); ok('the slider still travels several days at once', E("()=>P.map.routes[0].step===3&&P.map.routes[0].rolled===3"))
    E("()=>{P.map.routes[0].step=1;V.route='r1';saveP();renderMap()}"); w(3800); k = E("()=>LS.get('fu.log',[]).length"); pg.click('[data-tl="day"]'); w(300); pg.click('[data-tl="skip"]'); st('', 20000); ok('a day travelled before is not rolled again', E("()=>LS.get('fu.log',[]).length") == k)
    pg.click('[data-tl="day"]'); w(200); E("()=>{P.map.routes=[];saveP()}"); w(1800); ok('deleting the road ends the day', E("()=>!P.map.tv&&!!document.querySelector('.tl-none')&&!document.querySelector('.tl-run')"))
    E("()=>{P.map.img='';P.map.pins=[];P.map.objs=[];P.map.party=null;saveP();renderMap()}"); w(2500); ok('three maps are offered', pg.locator('.tl-map canvas').count() == 3)
    pg.click('.tl-map >> nth=0'); pg.wait_for_function("()=>P.map.img&&(P.map.objs||[]).length>10&&P.map.party", timeout=30000); w(1500); pg.click('.tl-none [data-tl="draw"]'); w(2500); box = pg.locator('#map').bounding_box()
    for x, y in ((.3, .4), (.45, .5), (.6, .45)): pg.mouse.click(box['x'] + box['width'] * x, box['y'] + box['height'] * y); w(900)
    pg.click('[data-act="routedone"]'); w(700); ok('a road can be drawn and travelled', E("()=>P.map.routes.length===1&&!!document.querySelector('[data-tl=\"day\"]')"))
    ok('no page errors', not errs, errs[:4]); b.close()
print(sum(R), '/', len(R)); sys.exit(0 if all(R) else 1)
