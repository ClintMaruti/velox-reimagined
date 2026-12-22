// The photographs, relit and repainted as you scroll. t = chapter + progress.
// Picture coordinates below are pixels of the 1344 x 768 original.
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));
// t, centre x, centre y, width shown (wide screens)
const WIDE = [[0, 648, 402, 1280], [.55, 622, 408, 1200], [1.15, 474, 335, 690], [1.8, 462, 330, 620], [2.3, 412, 388, 236], [2.55, 414, 384, 262], [2.85, 450, 392, 580], [3.25, 590, 408, 1150], [3.95, 600, 408, 1170], [4.5, 625, 400, 1240], [4.95, 575, 420, 1100], [5.15, 440, 490, 640], [5.29, 427, 513, 345], [5.42, 421, 523.5, 213], [5.65, 421, 523.5, 209], [6, 440, 523.5, 168]];
// t, centre x, centre y, height shown (phones)
const TALL = [[0, 428, 262, 1010], [.55, 428, 288, 960], [1.15, 420, 380, 640], [1.8, 424, 372, 600], [2.3, 421, 396, 172], [2.55, 421, 394, 186], [2.85, 414, 380, 560], [3.25, 418, 330, 876], [3.95, 418, 336, 862], [4.5, 420, 290, 956], [4.95, 421, 318, 900], [5.15, 421, 470, 520], [5.29, 421, 505.5, 263], [5.42, 421, 523.5, 133], [5.65, 421, 523.5, 133], [6, 428, 523.5, 131]];
// the opening shot: close on the bare wall while the strokes roll (wide, tall)
const OPEN = [[0, 452, 352, 560], [0, 424, 360, 600]];
// t, sky top, sky low, light, strength, cloud, rain, night, wet, softness of shadows
const SKY = [
  [0, '#2f74cf', '#dfeaf2', '#ffffff', 1, .3, 0, 0, 0, 0], [2.9, '#2f74cf', '#dfeaf2', '#ffffff', 1, .3, 0, 0, 0, 0], [4.02, '#1f66c8', '#cfe3f4', '#fff8ea', 1.1, .2, 0, 0, 0, 0], [4.12, '#1f66c8', '#cfe3f4', '#fff8ea', 1.1, .22, 0, 0, 0, 0],
  [4.2, '#6a84a6', '#c2ccd6', '#e4e9ef', .74, .82, 0, 0, 0, .6], [4.27, '#4d5d71', '#98a5b1', '#ccd6e1', .5, 1, .25, .04, .3, .9],
  [4.33, '#3a4859', '#808e9d', '#c1cddb', .38, 1, 1, .12, 1, 1], [4.47, '#3a4859', '#808e9d', '#c1cddb', .38, 1, 1, .12, 1, 1],
  [4.53, '#165ccc', '#f4e4c6', '#fff0d2', 1.2, .08, 0, 0, .3, 0], [4.6, '#165ccc', '#f6e2bc', '#ffeccb', 1.22, .06, 0, 0, .06, 0],
  [4.65, '#33559f', '#ff8a48', '#ffa766', .9, .5, 0, .12, .03, .25], [4.71, '#1b2f6c', '#e0704a', '#d5867c', .36, .45, 0, .5, .03, .7],
  [4.78, '#060d26', '#1b3068', '#5b78c0', .085, .35, 0, 1, .02, 1], [4.86, '#060d26', '#1b3068', '#5b78c0', .085, .35, 0, 1, .02, 1],
  [4.92, '#2a4a94', '#e6a883', '#c9a0a0', .4, .35, 0, .45, .02, .8], [5, '#3577cf', '#ffe3c4', '#fff0dc', .98, .3, 0, 0, 0, 0], [6, '#3577cf', '#ffe3c4', '#fff0dc', 1, .3, 0, 0, 0, 0]].map(k => k.map(v => typeof v === 'string' ? lin(v) : v));
