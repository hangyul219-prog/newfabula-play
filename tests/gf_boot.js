// browser-pane helper: skip the title, go offline, add test figures (eval after each reload; offline only)
(async()=>{for(let i=0;i<10;i++){const t=document.getElementById('title');if(!(t&&t.isConnected&&getComputedStyle(t).display!=='none'))break;document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,1200))}
 const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('오프라인으로만 쓰기'));if(b)b.click();await new Promise(r=>setTimeout(r,800));byId('pcpick')?.remove();
 const fig=(col)=>{const c=document.createElement('canvas');c.width=160;c.height=260;const g=c.getContext('2d');g.fillStyle=col;g.beginPath();g.arc(80,50,28,0,7);g.fill();g.fillRect(52,80,56,100);g.fillRect(54,178,20,80);g.fillRect(86,178,20,80);return c.toDataURL()};
 IMG.cache.set('t-h',fig('#3a6ea5'));IMG.cache.set('t-h2',fig('#a5683a'));IMG.cache.set('t-f',fig('#7a2a3a'));render()})()
