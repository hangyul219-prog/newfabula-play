/* ================= battle & window UI: command window, character window, archive / hero-select scenery, chat, sound, turn rail, fallen heroes */
// drawing and keyboard only: every button keeps its data-* attributes, so the rules and handlers underneath are untouched.
const BU={
  desc:{atk:'장비한 무기를 골라 공격합니다.',spell:'배운 주문을 골라 시전합니다.',skill:'익힌 스킬을 골라 사용합니다.',guard:'방어 태세를 취합니다.',hinder:'대상을 방해합니다.',study:'대상을 살펴 정보를 알아봅니다.',obj:'목표를 이루기 위해 움직입니다.',item:'IP를 써서 소지품을 꺼냅니다.',other:'그 밖의 행동을 합니다.'},
  th(){return PM.theme()},
  paint(e){if(!e)return;const t=this.th();if(t==='metaphor'){if(!e.style.getPropertyValue('--inkl')){PM.paint(e);e.style.setProperty('--mass',this.mass())}}else if(t==='octo'&&!document.documentElement.style.getPropertyValue('--pm-page'))document.documentElement.style.setProperty('--pm-page',`url('${window.FU_CS_ART?.octo?.panel||''}')`)},
  // the torn ink mass behind the big Metaphor windows: seven strokes flattened into one mask, so a hover never re-blends them
  _mass:'',mass(){if(this._mass)return this._mass;const W=700,H=900,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');[[0,0,1,.23],[1,.114,.89,.24],[2,.251,.97,.24],[3,.388,.91,.24],[4,.517,.99,.24],[0,.646,.88,.24],[1,.78,.93,.22]].forEach(([i,y,w,h])=>g.drawImage(PM._inkc[[620,300,i*13+3,.74].join()],0,y*H,w*W,h*H));return this._mass=`url(${c.toDataURL()})`},
  /* ---------- command window ---------- */
  act(){const ax=$('#modal .actx');if(!ax)return;const st=AF.res?'res':AF.step||'cmd';ax.dataset.bu=st;{const a=byId('arena')?.getBoundingClientRect();ax.style.setProperty('--at',Math.round(a?.top||0)+'px');ax.style.setProperty('--ar',Math.round(a?innerWidth-a.right:0)+'px')}this.paint(ax);
    let inf=byId('axInfo');if(st==='cmd'&&!inf){inf=document.createElement('div');inf.className='ax-info';inf.id='axInfo';inf.textContent=''}
    if(inf){const h=document.createElement('div');h.className='bu-help';h.append(inf);ax.append(h)}
    if(st==='opt'&&this.th()!=='octo'){const u=unitOf(AF.k),ops=u?actOptions(u,AF.act):[];// name + cost in the row, the full line goes to the help strip (octo already does this)
      for(const b of ax.querySelectorAll('.act-main .axo')){const sm=b.querySelector('small')?.textContent||'';let c='';if(b.dataset.ai!=null){const x=RULES.items[+b.dataset.ai];c=x?'IP '+x.ip:''}else if(b.dataset.ao!=null&&AF.act!=='skill'){const x=ops[+b.dataset.ao];c=x?.mp?'MP '+x.mp+(x.perT?'×':''):''}
        b.insertAdjacentHTML('beforeend',`<span class="oc-c">${esc(c)}</span>`);b.dataset.d=[sm,b.dataset.d].filter(Boolean).join('\n')}}
    ax.querySelectorAll('.cmds>.cmd,.act-main .axl>button').forEach((b,i)=>b.style.setProperty('--i',i));
    if(WHL.L?.isConnected)return this.wh();
    const L=this.rows();if(L.length)this.on(L.find(b=>b.dataset.ak&&b.dataset.ak===AF.act)||L.find(b=>b.classList.contains('on'))||L[0],true)},
  rows(){return[...document.querySelectorAll('#modal .actx:not(.leave) .cmds>.cmd:not(:disabled),#modal .actx:not(.leave) .act-main .axl>button.axo:not(:disabled)')]},
  on(b,q){if(!b||b.classList.contains('bu-on'))return;document.querySelectorAll('.actx .bu-on').forEach(x=>x.classList.remove('bu-on'));b.classList.add('bu-on');if(!q)SFX.play('tick');this.say(b);if(!q)b.scrollIntoView({block:'nearest'})},
  say(b){const i=byId('axInfo');if(i)i.textContent=b.dataset.ak?this.desc[b.dataset.ak]||'':b.dataset.d||''},
  wh(){const b=WHL.it?.[WHL.f];if(b)this.say(b)},
  key(e){if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||WHL.L?.isConnected||e.target.matches?.('input,textarea,select')||byId('pm')||byId('title')||byId('pcpick')||byId('audpop')||document.querySelector('[aria-modal="true"]'))return;const L=this.rows();if(!L.length)return;
    const i=L.findIndex(b=>b.classList.contains('bu-on'));if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();this.on(L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length])}
    else if(e.key==='Enter'&&!e.repeat&&L[i]){e.preventDefault();e.stopImmediatePropagation();L[i].click()}},
  /* ---------- scenery behind the archive and the hero select (same painter as the pause menu) ---------- */
  cv:null,bg(host){if(!this.cv||this.cv.dataset.t!==this.th()||!this.cv._ok){if(this.mine){PMGL.stop();this.mine=false}this.cv=document.createElement('canvas');this.cv.className='pm-gl bu-gl';this.cv.dataset.t=this.th();host.prepend(this.cv);this.cv._ok=1;this.run()}else host.prepend(this.cv)},
  run(){const c=this.cv;if(!c?.isConnected)return;if(byId('pm')||byId('vr'))return;if(c._used){const n=document.createElement('canvas');n.className=c.className;n.dataset.t=this.th();n._ok=1;c.replaceWith(n);this.cv=n}this.cv._used=1;let ok=false;try{ok=this.th()==='octo'?this.map(this.cv):PMGL.start(this.cv,this.th())!==false}catch(e){}this.cv.parentNode.classList.toggle('no-gl',!ok);this.mine=ok&&this.th()!=='octo'},
  tick(){if(this.cv&&!this.cv.isConnected){if(this.mine&&!byId('pm')&&!byId('vr'))PMGL.stop();this.cv=null;this.mine=false}else if(this.cv&&this.mine&&!PMGL.on&&!byId('pm')&&!byId('vr'))this.run()},
  // Octopath's menus lie on an old travel map: painted once by a shader (coast, sea lines, ridges, woods, rivers), kept as a picture
  _map:null,map(cv){const W=1600,H=900;cv.width=W;cv.height=H;this._map??=this.mapArt(W,H);if(!this._map)return false;cv.getContext('2d').drawImage(this._map,0,0);return true},
  // seed = another continent; frame = the gilt border; data = instead of the picture, what the land is (r: distance to the shore, g: woods, b: mountains)
  mapArt(W,H,{seed=0,frame=1,data=0,peaks=.52,sea=.6}={}){let G=this._mg;if(!G||G.gl.isContextLost()){const c=document.createElement('canvas'),gl=c.getContext('webgl',{antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)return null;G=this._mg={c,gl}}
    // one painter for every map, let go a while after the last one
    clearTimeout(this._mgT);this._mgT=setTimeout(()=>{this._mg=null;gl.getExtension('WEBGL_lose_context')?.loseContext()},20000);const{c,gl}=G;c.width=W;c.height=H;if(!G.p){
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
    gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;uniform vec2 R,S;uniform float FR,DT,MT,SL;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float F(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float L(vec2 p){p+=S;return F(p*1.15+vec2(F(p*1.7+3.),F(p*1.7+9.))*.8+vec2(4.2,1.7))-SL+.10*sin(p.x*1.3+.6);}
void main(){vec2 r=vec2(900.*R.x/R.y,900.),q=gl_FragCoord.xy*900./R.y;q.y=r.y-q.y;vec2 p=q/r.y*2.2;float g=F(q*.35),g2=F(q*.018);
 if(DT>.5){float dl=L(p);gl_FragColor=vec4(clamp(dl*2.+.5,0.,1.),F(p*2.6+40.+S),clamp(F(p*1.35+70.+S)-MT+.5,0.,1.),1.);return;}
 float l=L(p),e=.004,gr=length(vec2(L(p+vec2(e,0))-l,L(p+vec2(0,e))-l))/e,d=l/max(gr,.25);// signed distance to the shore
 vec3 sea=mix(vec3(.60,.66,.58),vec3(.50,.60,.57),smoothstep(0.,-.35,d)),lnd=mix(vec3(.86,.77,.55),vec3(.74,.62,.40),F(p*3.+20.));vec3 c;
 if(d<0.){c=sea;float w=.5+.5*sin(-d*170.+F(p*9.)*2.);c-=.13*smoothstep(.72,.95,w)*smoothstep(-.10,-.012,d);c-=.05*smoothstep(.80,.98,.5+.5*sin(q.y*.32+F(p*5.)*9.))*smoothstep(-.10,-.2,d);}
 else{c=lnd;float wd=F(p*2.6+40.+S);
  // woods: small round crowns
  vec2 tc=q/13.;tc.x+=.5*mod(floor(tc.y),2.);vec2 ti=floor(tc),tf=fract(tc)-.5+(vec2(h(ti),h(ti+9.))-.5)*.4;float td=length(tf*vec2(1.,1.15));if(wd>.53&&d>.03){float k=smoothstep(.46,.38,td);vec3 tr=mix(vec3(.42,.50,.27),vec3(.64,.66,.38),smoothstep(.3,-.3,tf.y+tf.x*.5));c=mix(c,mix(vec3(.27,.27,.14),tr,smoothstep(.44,.30,td)),k*.85);}
  // ranges: inked peaks, lit from the left, nearer rows over farther ones
  float C=30.;for(int j=-1;j<=2;j++)for(int i=-1;i<=1;i++){vec2 id=floor(q/vec2(C,C*.62))+vec2(i,j);vec2 o=(id+.5+(vec2(h(id+3.),h(id+5.))-.5)*.7)*vec2(C,C*.62);vec2 op=o/r.y*2.2;float m=F(op*1.35+70.+S)-MT+.25*(h(id+1.)-.5)*.3;if(m>0.&&L(op)>.05){float s=C*(.62+m*3.5);vec2 u=(q-o)/s;float x=u.x+.10*(n(q*.12+id)-.5),y=-u.y;float t=1.-abs(x)*1.35-y;// under the ridge line
     if(t>0.&&y>-.12){float sd=step(0.,x-.16*(n(vec2(y*6.,id.x*3.))-.5));vec3 k=mix(vec3(.88,.78,.57),vec3(.55,.42,.27),sd);k-=.16*sd*step(.5,fract((x*.8+y)*7.));k=mix(k,lnd,smoothstep(.12,-.12,y));k=mix(vec3(.26,.17,.10),k,smoothstep(0.,.10,t));c=k;}}}
  // rivers
  float rv=abs(F(p*1.6+90.+S)-.5);float rw=smoothstep(.007,.002,rv)*step(F(p*1.35+70.+S),.55);c=mix(c,vec3(.42,.55,.55),rw*.9);}
 c=mix(vec3(.27,.17,.09),c,smoothstep(.0035,.0075,abs(d)));c=mix(c,vec3(.45,.32,.18),.35*smoothstep(.05,0.,d)*step(0.,d));
 // rhumb lines, paper, folds, burnt edge
 vec2 z=p-vec2(2.95,1.42);float a=atan(z.y,z.x)/6.2832*32.;c=mix(c,vec3(.33,.21,.11),.22*smoothstep(1.3,.2,abs(fract(a+.5)-.5)/32.*6.2832*length(z)*r.y/2.2)*step(.09,length(z)));
 float ro=length(z);c=mix(c,vec3(.33,.21,.11),.8*(smoothstep(.004,.001,abs(ro-.20))+smoothstep(.003,.001,abs(ro-.215))));float st=ro/(.055+.16*pow(abs(cos(atan(z.y,z.x)*4.)),26.)*(.55+.45*step(.5,abs(cos(atan(z.y,z.x)*2.)))));c=mix(c,mix(vec3(.62,.22,.13),vec3(.93,.85,.64),step(0.,sin(atan(z.y,z.x)*8.))),smoothstep(1.02,.98,st));
 c*=.86+.26*g;c*=.90+.22*g2;c*=mix(1.,.93,smoothstep(.006,0.,abs(fract(q.x/533.)-.5)));vec2 v=q/r-.5;c*=1.-1.0*pow(length(v*vec2(1.,1.05)),2.6);c=mix(c,c*vec3(1.05,.95,.78),.5);
 // gilt border
 vec2 b=min(q,r-q);float k=min(b.x,b.y);if(FR>.5&&k<26.){float t=q.x+q.y,s=sin((b.x<b.y?q.y:q.x)*.42+k*.55);vec3 au=mix(vec3(.36,.22,.07),vec3(.98,.84,.46),smoothstep(-.6,.9,s)*sin(clamp(k/26.,0.,1.)*3.1416));c=mix(au,vec3(.16,.09,.04),smoothstep(22.5,24.,k));}
 gl_FragColor=vec4(c,1.);}`));gl.linkProgram(p);G.p=p}const p=G.p;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.viewport(0,0,W,H);const U=(n,...v)=>gl['uniform'+v.length+'f'](gl.getUniformLocation(p,n),...v);U('R',W,H);U('S',seed*3.17%23,seed*5.71%19);U('FR',frame);U('DT',data);U('MT',peaks);U('SL',sea);gl.drawArrays(gl.TRIANGLES,0,3);
    const m=document.createElement('canvas');m.width=W;m.height=H;m.getContext('2d').drawImage(c,0,0);return m},
  /* ---------- turn rail: every fighter's face, lit until it has acted this round ---------- */
  rail(){const{H,F}=roster(),nt=nextTurn(),ac=P.combat.acted,one=(u,s)=>{const dn=u.hp<=0,ad=!!ac[u.k],f=u.face||u.img||'';return`<i class="oi ${s}${dn?' dn':ad?' ad':nt===(s==='h'?'pc':'npc')?' nw':''}" data-sel="${esc(u.k)}" title="${esc(u.name)} · ${dn?'전투불능':ad?'행동함':'행동 전'}"><span${f?` data-img="${esc(f)}"`:''}>${f?'':esc((u.name||'?')[0])}</span></i>`};
    if(!H.length&&!F.length)return'';const L=u=>u.hp>0&&!ac[u.k];return`<div class="bu-ord"><small>${H.filter(L).length}</small>${H.map(u=>one(u,'h')).join('')}<b></b>${F.map(u=>one(u,'f')).join('')}<small>${F.filter(L).length}</small></div>`},
  /* ---------- the COMMAND prompt never sits on a hero's card ---------- */
  // a big party or a big enemy group shrinks to what the field can hold
  fit(){const a=byId('arena'),b=a?.querySelector('.bands'),o=a?.querySelector('.bu-ord');if(b?.offsetHeight){const r=Math.min((a.clientHeight-100)/b.offsetHeight/(GF.on?1:.78),(a.clientWidth-30)/(getComputedStyle(b).flexDirection==='row'?[...b.children].reduce((n,x)=>n+x.offsetWidth+10,0):b.offsetWidth));b.style.setProperty('--bs',Math.max(.4,Math.min(1,r)).toFixed(3))}
    if(o?.offsetWidth){const m=PM.theme()==='octo'&&innerWidth>innerHeight?a.clientWidth*.42:a.clientWidth-24;o.style.setProperty('--os',Math.max(.4,Math.min(1,m/o.offsetWidth)).toFixed(3))}},
  place(){this.fit();const p=byId('gf-act');if(!p)return;p.style.setProperty('--lift','0px');const a=p.getBoundingClientRect(),R=[...document.querySelectorAll('.bands>.band')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);let up=0;if(R.length){const l=Math.min(...R.map(r=>r.left)),r=Math.max(...R.map(r=>r.right)),t=Math.min(...R.map(r=>r.top));if(l<a.right+12&&r>a.left&&t<a.bottom+8)up=a.bottom-t+16}
    p.style.setProperty('--lift',Math.round(up)+'px')},
  /* ---------- character window ---------- */
  open:new Set(GM?['adj','more']:[]),
  fold(id,name,html){return html?`<details class="bp-more" data-bu="${id}"${this.open.has(id)?' open':''}><summary>${name}</summary><div class="bp-in">${html}</div></details>`:''},
  panel(u){const o=u.o,k=u.k,acted=P.combat.acted[k],me=GM||mineK(k),e=esc(k),known=u.pc||u.show;const p=(a,b)=>b>0?clamp(a/b*100,0,100):0,aff=u.pc?[]:Object.entries(o.aff||{}).filter(([,v])=>v);
    const G=(c,n,v,m,btn)=>`<div class="bp-b ${c}"><small>${n}</small><i><s style="width:${m?p(v,m):100}%"></s></i><b>${v}${m!=null?`<em>/${m}</em>`:''}</b>${me?`<span>${btn}</span>`:''}</div>`;
    const S=(d,r,s,t,x='')=>`<button class="bp-pm" data-act="${d}" data-k="${e}"${r?` data-r="${r}"`:''}${s?` data-s="${s}"`:''}${x}>${t}</button>`;
    const bars=known?G('hp','HP',u.hp,u.max,S('dmg','','','피해')+S('heal','','','회복'))+G('mp','MP',u.mp,u.maxMp,S('mp','','-1','−',' title="MP 줄이기"')+S('mp','','1','＋',' title="MP 늘리기"'))
      +(u.pc?G('ip','IP',u.ip,u.maxIp,S('ipfp','ip','-1','−',' title="IP 줄이기"')+S('ipfp','ip','1','＋',' title="IP 늘리기"'))+`<div class="bp-b fp"><small>FP</small><i class="gem">${'<s></s>'.repeat(Math.min(10,Math.max(0,+o.fp||0)))}</i><b>${+o.fp||0}</b>${me?`<span>${S('ipfp','fp','-1','−',' title="이야기에 개입 등 FP 사용"')+S('ipfp','fp','1','＋',' title="FP 늘리기"')}</span>`:''}</div>`:'')
      :`<p class="bp-hid">정보 미공개</p>${me?`<div class="bp-b"><span>${S('dmg','','','피해')+S('heal','','','회복')}</span></div>`:''}`;
    const amt=me?`<div class="bp-amt"><label>수치<input class="in" type="number" inputmode="numeric" placeholder="0" id="n-${e}"></label><label>속성<select class="sel" id="t-${e}">${DTYPES.map(t=>`<option>${t}</option>`).join('')}</select></label></div>`:'';
    const dice=u.pc?Object.keys(ATTR).map(a=>[a,u.d.cur[a]]):u.show&&o.attr?Object.keys(ATTR).map(a=>[a,o.attr[a]]):[];
    const nums=u.pc?[['방어',u.d.def],['마방',u.d.mdef],['선제',(u.d.init>=0?'+':'')+u.d.init]]:u.show?[['방어',o.def],['마방',o.mdef],['선제',o.init]]:[];
    const stats=known?`<div class="bp-nums">${nums.map(([n,v])=>`<span><small>${n}</small><b>${v}</b></span>`).join('')}${dice.map(([a,d])=>u.pc&&me?`<button class="bp-die${o.buff?.[a]?' on':''}" data-act="buff" data-k="${e}" data-a="${a}" title="버프 (주사위 한 단계↑)"><small>${AB[a]}</small><b>d${d}</b></button>`:`<span class="bp-die"><small>${AB[a]}</small><b>d${d}</b></span>`).join('')}</div>`:'';
    const sts=`<div class="bp-sts">${Object.entries(STATUS).filter(([s])=>me||o.status?.[s]).map(([s,[n]])=>me?`<button class="chip${o.status?.[s]?' on':''}" data-act="st" data-p="${e}" data-k="${s}">${gi(s)}<span>${n}</span></button>`:`<span class="chip on ro">${gi(s)}<span>${n}</span></span>`).join('')}</div>`;
    const AL=roundActs(k),acts=me?`<div class="bp-act"><button class="btn red bp-main${mineK(k)&&!acted&&nextTurn()==='pc'?' pulse':''}" data-g="act" data-k="${e}"><b>행동</b><small>COMMAND</small></button><div class="bp-sub">
      ${u.pc&&xStartOpen()?`<button class="btn sm gold${mineK(k)&&!P.combat.inited?' pulse':''}" data-act="xact" data-k="${e}" data-s="start" title="전투 시작 전 준비: 선제권 판정 · 개시 스킬 · 스프라이트 (턴을 쓰지 않아요)">개시 전 행동</button>`:''}<button class="btn sm" data-act="xact" data-k="${e}" title="행동과 같은 메뉴, 턴을 쓰지 않아요. 전투불능 · 행동 금지 · MP 부족이어도 강제로 쓸 수 있어요">＋ 추가 행동</button><button class="btn sm${acted?' gold':''}" data-act="acted" data-k="${e}">${acted?'행동함 <i class="gi" data-ic="check"></i>':'턴 완료'}</button><button class="btn sm${auFly(o)?' gold':''}" data-act="fly" data-k="${e}" title="비행 중이면 근접 공격이 닿지 않아요 (비행 중인 공격자·예외 스킬 제외)">${auFly(o)?'비행 중':'비행'}</button>${autoUnitBtns(k,o)}</div></div>`:'';
    const gm=GM?`<div class="row lockrow"><span class="muted">다음 턴 금지</span>${LOCKS.map(([a,n])=>`<button class="chip${o.lock?.includes(a)?' on':''}" data-act="lock" data-p="${e}" data-k="${a}">${n}</button>`).join('')}</div>
      <div class="row">${u.pc?`<button class="btn sm x" data-act="leave" data-id="${o.id}">장면에서 빼기</button>`:u.ally?`<button class="btn sm x" data-act="delally" data-id="${o.id}">전장에서 빼기</button>`:`<button class="btn sm" data-act="editfoe" data-id="${o.id}">편집</button><button class="btn sm" data-act="dupfoe" data-id="${o.id}">복제</button><button class="btn sm" data-act="reveal" data-id="${o.id}">${o.reveal?'정보 공개 중':'정보 비공개'}</button>${o.villain&&o.up>0?`<button class="btn sm red" data-act="up" data-k="flee" data-id="${o.id}">도주 (UP 1)</button><button class="btn sm" data-act="up" data-k="heal" data-id="${o.id}">회복 (UP 1)</button><button class="btn sm" data-act="up" data-k="trait" data-id="${o.id}">특성 발동 (UP 1)</button>`:''}<button class="btn sm x" data-act="delfoe" data-id="${o.id}">제거</button>`}</div>`:'';
    const f=u.pc?(o.stand?.[0]?.img||o.full||o.portrait||u.face):(u.img||u.face);
    return`<div class="ap bup${u.hp<=0?' down':u.hp<=u.cr?' cr':''}${u.pc?'':' npc'}"><div class="bp-art"${f?` data-img="${esc(f)}"`:''}>${f?'':esc((u.name||'?')[0])}</div>
      <div class="bp-l"><div class="dk-h"><b>${esc(u.name)}</b><i>${u.pc?'HERO':u.ally?'ALLY':'FOE'} · LV${u.lv}${!u.pc&&!u.ally?' · '+esc(RANK[o.rank]||'병사'):''}${o.villain?` · ${VTIER.find(x=>x[0]===vTier(o))?.[1]||''} 빌런 · UP ${o.up}`:''}</i></div>${bars}</div>
      <div class="bp-c">${stats}${aff.length&&u.show?`<div class="aff">${aff.map(([t,v])=>`<em class="${v}">${AFF[v]}</em>${gi(t)}${t}`).join(' ')}</div>`:''}${sts}${amt}
       ${AL.length?`<div class="lacts"><small>이번 라운드 행동 · ${AL.length}</small>${AL.map(x=>`<div class="lrow${x.ally?' ally':''}">${actChip(x)}</div>`).join('')}</div>`:''}</div>
      ${acts}${gm||o.note?`<div class="bp-x">${this.fold('adj','GM 조정',gm)}${o.note?this.fold('note','능력 설명',`<p class="muted" style="white-space:pre-wrap;margin:0">${esc(o.note)}</p>`):''}</div>`:''}</div>`},
  // GM console: the three buttons that drive a round stay out, the rest folds away
  dock(h){if(!GM)return h;const t=document.createElement('template');t.innerHTML=h;const T=t.content.querySelector('.tools [data-act="endround"]')?.closest('.tools');if(!T)return h;
    const main=['bstart','initroll','endround','newfoe'].map(a=>T.querySelector(`[data-act="${a}"]`)).filter(Boolean),rest=[...T.children].filter(x=>!main.includes(x)&&x.id!=='addpc'),d=document.createElement('details');d.className='bp-more';d.dataset.bu='more';if(this.open.has('more'))d.setAttribute('open','');d.innerHTML='<summary>그 밖의 도구</summary><div class="bp-in tools"></div>';d.lastChild.append(...rest);
    T.replaceChildren(...[T.querySelector('#addpc')].filter(Boolean),...main,d);return t.innerHTML},
  /* ---------- the character window goes up and down ---------- */
  // height is kept per browser as a share of the screen; never taller than its contents or so tall that the field disappears
  dk:{lo:.28,get(){let v=NaN;try{v=parseFloat(localStorage.getItem('fu.dockh'))}catch(e){}return v>0&&v<1?v:this.lo},
    on(){const c=document.documentElement.classList;return!c.contains('gf')&&!c.contains('mob')&&!!byId('dkbar')},
    lim(){const d=byId('dock'),v=byId('view'),st=d.scrollTop,h=d.style.height;d.style.setProperty('height','auto','important');const full=d.scrollHeight+d.offsetHeight-d.clientHeight;h?d.style.height=h:d.style.removeProperty('height');d.scrollTop=st;
      const top=Math.max(120,v.clientHeight-200-byId('dkbar').offsetHeight),min=Math.min(90,top);return{min,max:Math.max(min,Math.min(top,full))}},
    set(px,save=true){const L=this.lim();px=Math.max(L.min,Math.min(L.max,px));document.documentElement.style.setProperty('--dh',Math.round(px)+'px');const b=byId('dkbar');b.classList.toggle('dk-top',px>=L.max-1);b.classList.toggle('dk-low',px<=L.min+1);b.setAttribute('aria-valuenow',Math.round(px/innerHeight*100));if(save)try{localStorage.setItem('fu.dockh',(px/innerHeight).toFixed(4))}catch(e){}
      cancelAnimationFrame(this.r);this.r=requestAnimationFrame(()=>BU.place())},
    fit(){if(this.on())this.set(this.get()*innerHeight,false)},
    mount(){const d=byId('dock');if(!d||byId('dkbar'))return;const b=document.createElement('div');b.id='dkbar';b.tabIndex=0;b.title='끌거나 휠을 굴려 창을 올리고 내려요. 누르면 끝까지 올라가거나 내려가요';b.setAttribute('role','separator');b.setAttribute('aria-orientation','horizontal');b.setAttribute('aria-label','캐릭터 창 높이');b.innerHTML='<i></i>';d.before(b);
      b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();b.setPointerCapture(e.pointerId);const y=e.clientY,h=d.offsetHeight;let mv=false;b.classList.add('drag');
        const go=q=>{if(Math.abs(q.clientY-y)>3)mv=true;if(mv)this.set(h+y-q.clientY)},end=q=>{b.removeEventListener('pointermove',go);b.removeEventListener('pointerup',end);b.removeEventListener('pointercancel',end);b.classList.remove('drag');if(!mv&&q.type==='pointerup'){const L=this.lim(),lo=this.lo*innerHeight;this.set(d.offsetHeight>=L.max-2?lo:L.max)}};
        b.addEventListener('pointermove',go);b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end)});
      b.addEventListener('keydown',e=>{const k={ArrowUp:40,ArrowDown:-40}[e.key];if(k){e.preventDefault();e.stopPropagation();this.set(d.offsetHeight+k)}});
      const wh=e=>{if(!this.on()||e.ctrlKey||!e.deltaY)return;const dy=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?200:1),now=Date.now();
        if(e.currentTarget===d){for(let n=e.target;n&&n!==d;n=n.parentElement)if(n.scrollHeight>n.clientHeight+2&&/auto|scroll/.test(getComputedStyle(n).overflowY)&&(dy>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>0))return;
          if(document.activeElement?.type==='number'&&document.activeElement===e.target)return;
          if(dy<0&&d.scrollTop>0){this.st=now;return}if(dy<0&&now-(this.st||0)<220){this.st=now;e.preventDefault();return}
          if(dy>0&&d.offsetHeight>=this.lim().max-1)return}
        e.preventDefault();this.set(d.offsetHeight+Math.max(-90,Math.min(90,dy))*.7)};
      this.fit();b.addEventListener('wheel',wh,{passive:false});d.addEventListener('wheel',wh,{passive:false})}},
  /* ---------- sound ---------- */
  audio(){const p=byId('audpop');if(!p)return;p.classList.add('bu-aud');this.paint(p);p.insertAdjacentHTML('afterbegin','<header class="bu-ttl"><b>SOUND</b><small>소리</small></header>');const set=r=>r.style.setProperty('--v',+r.value);p.querySelectorAll('input[type=range]').forEach(set);p.addEventListener('input',e=>{if(e.target.type==='range'){set(e.target)}})},
};
{const ra=renderAct;renderAct=function(){const r=ra.apply(this,arguments);BU.act();return r};
 const wl=whlLay;whlLay=function(){const r=wl.apply(this,arguments);BU.wh();return r};
 document.addEventListener('mouseover',e=>{const b=e.target.closest?.('#modal .actx .cmds:not(.whl)>.cmd:not(:disabled),#modal .actx .axl:not(.whl)>button.axo:not(:disabled)');if(b)BU.on(b)});
 document.addEventListener('keydown',e=>BU.key(e),true);
 document.addEventListener('wheel',e=>{const c=e.target.closest?.('#modal .actx[data-bu="cmd"] .cmds:not(.whl)');if(!c)return;const t=Date.now();if(t-(BU.wt||0)<90)return;BU.wt=t;const L=BU.rows(),i=L.findIndex(b=>b.classList.contains('bu-on'));if(L.length)BU.on(L[(i+Math.sign(e.deltaY)+L.length)%L.length])},{passive:true});
 document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details[data-bu]')&&d.isConnected)BU.open[d.open?'add':'delete'](d.dataset.bu)},true);
 unitPanel=u=>BU.panel(u);
 const dh=dockHTML;dockHTML=function(){return BU.dock(dh.apply(this,arguments))};
 const hh=hudHTML;hudHTML=function(){return hh.apply(this,arguments).replace('<div class="h-right">',()=>BU.rail()+'<div class="h-right">')};
 const rc=renderCombat;renderCombat=function(){// a sync from another window redraws the panel: a number being typed there survives it
  const f=document.activeElement,k=f?.closest?.('#dock .bp-amt')&&f.id.slice(2),v=k&&[byId('n-'+k)?.value,byId('t-'+k)?.value],id=f?.id,r=rc.apply(this,arguments);
  if(k){const n=byId('n-'+k),t=byId('t-'+k);if(n&&n!==f){n.value=v[0];if(t)t.value=v[1];byId(id)?.focus({preventScroll:true})}}
  {const d=byId('dock');BU.paint(d);if(d){hydrate(d);d.classList.toggle('tall',GF.on&&d.scrollHeight>innerHeight*.82);BU.dk.mount();if(!document.documentElement.style.getPropertyValue('--dh'))BU.dk.fit()}}BU.paint(byId('hud'));BU.place();return r};
 addEventListener('resize',()=>{BU.dk.fit();BU.place()});
 const gp=GF.prompt;GF.prompt=function(){const had=byId('gf-act'),r=gp.apply(this,arguments),n=byId('gf-act');if(n&&!had){BU.paint(n);BU.place()}return r};
 const gt=GF.tick;GF.tick=function(){const r=gt.apply(this,arguments),f=byId('gf-feed');if(f?.querySelector('.cf[data-img]:not([style])')){BU.paint(f);hydrate(f)}else if(f)BU.paint(f);return r};
 const rn=renderNpc;renderNpc=function(){const r=rn.apply(this,arguments),v=$('#view'),a=v?.querySelector('.arc');if(a){a.classList.add('bu-arc');BU.paint(a);BU.bg(a);v.style.setProperty('--bt',Math.round(v.getBoundingClientRect().top)+'px');const n=a.querySelector('.nd:not(.empty)'),art=n?.querySelector('.nd-art');if(art){const w=document.createElement('div');w.className='bu-nd';while(art.nextSibling)w.append(art.nextSibling);n.append(w)}}return r};
 const pk=pcPick;pcPick=function(){const r=pk.apply(this,arguments),d=byId('pcpick');if(d){BU.paint(d);const b=d.querySelector('.pp-bg');if(b)BU.bg(b)}return r};
 const ch=chatHTML;chatHTML=function(m){const c=CH[m.who],f=c&&(c.portrait||c.sprite||''),me=m.who==='gm'?GM:!!c&&m.who===myPcId();return ch.apply(this,arguments).replace('<div class="cm',`<div class="${me?'me ':''}cm`).replace('>',()=>`><i class="cf"${f?` data-img="${esc(f)}"`:''}>${f?'':esc((m.name||'?')[0])}</i>`)};
 const rd=renderDrawer;renderDrawer=function(){const r=rd.apply(this,arguments),d=$('#drawer');if(d&&!d.classList.contains('hide')){BU.paint(d);hydrate(d)}return r};
 const ap=audioPop;audioPop=function(){const r=ap.apply(this,arguments);BU.audio();return r};
 setInterval(()=>BU.tick(),500);
 if(typeof render==='function')render()}
/* ================= end battle & window UI */
