/* ================= game HUD: turn order, target marker + foe card, skill call banner, boss bar, victory screen */
// the art is FXDATA['<theme>/hud/*'] (drawn by Gemini, keyed by tools/hud/hud_art.py); this code only places and animates it.
// Every window builds it from the same synced state; the skill banner travels on the FX bus like the other live effects.
const HUD={last:{},
  art:n=>fxSrc('hud/'+n),
  box:n=>(typeof HUD_BOX!=='undefined'&&HUD_BOX[(document.documentElement.dataset.theme||'metaphor')+'/'+n])||{l:12,t:12,r:12,b:12},
  hole(el,n){const b=this.box(n);for(const k of'ltrb')el.style.setProperty('--h'+k,b[k]+'%')},// where the art's empty slot is (measured from the art)
  fx(){return VOL.fx!==false},
  sync(){const ar=byId('arena');if(!ar)return;const{H,F}=roster();this.order(ar,H,F);this.target(ar,F);this.boss(ar,F)},
  // 1. turn order: chips for everyone still in the fight; the side to act glows, spent chips flash and sink to the end (FLIP slide)
  order(ar,H,F){let row=byId('hud-order');if(!row){row=document.createElement('div');row.id='hud-order';ar.append(row)}
    const ac=P.combat.acted,nt=nextTurn(),live=u=>u.hp>0,side=u=>u.pc||u.ally?'pc':'npc';
    const L=[...H.filter(live),...F.filter(live)].sort((a,b)=>(!!ac[a.k]-!!ac[b.k])||((side(a)===nt?0:1)-(side(b)===nt?0:1)));
    const before=new Map([...row.children].map(c=>[c.dataset.k,c.getBoundingClientRect().left]));
    for(const c of[...row.children])if(!L.some(u=>u.k===c.dataset.k)){c.classList.add('gone');setTimeout(()=>c.remove(),350)}
    L.forEach((u,i)=>{let c=row.querySelector(`[data-k="${CSS.escape(u.k)}"]`);
      if(!c){c=document.createElement('i');c.className='ho-chip in';c.dataset.k=u.k;c.style.setProperty('--d',i*45+'ms');
        c.innerHTML=`<span class="ho-face">${u.face||u.img?`<img data-img="${esc(u.face||u.img)}" alt="">`:`<b>${esc(String(u.name||'?')[0])}</b>`}</span><img class="ho-fr" src="${this.art('chip')}" alt="">`;this.hole(c,'chip');hydrate(c)}
      const spent=!!ac[u.k],was=c.classList.contains('acted');
      c.classList.toggle('foe',side(u)==='npc');c.classList.toggle('acted',spent);c.classList.toggle('turn',!spent&&side(u)===nt);c.classList.toggle('me',SEL===u.k);
      if(spent&&!was&&!c.classList.contains('in')&&this.fx()){c.classList.remove('spend');void c.offsetWidth;c.classList.add('spend')}
      c.title=u.name;row.append(c)});// append in order = reorder
    setTimeout(()=>row.querySelectorAll('.in').forEach(c=>c.classList.remove('in')),900);// also with effects off: a chip still marked new never flashes once they are back on
    if(!this.fx())return;
    for(const c of row.children){const x=before.get(c.dataset.k);if(x==null)continue;const dx=x-c.getBoundingClientRect().left;if(Math.abs(dx)<1)continue;
      c.animate([{translate:`${dx}px 0`},{translate:'0 0'}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1.15)'})}},
  // 2. target: a marker on the selected foe and a card with its name, HP and affinities (hidden until studied, as in the sheet)
  target(ar,F){const u=F.find(x=>x.k===SEL);for(const m of $$('#units .hud-ret'))if(m.closest('.spr')?.dataset.k!==SEL)m.remove();
    let card=byId('hud-foe');if(!u){card?.classList.add('out');return}
    const sp=$(`#units .spr[data-k="${CSS.escape(u.k)}"]`);if(sp&&!sp.querySelector('.hud-ret')){const m=document.createElement('div');m.className='hud-ret';m.innerHTML=`<img src="${this.art('reticle')}" alt="">`;m.style.setProperty('--ret',`url(${this.art('reticle')})`);(sp.querySelector('.bob')||sp).append(m)}// inside .bob: its box is the trimmed figure, so the marker fits the sprite and bobs with it
    if(!card){card=document.createElement('div');card.id='hud-foe';ar.append(card)}
    const show=seen(u),o=u.o,pct=u.max?Math.max(0,Math.min(100,u.hp/u.max*100)):0;
    const aff=show?Object.entries(o.aff||{}).filter(([,v])=>['vu','rs','im','ab'].includes(v)):[];
    const html=`<div class="hf-nm"><small>${o.villain?'VILLAIN':esc(RANK[o.rank]||'')}</small><b>${esc(u.name)}</b><i>LV ${u.lv}</i></div>
      <div class="hf-hp"><span style="width:${show?pct:100}%"></span><em>${show?`${u.hp} / ${u.max}`:'? ? ?'}</em></div>
      <div class="hf-aff">${show?aff.map(([t,v],i)=>`<span style="--i:${i}"><img src="${this.art('aff-'+v)}" alt="">${gi(t)}<small>${esc(t)}</small></span>`).join('')||'<small class="muted">상성 없음</small>':'<small>상성 미확인 · 조사로 알아낼 수 있어요</small>'}</div>`;
    const fresh=card.dataset.k!==u.k||card.classList.contains('out');card.dataset.k=u.k;if(card.dataset.h!==html){card.innerHTML=html;card.dataset.h=html}
    card.classList.remove('out');if(fresh&&this.fx()){card.classList.remove('enter');void card.offsetWidth;card.classList.add('enter')}},
  // 5. boss bar: the strongest living villain/champion gets a long named bar at the top; the lost chunk lingers, then drains
  boss(ar,F){const rankOf=u=>(u.o.villain?100+vTier(u.o):0)+(+u.o.rank||0),b=F.filter(u=>u.hp>0&&rankOf(u)>=2).sort((x,y)=>rankOf(y)-rankOf(x))[0];
    let el=byId('hud-boss');if(!b){if(el){el.classList.add('out');setTimeout(()=>el?.remove(),400)}return}
    const show=seen(b),pct=show&&b.max?Math.max(0,Math.min(100,b.hp/b.max*100)):100;
    if(!el||el.dataset.k!==b.k||el.classList.contains('out')){el?.remove();el=document.createElement('div');el.id='hud-boss';el.dataset.k=b.k;el.className='enter';
      el.innerHTML=`<div class="hb-nm"><small>${b.o.villain?'VILLAIN':'CHAMPION'}</small><b>${esc(b.name)}</b></div><div class="hb-bar"><div class="hb-slot"><span class="hb-lag"></span><span class="hb-fill"></span></div><img src="${this.art('boss')}" alt=""></div><em class="hb-num"></em>`;
      this.hole(el.querySelector('.hb-bar'),'boss');ar.append(el);this.last[b.k]=pct}
    el.querySelector('.hb-fill').style.width=pct+'%';el.querySelector('.hb-num').textContent=show?`${b.hp} / ${b.max}`:'';
    const lag=el.querySelector('.hb-lag'),prev=this.last[b.k]??pct;this.last[b.k]=pct;el.classList.toggle('low',show&&pct<=25);
    if(pct<prev&&this.fx()){el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');setTimeout(()=>{lag.style.width=pct+'%'},450)}else lag.style.width=pct+'%'},
  // 3. skill call: the action's name sweeps across the top in every window
  call(ev){if(!this.fx()||!ev.name)return;const ar=byId('arena');if(!ar)return;ar.querySelector('.hud-call')?.remove();
    const c=document.createElement('div');c.className='hud-call '+(ev.side==='foe'?'foe':'ally');
    c.innerHTML=`<img src="${this.art('banner')}" alt=""><div class="hc-t"><small>${esc(ev.en||'')}</small><b>${esc(ev.name)}</b><i>${esc(ev.who||'')}</i></div>`;
    ar.append(c);SFX.play('cutin');setTimeout(()=>{c.classList.add('out');setTimeout(()=>c.remove(),400)},1500)},
  // 4. victory: the record becomes a results screen (title slam, cards slide in, numbers count up); clicking anywhere closes it
  result(ev){const rows=ev.rows||[],mvp=rows.reduce((m,r)=>(+r.d||0)>(+m?.d||0)?r:m,null),win=ev.win!==false;
    const title=win?this.art('victory'):fxSrc('events/battle-end');
    $('#modal').innerHTML=`<div class="modal hud-vic${this.fx()?'':' still'}" data-act="mclose"><div class="hv-title">${title?`<img src="${title}" alt="${win?'VICTORY':'BATTLE END'}">`:`<b>${win?'VICTORY':'BATTLE END'}</b>`}</div>
      ${+ev.round?`<p class="hv-round">${+ev.round} ROUNDS</p>`:''}<div class="hv-rows">${rows.map((r,i)=>{const c=CH[r.id],f=c&&(c.portrait||c.full||c.stand?.[0]?.img);
        return`<div class="hv-row${r===mvp&&+r.d>0?' mvp':''}" style="--i:${i}"><span class="hv-face">${f?`<img data-img="${esc(f)}" alt="">`:esc(String(r.n||'?')[0])}</span><b>${esc(r.n)}</b>
        <span><small>준 피해</small><em data-n="${+r.d||0}">0</em></span><span><small>받은 피해</small><em data-n="${+r.t||0}">0</em></span><span><small>쓰러짐</small><em data-n="${+r.down||0}">0</em></span></div>`}).join('')}</div>
      <p class="hv-foot">아무 곳이나 눌러 닫기</p></div>`;
    hydrate($('#modal'));SFX.play('cutin');
    const m=$('#modal .hud-vic'),close=()=>{removeEventListener('keydown',key,true);if(m.isConnected)$('#modal').innerHTML=''},key=e=>{if(!m.isConnected)return removeEventListener('keydown',key,true);if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();close()}};// replaced by another window: let go without eating its key
    m.addEventListener('click',close);addEventListener('keydown',key,true);
    const t0=performance.now()+700+rows.length*90,ems=$$('#modal .hv-row em');
    const step=t=>{const k=this.fx()?Math.max(0,Math.min(1,(t-t0)/800)):1,e=1-(1-k)**3;for(const m of ems)m.textContent=Math.round(+m.dataset.n*e);if(k<1&&ems[0]?.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}};
// hooks: re-sync after every arena render; the banner rides the FX bus; the record carries win/lose and opens the results screen
{const rc=renderCombat;renderCombat=function(){const r=rc.apply(this,arguments);try{HUD.sync()}catch(e){console.warn(e)}return r}}
{const ar=actRoll;actRoll=function(){const had=!!AF.res,u=unitOf(AF.k);const r=ar.apply(this,arguments);
  try{if(!had&&AF.res&&u){const opts=actOptions(u,AF.act),o=opts[AF.opt]||opts[0],a=(ACTS[u.pc?'pc':u.ally?'ally':'foe']||[]).find(x=>x[0]===AF.act);
    FXB.emit({type:'hudcall',side:u.pc||u.ally?'ally':'foe',who:u.name,name:AF.x?.n||o?.n||a?.[1]||'',en:a?.[2]||''})}}catch(e){console.warn(e)}return r}}
FXP.hudcall=ev=>HUD.call(ev);
autoRecord=function(){const s=P.combat.stats||{},E=P.combat.enemies||[];FXB.emit({type:'record',round:+P.combat.round||0,win:E.length>0&&E.every(e=>e.hp<=0),
  rows:pcs().map(c=>{const r=s['c:'+c.id]||{};return{id:c.id,n:c.name,d:r.d||0,t:r.t||0,down:r.down||0}})})};
FXP.record=ev=>setTimeout(()=>{if(!$('#modal').children.length)HUD.result(ev)},3200);// a window already open (a half-written NPC, an edit form) keeps its work: the results are skipped there// after the battle-end banner (held 2.6s)
if(byId('arena'))HUD.sync();
