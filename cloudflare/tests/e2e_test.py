# The real tools on this server: the GM opens the play tool, a player opens the sheet, both type the group code
# into the gate and join a room; chars come in, a chat line crosses over (local only), a big picture reads back.
# usage: python -I -X utf8 tests/e2e_test.py <base URL> <group code> <room> <expected chars> [shot dir]
#        python -I -X utf8 tests/e2e_test.py --local    (deploy.sh, before deploying: the built public/ on wrangler dev, an empty room)
# Against the live site it only reads (no chat write); joining still writes the tools' own small media lease.
# Any page error or failed request to the site fails the run. E2E_CHANNEL picks the browser (default msedge).
import os, sys, pathlib, signal, subprocess, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

server = None
if sys.argv[1] == "--local":  # no GROUPS secret in local dev: any code opens its own empty storage
    tmp = tempfile.mkdtemp()
    server = subprocess.Popen(f'npx -y wrangler dev --port 8796 --ip 127.0.0.1 --persist-to "{tmp}"', shell=True,
                              cwd=pathlib.Path(__file__).resolve().parent.parent, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                              **({"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if os.name == "nt" else {"start_new_session": True}))
    sys.argv[1:] = ["http://127.0.0.1:8796", "deploy-check", "QA", "0"]  # the tools upper-case room names
    for _ in range(120):
        try: urllib.request.urlopen("http://127.0.0.1:8796/api/rest/deploy-check/x.json", timeout=2); break
        except OSError: time.sleep(1)
    else: sys.exit("wrangler dev did not start")

def stop_server():  # the whole tree: npx -> wrangler -> workerd, or the port stays taken
    if not server: return
    if os.name == "nt": subprocess.run(f"taskkill /T /F /PID {server.pid}", capture_output=True)
    else: os.killpg(server.pid, signal.SIGTERM)

base, code, room, nchars = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3], int(sys.argv[4])
shots = pathlib.Path(sys.argv[5]) if len(sys.argv) > 5 else None
local = "127.0.0.1" in base or "localhost" in base
out, errs = [], []
check = lambda name, ok, info="": out.append((name, bool(ok), info))

def open_tool(b, path, user, role):
    pg = b.new_context(viewport={"width": 1600, "height": 900}).new_page()
    pg.on("pageerror", lambda e: errs.append(f"{path}: {e}"))
    pg.on("response", lambda r: r.status >= 400 and r.url.startswith(base) and not r.url.endswith("favicon.ico") and errs.append(f"{path}: {r.status} {r.url}"))
    pg.on("requestfailed", lambda r: r.url.startswith(base) and "/api/ws" not in r.url and errs.append(f"{path}: failed {r.url}"))
    pg.goto(base + path)
    pg.evaluate("([u,r,room])=>{localStorage.clear();localStorage.setItem('fu.user',u);localStorage.setItem('fu.role',r);localStorage.setItem('fu.room',room)}", [user, role, room])
    pg.reload()
    pg.wait_for_selector("#fb-cfg", timeout=60000)
    for _ in range(20):  # logo, theme select, title: real key presses, as a person gets past them
        if not pg.evaluate("()=>!!document.getElementById('title')"): break
        pg.keyboard.press("Enter"); pg.wait_for_timeout(800)
    return pg

def join(pg, name):
    pg.fill("#fb-cfg", "abc")
    pg.click("#fb-go")
    check(name + ": short code refused", pg.wait_for_selector(".toast.err", timeout=5000).text_content().startswith("그룹 코드는"))
    pg.fill("#fb-cfg", code)
    pg.click("#fb-go")
    pg.wait_for_function("([room,n])=>NET.live&&NET.room===room&&Object.keys(LS.get('fu.chars',{})).length===n", arg=[room, nchars], timeout=60000)
    check(name + ": joined, chars loaded", True)

try:
  with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get("E2E_CHANNEL", "msedge") or None, headless=True)
    gm = open_tool(b, "/", "qa-gm", "gm")
    check("gate asks for the group code", gm.text_content(".fbgate h1") == "GROUP CODE" and "Firebase" not in gm.text_content(".fbgate"))
    if shots: gm.screenshot(path=str(shots / "gate.png"))
    join(gm, "play (GM)")
    pl = open_tool(b, "/sheet/", "qa-pl", "pl")
    join(pl, "sheet (player)")
    if local:
        gm.evaluate("()=>SYNC.set('fu.chat',[...LS.get('fu.chat',[]),{id:'qa'+Date.now(),t:Date.now()+NET.skew,who:'narr',name:'QA',text:'cf-sync-check'}])")
        pl.wait_for_function("()=>LS.get('fu.chat',[]).some(m=>m.text==='cf-sync-check')", timeout=15000)
        check("chat line reaches the other user", True)
    if nchars:
      n = pl.evaluate("async()=>{const idx=(await NET.ref('imgidx').get()).val()||{};let big=0,id='';for(const k in idx){const v=(await NET.ref('img/'+k).get()).val()||'';if(v.length>big){big=v.length;id=k}if(big>1e6)break}return [id,big]}")
      check("a big picture reads back", n[1] > 1_000_000 and str(n[0]), f"{n[0]} {n[1]} chars")
    for pg, name in [(gm, "play"), (pl, "sheet")]:  # theme art moved out of the page (cf_apply.py) must still show
      bad = pg.evaluate("()=>[...document.images].filter(i=>i.src&&i.complete&&!i.naturalWidth).map(i=>i.src.slice(0,80))")
      check(name + ": every picture on screen loaded", not bad, ", ".join(bad[:3]))
    if shots: gm.wait_for_timeout(1500); gm.screenshot(path=str(shots / "play.png")); pl.screenshot(path=str(shots / "sheet.png"))
    b.close()
finally:
    stop_server()

for name, ok, info in out: print("PASS" if ok else "FAIL", name, info)
if errs: print("page errors:", *errs[:5], sep="\n  ")
sys.exit(0 if all(o for _, o, _ in out) and not errs else 1)