const at = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; return i; };
const key = t => { const i = at(SKY, t), a = SKY[i], b = SKY[i + 1], f = ss(0, 1, (t - a[0]) / (b[0] - a[0])); return a.map((v, j) => Array.isArray(v) ? v.map((x, k) => x + (b[j][k] - x) * f) : v + (b[j] - v) * f); };
// monotone spline, so the camera glides through its marks and never overshoots
const glide = (K, t) => {
  const i = at(K, t), p1 = K[i], p2 = K[i + 1], p0 = K[i - 1], p3 = K[i + 2], d = p2[0] - p1[0], f = clamp((t - p1[0]) / d, 0, 1), sl = (a, b, j) => (b[j] - a[j]) / (b[0] - a[0]);
  return p1.map((v, j) => { const lim = (a, b) => a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b))); const s1 = sl(p1, p2, j), m1 = (p0 ? lim(sl(p0, p1, j), s1) : 0) * d, m2 = (p3 ? lim(s1, sl(p2, p3, j)) : 0) * d, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * v + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * p2[j] + (f3 - f2) * m2; });
};
const VERT = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;in vec2 q;out vec4 O;
uniform sampler2D house,m1,m2,room,m3;uniform vec4 view;uniform vec2 res,par;
uniform vec3 top,low,sun,cOld,cNew,cRoom;uniform float time,power,cloud,rain,night,wet,soft,stripe,skim,seal,dry,paint,swap,enter,silk,gloss,wetp,fall;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 li(vec3 c){return pow(c,vec3(2.2));}
vec2 uvOf(vec2 px){vec2 u=px/vec2(1344.,768.);u.x=abs(u.x);return clamp(u,vec2(0.),vec2(1.));}
float lanes(vec2 u,float p){float w=.42,x=u.x/w+(vn(vec2(u.y*3.,u.x))-.5)*.16;float i=floor(x);float st=i/15.*.62+h21(vec2(i,3.))*.12;float e=(8.3-u.y)/8.5+(vn(vec2(u.x*16.,u.y*3.))-.5)*.05;return S(0.,.012,(p-st)/.24-e)*step(.0001,p);}
float blockH(vec2 u){vec2 b=u/vec2(.44,.22);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);vec2 e=min(f,1.-f)*vec2(.44,.22);return S(.004,.016,min(e.x,e.y)+(vn(u*60.)-.5)*.006)*.6+fbm(u*19.)*.55;}
vec3 bead(vec2 u,float px){ // xy tilt, z cover
  vec3 o=vec3(0.);for(int i=0;i<3;i++){float sc=i==0?7.5:i==1?14.:27.;vec2 g=u*vec2(sc,sc*.84)+float(i)*7.3,c=floor(g);float hh=h21(c+3.7);if(hh<.44)continue;vec2 d=fract(g)-.5-(vec2(h21(c),h21(c+9.))-.5)*.44;float r=.09+.2*hh*hh;d/=r*vec2(1.,1.14);d.x*=1.+.14*d.y;float l=length(d);if(l<1.){float a=S(1.,1.-min(.9,3.*px*sc/r),l);if(a>o.z)o=vec3(d,a);}}return o;}
