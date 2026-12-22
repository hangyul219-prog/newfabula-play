/* ================= pause menu (Esc): one full-screen poster per theme, drawn with art the tool already carries */
// sits on top of the game-feel layer: GF.items() / GF.run() stay the source of what the menu does, only the drawing and the keys are new.
// portrait phones keep the plain list (GF's own open). Seven main entries; the rarely used ones are folded into 설정.
const PM={sub:false,list:[],
  desc:{resume:'이야기로 돌아갑니다.',act:'내 차례예요. 할 행동을 고릅니다.',dock:'내 캐릭터의 상태와 자원을 봅니다.',chat:'잡담을 나누고 지난 판정을 다시 봅니다.',npc:'지금까지 만난 사람들을 살펴봅니다.',
    pc:'플레이할 캐릭터를 고릅니다.',audio:'배경음악과 효과음의 크기를 바꿉니다.',set:'온라인, 테마, 사용법을 엽니다.',breath:'가만히 있을 때의 숨쉬기 움직임을 켜고 끕니다.',net:'방 연결 상태를 확인합니다.',
    tut:'플레이툴 사용법을 봅니다.',theme:'다음 테마로 바꿉니다.',web:'메뉴 막대가 있는 웹 화면으로 바꿉니다.',out:'로그아웃하고 방에서 나갑니다.',back:'앞 메뉴로 돌아갑니다.'},
  short:{dock:'내 캐릭터',chat:'잡담 · 기록',pc:'캐릭터 변경',breath:'숨쉬기',web:'웹 화면',theme:'테마 변경'},
  folded:['breath','net','tut','theme','web','out'],
  rows(){const a=GF.items().map(x=>[x[0],this.short[x[0]]||x[1],x[2]]),f=x=>this.folded.includes(x[0]);
    return this.sub?[...a.filter(f),['back','뒤로','BACK']]:[...a.filter(x=>!f(x)),['set','설정','SYSTEM']]},
  theme(){const t=document.documentElement.dataset.theme;return['ff','octo'].includes(t)?t:'metaphor'},
  party(){let H=[];try{H=roster().H.filter(u=>u.pc).slice(0,5)}catch(e){}const me='c:'+myPcId(),p=(a,b)=>b?Math.max(0,Math.min(100,a/b*100)):0;
    return H.map((u,i)=>`<div class="pm-u${u.k===me?' me':''}${u.hp<=0?' down':u.hp<=u.cr?' cr':''}" style="--i:${i}"><div class="pm-f"${u.face?` data-img="${esc(u.face)}"`:''}>${u.face?'':esc((u.name||'?')[0])}</div>
      <div class="pm-n"><b>${esc(u.name)}</b><small>Lv ${+u.lv||0}</small></div>
      <div class="pm-b hp"><small>HP</small><i><s style="width:${p(u.hp,u.max)}%"></s></i><b>${+u.hp||0}<em>/${+u.max||0}</em></b></div>
      <div class="pm-b mp"><small>MP</small><i><s style="width:${p(u.mp,u.maxMp)}%"></s></i><b>${+u.mp||0}<em>/${+u.maxMp||0}</em></b></div></div>`).join('')},
  // brush-stroke masks for the painted cards: bristles run along x, the tip dries out. drawn once, kept
  _ink:{},_inkc:{},ink(w,h,sd,dry){const k=[w,h,sd,dry].join();if(this._ink[k])return this._ink[k];const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h),
      // lattice values are looked up, and what depends on the row or the column alone is worked out once per row / column
      M=new Map(),h2=(x,y)=>{const q=x*4096+y;let v=M.get(q);if(v===undefined){v=Math.sin(x*127.1+y*311.7+sd*74.7)*43758.5453;v-=Math.floor(v);M.set(q,v)}return v},ss=a=>a*a*(3-2*a),
      n=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ss(x-i),b=ss(y-j);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b},st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},
      row=(f,y)=>{const o=new Float32Array(w),j=Math.floor(y),b=ss(y-j);let pi=NaN,A=0,B=0;for(let x=0;x<w;x++){const q=f(x/w),i=Math.floor(q);if(i!==pi){pi=i;A=h2(i,j)*(1-b)+h2(i,j+1)*b;B=h2(i+1,j)*(1-b)+h2(i+1,j+1)*b}const a=ss(q-i);o[x]=A*(1-a)+B*a}return o},
      up=new Float32Array(w),dn=new Float32Array(w),E=new Float32Array(w);
    for(let x=0;x<w;x++){const u=x/w;up[x]=(n(u*5,3)-.5)*.16+(n(u*22,13)-.5)*.05;dn[x]=(n(u*5,7)-.5)*.16+(n(u*22,17)-.5)*.05;E[x]=dry*Math.pow(u,4.2)*1.05-.12+(u>.97?(u-.97)*22:0)}
    for(let y=0;y<h;y++){const v=y/h*2-1,a=row(u=>u*2.2,v*11+20),b=row(u=>u*4+9,v*30+50),e2=row(u=>u*7+3,v*74+90),sh=(n(v*4+30,2)-.5)*.035+(n(v*24+30,5)-.5)*.022,av=Math.abs(v),ed=v>0?dn:up;
      for(let x=0;x<w;x++)d.data[(y*w+x)*4+3]=255*(1-st(.86,.93,av+ed[x]))*st(E[x]-.055,E[x]+.055,a[x]*.42+b[x]*.33+e2[x]*.25)*st(.012,.030,x/w+sh)}
    g.putImageData(d,0,0);this._inkc[k]=c;return this._ink[k]=`url(${c.toDataURL()})`},
  paint(m,v){if(this.theme()!=='metaphor')return;if(v)m.style.setProperty('--inkw',this.ink(1000,150,47,.62));for(let i=0;i<5;i++)m.style.setProperty('--ink'+i,this.ink(620,300,i*13+3,.74));m.style.setProperty('--inkl',this.ink(1100,96,71,.8));m.style.setProperty('--inks',this.ink(240,280,29,.30))},
  back(){return'<canvas class="pm-gl" aria-hidden="true"></canvas>'},// painted by PMGL; without WebGL the theme's plain gradient shows
  html(){const t=this.theme(),pc=CH[myPcId()],art=pc&&(pc.stand?.[0]?.img||pc.full||'');
    return`${this.back(t)}<div class="pm-stage"><div class="pm-title" aria-hidden="true">${[...'MENU'].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('')}</div>${art?`<div class="pm-hero"><img data-img="${esc(art)}" alt=""></div>`:''}
      <div class="pm-party"><div class="pm-head"><i></i><b>PARTY</b><i></i></div>${this.party()}</div><nav class="pm-list" aria-label="메뉴"></nav><div class="pm-desc" aria-live="polite"></div>
      ${pc?`<div class="pm-money"><small>ZENIT</small><b>${(+pc.zenit||0).toLocaleString()}</b></div>`:''}<div class="pm-keys"><kbd>↑↓</kbd>선택<kbd>Enter</kbd>결정<kbd>Esc</kbd><span>닫기</span></div></div>`},
  fill(sel){const m=GF.menu,L=m.querySelector('.pm-list');this.list=this.rows();
    L.innerHTML=this.list.map(([k,n,en],i)=>`<button type="button" class="pm-it" data-pm="${k}" style="--i:${i};--n:${this.list.length}"><b>${esc(n)}</b><small>${esc(en)}</small></button>`).join('');
    m.classList.toggle('sub',this.sub);m.querySelector('.pm-keys span').textContent=this.sub?'뒤로':'닫기';this.hl(L.querySelector(`[data-pm="${sel}"]`)||L.firstElementChild,true)},
  fit(){const s=GF.menu?.querySelector('.pm-stage');if(s)s.style.setProperty('--s',Math.min(innerWidth/1600,innerHeight/900))},
  hl(b,quiet){const m=GF.menu;if(!b||!m||b.classList.contains('on'))return;const was=m.querySelector('.pm-it.on');if(!quiet){SFX.play('tick');PMGL.kick(was&&[...b.parentNode.children].indexOf(b)<[...b.parentNode.children].indexOf(was)?-1:1)}was?.classList.remove('on');b.classList.add('on');b.focus({preventScroll:true});
    const d=m.querySelector('.pm-desc');d.innerHTML=`<p>${esc(this.desc[b.dataset.pm]||'')}</p>`},
  go(k){if(k==='set'||k==='back'){this.sub=k==='set';SFX.play('rustle');this.fill(k==='set'?'':'set');return}this.sub=false;GF.run(k)},
  key(e){const L=[...GF.menu.querySelectorAll('.pm-it')],i=L.findIndex(x=>x.classList.contains('on')),n=L.length;
    if(e.key==='Escape'){if(this.sub)this.go('back');else GF.close()}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp')this.hl(L[(i+(e.key==='ArrowDown'?1:-1)+n)%n]);
    else if((e.key==='Enter'||e.key===' ')&&!e.repeat&&L[i])this.go(L[i].dataset.pm)}};
