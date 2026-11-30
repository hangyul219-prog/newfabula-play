# inserts the game-feel layer (gf.css + gf.js) before </body> of the play tool; re-runnable (replaces its own block)
# usage: python -I -X utf8 tools/gamefeel/gf_apply.py index.html
import sys,pathlib,re
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
blk=b'<style id="gf-css">'+rd('gf.css')+b'</style><script id="gf-js">'+rd('gf.js')+b'</script><!--/gf-->'
S=b'<style id="gf-css">';E=b'<!--/gf-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:
    k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
import time
for n in range(20):# the file is briefly locked while the preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