vec3 wallAt(vec2 u,float shade,vec3 light){
  float px=fwidth(u.y),gn=fbm(u*22.),big=fbm(u*.8+4.);
  vec2 b=u/vec2(.44,.22);b.x+=mod(floor(b.y),2.)*.5;vec2 id=floor(b),f=fract(b),e=min(f,1.-f)*vec2(.44,.22);float mort=1.-S(.006,.014+px,min(e.x,e.y)+(vn(u*60.)-.5)*.006);
  float near=1./(1.+px*px*2600.);float bump=(blockH(u)-blockH(u+vec2(.011,.011)))*near;
  vec3 c=mix(vec3(.25,.238,.215),vec3(.40,.38,.345),gn*.65+h21(id)*.4);c=mix(c,vec3(.44,.42,.38)*(.75+.35*gn),mort);c*=(.8+.36*big)*(1.+bump*.5);
  // three strokes of the logo
  for(int i=0;i<3;i++){float y0=.72+float(i)*2.42,k=(u.y-y0)/1.86,x0=.18+u.y*.23,en=mix(x0,7.4,clamp(stripe*1.7-float(i)*.35,0.,1.)*1.03),br=fbm(vec2(u.x*.9,u.y*24.+float(i)*9.)),eg=.03*(vn(vec2(u.x*5.,float(i)))-.5);
    float m=S(0.,.02,k+eg)*S(0.,.02,1.-k+eg)*S(0.,.05,u.x-x0+(br-.5)*.35)*S(0.,.08,en-u.x+(br-.5)*.9);m*=S(.15,.32,br+.3*S(4.,.2,u.x)+(1.-mort)*.1);
    vec3 s=i==0?vec3(.84,.075,.03):i==1?vec3(.98,.50,.01):vec3(.015,.44,.27);c=mix(c,s*(.8+.3*gn)*(1.+bump*.42)*(1.-.12*mort),m*.97);}
  // skim coat in trowel arcs
  vec2 tc=vec2(u.x*1.1,u.y*1.3);float arc=abs(fract(length(fract(tc)-vec2(.5,-.4))*3.+vn(floor(tc))*3.)-.5);
  float fr=u.x/6.4,edge=skim*1.5-.2-fr+(fbm(u*1.7)-.5)*.3+(arc-.25)*.05,sk=S(0.,.014,edge);
  vec3 pl=vec3(.66,.63,.565)*(.86+.2*fbm(u*2.3)+.05*arc)*(.96+.07*vn(u*vec2(4.,46.)));pl*=1.-.3*S(.09,.0,edge)*S(-.001,.02,edge);c=mix(c*(1.-.35*S(-.03,0.,edge)*step(edge,.0)),pl,sk);
  // sealer: wet, then beading
  float se=S(0.,.015,seal*1.35-.1-fr+(vn(vec2(u.y*2.4,1.))-.5)*.05+(vn(u*9.)-.5)*.012)*(1.-dry);
  if(se>.001){vec3 w=c*vec3(.60,.63,.66)+vec3(.05,.065,.085)*S(.35,.8,fbm(u*vec2(.7,.4)+2.));vec3 d=bead(u,px);float zoom=S(.016,.005,px);
    vec3 sh=bead(u+vec2(.012,.014),px);w*=1.-.34*sh.z*(1.-d.z)*zoom;float l=length(d.xy),lt=dot(d.xy,normalize(vec2(1.,1.)));
    vec3 drop=w*(1.02-.42*lt)+vec3(.55,.56,.55)*S(.15,1.,-lt)*S(1.02,.6,l)*.42+vec3(1.1)*S(.24,.08,length(d.xy-vec2(.36,.42)))-w*.35*S(.72,1.,l);w=mix(w,drop,d.z*zoom);c=mix(c,w,se);}
  float pm=lanes(u,paint),sw=lanes(u,swap);vec3 pc=mix(cOld,cNew,sw);
  float lx=fract(u.x/.42+(vn(vec2(u.y*3.,u.x))-.5)*.16),ridge=S(0.,.07,lx)*S(1.,.93,lx);
  pc*=.95+.05*fbm(u*2.)+(.045*vn(u*vec2(150.,110.))+.03*ridge+.02*vn(vec2(u.x*3.,u.y*40.)))*near;pc=mix(pc,pc*1.05+.012,.5);
  // fresh paint: darker and glossy, then it dries
  float fresh=max(wetp,gloss*sw)*pm;if(fresh>.001){float st=pow(vn(vec2(u.x*1.4+u.y*.5,u.y*.9)+time*.03),2.);pc=mix(pc,pc*.86,fresh*.6);pc+=fresh*(.035+.09*st)*(.6+.4*ridge);}
  c=mix(c,pc,pm);
  float run=wet*(.3+.7*S(.42,.62,vn(vec2(u.x*7.,u.y*.35-time*fall*.4))));c*=1.-.3*run;
  float riv=wet*rain*S(.74,.9,vn(vec2(u.x*22.,u.y*.55-time*fall*1.3)));
  return c*shade*light*1.02+run*low*.035+riv*(light*.06+low*.05);}
