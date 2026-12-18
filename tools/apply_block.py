# inserts a feature layer (<name>.css + <name>.js) before </body>; re-runnable (replaces its own block between its markers)
# usage: python -I -X utf8 tools/apply_block.py index.html <hud|gf|br|d3|tr|mob>
#   hud: game HUD · gf: game feel · br: breathing (same files as Persona) · d3: 3D dice · tr: screen transitions
#   mob: mobile layer (play tool and sheet), also adds the home-screen app meta tags
import sys,pathlib,time
LAYERS={'hud':('hud','hud.css','hud.js'),'gf':('gamefeel','gf.css','gf.js'),'br':('breath','breath.css','breath.js'),
        'd3':('dice3d','dice3d.css','dice3d.js'),'tr':('transition','transition.css','transition.js'),'mob':('mobile','mob.css','mob.js')}
p=pathlib.Path(sys.argv[1]);k=sys.argv[2];folder,css,js=LAYERS[k];D=pathlib.Path(__file__).parent/folder;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n')
S=b'<style id="'+k.encode()+b'-css">';E=b'<!--/'+k.encode()+b'-->'
blk=S+rd(css)+b'</style><script id="'+k.encode()+b'-js">'+rd(js)+b'</script>'+E
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:e=b.rindex(b'</body>');b=b[:e]+blk+b[e:]
M=b'<meta name="mobile-web-app-capable" content="yes">'
if k=='mob' and M not in b:# home-screen app: no browser bars
    v=b.index(b'<meta name="viewport"');b=b[:v]+M+b'<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'+b[v:]
for n in range(20):# the file can be briefly locked while a preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',k,len(blk))
