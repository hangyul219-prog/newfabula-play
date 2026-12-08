# migrateChar must rename old rulebook names but never drop entries this tool's rule data doesn't know:
# another window (older/newer sheet or play tool) in the same room would otherwise delete them for everyone.
# usage: python -I -X utf8 tests/migrate_keep_test.py      (offline, never touches Firebase; needs playwright + Edge)
import pathlib,sys,json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True);pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.evaluate("()=>{localStorage.clear();localStorage.setItem('fu.fbcfg','offline');localStorage.setItem('fu.user','me');localStorage.setItem('fu.sheet.cur',JSON.stringify('c1'))}")
    pg.wait_for_function("()=>typeof CLASS==='object'&&typeof RN==='object'")
    seed=pg.evaluate("""()=>{const cls=Object.keys(CLASS)[0],old=Object.entries(RN.cls).find(([o,n])=>n===cls)?.[0]||cls,
      gear=GEAR_CATALOG.find(x=>x.kind!=='modules');
      return {cls,old,known:CLASS[cls].skills[0].n,c:{id:'c1',name:'T',owner:'me',
       classes:[{name:old,lv:2,skills:[{n:CLASS[cls].skills[0].n,sl:1},{n:'NEW_SKILL',sl:1,max:3,d:'x'}]}],
       spells:[{n:'NEW_SPELL',cls}],heroics:[{n:'NEW_HEROIC'}],quirk:'NEW_QUIRK',picks:{NEW_PICK_SKILL:['a']},
       equip:{acc:{name:'새 장신구',gid:'acc|x|새 장신구'}},vehicle:{frame:'',hands:['NEW_MOD',''],armor:'NEW_MOD2',support:['NEW_MOD3']}}}}""")
    pg.evaluate("c=>localStorage.setItem('fu.chars',JSON.stringify({c1:c}))",seed['c']);pg.reload()
    pg.wait_for_function("()=>typeof CLASS==='object'");pg.wait_for_timeout(1500)
    c=pg.evaluate("()=>JSON.parse(localStorage.getItem('fu.chars')).c1");b.close()
k=c['classes'][0];sk=[s['n'] for s in k['skills']];eq=c.get('equip',{}).get('acc',{});v=c.get('vehicle',{})
checks=[('old class name renamed',k['name']==seed['cls']),('known skill kept',seed['known'] in sk),('unknown skill kept','NEW_SKILL' in sk),
 ('unknown spell kept',any(s['n']=='NEW_SPELL' for s in c['spells'])),('unknown heroic kept',any(h['n']=='NEW_HEROIC' for h in c['heroics'])),
 ('unknown quirk kept',c['quirk']=='NEW_QUIRK'),('unknown pick kept',c['picks'].get('NEW_PICK_SKILL')==['a']),
 ('unknown gear kept',eq.get('name')=='새 장신구'),('unknown vehicle modules kept',v.get('hands')==['NEW_MOD','']and v.get('armor')=='NEW_MOD2'and v.get('support')==['NEW_MOD3'])]
for n,ok in checks:print('PASS' if ok else 'FAIL',n)
if errs:print('page errors:',errs[:3])
if not all(ok for _,ok in checks):print(json.dumps(c,ensure_ascii=False)[:800])
sys.exit(0 if all(ok for _,ok in checks) and not errs else 1)