vec3 sky(vec2 px){float y=clamp((470.-px.y)/620.,0.,1.);vec3 c=mix(low,top,pow(S(0.,1.,y+.02),.7));vec2 p=vec2(px.x*.0031+time*.0025,(px.y+260.)*.0085);float n=fbm(p*vec2(1.,1.4)+fbm(p*2.)*.6);float m=S(.70-cloud*.42,.98-cloud*.28,n)*S(470.,300.,px.y);
  vec3 cc=mix(mix(low,top,.3)*mix(.9,.6,cloud),mix(vec3(1.),sun,.5)*min(power,1.)*.95+low*.12,S(.35,.9,fbm(p*1.7+.3))*(1.-cloud*.65));c=mix(c,cc,m*.85);
  vec2 g=px*.085,id=floor(g);float r=h21(id);c+=vec3(.8,.88,1.)*step(.955,r)*S(.2,0.,length(fract(g)-.5))*S(.6,1.,night)*(1.-m)*r*.8;return c;}
vec3 inside(vec2 px){ // the room photo fills the window opening
  vec2 u=(px-vec2(314.5,457.))/vec2(213.,133.);u=vec2(1.-u.x,mix(.5,u.y,.9));u=clamp(u,0.,1.);vec3 c=li(texture(room,u).rgb);float m=texture(m3,u).r;
  float L=dot(c,vec3(.2126,.7152,.0722))/.138;float det=mix(1.,L,.92);vec3 w=cRoom*det*.8;float warm=S(1.25,2.2,L);w*=mix(vec3(1.),vec3(1.12,1.,.8),warm);w*=1.+(.03*sin(time*.55)+.012*sin(time*1.3+1.))*warm+.01*sin(time*.4);
  float sheen=(S(.17,.0,abs(u.x-.215-(u.y-.4)*.06))*.11*S(.95,.3,u.y)+S(.2,.0,length((u-vec2(.777,.40))*vec2(1.3,1.)))*.17)*(.8+.3*vn(u*vec2(26.,16.)));w=mix(w*.97+.004,w+sheen,silk);return mix(c,w,m);}
