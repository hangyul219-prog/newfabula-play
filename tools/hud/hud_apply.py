# inserts the game HUD (hud.css + hud.js) before </body> of the play tool; re-runnable (replaces its own block)
# usage: python -I -X utf8 tools/hud/hud_apply.py index.html
import sys,pathlib,re
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
blk=b'<style id="hud-css">'+rd('hud.css')+b'</style><script id="hud-js">'+rd('hud.js')+b'</script><!--/hud-->'
S=b'<style id="hud-css">';E=b'<!--/hud-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:
    k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
import time
for n in range(20):# the file is briefly locked while the preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
