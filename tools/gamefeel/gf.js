/* ================= game feel: the player's window is the game screen (no web chrome) */
// players (and the GM's "플레이어 화면" window) see the scene full-screen; the old top bar, log drawer and character dock stay in the
// DOM (hidden) and are reached through a pause menu (Esc), so every existing handler keeps working. fu.gf=false brings the web layout back.
const GF={on:!GM&&localStorage.getItem('fu.gf')!=='0',dock:false,menu:null,seen:0,
  init(){if(!this.on)return;if(localStorage.getItem('fu.whl')===null)LS.set('fu.whl',true);// players' game screen starts in scroll mode (Metaphor command wheel); a choice already made is kept
    document.documentElement.classList.add('gf');showLog=false;renderDrawer();
    this.seen=this.lastChat()?.t||0;setInterval(()=>this.tick(),400);
    addEventListener('keydown',e=>this.key(e),true);
    document.addEventListener('click',e=>{const b=e.target.closest('[data-gf]');if(b){e.preventDefault();this.run(b.dataset.gf)}},true)},
  lastChat(){const c=LS.get('fu.chat',[]);return Array.isArray(c)?c[c.length-1]:null},
  busy(){return !!($('#modal')?.children.length||byId('pcpick')||byId('audpop')||$('.tut-box,.tut-menu'))},
  typing(e){const t=e.target;return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))},
  key(e){if(e.key==='Escape'&&showLog&&e.target?.id==='chatin'&&!byId('title')&&!byId('pcpick')){this.chatEsc(e);return}// Esc from the chat box works even mid-composition (Korean IME)
    if(e.isComposing||e.keyCode===229||byId('title')||byId('pcpick'))return;// title screen / hero select own the keyboard
    if(this.menu){e.preventDefault();e.stopImmediatePropagation();// the open menu owns every key: shortcuts must not open panels under it
      if(e.key==='Escape'){this.close();return}
      const L=[...this.menu.querySelectorAll('.cmd:not(:disabled)')],i=L.findIndex(x=>x.classList.contains('on'));
      if(e.key==='ArrowDown'||e.key==='ArrowUp')this.hl(L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length]);
      else if(e.key==='Enter'||e.key===' ')this.menu.querySelector('.cmd.on')?.click();
      return}
    if(e.key==='Escape'){
      if(showLog){this.chatEsc(e);return}// 잡담이 열려 있으면 Esc 한 번에 잡담을 접고 메뉴를 띄워요(쓰던 글은 다시 열 때 복원)
      if(this.dock){this.setDock(false);e.preventDefault();return}
      if(!this.busy()&&!this.typing(e)&&!byId('view')?.classList.contains('saying')){this.open();e.preventDefault()}return}
    if(this.typing(e))return;
    if(this.busy())return;
    if(e.key==='Tab'){e.preventDefault();this.setDock(!this.dock)}
    else if(e.key===' '&&this.actBtn()){e.preventDefault();this.actBtn().click()}
    else if(e.key==='Enter'&&tab!=='stage'){e.preventDefault();this.chat()}},
  actBtn(){const b=$('#dock [data-g="act"]');return b&&!b.disabled&&b.classList.contains('pulse')?b:null},
  setDock(v){this.dock=v;document.documentElement.classList.toggle('gf-dock',v)},
  chat(){showLog=true;dtab='chat';renderDrawer();setTimeout(()=>{const c=byId('chatin');if(!c)return;if(window.__chatDraft&&!c.value)c.value=window.__chatDraft;window.__chatDraft='';c.focus()},0)},
  // Esc with the chat open: keep the draft, fold the chat, and open the pause menu in the same press (the menu never sits over an open chat)
  chatEsc(e){e.preventDefault();e.stopImmediatePropagation();const c=byId('chatin');
    if(c){if(document.activeElement===c)c.blur();if(c.value)window.__chatDraft=c.value}// blur first: it commits a half-typed Hangul syllable into the draft
    showLog=false;LS.set('fu.play.log',false);renderDrawer();if(!this.busy())this.open()},
  click(sel){const b=$(sel);if(b)b.click();else toast('지금은 쓸 수 없어요',1)},
  items(){const pc=CH[myPcId()];return[
    ['resume','계속하기','RESUME'],
    this.actBtn()&&['act','행동','COMMAND'],
    ['dock',this.dock?'내 캐릭터 패널 닫기':'내 캐릭터 패널','PARTY'],
    ['chat','잡담 · 판정 기록','CHAT'],
    ['npc','인물사전','ARCHIVE'],
    ['pc',pc?`캐릭터 바꾸기 · ${pc.name}`:'캐릭터 선택','HERO'],
    ['audio','소리','SOUND'],['net','온라인','ONLINE'],['tut','사용법','HELP'],
    ['theme','테마 바꾸기','THEME'],['web','웹 화면으로 보기','CLASSIC'],['out','로그아웃','LOG OUT']].filter(Boolean)},
  open(){this.close();const m=document.createElement('div');m.className='gf-menu';
    // the hero's own art and money sit beside the list, as in the series' main menus (Metaphor: big figure on the right, money bottom right)
    const pc=CH[myPcId()],art=pc&&(pc.stand?.[0]?.img||pc.full||pc.portrait||'');
    m.innerHTML=`<div class="gf-dim" data-gf="resume"></div>${art?`<div class="gf-hero"><img data-img="${art}" alt=""></div>`:''}${pc?`<div class="gf-money"><small>ZENIT</small><b>${(+pc.zenit||0).toLocaleString()}</b></div>`:''}<div class="actx enter"><div class="act-box"><div class="ax-head"><div><small>MENU · 일시정지</small><b>PAUSE</b></div></div>
      <div class="act-main"><nav class="cmds">${this.items().map(([k,n,en],i)=>`<button class="cmd" data-gf="${k}" style="--i:${i}"><b>${esc(n)}</b><small>${en}</small></button>`).join('')}</nav></div>
      <div class="foot"><span class="gf-keys">Esc 닫기 · ↑↓ 선택 · Enter 결정 · Tab 내 캐릭터 · Space 행동</span></div></div></div>`;
    document.body.append(m);this.menu=m;SFX.play('rustle');if(art)hydrate(m);
    m.addEventListener('mouseover',e=>{const b=e.target.closest('.cmd');if(b)this.hl(b)});
    this.hl(m.querySelector('.cmd'))},
  hl(b){if(!b||!this.menu)return;if(!b.classList.contains('on')&&this.menu.querySelector('.cmd.on'))SFX.play('tick');this.menu.querySelectorAll('.cmd.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');b.focus({preventScroll:true})},
  close(){this.menu?.remove();this.menu=null},
  run(k){this.close();if(k!=='resume')SFX.play('tick');({
    resume(){},act:()=>this.actBtn()?.click(),dock:()=>this.setDock(!this.dock),chat:()=>this.chat(),
    npc:()=>this.click('#topr [data-act="npcclose"]'),pc:()=>this.click('#pcbtn'),audio:()=>{BGM.unlock();setTimeout(audioPop,0)},
    net:()=>this.click('#netbtn'),tut:()=>this.click('#tutbtn'),out:()=>this.click('#outbtn'),
    theme:()=>{const s=byId('themesel');if(!s)return;const o=[...s.options],i=o.findIndex(x=>x.value===s.value);s.value=o[(i+1)%o.length].value;s.dispatchEvent(new Event('change',{bubbles:true}));toast('테마 · '+s.selectedOptions[0].textContent)},
    web:()=>{localStorage.setItem('fu.gf','0');location.reload()}}[k]||(()=>{}))()},
  // new chat lines float over the scene for a few seconds while the log is folded
  // the GM moving everyone to another screen (combat / stage / map) cuts with a theme wipe instead of a page swap
  last:'',wipe(){if(VOL.fx===false)return;byId('gf-wipe')?.remove();const w=document.createElement('div');w.id='gf-wipe';w.innerHTML='<i></i>';document.body.append(w);SFX.play('scene');setTimeout(()=>w.remove(),1100)},
  viewed(){if(this.last&&tab!==this.last)this.wipe();this.last=tab},
  // the floating lines wear the chat log's own theme look: its #log.chat rules are copied once for #gf-feed (no art is duplicated)
  chatLook(){if(byId('gf-chat-clone'))return;const out=[];
    for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}
      for(const r of rs)if(r.selectorText&&r.selectorText.includes('#log.chat'))out.push(r.cssText.split('#log.chat').join('#gf-feed'))}
    const st=document.createElement('style');st.id='gf-chat-clone';st.textContent=out.join(' ');byId('gf-css')?.before(st)},
  // my turn: a command prompt on the scene (the real 행동 button lives in the hidden dock)
  prompt(){const want=tab==='combat'&&!this.menu&&!this.dock&&!this.busy()&&this.actBtn();let p=byId('gf-act');
    if(!want){p?.remove();return}
    if(!p){p=document.createElement('button');p.id='gf-act';p.dataset.gf='act';p.innerHTML=`<small>Space</small><b>COMMAND</b><i>${esc(CH[myPcId()]?.name||'')} · 행동</i>`;document.body.append(p)}},
  tick(){this.prompt();const m=this.lastChat();if(!m||(m.t||0)<=this.seen)return;
    const c=LS.get('fu.chat',[]),fresh=c.filter(x=>(x.t||0)>this.seen).slice(-4);this.seen=m.t;if(showLog)return;// every line since the last look, not only the newest
    let f=byId('gf-feed');if(!f){f=document.createElement('div');f.id='gf-feed';document.body.append(f);this.chatLook()}
    for(const x of fresh){const d=document.createElement('div');d.className='gf-line';d.innerHTML=chatHTML(x);f.append(d);setTimeout(()=>d.classList.add('out'),6500);setTimeout(()=>d.remove(),7300)}
    while(f.children.length>4)f.firstElementChild.remove()}};