if(typeof GF!=='undefined'){const open0=GF.open,key0=GF.key,close0=GF.close;
  GF.close=function(){if(this.menu?.id==='pm')PMGL.stop();return close0.apply(this,arguments)};
  GF.open=function(){if(innerWidth<innerHeight)return open0.apply(this,arguments);this.close();PM.sub=false;const m=document.createElement('div');m.id='pm';m.className='pm pm-'+PM.theme();m.innerHTML=PM.html();m.style.setProperty('--pm-page',`url('${window.FU_CS_ART?.octo?.panel||''}')`);PM.paint(m);m.classList.toggle('has-hero',!!m.querySelector('.pm-hero'));
    document.body.append(m);this.menu=m;if(!PMGL.start(m.querySelector('.pm-gl'),PM.theme()))m.classList.add('no-gl');PM.fill();PM.fit();SFX.play('rustle');hydrate(m);
    m.addEventListener('mousemove',e=>{const b=e.target.closest('.pm-it');if(b)PM.hl(b)});
    m.addEventListener('click',e=>{const b=e.target.closest('.pm-it');if(b)PM.go(b.dataset.pm);else if(!e.target.closest('.pm-party,.pm-desc,.pm-money'))GF.close()})};
  GF.key=function(e){if(this.menu?.id!=='pm'||e.isComposing)return key0.apply(this,arguments);e.preventDefault();e.stopImmediatePropagation();PM.key(e)};
  addEventListener('resize',()=>PM.fit())}
/* ================= end pause menu */
