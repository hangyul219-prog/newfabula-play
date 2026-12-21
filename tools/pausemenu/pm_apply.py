# inserts the pause menu layer (pm.css + pmgl.js + pm.js) before </body> of the play tool; re-runnable (replaces its own block)
# usage: python -I -X utf8 tools/pausemenu/pm_apply.py index.html
import sys,pathlib,re
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
blk=b'<style id="pm-css">'+rd('pm.css')+b'</style><script id="pm-js">'+rd('pmgl.js')+rd('pm.js')+b'</script><!--/pm-->'
S=b'<style id="pm-css">';E=b'<!--/pm-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:
    k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
import time
for n in range(20):# the file is briefly locked while the preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
