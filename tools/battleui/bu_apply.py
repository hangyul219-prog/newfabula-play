# inserts the battle / window UI layer (bu.css + bu.js) before </body> of the play tool; re-runnable (replaces its own block)
# usage: python -I -X utf8 tools/battleui/bu_apply.py index.html
# bu.css shorthand: "24u" = 24 units of the 1600x900 stage (scales with the window). every declaration becomes !important inside @layer bu,
# which outranks the older unlayered !important theme rules without selector tricks. "!n" at the end keeps a declaration plain.
import sys,pathlib,re,time
p=pathlib.Path(sys.argv[1]);D=pathlib.Path(__file__).parent;b=p.read_bytes()
rd=lambda n:(D/n).read_bytes().replace(b'\r\n',b'\n').decode()
c=rd('bu.css').replace('@keyframes buswipe',rd('bu_ff.css')+rd('bu_octo.css')+rd('bu_small.css')+'@keyframes buswipe',1);i,j=c.index('/*RESET*/'),c.index('/*END*/');reset,c=c[i:j],c[:i]+c[j:]
reset=re.sub(r'/\*.*?\*/','',reset,flags=re.S);c=re.sub(r'/\*.*?\*/','',c,flags=re.S)
# rules that only clear old decoration go to a second layer: for !important the earlier layer wins, so nothing here can undo a rule of ours
c=re.sub(r'[^{}]*\{content:none\}',lambda m:(globals().__setitem__('reset',reset+m[0]),'')[1],c)
c=re.sub(r'(?<![\w#.\-])(-?\d*\.?\d+)u\b',r'calc(\1*var(--u))',c)
def split(t):
    o=[];d=0;q='';s=''
    for ch in t:
        if q:q='' if ch==q else q
        elif ch in '"\'':q=ch
        elif ch=='(':d+=1
        elif ch==')':d-=1
        if ch==';' and not d and not q:o.append(s);s=''
        else:s+=ch
    return [x.strip() for x in o+[s] if x.strip()]
def imp(m):
    o=[];d=split(m[1])
    if any(x.startswith('content:"') for x in d) and not any(x.startswith('display') for x in d):d.append('display:block')
    for x in d:
        if x.endswith('!n'):x=x[:-2].strip()
        elif not x.startswith('--') and '!important' not in x:x+='!important'
        o.append(x)
    return '{'+';'.join(o)+'}'
i=c.index('@keyframes');rules,keys=c[:i],c[i:]          # keyframes live at the end of the file
rules=re.sub(r'\{([^{}]*)\}',imp,rules);reset=re.sub(r'\{([^{}]*)\}',imp,reset)
css='@layer bu,bu0;@layer bu{'+re.sub(r'\n\s*','\n',rules)+'}\n@layer bu0{'+re.sub(r'\n\s*','\n',reset)+'}\n'+keys
blk=('<style id="bu-css">'+css+'</style><script id="bu-js">'+rd('bu.js')+'</script><!--/bu-->').encode()
S=b'<style id="bu-css">';E=b'<!--/bu-->'
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:k=b.rindex(b'</body>');b=b[:k]+blk+b[k:]
for n in range(20):# the file is briefly locked while the preview server reads it (Errno 22)
    try:p.write_bytes(b);break
    except OSError:time.sleep(.5)
else:raise SystemExit('write failed')
print('ok',len(blk))
