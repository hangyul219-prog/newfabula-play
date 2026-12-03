/* ================= 3D dice (three.js): the banner's dice tumble as real polyhedra and land on the faces already rolled ================= */
// presentation only: ev.dice[].r is decided before this runs; every window gets the same ev, and the tumble is seeded from it, so all windows see the same roll.
// d4/d6/d8/d10/d12/d20 are real solids; each face carries its number as a small decal, the result face ends turned to the viewer, upright.
const D3={T:null,ld:null,env:null,R:null,scene:null,cam:null,sets:[],raf:0,geo:{},tex:new Map,_look:{},fail:false,
 load(){if(this.fail)return Promise.resolve(null);if(!this.ld)this.ld=import('three').then(async T=>{this.T=T;
   try{const{RoomEnvironment:RE}=await import('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/environments/RoomEnvironment.js');this.RE=RE}catch(e){}return T})
  .catch(e=>{console.warn('dice3d: three off',e);this.ld=null;return null});return this.ld},
 rng(ev){let a=0;const s=String(ev.id||ev.t||'')+'|'+(ev.label||'')+'|'+(ev.dice||[]).map(d=>d.d+':'+d.r).join(',');for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),2654435761)>>>0;
  return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}},
 init(){if(this.R)return true;const T=this.T;try{const R=new T.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setClearColor(0,0);
   R.domElement.id='d3-cv';R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fail=true;this.end(true)});
   const sc=new T.Scene(),cam=new T.PerspectiveCamera(18,1,10,20000);sc.add(new T.HemisphereLight(0xffffff,0x3a3440,.8));
   const k=new T.DirectionalLight(0xffffff,1.7);k.position.set(-.5,1,1.3);sc.add(k);const f=new T.DirectionalLight(0xffffff,.45);f.position.set(.7,-.2,1);sc.add(f);
   if(this.RE){const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(new this.RE(),.04).texture;sc.environmentIntensity=.55}
   Object.assign(this,{R,scene:sc,cam});return true}catch(e){console.warn('dice3d: WebGL off',e);this.fail=true;return false}},
 // solids: radius ~1; faces found by grouping triangles with the same normal
 solid(d){if(this.geo[d])return this.geo[d];const T=this.T;let g;
  if(d===6)g=new T.BoxGeometry(1.3,1.3,1.3);else if(d===8)g=new T.OctahedronGeometry(1.05);else if(d===12)g=new T.DodecahedronGeometry(1);else if(d===4)g=new T.TetrahedronGeometry(1.15);else if(d===20)g=new T.IcosahedronGeometry(1);
  else if(d===10){const e=.105,c=Math.cos(Math.PI/5),h=e*(1+c)/(1-c),r=[];for(let i=0;i<10;i++){const a=i*Math.PI/5;r.push([Math.cos(a),i%2?-e:e,Math.sin(a)])}
   const P=[],tri=(a,b,c2)=>{const v=[a,b,c2].map(x=>new T.Vector3(...x)),n=new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0]));if(n.dot(v[0].clone().add(v[1]).add(v[2]))<0)v.reverse();for(const x of v)P.push(x.x,x.y,x.z)};
   for(let k=0;k<5;k++){const a=r[2*k],b=r[2*k+1],c2=r[(2*k+2)%10],d2=r[(2*k+3)%10];tri([0,h,0],a,b);tri([0,h,0],b,c2);tri([0,-h,0],b,c2);tri([0,-h,0],c2,d2)}
   g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3))}
  else return null;
  g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const p=g.attributes.position,F=[];
  for(let i=0;i<p.count;i+=3){const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c2=new T.Vector3().fromBufferAttribute(p,i+2),n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c2,a)).normalize();
   let f=F.find(x=>x.n.dot(n)>.999);if(!f){f={n,v:[]};F.push(f)}for(const x of[a,b,c2])if(!f.v.some(y=>y.distanceTo(x)<1e-4))f.v.push(x)}
  for(const f of F){f.c=f.v.reduce((s,x)=>s.add(x),new T.Vector3()).multiplyScalar(1/f.v.length);if(d===10){const ap=f.v.reduce((m,x)=>Math.abs(x.y)>Math.abs(m.y)?x:m);f.c.lerp(ap,.18)}// kite: number sits in the wide part
   let up=new T.Vector3(0,1,0);if(Math.abs(f.n.y)>.9)up.set(0,0,-Math.sign(f.n.y));if(d===10){up=f.v.reduce((m,x)=>Math.abs(x.y)>Math.abs(m.y)?x:m).clone().sub(f.c)}
   f.u=up.sub(f.n.clone().multiplyScalar(up.dot(f.n))).normalize();f.r=Math.min(...f.v.map(x=>x.distanceTo(f.c)))}
  return this.geo[d]={g,F}},
 look(th){if(this._look[th])return this._look[th];const T=this.T;let out;
  if(th==='ff')out={body:new T.MeshPhysicalMaterial({color:0x9cd6ff,roughness:.05,metalness:0,transparent:true,opacity:.6,clearcoat:1,clearcoatRoughness:.04,side:T.DoubleSide,depthWrite:false}),
   num:{color:0xffffff,roughness:.2,metalness:0},font:"700 92px Galmuri11,'Galmuri9',monospace"};
  else if(th==='octo')out={body:new T.MeshStandardMaterial({color:0x8a5630,roughness:.6,metalness:0,map:this.grain()}),num:{color:0xd8ae55,roughness:.3,metalness:1},font:"700 96px 'Palatino Linotype',Georgia,serif"};
  else out={body:new T.MeshStandardMaterial({color:0xf2ead8,roughness:.36,metalness:0}),num:{color:0xa8121b,roughness:.12,metalness:.05},font:"900 96px 'Bodoni Moda','Juana',Georgia,serif"};
  return this._look[th]=out},
 grain(){if(this._gr)return this._gr;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);
  for(let i=0;i<40;i++){g.strokeStyle=`rgba(90,60,30,${.08+Math.random()*.16})`;g.lineWidth=.6+Math.random()*1.6;g.beginPath();const y=Math.random()*128;g.moveTo(0,y);g.bezierCurveTo(40,y+Math.random()*10-5,90,y+Math.random()*10-5,128,y);g.stroke()}
  const t=new this.T.CanvasTexture(c);t.colorSpace=this.T.SRGBColorSpace;return this._gr=t},
 label(n,font){const k=font+n;let t=this.tex.get(k);if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.font=font;g.textAlign='center';g.textBaseline='middle';
  const s=String(n);if(s.length>1)g.font=font.replace(/\d+px/,'78px');g.fillText(s,64,68);if(s==='6'||s==='9'){g.fillRect(40,110,48,7)}
  t=new this.T.CanvasTexture(c);t.colorSpace=this.T.SRGBColorSpace;t.anisotropy=4;this.tex.set(k,t);return t},
 die(d,look){const T=this.T,S=this.solid(d);if(!S)return null;const m=new T.Mesh(S.g,look.body),sz={4:1,6:1.3,8:1.1,10:1.2,12:1.35,20:1.05}[d]||1;// decal side in face radii: the number stays inside its face
  S.F.forEach((f,i)=>{const p=new T.Mesh(new T.PlaneGeometry(f.r*sz,f.r*sz),new T.MeshStandardMaterial({...look.num,map:this.label(i+1,look.font),transparent:true,alphaTest:.3,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
   const x=new T.Vector3().crossVectors(f.u,f.n);p.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,f.u,f.n));p.position.copy(f.c).addScaledVector(f.n,.004);m.add(p)});
  m.userData.F=S.F;return m},
 // the orientation that turns face `i` to the viewer with its number upright (plus a small seeded twist)
 rest(F,i,V,tw){const T=this.T,f=F[i],U=new T.Vector3(Math.sin(tw),Math.cos(tw),0);U.sub(V.clone().multiplyScalar(U.dot(V))).normalize();
  const Bs=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(f.u,f.n),f.u,f.n),Bd=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(U,V),U,V);
  return new T.Quaternion().setFromRotationMatrix(Bd.multiply(Bs.transpose()))},
 roll(ev,el){if(!this.T||!this.init()||!el)return false;const dice=ev.dice||[];const slots=[...el.querySelectorAll('.dd .die')];if(!dice.length||slots.length!==dice.length)return false;
  const look=this.look(document.documentElement.dataset.theme||'metaphor'),rnd=this.rng(ev),T=this.T,set={el,dice:[],t0:performance.now(),ev};
  for(let i=0;i<dice.length;i++){const d=+dice[i].d,r=+dice[i].r,m=this.die(d,look);if(!m||!(r>=1&&r<=m.userData.F.length)){if(m)m.children.forEach(c=>{c.geometry.dispose();c.material.dispose()});set.dice.forEach(x=>{this.scene.remove(x.m);x.m.children.forEach(c=>{c.geometry.dispose();c.material.dispose()})});return false}
   const ax=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize();set.dice.push({m,d,r,slot:slots[i],ax,spin:(5+rnd()*4)*Math.PI*(i%2?-1:1),tw:(rnd()-.5)*.5,dur:(typeof DRduration==='function'?DRduration(i):1100+i*140),dir:i%2?-1:1});this.scene.add(m)}
  el.classList.add('d3');this.sets.push(set);this.ensure();return true},
 ensure(){const cv=this.R.domElement;if(!cv.isConnected)document.body.append(cv);if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))},
 frame(now){this.raf=0;const T=this.T,W=innerWidth,H=innerHeight,cam=this.cam;if(this.R.domElement.width!==Math.round(W*this.R.getPixelRatio())||this.R.domElement.height!==Math.round(H*this.R.getPixelRatio())){this.R.setSize(W,H,false)}
  cam.aspect=W/H;cam.position.set(0,0,H/2/Math.tan(cam.fov*Math.PI/360));cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  for(const s of this.sets){const gone=!s.el.isConnected,exit=s.el.classList.contains('dr-exit');if(gone){s.dead=true;continue}
   for(const x of s.dice){const b=x.slot.getBoundingClientRect();if(b.width<2){x.m.visible=false;continue}x.m.visible=true;
    const R=b.height*.5,fx=b.left+b.width/2-W/2,fy=H/2-(b.top+b.height*.47),t=Math.min(1,(now-s.t0)/x.dur);
    // fall in from the upper side, two shrinking hops (same beats as the 2D roll), settle
    const hop=t<.42?(1-(t/.42)**2)*2.6:t<.61?Math.sin((t-.42)/.19*Math.PI)*.55:t<.78?Math.sin((t-.61)/.17*Math.PI)*.18:0,e=1-(1-t)**3;
    x.m.position.set(fx-x.dir*R*1.8*(1-e),fy+hop*R,0);const s0=R*(exit?Math.max(0,1-(now-(s.ex||(s.ex=now)))/260):1);x.m.scale.setScalar(Math.max(.001,s0));
    const V=new T.Vector3().subVectors(cam.position,x.m.position).normalize();if(!x.q||x.t1!==Math.round(fx)+','+Math.round(fy)){x.q=this.rest(x.m.userData.F,x.r-1,V,x.tw);x.t1=Math.round(fx)+','+Math.round(fy)}
    x.m.quaternion.copy(x.q).multiply(new T.Quaternion().setFromAxisAngle(x.ax,x.spin*(1-(1-(1-t)**2.2))*(t<1?1:0)))}}
  for(const s of this.sets.filter(s=>s.dead))for(const x of s.dice){this.scene.remove(x.m);x.m.children.forEach(c=>{c.geometry.dispose();c.material.dispose()})}
  this.sets=this.sets.filter(s=>!s.dead);if(!this.sets.length){this.end();return}
  this.R.render(this.scene,cam);this.raf=requestAnimationFrame(t=>this.frame(t))},
 end(){cancelAnimationFrame(this.raf);this.raf=0;this.R?.domElement.remove()},
 // for checks: the number on the face that looks at the viewer, per die
 state(){const T=this.T;return this.sets.map(s=>s.dice.map(x=>{const V=new T.Vector3().subVectors(this.cam.position,x.m.position).normalize();let bi=0,bd=-2;
  x.m.userData.F.forEach((f,i)=>{const dd=f.n.clone().applyQuaternion(x.m.quaternion).dot(V);if(dd>bd){bd=dd;bi=i}});return{d:x.d,r:x.r,face:bi+1,dot:+bd.toFixed(3)}}))}};
if(typeof DRbanner==='function'){const b0=DRbanner;DRbanner=function(ev,host){const r=b0.apply(this,arguments);
  try{if(VOL.fx!==false&&!DRreduced()){const el=host?.lastElementChild;if(D3.T)D3.roll(ev,el);else D3.load()}}catch(e){console.warn('dice3d',e)}return r}}
setTimeout(()=>{if(!matchMedia('(prefers-reduced-motion:reduce)').matches)D3.load()},1500);// fetch three.js early so the first roll already tumbles in 3D
/* ================= end 3D dice */
