# Switches the play tool (public/index.html) and sheet (public/sheet/index.html) from Firebase to the
# Cloudflare backend: loads /fbshim.js instead of the Firebase SDK and takes a group code instead of a firebaseConfig.
# Also moves big inline pictures into public/assets/<sha256-12>.<ext>: all of tpaper-data.js's paper-map pictures (40 MB,
# over the 25 MiB asset limit) and the tools' theme art (15 of the play tool's 17 MB), so a new version of a page costs
# its code only and players' browsers keep the pictures. Safe to run again after copying fresh files from the GitHub repos.
import hashlib, pathlib, re, base64

ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
SHIM = '<script src="/fbshim.js"></script>'

def read(p): return p.read_bytes().decode("utf-8")  # bytes: keep the files' mixed CRLF/LF as they are
def write(p, s): p.write_bytes(s.encode("utf-8"))

def sub1(pat, new, s, what):
    s2, n = re.subn(pat, new, s, count=1, flags=re.S)
    assert n, what + " not found"
    return s2

def patch(path):
    s = read(path)
    n0 = len(s)
    if SHIM not in s:
        s = sub1(r'(<script src="https://www\.gstatic\.com/firebasejs/[^"]+"></script>\s*)+', SHIM + "\n", s, "Firebase SDK tags")
    assert "gstatic.com/firebasejs" not in s, "Firebase SDK still loaded"
    if "return VELVET_GROUP_CFG(t)" not in s:
        s = sub1(r"function fbParse\(t\)\{.*?\?o:null\}", lambda m: "function fbParse(t){return VELVET_GROUP_CFG(t)}", s, "fbParse")
        s = sub1(re.escape("const c=fbParse($('#fb-cfg').value);if(!c)return toast('apiKey와 databaseURL이 들어 있는 설정을 붙여 넣으세요',1);"),
                 lambda m: "let c;try{c=fbParse($('#fb-cfg').value)}catch(e){return toast(e.message,1)}if(!c)return toast('그룹 코드를 넣어 주세요',1);",
                 s, "group code save")
        s = sub1(re.escape("<h1>FIREBASE</h1><p>GM이 알려준 Firebase 설정을 붙여 넣으세요.<br>같은 Firebase를 넣은 사람끼리만 같은 방에 들어가요."),
                 lambda m: "<h1>GROUP CODE</h1><p>GM이 알려준 그룹 코드를 넣으세요.<br>같은 그룹 코드를 넣은 사람끼리만 같은 방에 들어가요.",
                 s, "gate text")
        s = sub1(r'(<textarea class="in" id="fb-cfg") rows="9"( spellcheck="false") placeholder="[^"]*">\$\{FB_CFG\?esc\(JSON\.stringify\(FB_CFG,null,2\)\):\'\'\}',
                 lambda m: m.group(1) + ' rows="2"' + m.group(2) + ' placeholder="GM이 정한 그룹 코드">${FB_CFG?esc(FB_CFG.apiKey):\'\'}', s, "gate textarea")
    s = s.replace("Firebase 설정을 저장했어요", "그룹 코드를 저장했어요").replace("Firebase 설정 바꾸기", "그룹 코드 바꾸기")
    s = re.sub(r"Firebase(?= ?[가-힣])", "서버", s)  # the tools' code never spells "Firebase" right before Korean text
    write(path, s)
    print(path.relative_to(ROOT.parent), n0, "->", len(s))

def move_pictures(path, min_b64):
    s = read(path)
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    def repl(m):
        data = base64.b64decode(m.group(2))
        name = hashlib.sha256(data).hexdigest()[:12] + "." + m.group(1)
        (out / name).write_bytes(data)
        return "/assets/" + name  # the tools only show these (img src, CSS url(), new Image()): a same-origin URL works the same
    s, n = re.subn(r"data:image/(webp|png|jpeg|avif|gif);base64,([A-Za-z0-9+/=]{%d,})" % min_b64, repl, s)
    write(path, s)
    print(f"{path.relative_to(ROOT)}: {n} pictures moved, now {len(s)/1e6:.1f} MB")

patch(ROOT / "index.html")
patch(ROOT / "sheet" / "index.html")
move_pictures(ROOT / "tpaper-data.js", 1)
# small icons stay inline: a request each would cost more than their bytes
move_pictures(ROOT / "index.html", 6000)
move_pictures(ROOT / "sheet" / "index.html", 6000)
print(f"assets/: {sum(f.stat().st_size for f in (ROOT / 'assets').iterdir())/1e6:.1f} MB")
for f in [ROOT / "index.html", ROOT / "sheet" / "index.html", ROOT / "tpaper-data.js"]:
    assert f.stat().st_size < 25 * 2**20, f"{f.name} is over the 25 MiB asset limit"