// plain classic-mode switch back for anyone who chose the web layout: Esc menu isn't there, so a small button in the top bar
if(!GM&&!GF.on){const t=$('#topr');if(t)new MutationObserver(()=>{if(!byId('gfback')){const b=document.createElement('button');b.id='gfback';b.className='tbtn';b.textContent='게임 화면';b.onclick=()=>{localStorage.removeItem('fu.gf');location.reload()};t.append(b)}}).observe(t,{childList:true})}

// camera (everyone): while a command is being chosen the scene leans toward the actor; a hit punches in on the target.
// uses the `scale` property on #units / #bgl only — the hit shake owns `translate`, so the two never fight
const CAM={pin:0,cur:'',
  set(el,z,ms){const ar=byId('arena');if(!ar)return;
    for(const[id,k]of[['units',1],['bgl',.45]]){const n=byId(id);if(!n)continue;
      if(el){const a=ar.getBoundingClientRect(),b=el.getBoundingClientRect();n.style.transformOrigin=`${((b.left+b.width/2-a.left)/a.width*100).toFixed(1)}% ${((b.top+b.height*.6-a.top)/a.height*100).toFixed(1)}%`}
      n.style.transition=`scale ${ms}ms cubic-bezier(.2,.8,.2,1)`;n.style.scale=z===1?'':String(1+(z-1)*k)}},
  unit(k){return k&&byId('units')?.querySelector(`[data-k="${CSS.escape(k)}"]`)},
  tick(){if(Date.now()<this.pin)return;const k=AF.k&&$('#modal .actx')&&tab==='combat'?AF.k:'';if(k===this.cur)return;this.cur=k;
    const el=this.unit(k);this.set(el,el?1.07:1,el?700:600)},
  hit(el){if(!el||VOL.fx===false)return;this.pin=Date.now()+900;this.cur='#';this.set(el,1.13,120);
    setTimeout(()=>this.set(el,1.04,500),380);setTimeout(()=>{this.pin=0},900)}};
