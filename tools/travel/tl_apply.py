# inserts the journey layer (tl.css + tl.js) after the paper map; re-runnable (replaces its own block)
# order: tools/travel_paper/apply.py -> tools/battleui/bu_apply.py -> this
# usage: python -I -X utf8 tools/travel/tl_apply.py index.html
import sys,pathlib,re,time
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n').decode()
# the rules of one travelled day (log, 방랑자의 장화, 임기응변) live in one function that both the slider and the journey use
OLD="{const n=rd(die),dis=n<=M.find&&n<6;res.push({day,n,dis});logText("
if OLD.encode() in b:
    i=b.index(OLD.encode());st=b.rindex(b'for(let day=from+1',0,i);en=b.index(b'if(res.length&&(M.ip.length',i)
    body=b[i+1:en].decode().rstrip();assert body.endswith('}'),body[-80:]
    body=body[:-1].replace('const n=rd(die),dis=n<=M.find&&n<6;res.push({day,n,dis});','const dis=n<=M.find&&n<6;')
    fn='function travelDay(day,n,die,base,M){'+body+'return{day,n,dis}}\n'
    b=b[:st]+b'for(let day=from+1;day<=st;day++)res.push(travelDay(day,rd(die),die,base,M));\n  '+b[en:]
    k=b.index(b'function routeStep(');b=b[:k]+fn.encode()+b[k:]
c=re.sub(r'/\*.*?\*/','',rd('tl.css'),flags=re.S);c=re.sub(r'(?<![\w#.\-])(-?\d*\.?\d+)u\b',r'calc(\1*var(--u))',c)
i=c.index('@keyframes')
def imp(m):return '{'+';'.join(x if x.startswith('--') or '!important' in x else x+'!important' for x in (y.strip() for y in m[1].split(';')) if x)+'}'
css='@layer tl{'+re.sub(r'\{([^{}]*)\}',imp,c[:i])+'}\n'+c[i:]
blk=('<style id="tl-css">'+css+'</style><script id="tl-js">'+rd('tl.js')+'</script><!--/tl-->').encode()
S=b'<style id="tl-css">';E=b'<!--/tl-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+b[j:]
k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
for n in range(20):
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
