/* ================= mobile: landscape, one fixed scale, touch buttons for the keyboard-only game screen, chat above the soft keyboard */
// phones only (touch, no mouse). ?mob=1 / ?mob=0 or localStorage fu.mob='1'/'0' force it for tests. PC layout is untouched: every rule sits under html.mob
const MOB={H0:640,
  on:(()=>{const q=/[?&]mob=([01])/.exec(location.search),f=q?q[1]:localStorage.getItem('fu.mob');if(f)return f==='1';
    return matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches})(),
  ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
  init(){if(!this.on)return;const r=document.documentElement;r.classList.add('mob');
    this.vp();let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>this.vp(),150)});
    // first touch: full screen (Android; iPhone has none). Portrait keeps working as before: no rotate lock, device-width layout
    addEventListener('pointerdown',()=>this.full(),{capture:true,once:true});
    document.addEventListener('fullscreenchange',()=>{const m=document.querySelector('meta[name=viewport]');if(m)m.content='';setTimeout(()=>this.vp(),50)});// re-assert the scale after the switch
    const v=window.visualViewport;if(v){v.addEventListener('resize',()=>this.kb());v.addEventListener('scroll',()=>this.kb())}
    document.addEventListener('focusin',()=>{this.kb();setTimeout(()=>this.kb(),350)});document.addEventListener('focusout',()=>setTimeout(()=>this.kb(),60));
    if(typeof GF!=='undefined'&&GF.on)this.hud()},
  // the page is laid out H0 css px tall on every phone; the width follows the screen's shape (wider phones see more of the sides)
  vp(){const m=document.querySelector('meta[name=viewport]');if(!m)return;const land=innerWidth>=innerHeight;
    const c=land?`width=${Math.round(this.H0*innerWidth/innerHeight)},user-scalable=no,interactive-widget=overlays-content`:'width=device-width,initial-scale=1';// portrait: exactly the original page
    if(m.content!==c)m.content=c},
  full(){if(this.ios||localStorage.getItem('fu.mobfs')==='0'||document.fullscreenElement||!document.documentElement.requestFullscreen)return;
    document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})},
  typing(){const a=document.activeElement;return !!a&&(a.isContentEditable||/^(INPUT|TEXTAREA)$/.test(a.tagName))},
  // soft keyboard: it overlays the page (interactive-widget) and --kb is its height, so the input row can sit right on top of it
  kb(){const v=window.visualViewport;if(!v)return;const k=Math.max(0,Math.round(innerHeight-v.height-v.offsetTop)),r=document.documentElement,on=k>60&&this.typing();
    r.style.setProperty('--kb',k+'px');this.dlgFit(on);if(on===r.classList.contains('mob-kb'))return;r.classList.toggle('mob-kb',on);
    clearInterval(this.dt);if(on)this.dt=setInterval(()=>this.dlgFit(r.classList.contains('mob-kb')),300);// a new line redraws the box
    if(on){const lg=document.querySelector('#drawer #log');if(lg)lg.scrollTop=lg.scrollHeight;
      const a=document.activeElement,b=a.getBoundingClientRect();if(!a.closest('#drawer,#sctl')&&b.bottom>v.offsetTop+v.height)a.scrollIntoView({block:'center'})}},
  // stage line open + keyboard up: lift the current dialogue box to sit right on the line row (each theme positions it differently, so measure, then `translate`)
  dlgFit(on){const d=document.querySelector('#stagein .dlg');if(!d)return;const sy=document.querySelector('#sctl>.say');
    if(!on||!sy||!byId('view')?.classList.contains('saying')){if(d.style.translate)d.style.translate='';return}
    const cur=parseFloat((d.style.translate||'0 0').split(' ')[1])||0,b=d.getBoundingClientRect().bottom-cur,top=sy.getBoundingClientRect().top;
    const t=Math.round(top-4-b)+'px';if(d.style.translate!=='0px '+t)d.style.translate='0px '+t},
  // players' game screen: what Esc / Enter / Tab do on a PC, as buttons
  hud(){const h=document.createElement('div');h.id='mob-hud';
    h.innerHTML=`<button class="tbtn" data-mob="menu"><b>MENU</b><small>메뉴</small></button><button class="tbtn" data-mob="say"><b>TALK</b><small>대사</small></button><button class="tbtn" data-mob="chat"><b>CHAT</b><small>잡담</small></button><button class="tbtn" data-gf="dock"><b>PARTY</b><small>내 캐릭터</small></button>`;
    document.body.append(h);
    // the buttons never take focus (an open line keeps it) and their click stops here: the page's click → render() would fold the empty line row again
    h.addEventListener('mousedown',e=>e.preventDefault());
    h.addEventListener('click',e=>{const b=e.target.closest('[data-mob]');if(!b)return;e.preventDefault();e.stopPropagation();SFX.play('tick');({
      menu:()=>GF.menu?GF.close():GF.open(),
      say:()=>byId('view')?.classList.contains('saying')?stinClose():stinOpen(),
      chat:()=>{if(showLog){showLog=false;renderDrawer()}else GF.chat()}}[b.dataset.mob])()});
    setInterval(()=>{h.dataset.tab=tab;document.documentElement.classList.toggle('mob-log',!!showLog);h.classList.toggle('off',!!(byId('title')||byId('pcpick')))},300);
    // quick chat: one tap sends a saved line, so the keyboard stays shut for the usual short replies
    const rd=renderDrawer;renderDrawer=function(){const r=rd.apply(this,arguments);try{MOB.qc()}catch(e){}return r}},
  QC:['넵!','잠깐만요','ㅋㅋㅋ','좋아요','제 차례인가요?','다음으로!'],
  qcList(){const a=LS.get('fu.qc',null);return Array.isArray(a)?a:this.QC.slice()},
  qc(){const q=document.querySelector('#drawer .qroll');if(!q)return;let w=q.querySelector('.mob-qc');if(!w){w=document.createElement('div');w.className='mob-qc';q.prepend(w);
      w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();const ci=byId('chatin');if(!ci)return;
        if(b.dataset.add!=null){const t=ci.value.trim();if(!t)return toast('입력칸에 쓴 말을 빠른 채팅에 저장해요');const L=this.qcList();if(!L.includes(t)){L.push(t);LS.set('fu.qc',L.slice(-12))}ci.value='';this.qcDraw(w);toast('빠른 채팅에 저장했어요');return}
        const k=ci.value;ci.value=b.dataset.t;chatSend();const c2=byId('chatin');if(c2){c2.value=k;c2.blur()}});
      // long press removes a saved line
      w.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-t]');if(!b)return;e.preventDefault();if(!confirm(`「${b.dataset.t}」 빠른 채팅에서 지울까요?`))return;LS.set('fu.qc',this.qcList().filter(x=>x!==b.dataset.t));this.qcDraw(w)})}
    if(!w.childElementCount)this.qcDraw(w)},
  qcDraw(w){w.innerHTML=this.qcList().map(t=>`<button type="button" data-t="${esc(t)}">${esc(t)}</button>`).join('')+'<button type="button" class="add" data-add>저장</button>'}};
MOB.init();
