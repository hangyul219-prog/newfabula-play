/* ================= pause menu scenery: drawn live in WebGL, no picture files */
// coordinates are the menu's own 1600×900 stage, so paint, light and gold line up with the DOM on top.
// T time · I entrance 0→1 · K spring angle and B light pulse, both kicked when the selection moves · Mo mouse −1…1
const PMGL=(()=>{
const HEAD=`precision highp float;uniform vec2 R;uniform float T,I,K,B;uniform vec2 Mo;
#define TAU 6.2831853
float h1(float n){return fract(sin(n*12.9898)*43758.547);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 stage(){float S=min(R.x/1600.,R.y/900.);vec2 p=(gl_FragCoord.xy-.5*R)/S;return vec2(p.x,-p.y)+vec2(800.,450.);}
`;
const INK=HEAD+`
// one loaded brush stroke. u runs 0 (start) → 1 (tip), v is −1…1 across the bristles. x = coverage, y = paint thickness
vec2 brush(float u,float v,float sd){float b=n2(vec2(u*5.+sd,v*13.+sd*7.))*.55+n2(vec2(u*11.+sd,v*41.+sd))*.45;
  float side=1.-smoothstep(.80,.98,abs(v)+(n2(vec2(u*24.,sd+sign(v)*9.))-.5)*.22);
  float dry=mix(-.25,1.02,pow(clamp(u,0.,1.),3.2));float tip=1.-smoothstep(.97,1.,u);
  return vec2(side*tip*smoothstep(dry-.10,dry+.10,b)*step(0.,u),b);}
float edge(float y){return mix(890.,660.,clamp(y/900.,-.1,1.1));}
// a mass of ink laid down stroke over stroke, each one pulled in from the left
vec2 mass(vec2 p,float sd,float far,float late){vec2 q=rot(.122)*(p-vec2(0.,450.))+vec2(0.,450.);float H=92.,id=floor(q.y/H);vec2 o=vec2(0.);
  for(int k=-1;k<=1;k++){float i=id+float(k),r=h1(i*1.7+sd),yc=(i+.5)*H+(h1(i+sd*3.)-.5)*26.;
    float L=edge(yc)+far+(r-.35)*150.+sin(T*.45+i*2.1+sd)*9.;float e=clamp((I*1.9-late-r*.35)*1.6,0.,1.);e=1.-pow(1.-e,3.);
    float x0=-330.;float u=(q.x-x0)/max(1.,(L-x0)*e);vec2 b=brush(u,(q.y-yc)/(H*.74),i*3.3+sd);if(b.x>o.x)o=b;}
  return o;}
vec2 enso(vec2 p,vec2 c,float r,float w,float a0,float span,float sd,float prog){vec2 q=p-c;float l=length(q),a=fract((atan(q.y,q.x)-a0)/TAU);
  float u=a/span/max(prog,.001);float wo=w*(.78+.3*sin(a*5.+sd));l+=sin(a*9.+sd)*7.;float hd=smoothstep(0.,.022+.05*n2(vec2((l-r)/wo*7.,sd)),a);vec2 o=brush(u,(l-r)/wo,sd);return a<span?vec2(o.x*smoothstep(.35,.65,hd),o.y):vec2(0.);}
float ring(float l,float r,float w){return 1.-smoothstep(w,w+1.2,abs(l-r));}
`;
const INKM=`void main(){vec2 p=stage();vec2 par=Mo*vec2(9.,6.);
  float fib=n2(p*vec2(.9,.12))*.5+n2(p*vec2(.1,1.1)+9.)*.5;float cl=fbm(p*.0042+vec2(T*.012,0.));
  vec3 paper=mix(vec3(.965,.905,.79),vec3(.90,.79,.64),smoothstep(.3,.8,cl));paper*=.955+.09*fib;paper=mix(paper,vec3(.93,.62,.49),.42*smoothstep(.42,.9,fbm(p*.0028+7.))*smoothstep(1000.,100.,p.y));
  vec3 col=paper;vec2 C=vec2(1165.,372.);vec2 q=p-C+par*.5;
  // red and teal paint wheels
  vec2 t=enso(p+par*1.4,C,452.,74.,2.2-T*.021-K*.5,.80,4.,clamp(I*1.5-.25,0.,1.));vec3 teal=mix(vec3(.05,.33,.33),vec3(.16,.60,.56),t.y);col=mix(col,teal,t.x*.95);
  vec2 r=enso(p+par*2.,C,300.,122.,-1.1+T*.034+K,.87,1.,clamp(I*1.5-.1,0.,1.));vec3 red=mix(vec3(.50,.03,.06),vec3(.93,.17,.17),r.y*1.1);red+=.22*smoothstep(.70,.95,r.y);
  float sh=enso(p+par*2.-vec2(7.,10.),C,300.,122.,-1.1+T*.034+K,.87,1.,clamp(I*1.5-.1,0.,1.)).x;col*=1.-.28*sh*(1.-r.x);col=mix(col,red,r.x);
  // engraved instrument over the paint: thin ink lines, two rings turning against each other
  float l=length(q);vec2 q1=rot(T*.03+K*.35)*q,q2=rot(-T*.045-K*.6)*q;float a1=atan(q1.y,q1.x),a2=atan(q2.y,q2.x);float ln=max(ring(l,176.,.7),max(ring(l,386.,.8),ring(l,398.,.5)));
  ln=max(ln,(1.-smoothstep(.0,.02,abs(fract(a1/TAU*72.)-.5)*TAU/72.*l*.05))*step(386.,l)*step(l,398.));
  for(int i=0;i<3;i++){vec2 e=rot(float(i)*1.0472)*q2;vec2 d=abs(e)-vec2(153.);float bx=max(d.x,d.y);ln=max(ln,1.-smoothstep(.6,1.7,abs(bx)));}
  ln=max(ln,ring(length(q2-vec2(176.,0.)),15.,.9));ln=max(ln,1.-smoothstep(5.,6.2,length(q1-vec2(0.,392.))));
  col=mix(col,mix(vec3(.10,.05,.04),vec3(1.,.94,.82),r.x),ln*.85*smoothstep(.45,.9,I));
  // splatter thrown off the brush
  for(int k=0;k<2;k++){float s=k==0?74.:31.;vec2 g=(p+par*2.)/s;vec2 id=floor(g);float z=h2(id+float(k)*31.);vec2 o=vec2(h2(id+3.),h2(id+8.))*.6+.2;float near=exp(-abs(length((id+.5)*s-C)-400.)*.016);vec2 dv=fract(g)-o;float da=atan(dv.y,dv.x);float d=length(dv)*(1.+.07*sin(da*3.+z*50.)+.05*sin(da*5.+z*90.));
    float sp=(1.-smoothstep(.0,.035,d-.2*z*z))*step(1.-near*.42,z);col=mix(col,z>.93?vec3(.05,.36,.36):vec3(.72,.07,.09),sp*smoothstep(.5,.8,I));}
  // black mass over red over teal
  vec2 m3=mass(p+par*.6,31.,150.,.36),m2=mass(p+par*.3,17.,78.,.20),m1=mass(p,5.,0.,0.);
  col=mix(col,mix(vec3(.04,.30,.31),vec3(.15,.58,.54),m3.y),m3.x);col*=1.-.35*mass(p-vec2(10.,12.),17.,78.,.20).x*(1.-m2.x);col=mix(col,mix(vec3(.52,.02,.05),vec3(.92,.15,.16),m2.y)+.18*smoothstep(.72,.95,m2.y),m2.x);
  vec3 ink=vec3(.030,.026,.028)+vec3(.050,.045,.048)*smoothstep(.45,.95,m1.y)*smoothstep(-100.,620.,p.x);col=mix(col,ink,m1.x);
  // torn scraps drifting across, two depths
  for(int k=0;k<2;k++){float fk=float(k),s=mix(230.,150.,fk);vec2 g=(p+par*(5.-2.*fk)+vec2(-T*mix(34.,19.,fk),-T*mix(20.,12.,fk)+sin(T*.5+p.x*.004)*16.))/s;vec2 id=floor(g);float z=h2(id+fk*17.);if(z>.70){vec2 f=(fract(g)-.5-(vec2(h2(id+5.),h2(id+6.))-.5)*.5)*s;float w=T*(.5+z)+z*40.;f=rot(w)*f;f.y/=max(.16,abs(cos(w*1.7)));
      float sz=mix(15.,8.,fk)*(.6+z*.7);float d=max(abs(f.x)*.72,abs(f.y)*1.25)+(n2(f*.35+z*90.)-.5)*5.;float c=1.-smoothstep(sz*.5-1.,sz*.5+.6,d);vec3 pc=z>.9?vec3(.97,.91,.80):z>.8?vec3(.86,.12,.14):vec3(.12,.50,.47);col=mix(col,pc*(.72+.35*abs(cos(w*1.7))),c*smoothstep(.6,1.,I));}}
  col+=(h2(gl_FragCoord.xy+fract(T))-.5)*.022;float vg=length((p-vec2(980.,430.))/vec2(1150.,800.));col*=1.-.32*smoothstep(.45,1.1,vg);gl_FragColor=vec4(col,1.);}`;
// ---- summoning: a magic circle opens on black water, light rises from it, rings turn around the core ----
const SUMMON=HEAD+`
const vec3 CO=vec3(.98,1.36,0.);
float al(float d,float w,float f){return (w/(w+f*.7))*(1.-smoothstep(w,w+f,abs(d)));}
// a rune: strokes picked from a small grid by its number
float rune(vec2 c,float id,float f){float d=9.;for(int i=0;i<5;i++){float k=float(i);if(h1(id*3.1+k*1.7)>.62)continue;vec2 a=vec2(floor(h1(id+k*2.3)*3.)-1.,floor(h1(id*1.3+k*4.1)*3.)-1.)*vec2(.30,.42),b=vec2(floor(h1(id*2.7+k*5.3)*3.)-1.,floor(h1(id*.7+k*7.9)*3.)-1.)*vec2(.30,.42);vec2 pa=c-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-3),0.,1.);d=min(d,length(pa-ba*h));}return al(d,.055,f);}
float poly(vec2 q,float r){vec2 k=abs(q);return max(k.x*.8660254+q.y*.5,-q.y)-r*.5;}
// the circle itself, unit radius. f = how much of it one pixel covers there
float sigil(vec2 q,float f,float op){float l=length(q);if(l>1.25)return 0.;float s=0.;float a=atan(q.y,q.x);float rv=smoothstep(op*1.35-.25,op*1.35-.45,l);
  s+=al(l-1.,.010,f)+al(l-.965,.003,f)+al(l-.80,.006,f)+al(l-.545,.005,f)+al(l-.20,.004,f);
  vec2 q1=rot(T*.10+K*.8)*q;float a1=atan(q1.y,q1.x);float n=30.,id=floor(a1/TAU*n);vec2 c=vec2((fract(a1/TAU*n)-.5)*TAU/n*l/.115,(l-.882)/.115);if(l>.80&&l<.965)s+=rune(c,mod(id,n)+2.,f/.115)*(.75+.8*pow(.5+.5*sin(a1*2.-T*1.4),6.));
  vec2 q2=rot(-T*.07-K*.5)*q;for(int i=0;i<2;i++){vec2 e=i==0?q2:-q2;s+=al(poly(e,.80),.0045,f);s+=al(poly(e,.725),.002,f)*.7;}
  for(int i=0;i<6;i++){vec2 e=q2-.80*vec2(sin(float(i)*1.0472),cos(float(i)*1.0472));float le=length(e);s=mix(s,0.,1.-smoothstep(.072,.074,le));s+=al(le-.074,.005,f)+al(le-.045,.002,f)+rune(e/.07,float(i)+40.,f/.07);}
  vec2 q3=rot(T*.16+K*1.2)*q;float a3=atan(q3.y,q3.x);s+=(1.-smoothstep(.15,.15+f*14.,abs(fract(a3/TAU*48.)-.5)))*step(.545,l)*step(l,.578)*.8;s+=al(l-.578,.002,f);
  float pt=abs(mod(a3+.3927,.7854)-.3927);s+=al(l*cos(pt)-(.50-1.05*l*sin(pt)),.004,f);
  return s*rv;}
float cloud(vec2 p){p=rot(.62)*p;float f=fbm(p+vec2(T*.010,0.));return fbm(p*1.7+f*2.2+vec2(-T*.006,T*.004));}
vec3 heaven(vec3 d){float up=max(d.y,0.);vec2 u=vec2(d.x/(d.z+.35),up/(d.z+.35));float c=cloud(u*vec2(1.9,3.6)+3.);vec3 s=mix(vec3(.004,.007,.028),vec3(.010,.020,.075),exp(-up*4.));
  vec3 L=normalize(CO-vec3(0.,1.02,-5.2));float g=max(dot(d,L),0.);float rim=smoothstep(.36,.62,c)*(1.-smoothstep(.60,.86,c));
  s+=vec3(.030,.065,.185)*smoothstep(.3,.75,c)+vec3(.13,.24,.52)*rim*pow(g,7.)*(1.2+B)*I;s+=vec3(.10,.05,.22)*rim*smoothstep(.0,.6,up)*.7;
  s+=vec3(.05,.12,.32)*pow(g,16.)*I;s+=vec3(.05,.12,.30)*exp(-up*16.)*(.25+pow(g,5.))*I;vec2 st=vec2(atan(d.x,d.z),d.y)*70.;vec2 id=floor(st);float z=h2(id);float dd=length(fract(st)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.7);s+=vec3(.75,.86,1.)*step(.86,z)*exp(-dd*dd*90.)*(.62+.38*sin(T*(1.+z)+z*80.))*(1.-smoothstep(.35,.6,c))*smoothstep(.02,.2,up);return s;}
// turning rings and the core
vec3 orbit(vec3 ro,vec3 rd,float tm){vec3 c=vec3(0.);for(int i=0;i<3;i++){float k=float(i);float r=.50+k*.21,b=T*(.34-k*.10)+k*2.1+K*(1.2-k*.3),m=1.12+.35*sin(T*.21+k*2.);vec3 n=vec3(sin(m)*cos(b),cos(m),sin(m)*sin(b));float dn=dot(n,rd);if(abs(dn)<.004)continue;float t=dot(CO-ro,n)/dn;if(t<0.||t>tm)continue;vec3 h=ro+rd*t-CO;float l=length(h);vec3 u=normalize(cross(n,vec3(.3,.1,1.))),w=cross(n,u);float a=atan(dot(h,w),dot(h,u)),f=t*.0014/max(abs(dn),.12);float s=al(l-r,.0075,f)*1.5+al(l-r-.045,.002,f);
      float nn=24.+k*8.,id=floor(a/TAU*nn);if(abs(l-r-.0)<.05&&k>0.)s+=0.;s+=al(l-r-.022,.010,f)*step(.5,fract(a/TAU*nn))*.8;float hd=fract((a-T*(.9-k*.2))/TAU);s*=.55+2.2*pow(hd,10.);s+=exp(-abs(l-r)*26.)*.07;float op=smoothstep(.35+k*.1,.7+k*.1,I);c+=mix(vec3(.45,.72,1.),vec3(1.,.90,.72),pow(hd,8.))*s*op;}
  vec3 o=CO-ro;float tc=dot(o,rd);if(tc>0.&&tc<tm+.6){float d=length(o-rd*tc);float pu=1.+.10*sin(T*1.7)+.9*B;float op=smoothstep(.2,.9,I);c+=(vec3(1.,.95,.86)*exp(-d*d*420.)*2.6+vec3(.42,.68,1.)*exp(-d*9.)*.52+vec3(.35,.30,.95)*exp(-d*2.9)*.15)*pu*op;}
  return c;}
// curtains of light standing on the rim of the circle
vec3 veil(vec3 ro,vec3 rd,float tm,float dz){float t0=2.9,t1=min(tm,8.4);if(t1<t0)return vec3(0.);const int N=30;float st=(t1-t0)/float(N);vec3 c=vec3(0.);float t=t0+st*dz;for(int i=0;i<N;i++){vec3 q=ro+rd*t;vec2 xz=q.xz-CO.xz;float l=length(xz);if(q.y>0.&&q.y<3.4&&l<2.6){float a=atan(xz.y,xz.x);float w=n2(vec2(cos(a),sin(a))*3.2+vec2(T*.10,q.y*.32-T*.22));float wv=1.66+.20*(w-.5);float d=exp(-pow((l-wv)/.15,2.));float s=n2(vec2(a*17.+w*3.,q.y*.5-T*.5));s=s*s*(.5+n2(vec2(a*46.,q.y*.9-T*.9)));float ht=mix(.55,2.1,n2(vec2(cos(a),sin(a))*2.1+T*.13));float fa=exp(-q.y/ht*2.1);c+=mix(vec3(.62,.30,1.),vec3(.22,.62,1.),fa)*d*s*fa*st;c+=vec3(.10,.20,.48)*exp(-l*2.6)*exp(-q.y*.55)*st*.22;}t+=st;}
  return c*4.4*smoothstep(.25,1.,I)*(1.+.8*B);}
void main(){vec2 p=stage();vec3 ro=vec3(Mo.x*.10,1.02-Mo.y*.05,-5.2);vec3 rd=normalize(vec3((p.x-800.)/900.,(322.-p.y)/900.,1.22));float dz=.25+.5*h2(gl_FragCoord.xy);
  float tf=rd.y<0.?-ro.y/rd.y:1e3;vec3 c;
  if(tf<60.){vec3 q=ro+rd*tf;vec2 g=q.xz;float fo=tf*.0011;vec2 e=vec2(.03+fo*2.,0.);float amp=.030*exp(-tf*.05);vec2 w1=g*3.1+T*vec2(.16,.10),w2=g*8.+T*vec2(-.21,.26);
    float rp=length(g-CO.xz);float n0=n2(w1)+.4*n2(w2),nx=n2(w1+e.xy*3.1)+.4*n2(w2+e.xy*8.),nz=n2(w1+e.yx*3.1)+.4*n2(w2+e.yx*8.);vec2 gr=vec2(nx-n0,nz-n0)/e.x*amp;gr+=normalize(g-CO.xz+1e-4)*.045*cos(rp*17.-T*3.2)*exp(-rp*.75)*(.35+1.6*B);
    vec3 N=normalize(vec3(-gr.x,1.,-gr.y));vec3 rr=reflect(rd,N);rr.y=abs(rr.y)+.002;float fr=.05+.95*pow(1.-max(dot(-rd,N),0.),4.);fr=mix(fr,1.,.22);
    c=(heaven(normalize(rr))+orbit(q,rr,1e3)*.9+veil(ro*vec3(1.,-1.,1.),normalize(rd*vec3(1.,-1.,1.)+vec3(gr.x,0.,gr.y)*.25),1e3,dz)*.9)*fr*.85;
    vec2 sg=(g-CO.xz+gr*.35)/1.66;float f=(fo/max(-rd.y,.05)*.55+fo)/1.66;float s=sigil(sg,f,smoothstep(.05,1.,I)),rl=length(sg);
    vec3 lc=mix(vec3(.75,.90,1.),vec3(.40,.66,1.),smoothstep(.2,1.,rl));float wv=exp(-pow((rl-fract(T*.22)*1.5)*7.,2.));c+=lc*s*(1.75+1.5*wv+1.8*B);c+=vec3(.05,.14,.42)*exp(-pow(max(rl-.2,0.),2.)*1.6)*(.42+.35*B)*I;c+=vec3(.12,.30,.80)*exp(-abs(rl-1.)*9.)*.20*I;
    c=mix(c,vec3(.010,.022,.075),1.-exp(-max(tf-7.,0.)*.05));c+=vec3(.05,.12,.30)*smoothstep(9.,60.,tf)*(.25+pow(max(dot(rd,normalize(CO-ro)),0.),5.))*I*.9;}
  else c=heaven(rd);
  c+=vec3(.05,.11,.26)*exp(-abs(rd.y)*42.)*(.3+pow(max(dot(rd,normalize(CO-ro)),0.),7.))*I;
  c+=orbit(ro,rd,tf)+veil(ro,rd,tf,dz);
  // sparks lifted off the water, warm against the blue
  for(int k=0;k<3;k++){float fk=float(k),s=mix(170.,52.,fk*.5);vec2 g=(p+Mo*(30.-fk*11.)+vec2(sin(T*.4+fk*2.+p.y*.006)*26.,T*(46.-fk*11.)))/s;vec2 id=floor(g);float z=h2(id+fk*9.);vec2 q=(fract(g)-.25-.5*vec2(h2(id+2.),h2(id+4.)))*s;float d=length(q*vec2(1.,.62)),r=mix(2.9,1.,fk*.5);float ne=exp(-pow((p.x-1000.)/520.,2.))*smoothstep(0.,520.,p.y+60.);
    c+=mix(vec3(1.,.62,.28),vec3(.60,.80,1.),step(.86,z))*step(.66,z)*(.55+.45*sin(T*(1.5+z*2.)+z*60.))*(exp(-d*d/(r*r))*1.3+.12*exp(-d/(r*4.)))*ne*I;}
  c*=1.-.40*smoothstep(.5,1.15,length((p-vec2(1000.,450.))/vec2(1150.,720.)));c*=1.45;c=c*(1.+c*.12)/(1.+c*.50);c=pow(c,vec3(.94,.97,1.));c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.016;gl_FragColor=vec4(c,1.);}`;
// ---- gilded instrument on dark leather ----
const GOLD=HEAD+`
float ln(float d,float w){return 1.-smoothstep(w,w+1.5,abs(d));}
float star(vec2 q,float n,float R0,float r0){float a=atan(q.x,-q.y),s=TAU/n;a=abs(mod(a+s*.5,s)-s*.5);vec2 e=length(q)*vec2(cos(a),sin(a));vec2 A=vec2(R0,0.),C=r0*vec2(cos(s*.5),sin(s*.5));vec2 d=normalize(C-A);return dot(e-A,vec2(-d.y,d.x));}
`,GOLDH=`const vec2 C0=vec2(800.,470.);
// height of the gilding: 0 leather … 1 raised gold. y = which part, for tint
float H(vec2 p){vec2 q=p-C0;float l=length(q),h=0.;vec2 a=rot(T*.030+K*.55)*q,b=rot(-T*.022-K*.9)*q,c=rot(T*.012)*q;float g=smoothstep(.15,.9,I);
  h=max(h,ln(l-418.,3.2));h=max(h,ln(l-404.,.8));h=max(h,ln(l-338.,2.2));h=max(h,ln(l-328.,.6));
  float an=atan(b.y,b.x);float tk=abs(fract(an/TAU*120.)-.5)*TAU/120.*l;h=max(h,(1.-smoothstep(.9,2.2,tk))*step(390.,l)*step(l,404.));float tk2=abs(fract(an/TAU*24.)-.5)*TAU/24.*l;h=max(h,(1.-smoothstep(1.4,2.8,tk2))*step(378.,l)*step(l,404.));
  // twelve little stars and moons between the rings
  float s=TAU/12.,id=floor(an/s+.5);vec2 e=rot(-id*s)*b;e-=vec2(362.,0.);if(mod(id,2.)<.5)h=max(h,smoothstep(-1.,1.2,star(rot(1.5708)*e,4.,15.,4.6)));else{h=max(h,(1.-smoothstep(9.,10.5,length(e)))*smoothstep(8.,9.5,length(e-vec2(5.,-3.))));}
  // eccentric orbit rings and their planets
  h=max(h,ln(length(a-vec2(58.,0.))-228.,2.4));h=max(h,ln(length(a+vec2(38.,46.))-262.,1.2));vec2 pl=a-vec2(58.,0.)-228.*vec2(cos(T*.16+K),sin(T*.16+K));h=max(h,1.4*sqrt(max(0.,1.-dot(pl,pl)/324.)));pl=a+vec2(38.,46.)-262.*vec2(cos(-T*.11+2.),sin(-T*.11+2.));h=max(h,1.2*sqrt(max(0.,1.-dot(pl,pl)/121.)));
  // compass rose, each ray split into a high and a low face
  float s2=star(rot(.3927)*c,8.,150.,46.);if(s2>-1.)h=max(h,.55*smoothstep(-1.,1.5,s2)+max(s2,0.)*.26);float s1=star(c,4.,212.,34.);if(s1>-1.)h=max(h,smoothstep(-1.,1.5,s1)*.8+max(s1,0.)*.34+4.*step(0.,s1)*smoothstep(-1.,1.5,s1));float bs=smoothstep(47.,44.,l);h=mix(h,1.2+ln(l-39.,2.)*1.2,bs);h=mix(h,2.+15.*sqrt(max(0.,1.-l*l/676.)),smoothstep(27.,25.5,l));
  // corner flourishes on the board
  vec2 m=vec2(800.-abs(p.x-800.),450.-abs(p.y-450.));h=max(h,max(ln(m.x-20.,1.4)*step(20.,m.y),ln(m.y-20.,1.4)*step(20.,m.x)));h=max(h,max(ln(m.x-30.,.5)*step(120.,m.y),ln(m.y-30.,.5)*step(120.,m.x)));h=max(h,ln(length(m-vec2(30.))-90.,1.5)*step(20.,m.x)*step(20.,m.y));h=max(h,smoothstep(-1.,1.2,star(m-vec2(62.),8.,30.,10.)));
  return h*g;}
`,GOLDM=`float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+vec2(h2(i+g),h2(i+g+19.))-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
float LH(vec2 p){return smoothstep(0.,.42,cell(p*.13+fbm(p*.03)*1.2))*.50+fbm(p*.012)*1.5+n2(p*.8)*.12;}
void main(){vec2 p=stage()+Mo*vec2(6.,4.);vec2 e=vec2(1.2,0.);float h=H(p),L=LH(p);vec2 dg=vec2(H(p+e.xy)-H(p-e.xy),H(p+e.yx)-H(p-e.yx)),dl=vec2(LH(p+e.xy)-L,LH(p+e.yx)-L);
  float m=smoothstep(.12,.5,h);float worn=smoothstep(.20,.42,fbm(p*.021+3.)+.10);m*=mix(.45,1.,worn);
  vec3 N=normalize(vec3(-mix(dl*1.25,dg*.95+dl*.16,m),1.));
  // two candles just out of frame, the flames never quite still
  float f1=.86+.10*n2(vec2(T*3.1,1.))+.08*n2(vec2(T*9.,5.)),f2=.84+.12*n2(vec2(T*2.7,8.))+.08*n2(vec2(T*8.,2.));
  vec3 c=vec3(0.);vec3 lea=mix(vec3(.085,.032,.014),vec3(.20,.080,.032),L*.55);
  vec3 au=mix(vec3(.83,.47,.12),vec3(1.,.78,.36),clamp(h,0.,1.));
  for(int i=0;i<3;i++){vec3 lp=i==0?vec3(1010.+22.*sin(T*1.3)+Mo.x*160.,120.+Mo.y*90.,430.):i==1?vec3(560.,900.+12.*sin(T*1.9),400.):vec3(800.+700.*sin(T*.32),450.+240.*cos(T*.43),420.);float pw=i==0?f1*1.75:i==1?f2*1.15:.42+.9*B;vec3 lc=i==2?vec3(1.,.86,.62):vec3(1.,.62,.27);
    vec3 D=lp-vec3(p,0.);float d2=dot(D,D);D=normalize(D);float at=pw*430000./(d2+90000.);float df=max(dot(N,D),0.);vec3 Hv=normalize(D+vec3(0.,0.,1.));float sp=max(dot(N,Hv),0.);
    c+=lc*at*mix(lea*df+vec3(.10)*pow(sp,18.)*.6,au*(df*.16+pow(sp,22.)*1.05+pow(sp,120.)*2.2),m);}
  float ao=m*0.+(1.-m)*smoothstep(0.,.5,max(H(p+vec2(-4.,-5.)),0.));c*=1.-.5*ao;
  // dust in the candlelight, some of it out of focus
  for(int k=0;k<3;k++){float fk=float(k),s=mix(250.,86.,fk*.5);vec2 g=(p+Mo*(40.-fk*13.)+vec2(sin(T*.25+fk*2.)*30.,T*(13.-fk*3.)))/s;vec2 id=floor(g);float z=h2(id+fk*13.);vec2 q=(fract(g)-vec2(.3)-.4*vec2(h2(id+2.),h2(id+4.)))*s;float d=length(q),r=mix(17.,1.7,fk*.5)*(.6+.6*z);float tw=.45+.55*sin(T*(.6+z)+z*50.);float bo=(1.-smoothstep(r-1.5,r+1.,d))*(k==0?.10+.10*smoothstep(r*.6,r,d):k==1?.22:.9);c+=vec3(1.,.70,.32)*step(.60,z)*max(tw,0.)*bo*smoothstep(.4,1.,I);}
  c*=1.-.62*smoothstep(1000.,120.,p.x)*smoothstep(1500.,0.,p.x);c*=1.-.45*smoothstep(.5,1.1,length((p-vec2(850.,450.))/vec2(1050.,720.)));c=c/(1.+c*.32);c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.014;gl_FragColor=vec4(c*smoothstep(0.,.35,I+.05),1.);}`;
// ---- victory ----
// ink: brush strokes burst out from behind the hero, the board side is swallowed by black
const VINK=INK+`void main(){vec2 p=stage();vec2 par=Mo*vec2(9.,6.);float fib=n2(p*vec2(.9,.12))*.5+n2(p*vec2(.1,1.1)+9.)*.5;
  vec3 col=mix(vec3(.975,.92,.81),vec3(.93,.82,.66),smoothstep(.3,.8,fbm(p*.0042)))*(.955+.09*fib);vec2 C=vec2(455.,455.);vec2 q=rot(T*.012+K*.12)*(p-C+par);float l=length(q);
  for(int lay=0;lay<2;lay++){float fl=float(lay),N=lay==0?19.:15.;float a=atan(q.y,q.x)/TAU*N+fl*.37;float id0=floor(a);
    for(int k=-1;k<=1;k++){float id=mod(id0+float(k),N);float r=h1(id*2.3+fl*11.),r2=h1(id*5.1+fl*3.);float ca=(id+.5-fl*.37+(r-.5)*.5)/N*TAU;vec2 e=vec2(cos(ca)*q.x+sin(ca)*q.y,-sin(ca)*q.x+cos(ca)*q.y);if(e.x<0.)continue;
      float g=clamp(I*2.2-.15-r*.4-fl*.15,0.,1.);g=1.-pow(1.-g,4.);float L=(lay==0?760.+520.*r2:430.+330.*r2)*g+sin(T*.7+id)*10.;float hw=(e.x*tan(3.14159/N)*(lay==0?1.05:.62)+10.);float u=(e.x-(lay==0?90.:150.))/max(L,1.);vec2 b=brush(u,e.y/hw,id*3.7+fl*50.);
      vec3 c=lay==0?mix(vec3(.62,.03,.07),vec3(.95,.18,.17),b.y):(r2>.70?mix(vec3(.04,.28,.29),vec3(.14,.58,.54),b.y):r2>.25?vec3(.045,.035,.04)+.05*b.y:mix(vec3(.90,.80,.62),vec3(1.,.95,.84),b.y));c+=(lay==0?.16:0.)*smoothstep(.72,.95,b.y);col=mix(col,c,b.x);}}
  vec2 r1=enso(p+par*1.6,C,318.,44.,-.6+T*.05+K*.6,.86,3.,clamp(I*1.8-.6,0.,1.));col=mix(col,vec3(.04,.03,.035)+.06*r1.y,r1.x);
  float dl=length(p+par*1.6-C);float lg=1.-smoothstep(.0,300.,dl);col=mix(col,vec3(1.,.96,.86),(1.-smoothstep(268.,276.,dl+(n2(p*.03)-.5)*16.))*.93*smoothstep(.25,.5,I));vec2 q1=rot(-T*.06)*(p+par*1.6-C);float ln=max(ring(dl,250.,.8),ring(dl,238.,.5));for(int i=0;i<4;i++){vec2 e=rot(float(i)*.7854)*q1;ln=max(ln,1.-smoothstep(.5,1.5,abs(max(abs(e.x),abs(e.y))-168.)));}col=mix(col,vec3(.72,.10,.12),ln*.55*smoothstep(.4,.7,I));
  for(int k=0;k<2;k++){float s=k==0?82.:36.;vec2 g=(p+par*2.)/s;vec2 id=floor(g);float z=h2(id+float(k)*31.);vec2 o=vec2(h2(id+3.),h2(id+8.))*.6+.2;vec2 dv=fract(g)-o;float da=atan(dv.y,dv.x);float d=length(dv)*(1.+.07*sin(da*3.+z*50.));float sp=(1.-smoothstep(0.,.035,d-.2*z*z))*step(.80,z)*smoothstep(285.,345.,dl);col=mix(col,z>.92?vec3(.05,.36,.36):z>.84?vec3(.05,.04,.045):vec3(.72,.07,.09),sp*smoothstep(.3,.5,I));}
  vec2 w=vec2(1530.-p.x,p.y);vec2 m2=mass(w+par*.3,17.,60.,.55),m1=mass(w,5.,0.,.35);col=mix(col,mix(vec3(.04,.30,.31),vec3(.15,.58,.54),m2.y),m2.x);col=mix(col,vec3(.030,.026,.028)+vec3(.045,.04,.043)*smoothstep(.45,.95,m1.y),m1.x);
  for(int k=0;k<3;k++){float fk=float(k),s=mix(210.,96.,fk*.5);vec2 g=(p+par*(5.-fk)+vec2(sin(T*.8+p.y*.006+fk)*24.,-T*mix(120.,62.,fk*.5)))/s;vec2 id=floor(g);float z=h2(id+fk*17.);if(z>.52){vec2 f=(fract(g)-.5-(vec2(h2(id+5.),h2(id+6.))-.5)*.5)*s;float wv=T*(1.6+z*2.)+z*40.;f=rot(wv*.6)*f;f.y/=max(.14,abs(cos(wv)));float sz=mix(17.,8.,fk*.5)*(.7+z*.5);float d=max(abs(f.x)*.62,abs(f.y)*1.15)+(n2(f*.3+z*90.)-.5)*3.;float c=1.-smoothstep(sz*.5-1.,sz*.5+.6,d);vec3 pc=z>.88?vec3(.98,.80,.36):z>.76?vec3(.97,.91,.80):z>.64?vec3(.90,.13,.15):vec3(.12,.55,.51);col=mix(col,pc*(.70+.38*abs(cos(wv)))*mix(1.,.42,smoothstep(780.,900.,p.x)),c*smoothstep(.45,.7,I));}}
  col+=(h2(gl_FragCoord.xy+fract(T))-.5)*.022;col+=vec3(1.,.9,.75)*exp(-I*9.)*.9;gl_FragColor=vec4(col,1.);}`;
// daybreak: the night sea of the menu at sunrise, the same circle now standing in the light
const VDAWN=SUMMON.slice(0,SUMMON.indexOf('float cloud('))+`
const vec2 S0=vec2(455.,545.);const float HZ=610.;
vec3 dawn(vec2 p){float y=clamp((HZ-p.y)/620.,0.,1.2);vec2 d=(p-S0)/900.;float ld=length(d);vec3 c=mix(vec3(1.,.55,.24),vec3(.72,.26,.34),smoothstep(0.,.24,y));c=mix(c,vec3(.20,.14,.40),smoothstep(.16,.58,y));c=mix(c,vec3(.035,.05,.20),smoothstep(.5,1.05,y));c*=.62+.5*exp(-ld*1.3);
  float near=1.+2.6*exp(-y*4.5);vec2 u=vec2(p.x*.0016*near+T*.012,y*3.4*near);u=rot(.10)*u;float w=fbm(u*1.6+4.);float cl=fbm(u*vec2(1.5,2.4)+w*1.7+vec2(0.,T*.006));float body=smoothstep(.44,.70,cl);float up=fbm(u*vec2(1.5,2.4)+w*1.7+vec2(0.,T*.006)-vec2(d.x*.10,.12));float lit=clamp((cl-up)*3.4+.42,0.,1.);
  vec3 cc=mix(vec3(.17,.08,.22),mix(vec3(1.,.46,.26),vec3(1.,.82,.52),exp(-ld*2.6)),lit*(.35+.9*exp(-ld*1.7)));c=mix(c,cc,body*.86);c+=vec3(1.,.72,.38)*smoothstep(.36,.50,cl)*(1.-smoothstep(.50,.62,cl))*exp(-ld*2.3)*.75;
  float a=atan(d.x,-d.y);float ray=n2(vec2(a*9.+T*.06,1.))*.6+n2(vec2(a*21.-T*.09,4.))*.4;c+=vec3(1.,.62,.28)*pow(ray,2.2)*1.35*exp(-ld*2.1)*(.75+.5*B)*I;
  c+=vec3(1.,.86,.60)*exp(-ld*7.5)*1.15*I+vec3(1.,.95,.82)*smoothstep(.074,.050,ld)*1.3*I;return c;}
void main(){vec2 p=stage()+Mo*vec2(7.,4.);vec3 c;float dy=p.y-HZ;
  if(dy<0.)c=dawn(p);else{float z=60./(dy+3.);vec2 g=vec2((p.x-S0.x)*z*.030,z*9.);float n0=n2(g*vec2(1.,2.2)+vec2(T*.5,T*1.1))+.5*n2(g*vec2(2.6,5.)+vec2(-T*.8,T*1.7));float wv=(n0-.75);vec2 rp=vec2(p.x+wv*(26.+dy*.34),HZ-dy*1.05-abs(wv)*(18.+dy*.55));c=dawn(rp)*mix(vec3(.80,.72,.86),vec3(.34,.30,.55),clamp(dy/290.,0.,1.));
    float gl=pow(clamp(n0*.80,0.,1.),7.)*exp(-abs(p.x-S0.x)/(70.+dy*1.1));c+=vec3(1.,.74,.40)*gl*3.6*I;c+=vec3(1.,.70,.42)*exp(-dy*.055)*.38;}
  vec2 q=(p-vec2(455.,455.)+Mo*vec2(8.,5.))/392.;float s=sigil(q,.0032,smoothstep(.1,1.,I));float rl=length(q);float sw=exp(-pow((rl-fract(T*.16)*1.6)*6.,2.));c+=mix(vec3(1.,.93,.78),vec3(1.,.74,.40),rl)*s*(.62+.7*sw+B)*.85;c+=vec3(1.,.62,.28)*exp(-abs(rl-1.)*10.)*.20*I;
  float sh=clamp(I*2.4,0.,2.4);c+=vec3(1.,.90,.70)*exp(-pow((rl-sh*1.9)*5.,2.))*max(0.,1.-I)*1.6;
  c*=1.-.74*smoothstep(690.,1010.,p.x+(p.y-450.)*-.12);
  for(int k=0;k<3;k++){float fk=float(k),s2=mix(150.,44.,fk*.5);vec2 g=(p+Mo*(30.-fk*11.)+vec2(sin(T*.5+fk*2.+p.y*.006)*28.,T*(58.-fk*14.)))/s2;vec2 id=floor(g);float z=h2(id+fk*9.);vec2 f=(fract(g)-.25-.5*vec2(h2(id+2.),h2(id+4.)))*s2;float d=length(f*vec2(1.,.7)),r=mix(3.4,1.1,fk*.5);c+=vec3(1.,.80,.46)*step(.60,z)*(.6+.4*sin(T*(1.5+z*2.)+z*60.))*(exp(-d*d/(r*r))*1.5+.14*exp(-d/(r*4.)))*I;}
  c=c*(1.+c*.10)/(1.+c*.42);c+=vec3(1.,.9,.7)*exp(-I*8.)*.8;c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.014;gl_FragColor=vec4(c,1.);}`;
// gilding: a laurel and a sunburst tooled into crimson leather
const VGILD=GOLD+`const vec2 C0=vec2(455.,455.);
float ves(vec2 p,float r,float d){p=abs(p);float b=sqrt(r*r-d*d);return (p.y-b)*d>p.x*b?length(p-vec2(0.,b)):length(p-vec2(-d,0.))-r;}
float H(vec2 p){vec2 q=p-C0;float l=length(q),h=0.;float g=smoothstep(.1,.7,I),g2=smoothstep(.25,1.,I);
  vec2 c=rot(T*.035+K*.5)*q;float R1=mix(360.,560.,g2);float s1=star(c,24.,R1,404.);if(s1>-1.&&l>392.)h=max(h,smoothstep(-1.,1.5,s1)+max(s1,0.)*.26);float s2=star(rot(.1309)*c,24.,mix(360.,478.,g2),398.);if(s2>-1.&&l>392.)h=max(h,.8*smoothstep(-1.,1.5,s2)+max(s2,0.)*.26);
  h=max(h,ln(l-390.,3.));h=max(h,ln(l-378.,.8));h=max(h,ln(l-272.,2.6));h=max(h,ln(l-262.,.7));
  // laurel: two branches meeting at the top, leaves in pairs
  float th=atan(abs(q.x),q.y);float grow=mix(0.,2.90,g2);float S=.148;h=max(h,ln(l-325.,1.6)*step(.10,th)*step(th,grow));
  for(int k=-1;k<=1;k++){float id=floor(th/S)+float(k);float ct=(id+.5)*S;if(ct<.16||ct>grow)continue;float sw=.92+.06*sin(T*1.1+id);vec2 cd=vec2(sin(ct),cos(ct));vec2 rel=vec2(abs(q.x),q.y)-cd*325.;vec2 e=vec2(dot(rel,cd),dot(rel,vec2(cd.y,-cd.x)));
    for(int j=0;j<2;j++){float sg=j==0?1.:-1.;vec2 f=rot(sg*.62*sw)*(e-vec2(sg*17.,8.));float d=ves(f,58.,48.);if(d<2.)h=max(h,.9*smoothstep(1.2,-1.,d)+min(-min(d,0.),7.)*.20-ln(f.x,.8)*.35*step(d,-2.));}}
  vec2 b=q-vec2(0.,330.);h=max(h,1.4*sqrt(max(0.,1.-dot(b,b)/324.)));h=max(h,smoothstep(-1.,1.2,star(q+vec2(0.,331.),5.,30.,12.))*(1.+max(star(q+vec2(0.,331.),5.,30.,12.),0.)*.16));
  vec2 m=vec2(800.-abs(p.x-800.),450.-abs(p.y-450.));h=max(h,max(ln(m.x-20.,1.4)*step(20.,m.y),ln(m.y-20.,1.4)*step(20.,m.x)));h=max(h,max(ln(m.x-30.,.5)*step(120.,m.y),ln(m.y-30.,.5)*step(120.,m.x)));h=max(h,ln(length(m-vec2(30.))-90.,1.5)*step(20.,m.x)*step(20.,m.y));h=max(h,smoothstep(-1.,1.2,star(m-vec2(62.),8.,30.,10.)));return h*g;}
`+GOLDM.replace('vec3(.085,.032,.014),vec3(.20,.080,.032)','vec3(.085,.010,.014),vec3(.23,.030,.036)').replace('vec3(1010.+22.*sin(T*1.3)+Mo.x*160.,120.','vec3(330.+22.*sin(T*1.3)+Mo.x*160.,60.').replace('vec3(560.,900.','vec3(760.,860.').replace('c*=1.-.62*smoothstep(1000.,120.,p.x)*smoothstep(1500.,0.,p.x);','c*=1.-.45*smoothstep(860.,1200.,p.x);c+=vec3(1.,.66,.24)*exp(-I*7.)*.8;');
const QV='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const DOWN='precision mediump float;uniform sampler2D X;uniform vec2 R;uniform float Th;void main(){vec2 u=gl_FragCoord.xy/R,e=.5/R;vec3 c=(texture2D(X,u+e).rgb+texture2D(X,u-e).rgb+texture2D(X,u+vec2(e.x,-e.y)).rgb+texture2D(X,u-vec2(e.x,-e.y)).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(Th,Th+.45,l),1.);}';
const BLUR='precision mediump float;uniform sampler2D X;uniform vec2 R,D;void main(){vec2 u=gl_FragCoord.xy/R;vec3 c=texture2D(X,u).rgb*.16;for(int i=1;i<7;i++){float f=float(i),w=.16*exp(-f*f*.075);c+=(texture2D(X,u+D*f/R).rgb+texture2D(X,u-D*f/R).rgb)*w;}gl_FragColor=vec4(c*.60,1.);}';
const ADD='precision mediump float;uniform sampler2D X;uniform vec2 R;uniform float G;void main(){gl_FragColor=vec4(texture2D(X,gl_FragCoord.xy/R).rgb*G,1.);}';
return{on:false,
  start(cv,theme){this.stop();const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)return false;
    if((gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)||{}).precision<23)return false;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)+gl.getAttachedShaders(p).map(x=>gl.getShaderInfoLog(x)).join());const u={};return{p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}};
    let main,dn,bl,ad;try{main=pr(QV,({ff:SUMMON,octo:GOLD+GOLDH+GOLDM,'v-metaphor':VINK,'v-ff':VDAWN,'v-octo':VGILD})[theme]||INK+INKM);if(!/metaphor$/.test(theme)){dn=pr(QV,DOWN);bl=pr(QV,BLUR);ad=pr(QV,ADD)}}catch(e){console.warn('pause menu scenery',e);return false}
    const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
    const full=dn&&tex(),q1=dn&&tex(),q2=dn&&tex(),fb=dn&&gl.createFramebuffer();let W=0,H=0,qw=0,qh=0;
    this.g={K:0,kv:0,B:0,mx:0,my:0,tx:0,ty:0};const g=this.g;let t0=performance.now(),last=t0,q=Math.min(devicePixelRatio||1,1.25),slow=0,cnt=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const q0=(P,w,h)=>{gl.useProgram(P.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.uniform2f(P.u('R'),w,h)},tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
    for(const P of[main,dn,bl,ad])if(P){gl.bindAttribLocation(P.p,0,'a');gl.linkProgram(P.p)}
    const size=()=>{const w=Math.max(2,Math.round(innerWidth*q)),h=Math.max(2,Math.round(innerHeight*q));if(w===W&&h===H)return;W=cv.width=w;H=cv.height=h;qw=Math.max(2,W>>2);qh=Math.max(2,H>>2);
      if(dn){gl.bindTexture(gl.TEXTURE_2D,full);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,W,H,0,gl.RGB,gl.UNSIGNED_BYTE,null);for(const t of[q1,q2]){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,qw,qh,0,gl.RGB,gl.UNSIGNED_BYTE,null)}}};
    const draw=(T,I)=>{size();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);
      q0(main,W,H);const U=main.u;gl.uniform1f(U('T'),T+40);gl.uniform1f(U('I'),I);gl.uniform1f(U('K'),g.K);gl.uniform1f(U('B'),g.B);gl.uniform2f(U('Mo'),g.mx,g.my);tri();
      if(dn){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,full);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,qw,qh);const to=t=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
        to(q1);q0(dn,qw,qh);gl.uniform1f(dn.u('Th'),({ff:.42,'v-ff':.74})[theme]||.52);tri();for(const w of[1,2.6])for(const[a,b,x,y]of[[q1,q2,w,0],[q2,q1,0,w]]){to(b);gl.bindTexture(gl.TEXTURE_2D,a);q0(bl,qw,qh);gl.uniform2f(bl.u('D'),x,y);tri()}
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindTexture(gl.TEXTURE_2D,q1);q0(ad,W,H);gl.uniform1f(ad.u('G'),({ff:.80,'v-ff':.42})[theme]||.62);tri()}};
    const step=dt=>{g.kv+=(-g.K*34-g.kv*5.2)*dt;g.K+=g.kv*dt;g.B*=Math.exp(-dt*3.4);g.mx+=(g.tx-g.mx)*Math.min(1,dt*5);g.my+=(g.ty-g.my)*Math.min(1,dt*5)};
    this.at=(T,I,o)=>{Object.assign(g,o||{});draw(T,I==null?Math.min(1,T/1.1):I)};this.step=step;
    if(calm){draw(6,1);this.on=true;this.re=()=>draw(6,1);addEventListener('resize',this.re);return true}
    const loop=now=>{if(!this.on)return;this.raf=requestAnimationFrame(loop);if(this.hold)return;const dt=Math.min(.05,(now-last)/1000),raw=now-last;last=now;
      // weaker machines: step the resolution down until it keeps up
      if(now-t0>1500){slow+=raw;if(++cnt===30){const a=slow/30;if(a>24&&q>.45)q=Math.max(.45,q*.8);slow=cnt=0}}
      step(dt);const T=(now-t0)/1000;draw(T,Math.min(1,T/1.1))};
    this.mv=e=>{g.tx=e.clientX/innerWidth*2-1;g.ty=e.clientY/innerHeight*2-1};addEventListener('mousemove',this.mv);this.gl=gl;this.on=true;this.raf=requestAnimationFrame(loop);return true},
  kick(d){const g=this.g;if(!g||!this.on)return;g.kv+=d*1.5;g.B=1},
  stop(){this.on=false;cancelAnimationFrame(this.raf);if(this.mv)removeEventListener('mousemove',this.mv);if(this.re)removeEventListener('resize',this.re);this.gl?.getExtension('WEBGL_lose_context')?.loseContext();this.gl=this.g=this.re=this.mv=null}}})();
