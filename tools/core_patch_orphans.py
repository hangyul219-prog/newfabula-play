# core_patch_orphans.py <index.html>... : one-time patch of the shared core (sheet + play), idempotent.
#  - NET.syncImgs: the GM window also queues room images nothing references (orphans left when the
#    browser that queued their cleanup never came back); ASSETS.flush/cleanupMedia re-check before deleting.
#  - ASSETS.flush: the skip check before waiting on an upload uses one all() per pass, not one per item.
import sys
for p in sys.argv[1:]:
    b = open(p, 'rb').read()
    rep = [
        (b"if(blob)await this.putImg(id,blob)}};",
         b"if(blob)await this.putImg(id,blob)}\n if(localStorage.getItem('fu.role')!=='pl'&&this.on&&room===this.room){const used=ASSETS.all();for(const k of Object.keys(idx))if(!used.has(k))ASSETS.candidate(k,room)}};// GM: orphans another browser never cleaned"),
        (b"try{for(const k of Object.keys(localStorage))if(k.startsWith(this.prefix)){const e=LS.get(k,null);if(e?.id)this.pending.set(k,e)}",
         b"try{for(const k of Object.keys(localStorage))if(k.startsWith(this.prefix)){const e=LS.get(k,null);if(e?.id)this.pending.set(k,e)}const used=this.all();"),
        (b"localStorage.removeItem(key);continue}if(this.all().has(id)||this.leased(id))continue;",
         b"localStorage.removeItem(key);continue}if(used.has(id)||this.leased(id))continue;"),
    ]
    for old, new in rep:
        if new in b: continue
        assert b.count(old) == 1, (p, old[:60])
        b = b.replace(old, new)
    open(p, 'wb').write(b); print('ok', p)
