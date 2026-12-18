# Gemini HUD art (pure #00FF00 backgrounds) -> transparent webp embedded as FXDATA['<theme>/hud/<name>']
# usage: python -I -X utf8 tools/hud/hud_art.py <raw dir> <play index.html>
#   raw files: <theme>_<name>.webp|png, name in NAMES; aff is a row of 4 icons split into aff-vu/rs/im/ab
import sys,io,base64,pathlib,re,json
from PIL import Image
import numpy as np
RAW=pathlib.Path(sys.argv[1]);P=pathlib.Path(sys.argv[2])
H_OUT={'chip':160,'reticle':220,'aff':96,'banner':220,'victory':300,'boss':72}# output height in px (2x the CSS size)
AFF=['vu','rs','im','ab']
def key(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255;r,g,b=a[...,0],a[...,1],a[...,2]
    spill=g-np.maximum(r,b)# how much greener than its other channels a pixel is
    al=1-np.clip((spill-.12)/.30,0,1)
    g2=np.minimum(g,np.maximum(r,b)+.04)# despill everywhere: the art has no green, so any green cast is background bleed (soft fades, fringes)
    rgb=np.dstack([r,g2,b])
    m=min(im.size);al[-int(.16*m):,-int(.16*m):]*=(spill[-int(.16*m):,-int(.16*m):]<.02)# Gemini's sparkle mark sits in the bottom-right corner
    return Image.fromarray((np.dstack([rgb,al])*255+.5).astype(np.uint8),'RGBA')
def crop(im,pad=6):
    a=np.asarray(im)[...,3];ys,xs=np.where(a>8)
    return im.crop((max(0,xs.min()-pad),max(0,ys.min()-pad),min(im.width,xs.max()+pad),min(im.height,ys.max()+pad)))
def fit(im,h):return im.resize((max(1,round(im.width*h/im.height)),h),Image.LANCZOS)
def split4(im):
    a=np.asarray(im)[...,3].sum(axis=0)>40*255;runs=[];x=0
    while x<len(a):
        if a[x]:
            s=x
            while x<len(a) and a[x]:x+=1
            runs.append((s,x))
        x+=1
    runs=sorted(sorted(runs,key=lambda r:r[1]-r[0])[-4:])# the four widest column runs are the icons
    assert len(runs)==4,runs
    return[crop(im.crop((s,0,e,im.height))) for s,e in runs]
def hole(im):# the empty slot in a frame (flood fill of clear pixels from the centre) as insets in % of the art
    a=np.asarray(im)[...,3]<100;h,w=a.shape;sy,sx=h//2,w//2
    if not a[sy,sx]:return None
    seen=np.zeros_like(a);st=[(sy,sx)];seen[sy,sx]=1
    while st:
        y,x=st.pop()
        for yy,xx in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if 0<=yy<h and 0<=xx<w and a[yy,xx] and not seen[yy,xx]:seen[yy,xx]=1;st.append((yy,xx))
    ys,xs=np.where(seen)
    if xs.min()==0 or ys.min()==0 or xs.max()==w-1 or ys.max()==h-1:return None# leaked out: not a closed frame
    r=lambda v,n:float(round(v*100/n,2))
    return{'l':r(xs.min(),w),'t':r(ys.min(),h),'r':r(w-1-xs.max(),w),'b':r(h-1-ys.max(),h)}
def webp(im):b=io.BytesIO();im.save(b,'WEBP',quality=90,method=6);return'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
data={};box={};prev=RAW/'preview';prev.mkdir(exist_ok=True)
for f in sorted(RAW.iterdir()):
    m=re.match(r'(metaphor|ff|octo)_(\w+)\.(webp|png)$',f.name)
    if not m or m.group(2) not in H_OUT:continue
    th,n=m.group(1),m.group(2);im=crop(key(Image.open(f)))
    parts=zip([f'aff-{k}' for k in AFF],split4(im)) if n=='aff' else [(n,im)]
    for k,p in parts:
        p=fit(p,H_OUT[n]);data[f'{th}/hud/{k}']=webp(p)
        if k in('chip','boss'):
            hb=hole(p);assert hb,f'{f.name}: no closed empty slot found'
            box[f'{th}/{k}']=hb
        bg=Image.new('RGBA',p.size,(52,40,60,255));bg.alpha_composite(p);bg.convert('RGB').save(prev/f'{th}_{k}.png')
        print(f'{th}/hud/{k}',p.size,len(data[f'{th}/hud/{k}'])//1365,'KB')
b=P.read_bytes();S=b'/* hud art */';E=b'/* end hud art */'
blk=S+b'Object.assign(FXDATA,'+json.dumps(data,separators=(',',':')).encode()+b');var HUD_BOX='+json.dumps(box,separators=(',',':')).encode()+b';'+E
if S in b:i=b.index(S);j=b.index(E,i)+len(E);b=b[:i]+blk+b[j:]
else:
    a=b'/* vfxseq frames */';assert b.count(a)==1;b=b.replace(a,blk+b'\n'+a)
P.write_bytes(b);print('embedded',len(data),box)
