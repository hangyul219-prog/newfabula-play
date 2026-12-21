# inserts the battle VFX layer (vx.css + vx.js) before </body> of the play tool; re-runnable (replaces its own block)
# usage: python -I -X utf8 tools/vfx/vx_apply.py index.html
import sys,pathlib,re
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
blk=b'<style id="vx-css">'+rd('vx.css')+b'</style><script id="vx-js">'+rd('vx.js')+b'</script><!--/vx-->'
S=b'<style id="vx-css">';E=b'<!--/vx-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:
    k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
# the shared hit record also carries the attacker, spell / ranged and the affinity result
o='c.hit={ty:type||\'물리\',cr:VFXCR,t:Date.now()}'.encode();n='c.hit={ty:type||\'물리\',cr:VFXCR,t:Date.now(),...VXSRC(v.a)}'.encode()
if n not in b:assert b.count(o)==1;b=b.replace(o,n)
import time
for n in range(20):# the file is briefly locked while the preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
