/* ================= the journey: a travel day played out for the whole table (drive, night, travel roll, what comes of it) */
// room state: P.map.tv = the day under way {id,rid,day,days,die,base,find,need,who,n,at,wait,stage:'go'|'show'|'choose'}; P.map.wx = weather;
// P.map.roller = 'pl' lets the heroes take turns rolling. The GM's window alone moves the stages; the pictures go out over the event bus.
const TL={DUR:8,SHOW:5600,edit:false,set:false,run:null,cap:null,snd:null,tm:[],
  WX:{none:'맑음',rain:'비',snow:'눈',fog:'안개'},now:()=>Date.now()+(NET.skew||0),
  esc:s=>esc(String(s??'')),red:()=>VOL.fx===false||matchMedia('(prefers-reduced-motion:reduce)').matches,
  cine(){try{return localStorage.getItem('fu.tl.cine')!=='0'}catch{return true}},
  route(){const R=P.map.routes||[];return R.find(r=>r.id===P.map.tv?.rid)||(GM&&R.find(r=>r.id===V.route))||R.find(r=>(r.prog||0)>0&&r.prog<1)||R.find(r=>!(r.prog>=1))||R.at(-1)||null},
  near([x,y]){let b=null,d=.006;for(const p of P.map.pins||[]){if(!GM&&p.hidden)continue;const q=(p.x-x)**2+(p.y-y)**2;if(q<d){d=q;b=p}}return b?.name||''},
  name(r,i){const a=this.near(r.pts[0]),b=this.near(r.pts.at(-1));return a||b?`${a||'출발지'} → ${b||'목적지'}`:`길 ${(i??P.map.routes.indexOf(r))+1}`},
  /* ---------- GM: one day on ---------- */
  day(){if(!GM||P.map.tv)return;const r=this.route();if(!r)return;const d=r.days||3,prev=r.step||0;if(prev>=d)return toast('이미 목적지에 도착했어요');V.route=r.id;
    const day=prev+1,need=day>(r.rolled||0),M=travelMods(),T=THREAT.map(x=>x[0]),base=r.die||10,die=M.down?T[Math.max(0,T.indexOf(base)-1)]:base,start=prev===0&&!r.rolledStart;
    let who='';if(need&&P.map.roller==='pl'){const H=pcs().filter(c=>c.owner);if(H.length){who=H[(r.turn||0)%H.length].id;r.turn=(r.turn||0)+1}}
    if(start){r.rolledStart=1;FXB.emit({type:'banner',ev:'journey-start'})}
    r.fxCycle=uid();r.step=day;routeProg(day/d,false);
    const tv=P.map.tv={id:uid(),rid:r.id,day,days:d,die,base,find:M.find,need,who,n:need&&!who?rd(die):null,at:this.now(),wait:start?3100:0,stage:'go'};
    saveP();FXB.emit({type:'tday',id2:tv.id,rid:r.id,day,days:d,from:prev/d,to:day/d,wait:tv.wait});renderMap()},
  skip(){const v=P.map.tv;if(GM&&v?.stage==='go'){v.at=0;saveP();this.tick()}},
  roll(){const v=P.map.tv;if(!v||v.n||!v.need||!(GM||myPcId()===v.who))return;v.n=rd(v.die);SFX.play('tick');saveP();this.hud();if(GM)this.tick()},
  tick(){const v=P.map?.tv;if(v){this.rr=v.rid;this.nul=0}else if(this.run&&(!(P.map?.routes||[]).some(r=>r.id===this.rr)||++this.nul>25)){this.stop();this.dawn()}/* the road was deleted, or the day was called off: never leave the film bars up */
   if(!v)return this.wasTv=null;if(!GM)return;if(!(P.map.routes||[]).some(r=>r.id===v.rid)){P.map.tv=null;saveP();if(tab==='map')renderMap();return}
    const t=this.now();
    if(v.stage==='go'){if(t<v.at+v.wait+this.DUR*1000)return;if(v.need&&!v.n){if(!v.ask){v.ask=1;saveP();this.hud()}return}
      const kind=!v.need?'none':v.n>=6?'danger':v.n<=v.find?'find':'safe';Object.assign(v,{stage:'show',kind,at:t});saveP();FXB.emit({type:'tres',day:v.day,days:v.days,n:v.n||0,die:v.die,base:v.base,find:v.find,kind,who:CH[v.who]?.name||'GM'});this.hud()}
    else if(v.stage==='show'){if(t<v.at+(v.kind==='none'?900:this.SHOW))return;const r=P.map.routes.find(x=>x.id===v.rid);
      if(v.need&&v.day>(r.rolled||0)){r.rolled=v.day;const M=travelMods();travelDay(v.day,v.n,v.die,v.base,M);if(M.ip.length||pcs().some(c=>gearHasName(c,'방랑자의 장화')))saveC()}
      if(v.kind==='danger'||v.kind==='find'){v.stage='choose';saveP();this.hud()}else this.done()}},
  done(){const v=P.map.tv;if(!v)return;const r=P.map.routes.find(x=>x.id===v.rid);P.map.tv=null;if(r&&v.day>=v.days&&!r.arrived){r.arrived=true;toast('목적지에 도착!');FXB.emit({type:'banner',ev:'journey-end'})}saveP();if(tab==='map')renderMap()},
  /* ---------- what the GM makes of it ---------- */
  pick(a){if(!GM||P.map.tv?.stage!=='choose')return;const g=n=>byId('tlx-'+n)?.value.trim()||'';
    if(a==='skip')return this.done();
    if(a==='battle'){const v=P.map.tv;this.done();P.view=tab='combat';saveP();render();toast(P.combat.enemies?.length?'전투 화면으로 바꿨어요. 준비되면 「전투 시작」을 눌러 주세요':'전투 화면으로 바꿨어요. 적을 추가하고 「전투 시작」을 눌러 주세요');return}
    if(a==='clock'||a==='text'||a==='place'){this.form=this.form===a?'':a;this.hud();setTimeout(()=>byId('tlx-name')?.focus()||byId('tlx-text')?.focus(),30);return}
    if(a==='clock-ok'){const n=g('name')||'다가오는 위험';P.clocks.push({id:uid(),name:n,size:clamp(+g('size')||6,2,12),filled:0});logText('GM',`시계 「${n}」 시작`);this.form='';this.done()}
    if(a==='text-ok'){const t=g('text');if(!t)return;logText('GM',t);FXB.emit({type:'ttext',text:t.slice(0,400)});this.form='';this.done()}
    if(a==='place-ok'){const n=g('name')||'이름 없는 장소',r=this.route(),c=P.map.party||{x:.5,y:.5};
      // off the road where nothing stands yet: the emptiest of a ring of spots around the party (behind the road first, so it hides nobody)
      let best=null;for(let k=0;k<16;k++){const a=-Math.PI/2+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8,x=c.x+Math.cos(a)*.105,y=c.y+Math.sin(a)*.17;if(x<.05||x>.95||y<.1||y>.93)continue;
        const m=Math.min(...[...P.map.pins,...(P.map.objs||[])].map(q=>Math.hypot(q.x-x,(q.y-y)*.62)),...r.pts.map(q=>Math.hypot(q[0]-x,(q[1]-y)*.62)),.12)-k*.0015;if(!best||m>best.m)best={x,y,m}}
      const{x,y}=best||{x:clamp(c.x+.1,.05,.95),y:c.y},p={id:uid(),x,y,name:n,desc:g('desc'),kind:byId('tlx-kind')?.value||'land',hidden:false};
      P.map.pins.push(p);logText('GM',`새로운 장소 「${n}」`);this.form='';this.done();FXB.emit({type:'tfind',name:n,x,y})}},
  /* ---------- pictures (every window) ---------- */
  after(ms,f){const t=setTimeout(f,ms);this.tm.push(t);return t},stop(){this.tm.forEach(clearTimeout);this.tm=[];this.sound(false);document.querySelectorAll('.tl-title,.tl-res').forEach(e=>e.remove())},
  wrap:()=>document.querySelector('.mapwrap'),ctl:()=>TP.ctl&&TP.host?.isConnected&&TP.ctl._S.data?TP.ctl:null,
  playDay(ev){if(tab!=='map'||this.red())return;this.stop();this.run=ev.id2;this.after(ev.wait||0,()=>{const w=this.wrap();if(!w)return;w.classList.add('tl-run');
      this.title(`${ev.day}일째`,ev.day===1?'여행이 시작돼요':ev.day===ev.days?'목적지가 가까워요':'길을 떠나요');this.sound(true);
      this.ctl()?.drive({route:ev.rid,from:ev.from,to:ev.to,dur:this.DUR-.6,cine:this.cine()})})},
  playRes(ev){const on=tab==='map'&&!this.red();if(on&&this.run)this.ctl()?.arrive();this.sound(false);if(ev.kind==='none'){if(on)this.after(500,()=>this.dawn());return}
    if(!on){if(tab!=='map'&&(ev.kind==='danger'||ev.kind==='find'))FXP.cutin({title:ev.kind==='danger'?'위험!':'발견!',line:`여행 ${ev.day}일째 d${ev.die} → ${ev.n}`,side:ev.kind==='danger'?'foe':'ally',dur:3});else toast(`여행 ${ev.day}일째 · d${ev.die} → ${ev.n}${ev.kind==='danger'?' · 위험!':ev.kind==='find'?' · 발견!':' · 무사히 지나갔어요'}`);return}
    this.wrap()?.classList.add('tl-run');FXP.dice({id:ev.id,t:ev.t,type:'dice',who:ev.who,label:`여행 굴림 · ${ev.day}일째`,dice:[{d:ev.die,r:ev.n}],hr:ev.n,total:ev.n});
    this.after(2500,()=>this.verdict(ev));this.after(this.SHOW-300,()=>this.dawn())},
  verdict(ev){const w=this.wrap();if(!w)return;const T={danger:['위험','DANGER',`${ev.n} · 길 위에 위험이 닥쳐요`],find:['발견','DISCOVERY',`${ev.n} · 무언가를 찾아냈어요`],safe:['무사한 하루','SAFE',`${ev.n} · 별일 없이 밤이 지나가요`]}[ev.kind];
    const e=document.createElement('div');e.className='tl-res '+ev.kind;e.innerHTML=`<i></i><div><small>${T[1]}</small><b>${T[0]}</b><p>${T[2]}</p></div>`;w.append(e);SFX.play(ev.kind==='danger'?'cutin':ev.kind==='find'?'crit':'tick');this.after(2500,()=>{e.classList.add('out');setTimeout(()=>e.remove(),450)})},
  dawn(){this.run=null;this.ctl()?.morning();document.querySelectorAll('.mapwrap.tl-run').forEach(w=>w.classList.remove('tl-run'));this.hud()},
  title(a,b,cls=''){const w=this.wrap();if(!w)return;w.querySelectorAll('.tl-title').forEach(e=>e.remove());const e=document.createElement('div');e.className='tl-title '+cls;e.innerHTML=`<small>JOURNEY</small><b>${esc(a)}</b><p>${esc(b)}</p>`;w.append(e);this.after(3000,()=>{e.classList.add('out');setTimeout(()=>e.remove(),600)})},
  say(text){const w=this.wrap();if(!w)return toast(text);w.querySelectorAll('.tl-say').forEach(e=>e.remove());const e=document.createElement('div');e.className='tl-say';e.innerHTML=`<p>${esc(text)}</p>`;w.append(e);const ms=clamp(3500+text.length*90,5000,16000);setTimeout(()=>e.classList.add('out'),ms);setTimeout(()=>e.remove(),ms+500);e.onclick=()=>e.remove()},
  // hooves on the road, and rain when it rains: quiet filtered noise, on the effect volume
  sound(on){if(this.snd){const s=this.snd;this.snd=null;try{s.g.gain.linearRampToValueAtTime(0,s.c.currentTime+.6);setTimeout(()=>s.n.forEach(x=>{try{x.stop()}catch{}}),800)}catch{}}if(!on||!(+VOL.sfx>0))return;
    try{const c=SFX.ac();if(!c||c.state!=='running')return;const g=c.createGain();g.gain.value=+VOL.sfx*.5;g.connect(c.destination);const B=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=B.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const N=[],mk=(t,f,q,v,l)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=B;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.004);a.gain.exponentialRampToValueAtTime(.0006,t+l);s.connect(b).connect(a).connect(g);s.start(t,Math.random());s.stop(t+l+.02);N.push(s)};
      const t0=c.currentTime+.1;for(let t=0;t<this.DUR-1;t+=.62)[0,.15,.31,.46].forEach((o,i)=>mk(t0+t+o+Math.random()*.012,i%2?620:480,3.2,.22,.07));
      if((P.map.wx||'none')==='rain'){const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=B;s.loop=true;b.type='highpass';b.frequency.value=1800;a.gain.value=.05;s.connect(b).connect(a).connect(g);s.start();N.push(s)}
      this.snd={c,g,n:N}}catch{}},
  /* ---------- the bar under the map, and the question after a roll ---------- */
  hud(){const w=this.wrap();if(!w||tab!=='map')return;if(P.map.tv?.ask&&this.ctl()?._S.drive)this.ctl().arrive();w.classList.toggle('tl-edit',GM&&(this.edit||V.mode==='pin'||V.mode==='route'||V.list));if(!P.map.img)return this.start(w);
    const r=this.route(),v=P.map.tv,R=P.map.routes||[];let b=w.querySelector('.tl-bar');if(!b){b=document.createElement('div');b.className='tl-bar';w.append(b)}
    if(document.activeElement?.closest?.('.tl-ask,.tl-set')&&b.dataset.k===this.key())return;b.dataset.k=this.key();const d=r?.days||3,st=r?.step||0,th=THREAT.find(x=>x[0]===(r?.die||10)),wx=P.map.wx||'none',mine=v&&!GM&&myPcId()===v.who;
    const track=r?`<div class="tl-track${d>14?' many':''}">${Array.from({length:d+1},(_,i)=>`<i class="${i<=st?'on':''}${i===st?' me':''}${i===0||i===d?' end':''}" title="${i===0?'출발':i===d?'도착':i+'일째'}"></i>`).join('')}</div>`:'';
    const status=v?v.stage==='go'?(v.ask&&!v.n?`${esc(CH[v.who]?.name||'')}의 여행 굴림을 기다려요`:`${v.day}일째 길을 가는 중`):v.stage==='show'?'밤이 깊었어요':v.kind==='danger'?'위험이 닥쳤어요':'무언가를 발견했어요':'';
    b.innerHTML=!r?(GM?`<div class="tl-none"><b>아직 길이 없어요</b><button class="btn gold" data-tl="draw">길 긋기</button></div>`:''):`<div class="tl-top">${GM&&R.length>1&&!v?`<select class="sel" data-tl="route">${R.map((x,i)=>`<option value="${esc(x.id)}"${x===r?' selected':''}>${esc(this.name(x,i))}</option>`).join('')}</select>`:`<b class="tl-name">${esc(this.name(r))}</b>`}<span class="tl-days">${st>=d&&!v?'도착':`${st}<em>/${d}일</em>`}</span></div>${track}
      <div class="tl-sub"><span>위협도 ${th?.[1]||''} · d${r.die||10}${travelMods().down?' → 한 단계↓':''}</span><span>${this.WX[wx]}</span>${status?`<b>${status}</b>`:''}</div>
      ${GM?`<div class="tl-go">${v?(v.stage==='go'?(v.ask&&!v.n?'<button class="btn gold" data-tl="roll">대신 굴리기</button>':'<button class="btn" data-tl="skip">건너뛰기</button>'):''):`<button class="btn gold big" data-tl="day"${st>=d?' disabled':''}>하루 이동</button>`}<button class="btn${this.set?' gold':''}" data-tl="set" aria-expanded="${this.set}">여행 설정</button></div>`:''}`;
    w.querySelectorAll('.tl-set,.tl-ask,.tl-clocks,.tl-edbtn').forEach(e=>e.remove());
    if(GM){const e=document.createElement('button');e.className='btn tl-edbtn'+(this.edit?' gold':'');e.dataset.tl='edit';e.textContent=this.edit?'편집 닫기':'지도 편집';w.append(e)}
    const rb=w.querySelector('.rbar');
    if(GM&&this.set&&r){const s=document.createElement('div');s.className='tl-set';s.innerHTML=`<button class="btn x tl-x" data-tl="set" title="닫기">✕</button><div class="tl-row"><span>날씨</span>${Object.entries(this.WX).map(([k,n])=>`<button class="btn${wx===k?' gold':''}" data-tl="wx" data-k="${k}">${n}</button>`).join('')}</div>
        <div class="tl-row"><span>여행 굴림</span><button class="btn${P.map.roller==='pl'?'':' gold'}" data-tl="roller" data-k="gm">GM이 굴리기</button><button class="btn${P.map.roller==='pl'?' gold':''}" data-tl="roller" data-k="pl">플레이어가 돌아가며</button></div>
        <div class="tl-row"><span>이 화면</span><button class="btn${this.cine()?' gold':''}" data-tl="cine">이동할 때 영화처럼 보기</button></div><div class="tl-row tl-man"><span>직접 조절</span></div>`;w.append(s);if(rb)s.querySelector('.tl-man').append(rb)}
    if(P.clocks.length){const c=document.createElement('div');c.className='tl-clocks';c.innerHTML=P.clocks.map(k=>`<div title="${esc(k.name)}"><i style="background:${clockBg(k)}"></i><span>${esc(k.name)}<em>${k.filled}/${k.size}</em></span></div>`).join('');w.append(c)}
    if(v?.stage==='go'&&v.ask&&!v.n&&mine){const a=document.createElement('div');a.className='tl-ask roll';a.innerHTML=`<small>TRAVEL ROLL</small><h3>${esc(CH[v.who]?.name||'')}의 차례</h3><p>${v.day}일째 밤이에요. d${v.die}${v.base!==v.die?` (풍부한 여행 경험: d${v.base}에서 한 단계↓)`:''}을 굴려 주세요.<br>6 이상이면 위험, ${v.find>1?v.find+' 이하':'1'}이면 발견이에요.</p><button class="btn gold big" data-tl="roll">여행 굴림</button>`;w.append(a)}
    if(GM&&v?.stage==='choose'){const D=v.kind==='danger',f=this.form,a=document.createElement('div');a.className='tl-ask '+v.kind;a.innerHTML=`<small>${D?'DANGER':'DISCOVERY'} · ${v.day}일째 · d${v.die} → ${v.n}</small><h3>${D?'어떤 위험인가요?':'무엇을 발견했나요?'}</h3>
        <div class="tl-opts">${(D?[['battle','전투 벌이기'],['clock','시계 만들기'],['text','묘사 띄우기']]:[['place','새 장소 남기기'],['text','묘사 띄우기']]).map(([k,n])=>`<button class="btn${f===k?' gold':''}" data-tl="pick" data-k="${k}">${n}</button>`).join('')}<button class="btn" data-tl="pick" data-k="skip">넘어가기</button></div>
        ${f==='clock'?`<div class="tl-form"><input class="in" id="tlx-name" placeholder="시계 이름 (예: 무너지는 다리)"><input class="in" id="tlx-size" type="number" min="2" max="12" value="6" aria-label="칸 수"><button class="btn gold" data-tl="pick" data-k="clock-ok">만들기</button></div>`:f==='text'?`<div class="tl-form"><textarea class="in" id="tlx-text" placeholder="모두의 화면에 띄울 묘사"></textarea><button class="btn gold" data-tl="pick" data-k="text-ok">띄우기</button></div>`:f==='place'?`<div class="tl-form"><input class="in" id="tlx-name" placeholder="장소 이름"><select class="sel" id="tlx-kind">${Object.entries(PINK).map(([k,[,n]])=>`<option value="${k}"${k==='land'?' selected':''}>${n}</option>`).join('')}</select><textarea class="in" id="tlx-desc" placeholder="설명 (없어도 돼요)"></textarea><button class="btn gold" data-tl="pick" data-k="place-ok">지도에 남기기</button></div>`:''}`;w.append(a)}},
  key(){const v=P.map.tv,r=this.route();return JSON.stringify([v?.id,v?.stage,v?.ask,!!v?.n,r?.id,r?.step,r?.days,r?.die,P.map.wx,P.map.roller,this.form,this.set,this.edit])},
  /* ---------- no map yet: three ready-made continents ---------- */
  // only continents with room to travel are offered: half to four fifths land
  good(k){for(let n=0;n<40;n++,k++){const c=BU.mapArt(48,30,{seed:k,data:1,peaks:.575,sea:.51});if(!c)return k;const d=c.getContext('2d').getImageData(0,0,48,30).data;let a=0;for(let i=0;i<d.length;i+=4)a+=d[i]>134;a/=d.length/4;if(a>.5&&a<.82)return k}return k},
  sd:1,start(w){if(!GM)return;const e=w.querySelector('.mapempty');if(!e||e.querySelector('.tl-maps'))return;e.classList.add('tl-empty');const p=e.querySelector('p');if(p)p.textContent='바로 쓸 수 있는 지도를 고르거나, 가지고 있는 지도 이미지를 올려 주세요.';
    const m=document.createElement('div');m.className='tl-maps';p.after(m);const b=e.querySelector('[data-act="mapimg"]');b?.classList.remove('gold');const more=document.createElement('button');more.className='btn';more.dataset.tl='maps';more.textContent='다른 지도 보기';b?.before(more);this.thumbs(m)},
  thumbs(m){m.innerHTML='';for(let i=0;i<3;i++){const b=document.createElement('button');b.className='tl-map';b.dataset.tl='usemap';b.setAttribute('aria-label',`기본 지도 ${i+1}`);m.append(b);setTimeout(()=>{try{const k=this.good(this.sd);this.sd=k+1;b.dataset.k=k;const c=BU.mapArt(560,350,{seed:k,frame:0,peaks:.575,sea:.51});c&&b.prepend(c)}catch(x){console.warn(x)}},30+i*60)}},
  async useMap(sd){if(!GM||this.busy)return;this.busy=1;toast('지도를 펼치는 중이에요');await new Promise(r=>setTimeout(r,60));
    try{const c=BU.mapArt(2560,1600,{seed:sd,frame:0,peaks:.575,sea:.51}),W=160,H=100,d=BU.mapArt(W,H,{seed:sd,data:1,peaks:.575,sea:.51});if(!c||!d)throw Error('no webgl');const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.88)),id=await IMG.put(blob);
      P.map.img=id;V.fit=false;V.w=0;const px=d.getContext('2d').getImageData(0,0,W,H).data;if(!(P.map.objs||[]).length)P.map.objs=this.land(px,W,H,sd);if(!P.map.paper)P.map.paper='high';
      if(!P.map.party){let b=null;for(let y=.25;y<.8;y+=.03)for(let x=.15;x<.86;x+=.03){const o=((y*H|0)*W+(x*W|0))*4;if(px[o]<150||px[o+2]>122)continue;const q=Math.min(.12,...P.map.objs.map(k=>Math.hypot(k.x-x,(k.y-y)*.62)))-Math.hypot(x-.45,y-.5)*.12;if(!b||q>b.q)b={x,y,q}}if(b)P.map.party={x:b.x,y:b.y}}
      saveP();renderMap()}catch(e){console.warn(e);toast('이 브라우저에서는 기본 지도를 그릴 수 없어요. 지도 이미지를 올려 주세요',true)}this.busy=0},
  // paper pieces where the drawn map has them: ranges on the ridges, woods on the woods, a ship or two at sea
  land(px,W,H,sd){let s=sd*9301+7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,at=(x,y)=>{const o=((y*H|0)*W+(x*W|0))*4;return[(px[o]/255-.5)/2,px[o+1]/255,px[o+2]/255-.5]},O=[],far=(x,y,g)=>O.every(o=>Math.hypot((o.x-x)*1.6,o.y-y)>g),add=(k,x,y,z)=>O.push({id:'o'+uid(),k,x:+x.toFixed(4),y:+y.toFixed(4),s:+z.toFixed(2)});
    const C=Array.from({length:2600},()=>{const x=.05+rnd()*.9,y=.09+rnd()*.85;return[x,y,...at(x,y)]});
    for(const[x,y,d,,m]of[...C].filter(c=>c[2]>.035&&c[4]>.03).sort((a,b)=>b[4]-a[4]))if(O.length<9&&far(x,y,.12))add(rnd()<.32?'snowpeak':rnd()<.85?'range':'cliff',x,y,.72+rnd()*.3);
    let n=O.length;for(const[x,y,d,g]of[...C].filter(c=>c[2]>.03&&c[3]>.55).sort((a,b)=>b[3]-a[3]))if(O.length<n+11&&far(x,y,.085))add(['forest','grove','oak','pine','grove','giant'][rnd()*6|0],x,y,.75+rnd()*.35);
    n=O.length;for(const[x,y,d]of C.filter(c=>c[2]>.04))if(O.length<n+7&&far(x,y,.1))add(['hill','rocks','bush','flowers','birch','log','mesa'][rnd()*7|0],x,y,.8+rnd()*.4);
    n=O.length;for(const[x,y]of C.filter(c=>c[2]<-.10))if(O.length<n+2&&far(x,y,.2)&&y>.15)add(O.length===n?'ship':'boat',x,y,.9);return O},
  async walkers(){if(!TP.ctl)return;const H=pcs().slice(0,8),L=[];for(const c of H){const id=c.sprite||c.full||c.portrait||'';let u='';try{u=id?(await IMG.url(id))||'':''}catch{}L.push({id:c.id,name:c.name||'?',url:u})}const k=JSON.stringify(L);if(k===this.wk)return;this.wk=k;TP.walk=L;if(TP.ctl._S.data)TP.ctl.setData({...TP.ctl._S.data,walk:L})},
};
FXP.tday=ev=>TL.playDay(ev);FXP.tres=ev=>TL.playRes(ev);FXP.ttext=ev=>TL.say(ev.text);
FXP.tfind=ev=>{SFX.play('crit');if(tab!=='map')return toast(`새로운 장소 「${ev.name}」`);TL.title(ev.name,'지도에 새로운 장소가 생겼어요','find');TL.ctl()?.lookAt(ev.x,ev.y,44,4.5)};
{const rl=renderLoc;renderLoc=function(){const r=rl.apply(this,arguments),b=byId('loc')?.querySelector('.body');if(GM&&b?.firstChild?.nodeType===3&&b.textContent.includes('오른쪽 도구'))if((P.map.routes||[]).length)b.style.setProperty('display','none','important');else b.textContent='장소 핀을 누르면 설명이 보여요. 핀과 길은 오른쪽 아래 「지도 편집」에서 만들어요.';return r}}
{const rm=renderMap;renderMap=function(){const run=TL.wrap()?.classList.contains('tl-run'),F=document.activeElement?.id,X=[...document.querySelectorAll('[id^="tlx-"]')].map(e=>[e.id,e.value]),r=rm.apply(this,arguments);if(run)TL.wrap()?.classList.add('tl-run');BU.paint(TL.wrap());TL.hud();for(const[i,v]of X){const e=byId(i);if(e)e.value=v}if(F?.startsWith('tlx-'))byId(F)?.focus();TL.walkers();return r};
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tl]');if(!b||b.tagName==='SELECT')return;const k=b.dataset.k;switch(b.dataset.tl){
   case'day':TL.day();break;case'skip':TL.skip();break;case'roll':TL.roll();break;case'pick':TL.pick(k);break;case'edit':TL.edit=!TL.edit;TL.hud();break;case'set':TL.set=!TL.set;if(TL.set&&TL.route())V.route=TL.route().id;renderMap();break;
   case'wx':P.map.wx=k;saveP();renderMap();break;case'roller':P.map.roller=k;saveP();TL.hud();if(TL.set)renderMap();break;case'cine':try{localStorage.setItem('fu.tl.cine',TL.cine()?'0':'1')}catch{}renderMap();break;
   case'draw':document.querySelector('.mtools [data-act="routenew"]')?.click();break;case'maps':TL.thumbs(document.querySelector('.tl-maps'));break;case'usemap':TL.useMap(+k);break}});
 document.addEventListener('change',e=>{if(e.target.dataset?.tl==='route'){V.route=e.target.value;renderMap()}});
 setInterval(()=>{TL.tick();if(tab==='map'&&TL.wrap()&&(TL.wrap().querySelector('.tl-bar')?.dataset.k!==TL.key()))TL.hud();if(tab!=='map'&&TL.snd)TL.sound(false);if(tab==='map'&&TP.ctl&&(TL.wt=(TL.wt||0)+1)%5===0)TL.walkers()},300);
 if(tab==='map')renderMap()}
/* ================= end journey */
