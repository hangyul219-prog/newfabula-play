/* ================= victory screen: the GM ends a battle, every window sees the result ================= */
// numbers are the ones the battle really recorded. experience, zenit and items appear only when the GM typed them:
// the rulebook gives experience at the end of a session, not per fight, so nothing is granted by itself.
const VR={el:null,done:false,skip:false,
  // ---- records: the plain damage log plus best single hit, finishing blows, criticals
  st(k){const s=P.combat.stats=P.combat.stats||{};return s[k]=s[k]||{d:0,t:0,down:0}},
  // ---- GM: end-of-battle dialog
  ask(){const F=P.combat.enemies||[],alive=F.filter(e=>e.hp>0).length;
    $('#modal').innerHTML=`<div class="modal" data-act="mclose"><div class="mbox vr-ask"><h3>전투 종료</h3>
      <p class="au-body">승리 화면을 모두에게 띄우고 전투를 정리해요. 보상 칸은 비워 두면 화면에 나오지 않아요.</p>${alive?`<p class="au-body vr-warn">아직 HP가 남은 적이 ${alive}명 있어요. 쓰러뜨린 적 명단에는 HP가 0인 적만 올라가요.</p>`:''}
      <div class="vr-form"><label>경험치 (한 사람당)<input class="in" id="vrXp" type="number" min="0" max="99999" step="1" placeholder="0"></label><label>제니트 (한 사람당)<input class="in" id="vrZe" type="number" min="0" max="9999999" step="1" placeholder="0"></label>
      <label class="w">획득한 물건 · 한 줄에 하나씩<textarea class="in" id="vrIt" rows="3" maxlength="600"></textarea></label></div>
      <p class="au-body muted">룰북에서 경험치는 세션이 끝날 때 지급해요. 물건은 화면과 기록에만 남으니 시트에는 직접 넣어 주세요.</p>
      <label class="au-body au-clr"><input type="checkbox" id="au-clr" checked> 상태이상·테리오폼·춤·비행까지 모든 효과 지우기</label>
      <div class="foot"><button class="btn" data-act="mclose">취소</button><button class="btn" data-act="resetgo">전적만 남기고 종료</button><button class="btn gold" data-vr="go">승리 화면 띄우기</button></div></div></div>`},
  num(id,max){const v=byId(id)?.value.trim();if(!v)return 0;const n=+v;return Number.isSafeInteger(n)&&n>=0&&n<=max?n:null},
  go(){const xp=this.num('vrXp',99999),ze=this.num('vrZe',9999999);if(xp==null||ze==null){toast('경험치와 제니트는 0 이상의 정수로 적어 주세요',1);return}
    const items=byId('vrIt').value.split('\n').map(x=>x.trim().slice(0,60)).filter(Boolean).slice(0,8),S=P.combat.stats||{};
    const rows=pcs().map(c=>{const r=S['c:'+c.id]||{},d=derive(c),x0=+c.exp||0;c.exp=x0+xp;c.zenit=(+c.zenit||0)+ze;return{id:c.id,n:c.name,lv:c.level,d:r.d||0,t:r.t||0,down:r.down||0,big:r.big||0,ko:(r.ko||[]).length,cr:r.cr||0,hp:+c.hp||0,max:d.maxHp,x0}});
    const foes=(P.combat.enemies||[]).filter(e=>e.hp<=0).slice(0,14).map(e=>({n:e.name,lv:e.lv,rank:RANK[e.rank]||'',v:vTier(e)?1:0,img:e.img||''}));
    saveC();const gain=[xp&&`경험치 +${xp}`,ze&&`제니트 +${ze.toLocaleString()}`,...items].filter(Boolean);if(gain.length)logText('GM',`전투 보상 (한 사람당) — ${gain.join(', ')}`);
    FXB.emit({type:'victory',round:+P.combat.round||0,rows,foes,xp,ze,items});
    const b=$('#modal [data-act="resetgo"]');this.skip=true;try{b.click()}finally{this.skip=false}},
  // ---- the screen
  theme(){return PM.theme()},
  art(c){return c&&(c.stand?.[0]?.img||c.full||c.portrait||'')},face(c){return c&&(c.portrait||c.full||c.stand?.[0]?.img||'')},
  show(ev){this.close();if(typeof GF!=='undefined'&&GF.menu)GF.close();const t=this.theme(),R=(ev.rows||[]).slice(0,6),top=(f)=>{const m=Math.max(0,...R.map(r=>+r[f]||0));return m>0?R.filter(r=>+r[f]===m).map(r=>r.id):[]};
    const T={d:top('d'),big:top('big'),t:top('t'),ko:top('ko')};if(T.ko.length>1)T.ko=[];const mvp=R.find(r=>r.id===T.d[0])||R[0],mc=mvp&&CH[mvp.id],art=this.art(mc),num=(v,c)=>`<b class="vr-c" data-v="${+v||0}">${0}</b>`;
    const badge=r=>[T.d.includes(r.id)&&'최다 피해',T.big.includes(r.id)&&'최고의 한 방',T.ko.includes(r.id)&&'최다 처치',T.t.includes(r.id)&&'가장 많이 버팀',+r.cr>0&&`대성공 ${+r.cr}회`].filter(Boolean).slice(0,3);
    const m=document.createElement('div');m.id='vr';m.className=`pm vr vr-${t}${art?' has-art':''} n${R.length}`;
    m.innerHTML=`<canvas class="pm-gl" aria-hidden="true"></canvas><div class="pm-stage" role="dialog" aria-label="승리">
      ${mvp?`<div class="vr-hero">${art?`<img data-img="${esc(art)}" alt="">`:`<span>${esc(String(mvp.n||'?')[0])}</span>`}</div>`:''}
      <div class="vr-title" aria-hidden="true">${[...'VICTORY'].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('')}</div>
      ${mvp?`<div class="vr-mvp"><small>${T.d.length?'이번 전투의 주역':'함께 싸운 영웅'}</small><b>${esc(mvp.n)}</b>${+mvp.d?`<p>준 피해 ${num(mvp.d)}</p>`:''}</div>`:''}
      <div class="vr-round"><small>ROUND</small><b>${+ev.round||1}</b></div>
      <div class="vr-board"><div class="vr-cols"><span></span><span>준 피해</span><span>최고 한 방</span><span>처치</span><span>받은 피해</span></div>${R.map((r,i)=>{const f=this.face(CH[r.id]),x1=(+r.x0||0)+(+ev.xp||0);return`<div class="vr-u${mvp&&r.id===mvp.id?' ace':''}${r.hp<=0?' down':''}" style="--i:${i}"><div class="pm-f"${f?` data-img="${esc(f)}"`:''}>${f?'':esc(String(r.n||'?')[0])}</div>
        <div class="vr-n"><b>${esc(r.n)}</b><small>Lv ${+r.lv||0}</small></div><div class="vr-bd">${badge(r).map(x=>`<em>${x}</em>`).join('')}</div>
        <div class="vr-s"><span>${num(r.d)}</span><span>${num(r.big)}</span><span>${num(r.ko)}</span><span>${num(r.t)}</span></div>
        ${ev.xp?`<div class="vr-x${x1>=10?' up':''}" style="--a:${Math.min(100,(+r.x0||0)*10)}%;--b:${Math.min(100,x1*10)}%"><small>EXP</small><i><s></s></i><b>${x1}<em>/10</em></b><strong>LEVEL UP</strong></div>`:''}</div>`}).join('')}</div>
      <div class="vr-foot">${ev.xp||ev.ze||ev.items?.length?`<div class="vr-loot"><h4>획득</h4>${ev.xp?`<p class="big"><small>경험치</small>+${num(ev.xp)}</p>`:''}${ev.ze?`<p class="big"><small>제니트</small>+${num(ev.ze)}</p>`:''}${ev.items?.length?`<ul>${ev.items.map((x,i)=>`<li style="--i:${i}">${esc(x)}</li>`).join('')}</ul>`:''}</div>`:''}
      ${ev.foes?.length?`<div class="vr-foes"><h4>쓰러뜨린 적</h4><p>${ev.foes.map((f,i)=>`<span class="${f.v?'vil':''}" style="--i:${i}">${esc(f.n)}<small>Lv ${+f.lv||0}${f.rank&&f.rank!=='병사'?' · '+esc(f.rank):''}${f.v?' · 빌런':''}</small></span>`).join('')}</p></div>`:''}</div>
      <button type="button" class="vr-next"><kbd>Enter</kbd><span>건너뛰기</span></button></div>`;
    m.style.setProperty('--pm-page',`url('${window.FU_CS_ART?.octo?.panel||''}')`);if(t==='metaphor')PM.paint(m,1);
    document.body.append(m);this.el=m;this.done=false;hydrate(m);this.fit();if(!PMGL.start(m.querySelector('.pm-gl'),'v-'+t))m.classList.add('no-gl');this.fanfare();
    m.addEventListener('click',()=>this.next());const N=this.tm=[];if(DRreduced()){this.finish();return}
    N.push(setTimeout(()=>this.count(1100),1900),setTimeout(()=>{m.classList.add('xp');if(ev.xp)SFX.play('chime')},3300),setTimeout(()=>{if(R.some(r=>(+r.x0||0)+(+ev.xp||0)>=10)&&ev.xp){PMGL.kick(1);SFX.play('fp')}},4500),setTimeout(()=>this.finish(),4900))},
  count(ms){const m=this.el;if(!m)return;const L=[...m.querySelectorAll('.vr-c')],t0=performance.now();PMGL.kick(1);const f=t=>{if(this.el!==m||this.done)return;const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);for(const b of L)b.textContent=Math.round(+b.dataset.v*e).toLocaleString();if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)},
  finish(){const m=this.el;if(!m||this.done)return;this.done=true;this.tm?.forEach(clearTimeout);for(const b of m.querySelectorAll('.vr-c'))b.textContent=(+b.dataset.v).toLocaleString();m.classList.add('xp','end');m.querySelector('.vr-next span').textContent='계속하기'},
  next(){if(!this.el)return;if(!this.done){this.finish();return}SFX.play('tick');this.close()},
  close(){if(!this.el)return;this.tm?.forEach(clearTimeout);this.el.remove();this.el=null;PMGL.stop()},
  fit(){this.el?.querySelector('.pm-stage').style.setProperty('--s',innerWidth<innerHeight?innerWidth/860:Math.min(innerWidth/1600,innerHeight/900));this.el?.classList.toggle('tall',innerWidth<innerHeight)},
  key(e){if(e.key==='Enter'||e.key===' '||e.key==='Escape'){if(!e.repeat)this.next()}else if(e.key.length>1&&/^F\d/.test(e.key))return;e.preventDefault();e.stopImmediatePropagation()},
  // an original short brass figure: pickup, rise, held chord. a registered 'victory' sound replaces it
  fanfare(){SFX.play('victory')}};
{const s0=SFX.synth;SFX.synth=function(k){if(k!=='victory')return s0.apply(this,arguments);const ac=this.ac();if(!ac)return;const t=ac.currentTime+.05,g=ac.createGain(),lp=ac.createBiquadFilter();g.gain.value=+VOL.sfx*.26;lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.linearRampToValueAtTime(4200,t+1.1);lp.connect(g);g.connect(ac.destination);
    const n=(f,st,d,v)=>{for(const[dt,ty,vv]of[[0,'sawtooth',.5],[5,'sawtooth',.35],[-1200,'triangle',.5]]){const o=ac.createOscillator(),e=ac.createGain();o.type=ty;o.frequency.value=f;o.detune.value=dt;e.gain.setValueAtTime(0,t+st);e.gain.linearRampToValueAtTime(v*vv,t+st+.018);e.gain.setValueAtTime(v*vv*.8,t+st+d*.55);e.gain.exponentialRampToValueAtTime(.001,t+st+d);o.connect(e);e.connect(lp);o.start(t+st);o.stop(t+st+d+.05)}};
    [[349.2,0,.16],[440,.17,.16],[523.3,.34,.30],[466.2,.66,.16],[587.3,.83,.34]].forEach(([f,a,d])=>n(f,a,d,.55));[261.6,329.6,392,523.3,659.3].forEach((f,i)=>n(f,1.22+i*.012,2.4,.34))}
 const e0=FXB.emit;FXB.emit=function(ev){if(VR.skip&&(ev.type==='record'||(ev.type==='banner'&&ev.ev==='battle-end')))return;
    if(ev.type==='dice'&&ev.crit&&typeof AF!=='undefined'&&AF.k&&String(AF.k).startsWith('c:')){const r=VR.st(AF.k);r.cr=(r.cr||0)+1}return e0.apply(this,arguments)}}
FXP.victory=ev=>VR.show(ev);
{const a0=auRec;auRec=function(k,f,n){a0(k,f,n);if(f==='d'){const r=VR.st(k);r.big=Math.max(+r.big||0,+n||0)}};
 const h0=autoHurt;autoHurt=function(t){const r=h0.apply(this,arguments);if(t&&!t.pc&&!t.ally&&t.o?.hp<=0&&AF.k&&AF.k!==t.k){const s=VR.st(AF.k);s.ko=s.ko||[];if(!s.ko.includes(t.k))s.ko.push(t.k)}return r}}
document.addEventListener('click',e=>{const g=e.target.closest?.('[data-vr="go"]');if(g){e.preventDefault();e.stopImmediatePropagation();VR.go();return}
  if(GM&&e.target.closest?.('[data-act="resetc"]')){e.preventDefault();e.stopImmediatePropagation();VR.ask()}},true);
addEventListener('keydown',e=>{if(VR.el&&!e.isComposing)VR.key(e)},true);if(typeof GF!=='undefined'){const k0=GF.key;GF.key=function(e){if(VR.el){VR.key(e);return}return k0.apply(this,arguments)}}
addEventListener('resize',()=>VR.fit());
/* ================= end victory screen */