if(typeof HFX!=='undefined'){const h0=HFX.hit;HFX.hit=function(el){const r=h0.apply(this,arguments);if(r)CAM.hit(el);return r}}
setInterval(()=>CAM.tick(),250);
// action name plate (everyone): like FF / Octopath / Metaphor, the skill or weapon in use is named at the top of the battle screen.
// rides on the dice broadcast every window already receives, so all players see the same plate
function actName(ev){if(VOL.fx===false||tab!=='combat'||!ev?.label)return;const n=String(ev.label).split(' → ')[0].replace(/\s*·\s*DL.*$/,'').trim();if(!n)return;
  byId('gf-an')?.remove();const p=document.createElement('div');p.id='gf-an';p.className=ev.side==='npc'?'foe':'';p.innerHTML=`<b>${esc(n)}</b>`;const ar=byId('arena')?.getBoundingClientRect();if(ar){p.style.left=ar.left+ar.width/2+'px';p.style.top=ar.top+Math.max(70,ar.height*.1)+'px'}
  document.body.append(p);document.body.classList.add('gf-an-on');
  setTimeout(()=>p.classList.add('out'),1700);setTimeout(()=>{p.remove();if(!byId('gf-an'))document.body.classList.remove('gf-an-on')},2100)}
if(typeof FXP!=='undefined'){const d0=FXP.dice;FXP.dice=function(ev){actName(ev);return d0.apply(this,arguments)}}
GF.init();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing&&e.keyCode!==229&&e.target.closest?.('#modal')&&GF.typing(e)){e.preventDefault();e.stopImmediatePropagation();e.target.blur()}},true);
if(GF.on){const r0=render;render=function(){r0.apply(this,arguments);GF.viewed()}}
/* ================= end game feel */