void main(){
  vec2 s=vec2(q.x,1.-q.y);vec2 px=view.xy+(s-.5)*view.zw*vec2(-1.,1.); // the photo is shown mirrored
  // a little depth: near things slide further than far ones
  float d=texture(m2,uvOf(px)).g;px+=par*(d-.5)*(1.-enter);
  vec2 u=uvOf(px);vec3 ph=li(texture(house,u).rgb);vec3 M=texture(m1,u).rgb;if(px.x<0.)M.rg*=0.;float above=step(px.y,0.);M.b=max(M.b,above);
  vec3 light=sun*power;vec3 c=ph;float L=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,vec3(L)*vec3(.95,1.,1.06),soft*.35);
  float gnd=S(640.,665.,px.y);c*=1.-wet*.42*gnd;
  vec2 w=vec2(623.8-px.x,650.-px.y)/65.;float sh=texture(m2,u).b*1.25;sh=mix(sh,.93,soft*.8);
  vec3 lit=c*light;
  if(gnd>0.&&wet>.02){vec2 r=vec2(px.x+(vn(vec2(px.x*.12,px.y*.5+time))-.5)*7.,1300.-px.y*1.02);vec3 rf=vec3(0.);float mw=0.;for(int i=0;i<5;i++){vec2 k=uvOf(r+vec2(0.,float(i-2)*9.));vec3 m=texture(m1,k).rgb;rf+=mix(mix(li(texture(house,k).rgb),cNew*.9,m.r),low,m.b)*light+vec3(1.,.56,.22)*m.g*night*.5;}
    float pud=S(.4,.66,fbm(px*vec2(.012,.05)))*.55+.32;float pave=S(712.,722.,px.y)+S(560.,618.,px.x)*S(760.,745.,px.x);lit=mix(lit,rf/5.,clamp(wet*pud*clamp(pave,.12,1.)*gnd,0.,.86));}
  if(M.r>.002)lit=mix(lit,wallAt(w,sh,light),M.r);
  // lamps and windows after dark
  if(night>.01){float g=0.;vec2 a=px-vec2(234.,437.),b=px-vec2(594.,447.),e=px-vec2(645.,503.);
    g+=exp(-abs(a.x)/(12.+abs(a.y)*.34))*exp(-abs(a.y)/62.)*1.5+exp(-abs(b.x)/(12.+abs(b.y)*.34))*exp(-abs(b.y)/62.)*1.5+exp(-dot(e,e)/9000.)*1.1;
    vec3 base=mix(ph,wallAt(w,.95,vec3(1.)),M.r);float winl=0.;winl+=exp(-dot((px-vec2(421.,672.))*vec2(1.,2.2),(px-vec2(421.,672.))*vec2(1.,2.2))/16000.)*.8+exp(-dot((px-vec2(950.,660.))*vec2(1.,2.2),(px-vec2(950.,660.))*vec2(1.,2.2))/16000.)*.7;
    lit+=base*vec3(1.,.55,.22)*(g*(1.-M.b)+winl*gnd)*night*1.2;lit+=M.g*vec3(1.,.54,.21)*(.15+1.6*L)*night*1.35;}
  if(M.b>.002)lit=mix(lit,sky(px),M.b);
  // walk in through the living room window
  if(enter>0.){vec2 r=abs(px-vec2(421.,523.5))-vec2(106.5,66.5);float in_=S(.6,-.6,max(r.x,r.y));if(in_>0.){float glassy=1.-enter;vec3 rm=inside(px);lit=mix(lit,mix(rm*.8,rm,enter)+ph*light*.35*glassy,in_*S(0.,.55,enter));}}
  if(rain>.01){vec2 sc=vec2(gl_FragCoord.x/res.y,s.y);for(int i=0;i<4;i++){float k=float(i),z=26.+k*20.;vec2 g=vec2((sc.x+sc.y*.055)*z,sc.y*(1.5+k*.7)-time*(3.2-k*.5));g.y+=h21(vec2(floor(g.x),k))*7.;vec2 c2=floor(g);float r=h21(c2+k*31.);vec2 f=fract(g);float ln=S(.07,.0,abs(f.x-.5))*S(.0,.35,f.y)*S(.62,.4,f.y)*step(.45,r);lit+=vec3(.75,.84,.95)*ln*rain*fall*(.19-.035*k);}lit=mix(lit,low*.8,rain*.13*(1.-S(300.,760.,px.y)));}
  lit=max(lit,0.);vec3 over=max(lit-.8,0.);lit=min(lit,.8)+over/(1.+over*2.2);
  vec3 o=pow(lit,vec3(1./2.2));o+=(h21(gl_FragCoord.xy+fract(time)*60.)-.5)*.014;O=vec4(o,1.);}`;

export async function createFilm(canvas, opts = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.keep }); if (!gl) throw new Error('WebGL 2 is not available');
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const loc = {}, U = n => loc[n] ??= gl.getUniformLocation(P, n), f1 = (n, v) => gl.uniform1f(U(n), v), f2 = (n, x, y) => gl.uniform2f(U(n), x, y), f3 = (n, v) => gl.uniform3fv(U(n), v);
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + src)); i.src = src; });
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); void an;
  (await Promise.all(['house.jpg', 'm1.png', 'm2.png', 'room.jpg', 'm3.png'].map(n => load((opts.base ?? 'img/') + n)))).forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(U(['house', 'm1', 'm2', 'room', 'm3'][i]), i);
  });
  const still = !!opts.still, fall = opts.fall ?? (still ? 0 : 1);
  let w = 1, h = 1, time = 4, intro = still ? 1 : 0, open = still || opts.open === false ? 1 : 0, swap = 1, since = 99, cOld = lin('#FFC300'), cNew = cOld, cTo = cOld, skyRate = 14, roomC = lin('#0B8457'), roomTo = roomC, silk = 1, silkTo = 1, mx = 0, my = 0, sx = 0, sy = 0, sky;
  const mixK = (a, b, f) => a.map((v, j) => Array.isArray(v) ? v.map((x, k) => x + (b[j][k] - x) * f) : v + (b[j] - v) * f);
  return {
    size(W, H, pr) { w = W; h = H; canvas.width = Math.round(W * pr); canvas.height = Math.round(H * pr); gl.viewport(0, 0, canvas.width, canvas.height); },
    pointer(x, y) { mx = x; my = y; }, 
    // a new colour mid-stroke blends into the strokes under way, so the wall never snaps
    paint(hex) { cTo = lin(hex); if (still) { cOld = cNew = cTo; } else if (swap >= 1) { cOld = cNew; cNew = cTo; swap = since = 0; } }, room(hex) { roomTo = lin(hex); }, finish(s) { silkTo = s ? 1 : 0; },
    // skyT: light the scene as at another moment of the film, without moving the camera
    draw(t, dt, skyT) {
      if (!still) time += dt; intro = Math.min(1, intro + dt / 2.6); open = Math.min(1, open + dt / 4.4); swap = Math.min(1, swap + dt / 2.8); since += dt;
      const e = still ? 1 : 1 - Math.exp(-dt * 5); cNew = cNew.map((v, i) => v + (cTo[i] - v) * e); roomC = roomC.map((v, i) => v + (roomTo[i] - v) * e); silk += (silkTo - silk) * e; sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
      const asp = w / h, A = glide(WIDE, t), B = glide(TALL, t), k = clamp((1.25 - asp) / .5, 0, 1);
      // the opening: start close on the bare wall, then pull back once the strokes are on
      const close = (1 - ss(.3, 1, open)) * (1 - ss(0, .35, t));
      if (close > 0) [A, B].forEach((K, n) => { const O = OPEN[n]; K[1] += (O[1] - K[1]) * close; K[2] += (O[2] - K[2]) * close; K[3] = Math.exp(Math.log(K[3]) + (Math.log(O[3]) - Math.log(K[3])) * close); });
      let cx = A[1] + (B[1] - A[1]) * k, cy = A[2] + (B[2] - A[2]) * k, vh = Math.exp(Math.log(A[3] / asp) * (1 - k) + Math.log(B[3]) * k);
      const inn = ss(5.3, 5.42, t); if (inn > 0) { const m = Math.min(133, 213 / asp); vh = vh + (Math.min(vh, m) - vh) * inn; } let vw = vh * asp;
      cy = Math.min(cy, 764 - vh / 2); cx = clamp(cx, Math.min(672, vw / 2 + 6), Math.max(672, 1338 - vw / 2)); if (inn > 0) { cx += (clamp(cx, 314.5 + vw / 2, 527.5 - vw / 2) - cx) * inn; cy += (clamp(cy, 457 + vh / 2, 590 - vh / 2) - cy) * inn; }
      const drift = still ? 0 : 1; gl.uniform4f(U('view'), cx + Math.sin(time * .2) * vw * .002 * drift, cy, vw, vh); f2('res', canvas.width, canvas.height); f2('par', (sx * 13 + Math.sin(time * .2) * 3) * drift, sy * 6 * drift);
      // after a preview of the light, ease back to the film's own sky
      skyRate = skyT == null ? Math.min(14, skyRate + dt * 3) : 2.6;
      const goal = key(skyT ?? t); sky = !sky || still ? goal : mixK(sky, goal, 1 - Math.exp(-dt * skyRate));
      const s = sky; f3('top', s[1]); f3('low', s[2]); f3('sun', s[3]); ['power', 'cloud', 'rain', 'night', 'wet', 'soft'].forEach((n, i) => f1(n, s[4 + i]));
      f3('cOld', cOld); f3('cNew', cNew); f3('cRoom', roomC); f1('time', time); f1('stripe', 1 - Math.pow(1 - intro, 2.2)); f1('swap', swap); f1('silk', silk);
      f1('gloss', still ? 0 : Math.exp(-since / 2.4)); f1('wetp', still ? 0 : (t > 2.95 ? 1 - ss(3.25, 3.75, t) : 0)); f1('fall', fall);
      f1('skim', clamp((t - .85) / 1.05, 0, 1)); f1('seal', ss(2.0, 2.4, t)); f1('dry', ss(2.8, 3, t)); f1('paint', clamp((t - 2.95) / .5, 0, 1)); f1('enter', ss(5.06, 5.36, t)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
