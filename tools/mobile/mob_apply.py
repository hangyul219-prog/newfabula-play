# inserts the mobile layer (mob.css + mob.js) before </body>; re-runnable (replaces its own block). Works on the play tool and the sheet
# usage: python -I -X utf8 tools/mobile/mob_apply.py index.html
import sys,pathlib,time
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
S=b'<style id="mob-css">';E=b'<!--/mob-->'
blk=S+rd('mob.css')+b'</style><script id="mob-js">'+rd('mob.js')+b'</script>'+E
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
# home-screen app: no browser bars
M=b'<meta name="mobile-web-app-capable" content="yes">'
if M not in b:
    v=b.index(b'<meta name="viewport"');b=b[:v]+M+b'<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'+b[v:]
for n in range(20):
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
