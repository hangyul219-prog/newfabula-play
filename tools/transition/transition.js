/* ================= screen transitions (WebGL): the outgoing view is redrawn into a texture, a theme shader carries it out and the new view in ================= */
// FF: the FF6 battle-entry swirl that breaks into mosaic, then the black opens block by block.
// Metaphor: the red brush art (--mtc-splash) spreads across, covers, and pulls away.  Octo: ink soaks into the paper, then clears.
// the snapshot is drawn from what the view is made of (backdrop art + every visible figure picture/canvas), not a screen grab.
const TR={at:null,gl:null,cv:null,fail:false,L:{},snapT:null,brT:null,brSrc:'',snapAt:0,lastPlay:0,run:null,bg:new Map,DUR:1000,
 VS:`attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}`,
 FS:`precision mediump float;varying vec2 v;uniform sampler2D S,Bt;uniform float t,asp,hasS;uniform int M;uniform vec2 res;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+1.7;a*=.5;}return s;}
  vec4 snap(vec2 u){return hasS>.5?vec4(texture2D(S,u).rgb,1.):vec4(0,0,0,1);}
  void main(){vec2 u=v;
   if(M==0){
    if(t<.55){float k=t/.55;vec2 c=u-.5;c.x*=asp;float r=length(c),a=k*k*10.*(1.2-min(r,1.));c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;c.x/=asp;
     vec2 B=vec2(1.+k*k*38.)/res,q=(floor((c+.5)/B)+.5)*B;vec4 s=snap(clamp(q,0.,1.));gl_FragColor=vec4(s.rgb*(1.-smoothstep(.5,1.,k)),1.);}
    else{float k=(t-.55)/.45;vec2 id=floor(u*res/24.);gl_FragColor=vec4(0,0,0,1)*step(k,h(id)*.92+.04);}
    return;}
   if(M==1){vec2 c=u-.5;c.x*=asp;float r=.14;c=mat2(cos(r),-sin(r),sin(r),cos(r))*c;c.x/=asp;vec2 b=c/vec2(1.45,2.3)+.5;b.x-=.05*t-.02;
    float jag=(n(vec2(b.y*16.,3.))-.5)*.14+(n(vec2(b.y*60.,9.))-.5)*.04;
    float f=t<.5?mix(-.2,1.15,1.-pow(1.-t/.5,2.)):2.,g=t<.5?-2.:mix(-.15,1.2,pow((t-.5)/.5,1.5));
    vec4 br=(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.)?texture2D(Bt,b):vec4(0);
    br*=smoothstep(f,f-.015,b.x+jag)*smoothstep(g,g+.015,b.x+jag);
    vec4 under=t<.5?snap(u):vec4(0);gl_FragColor=br+under*(1.-br.a);return;}
   vec2 p=u*vec2(asp,1.)*2.4;float fib=(n(u*res*.35)-.5)*.05,N=fbm(p)+fib,N2=fbm(p*1.25+7.3)+fib;vec3 ink=vec3(.11,.08,.05);
   if(t<.5){float k=t/.5,th=mix(.95,.05,k);float m=smoothstep(th,th+.1,N),ring=smoothstep(th-.05,th,N)*(1.-m);
    vec3 s=snap(u).rgb;s=mix(s,s*vec3(.78,.68,.55),ring*.8);gl_FragColor=vec4(mix(s,ink,m),1.);}
   else{float k=(t-.5)/.5,th=mix(.05,.95,k);float m=smoothstep(th,th+.1,N2),ring=smoothstep(th-.06,th,N2)*(1.-m);
    gl_FragColor=vec4(ink,1.)*m+vec4(.42,.3,.17,1.)*ring*.35;}}`,
 init(){if(this.gl||this.fail)return!!this.gl;try{const cv=document.createElement('canvas');cv.id='tr-cv';const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true});if(!gl)throw 0;
   const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o},pr=gl.createProgram();
   gl.attachShader(pr,sh(gl.VERTEX_SHADER,this.VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,this.FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw 'link';gl.useProgram(pr);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);const pl=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
   for(const k of['S','Bt','t','asp','hasS','M','res'])this.L[k]=gl.getUniformLocation(pr,k);gl.uniform1i(this.L.S,0);gl.uniform1i(this.L.Bt,1);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fail=true;this.gl=null;cv.remove()});
   Object.assign(this,{gl,cv});this.snapT=this.mk();this.brT=this.mk();return true}catch(e){console.warn('transition: WebGL off',e);this.fail=true;return false}},
 mk(){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return t},
 th(){return document.documentElement.dataset.theme||'metaphor'},
 url(s){const m=/url\(["']?(.*?)["']?\)/.exec(s||'');return m?m[1]:''},
 // backdrop pictures are decoded ahead of time, so the snapshot can be drawn synchronously right before the view changes
 prep(){const v=byId('view');if(!v)return;const el=this.bgEl();const u=el&&this.url(getComputedStyle(el).backgroundImage);
  if(u&&!this.bg.has(u)){const im=new Image();im.src=u;this.bg.set(u,im);if(this.bg.size>4)this.bg.delete(this.bg.keys().next().value)}
  const s=this.url(getComputedStyle(document.documentElement).getPropertyValue('--mtc-splash'));if(s&&!this.bg.has(s)){const im=new Image();im.src=s;this.bg.set(s,im)}},
 bgEl(){return byId('bgl')||byId('stage')||[...document.querySelectorAll('#view>*,#view>*>*')].filter(e=>e.offsetWidth>300&&getComputedStyle(e).backgroundImage.startsWith('url')).sort((a,b)=>b.offsetWidth*b.offsetHeight-a.offsetWidth*a.offsetHeight)[0]},
 fit(ctx,src,nw,nh,r,mode,pos){let s=mode==='cover'?Math.max(r.width/nw,r.height/nh):Math.min(r.width/nw,r.height/nh);const w=nw*s,h=nh*s,p=(pos||'50% 50%').split(' ').map(x=>x.endsWith('%')?parseFloat(x)/100:.5);
  try{ctx.drawImage(src,r.left+(r.width-w)*p[0],r.top+(r.height-h)*(p[1]??.5),w,h)}catch{}},
 // draw the outgoing view (backdrop + figures) into the snapshot texture
 snap(){if(VOL.fx===false||!this.init())return;const W=innerWidth,H=innerHeight,k=.5,c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.scale(k,k);
  g.fillStyle=getComputedStyle(document.body).backgroundColor||'#000';if(g.fillStyle==='rgba(0, 0, 0, 0)')g.fillStyle='#000';g.fillRect(0,0,W,H);
  const el=this.bgEl();if(el){const im=this.bg.get(this.url(getComputedStyle(el).backgroundImage));if(im?.complete&&im.naturalWidth)this.fit(g,im,im.naturalWidth,im.naturalHeight,el.getBoundingClientRect(),'cover')}
  for(const x of document.querySelectorAll('#view img,#view canvas')){const r=x.getBoundingClientRect(),cs=getComputedStyle(x);if(r.width<8||r.height<8||cs.visibility==='hidden'||+cs.opacity===0||r.bottom<0||r.top>H)continue;
   if(x.tagName==='IMG'){if(x.complete&&x.naturalWidth)this.fit(g,x,x.naturalWidth,x.naturalHeight,r,cs.objectFit==='cover'?'cover':'contain',cs.objectPosition)}else{try{g.drawImage(x,r.left,r.top,r.width,r.height)}catch{}}}
  const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.snapT);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);this.snapAt=performance.now()}catch{}},
 play(){if(VOL.fx===false||matchMedia('(prefers-reduced-motion:reduce)').matches)return true;if(!this.init())return false;
  const th=this.th(),M={ff:0,metaphor:1,octo:2}[th]??1,gl=this.gl,cv=this.cv;
  if(M===1){const s=this.url(getComputedStyle(document.documentElement).getPropertyValue('--mtc-splash')),im=this.bg.get(s);if(!im?.complete||!im.naturalWidth)return false;
   if(this.brSrc!==s){gl.bindTexture(gl.TEXTURE_2D,this.brT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);this.brSrc=s}}
  const hasS=performance.now()-this.snapAt<400?1:0;
  document.body.append(cv);cv.className='tr-'+th;this.lastPlay=Date.now();this.info={th,hasS};const t0=performance.now(),id={};this.run=id;SFX.play('scene');
  const dpr=Math.min(1.5,devicePixelRatio||1),step=now=>{if(this.run!==id)return;const t=this.at??(now-t0)/this.DUR;if(t>=1||!this.gl){this.end();return}
   const W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.snapT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.brT);
   gl.uniform1f(this.L.t,Math.max(0,t));gl.uniform1f(this.L.asp,W/H);gl.uniform1f(this.L.hasS,hasS);gl.uniform1i(this.L.M,M);gl.uniform2f(this.L.res,W,H);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);requestAnimationFrame(step)};
  step(t0);setTimeout(()=>{if(this.run===id&&this.at==null)this.end()},this.DUR+600);return true},// fallback end if rAF stalls (hidden tab)
 end(){this.run=null;this.cv?.remove()}};
setInterval(()=>TR.prep(),1200);
if(typeof GF!=='undefined'){const w0=GF.wipe;GF.wipe=function(){if(!TR.play())w0.apply(this,arguments)};
 // the snapshot must be taken before the view is replaced: catch the render that is about to change the player's screen
 if(GF.on){const r1=render;render=function(){try{const nx=window.__npcOn?'npc':(typeof PV_TABS!=='undefined'&&PV_TABS.includes(P.view))?P.view:'combat';if(GF.last&&nx!==GF.last&&VOL.fx!==false)TR.snap()}catch{}return r1.apply(this,arguments)}}}
// battle start: the same theme transition under the BATTLE banner, in every window (skipped when a view change just played it)
if(typeof FXP!=='undefined'&&FXP.banner){const b0=FXP.banner;FXP.banner=function(ev){if(ev?.ev==='battle-start'&&Date.now()-TR.lastPlay>1500&&!TR.run){TR.snap();TR.play()}return b0.apply(this,arguments)}}
/* ================= end screen transitions */
