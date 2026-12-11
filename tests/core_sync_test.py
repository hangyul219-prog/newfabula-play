# Shared-core drift check: the sheet (../newbula-sheet) and the play tool carry the same core (storage, images, room sync).
# Fix one, fix both; this fails when they drift. Known intended differences are listed in ALLOWED (line prefixes).
# usage: python -I -X utf8 tests/core_sync_test.py
import difflib,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
ALLOWED=('const LOG_KEEP=','const SHARED_KEYS=','async function hydrate(')  # play keeps a log cap and crops sprites
def core(p):
    s=p.read_text(encoding='utf-8');a=s.index('/* ================= shared core');return s[a:s.index('const USER=',a)].splitlines()
d=[l for l in difflib.unified_diff(core(ROOT/'index.html'),core(ROOT.parent/'newbula-sheet'/'index.html'),'play','sheet',n=0,lineterm='')
   if l[:1] in '+-' and not l.startswith(('+++','---')) and not l[1:].startswith(ALLOWED)]
for l in d:print(l[:300])
print('FAIL core differs' if d else 'PASS shared core identical');sys.exit(1 if d else 0)
