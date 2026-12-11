# split_data.py [index.html] : one-time move of the inline paper-map data (#tpaper-data, ~40MB) into tpaper-data.js
# next to index.html, loaded only when the travel tab first opens. Also patches the glue in the page. Idempotent.
import pathlib, sys
target = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent.parent / 'index.html')
b = target.read_bytes()
OPEN = b'<script type="application/json" id="tpaper-data">'
if OPEN in b:
    s = b.index(OPEN); e = b.index(b'</script>', s); end = e + len(b'</script>')
    if b[end:end+2] == b'\r\n': end += 2
    elif b[end:end+1] == b'\n': end += 1
    (target.parent / 'tpaper-data.js').write_bytes(b'window.TPAPER_DATA=' + b[s+len(OPEN):e] + b';\n')
    b = b[:s] + b[end:]
OLD = b"TP.loading=import('tp/travel3d.js').then(m=>{TP.mod=m;\n    const assets=JSON.parse(byId('tpaper-data').textContent);"
NEW = b"TP.loading=Promise.all([import('tp/travel3d.js'),tpAssets()]).then(([m,assets])=>{TP.mod=m;"
FN = b"// the paper-map pieces (~40MB, tpaper-data.js beside index.html, written by apply.py) load only when the tab first opens\nconst tpAssets=()=>window.TPAPER_DATA?Promise.resolve(window.TPAPER_DATA):new Promise((ok,no)=>{const s=document.createElement('script');s.src='tpaper-data.js';s.onload=()=>window.TPAPER_DATA?ok(window.TPAPER_DATA):no(Error('tpaper-data.js empty'));s.onerror=()=>{s.remove();no(Error('tpaper-data.js not found'))};document.head.append(s)});\n"
if NEW not in b:
    assert b.count(OLD) == 1
    b = b.replace(OLD, NEW).replace(b'function tpEnsure(){', FN + b'function tpEnsure(){', 1)
assert b.count(b'const tpAssets=') == 1 and b"byId('tpaper-data')" not in b
# glue.js had fallen behind the page's glue: keep the source equal to what ships
g0 = b.index(b'<script id="tp-glue">') + len(b'<script id="tp-glue">')
(pathlib.Path(__file__).parent / 'glue.js').write_bytes(b[g0:b.index(b'</script>', g0)])
target.write_bytes(b); print(target, len(b) // 1024, 'KB')
