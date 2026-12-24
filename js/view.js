// Pangaea Rising: the 3D world. Draws state, knows no rules. Everything here is procedural and original.
(function () {
'use strict';
const T3 = window.THREE, S3 = Math.sqrt(3);
const V = window.View = {};
if (!T3) { V.init = () => false; return; }

/* ---------- tunables ---------- */
const HX = [-1.95, -1.28, -.86, -.43, .07, .46, .92, 1.5, 2.05];   // world height of elev -4..4
const GRID = .15, PAD = 2.4;                                       // terrain sample spacing, margin round the map
const SUN = new T3.Vector3(-.74, .60, .34).normalize();
const PEOPLE = { crimson: ['#d63b34', 0], jade: ['#2f9468', 1], gold: ['#efb12c', 2], azure: ['#3f6fd1', 3] };
const EBB_MS = 4400;
const level = s => { const k = Math.max(1, Math.min(8, s + 4)); return (HX[k] + HX[k - 1]) / 2; };
const hOf = e => HX[Math.max(0, Math.min(8, e + 4))];

/* ---------- small helpers ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const rnd = (i, k) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const col = h => new T3.Color(h);
const C = h => { const c = col(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };   // sRGB hex -> linear GLSL
const lat = new Float32Array(4096); for (let i = 0; i < 4096; i++) lat[i] = rnd(i, 991) * 2 - 1;
function vn(x, y, o) { const X = Math.floor(x), Y = Math.floor(y); let f = x - X, g = y - Y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const h = (a, b) => lat[(Math.imul(a, 73) + Math.imul(b, 179) + o * 911) & 4095];
  const p = h(X, Y), q = h(X + 1, Y), r = h(X, Y + 1), s = h(X + 1, Y + 1); return p + (q - p) * f + (r - p) * g + (p - q - r + s) * f * g; }

/* ---------- module state ---------- */
let rend, scene, cam, sunL, canvas, W = 0, H = 0, N = 0, GW, GH, X0, Z0, st = null;
let hgt, carve, texH, texA, texB, texL, texF, texT, FW, FH, fogW, fogI, wI, wW;      // terrain fields
let A8, B8, L8, F8, T8, chunks = [], tierV = 2, tierPinned = false, lastSun = '';
let decor = {}, units = new Map(), unitMesh = {}, townMesh = null, propMesh = null, standMesh, gulls, puffs, mistShell, water;
let knownTown = new Set(), ownSeen, gsig = [], decorSig = '', townSig = '', propSig = '';
let mk = { selected: -1, reach: [], targets: [], path: [], sites: [], ebb: false };
let playing = false, rush = false, pendingSync = false, tweens = [], activeUntil = 0, lastRender = 0, chain = Promise.resolve();
const T = { x: 26, z: 16, span: 12 }, goal = { on: false, x: 0, z: 0, span: 0, t0: 0, ms: 1, x0: 0, z0: 0, s0: 0 }, vel = { x: 0, z: 0 };
const U = {   // shared uniforms
  uTime: { value: 0 }, uSea: { value: level(0) }, uNext: { value: level(-1) }, uWetTop: { value: -9 }, uWetAmt: { value: 0 }, uDrain: { value: 0 }, uEbb: { value: 0 },
  uNoise: { value: null }, uWave: { value: null }, uH: { value: null }, uA: { value: null }, uB: { value: null }, uL: { value: null }, uF: { value: null }, uT: { value: null },
  uFogMix: { value: 1 }, uMap: { value: new T3.Vector4() }, uFMap: { value: new T3.Vector4() }, uDim: { value: new T3.Vector2(30, 22) }, uHaze: { value: new T3.Vector2(30, 80) },
  uPeople: { value: [col('#fff'), col('#d63b34'), col('#2f9468'), col('#efb12c'), col('#3f6fd1')] }, uZoom: { value: 1 }, uPop: { value: new T3.Vector4(0, 0, 0, 1) }, uSunV: { value: SUN }, uGull: { value: 0 },
};
const wake = ms => { const t = performance.now() + (ms || 300); if (t > activeUntil) activeUntil = t; };
const cx = i => S3 * (i % W + .5 * ((i / W | 0) & 1)), cz = i => 1.5 * (i / W | 0);

/* ---------- noise textures ---------- */
function makeNoise() {
  const S = 256, d = new Uint8Array(S * S * 4), w = new Uint8Array(S * S * 4);
  const per = (x, y, p, o) => { const X = Math.floor(x), Y = Math.floor(y); let f = x - X, g = y - Y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const h = (a, b) => lat[(((a % p) + p) % p * 57 + ((b % p) + p) % p * 113 + o * 777) & 4095]; const a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), e = h(X + 1, Y + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + e) * f * g; };
  const fb = new Float32Array(S * S), wv = new Float32Array(S * S);
  const CELL = 9, pts = []; for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) pts.push(i + .12 + .76 * rnd(i, j + 50), j + .12 + .76 * rnd(i, j + 90));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, u = x / S, v = y / S;
    fb[k] = per(u * 4, v * 4, 4, 1) * .5 + per(u * 8, v * 8, 8, 2) * .28 + per(u * 16, v * 16, 16, 3) * .15 + per(u * 32, v * 32, 32, 4) * .09;
    wv[k] = per(u * 6 + fb[k] * .8, v * 6, 6, 5) * .6 + per(u * 13, v * 13 + fb[k], 13, 6) * .3 + per(u * 27, v * 27, 27, 7) * .12;
    const rp = Math.sin((v * 14 + u * 2 + fb[k] * 1.5) * 6.2832); let f1 = 9, f2 = 9; const cx_ = u * CELL, cy = v * CELL, I = Math.floor(cx_), J = Math.floor(cy);
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const ii = (I + a + CELL) % CELL, jj = (J + b + CELL) % CELL, q = (jj * CELL + ii) * 2; const dx = pts[q] - ii + I + a - cx_, dy = pts[q + 1] - jj + J + b - cy, e = Math.sqrt(dx * dx + dy * dy); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
    d[k * 4] = clamp(128 + fb[k] * 190, 0, 255); d[k * 4 + 1] = 128 + rp * 120; d[k * 4 + 2] = clamp((f2 - f1) * 330, 0, 255); d[k * 4 + 3] = clamp(128 + 90 * per(u * 64, v * 64, 64, 8) + 60 * (rnd(k, 3) - .5), 0, 255); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, r = y * S + (x + 1) % S, u = ((y + 1) % S) * S + x;
    w[k * 4] = clamp(128 + (wv[r] - wv[k]) * 1500, 0, 255); w[k * 4 + 1] = clamp(128 + (wv[u] - wv[k]) * 1500, 0, 255); w[k * 4 + 2] = clamp(128 + wv[k] * 170, 0, 255); w[k * 4 + 3] = d[k * 4 + 2]; }
  const mk_ = a => { const t = new T3.DataTexture(a, S, S, T3.RGBAFormat); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  U.uNoise.value = mk_(d); U.uWave.value = mk_(w);
}

/* ---------- shared GLSL ---------- */
const G_COMMON = `
uniform float uTime,uSea,uNext,uWetTop,uWetAmt,uDrain,uEbb,uFogMix,uZoom;uniform sampler2D uNoise,uWave,uF;uniform vec4 uMap,uFMap;uniform vec2 uHaze;
vec2 fogAt(vec2 p){vec4 f=texture2D(uF,(p-uFMap.xy)*uFMap.zw);vec2 r=mix(f.rg,f.ba,uFogMix);float n=texture2D(uNoise,p*.085+vec2(uTime*.004,-uTime*.003)).r-.5;return vec2(smoothstep(.36,.74,r.x+n*.42*(1.-abs(r.x*2.-1.))),smoothstep(.25,.75,r.y));}
vec3 mistAt(vec2 p){float a=texture2D(uNoise,p*.021+vec2(uTime*.0035,uTime*.0012)).r,b=texture2D(uNoise,p*.021+vec2(uTime*.0035,uTime*.0012)+vec2(.022,-.012)).r,c=texture2D(uNoise,p*.063-vec2(uTime*.005,0.)).r;
 float m=smoothstep(.25,.75,a*.72+c*.28);return mix(${C('#8fb6bd')},${C('#f3f1e4')},m)+vec3(1.,.90,.74)*(a-b)*.9;}
// mist colour as seen through this point, so raised ground melts into the mist behind it
vec3 mistSeen(vec3 w){float k=(uSea+.16-cameraPosition.y)/min(w.y-cameraPosition.y,-.01);return mistAt(cameraPosition.xz+(w.xz-cameraPosition.xz)*k);}
float cloudAt(vec2 p){return smoothstep(.50,.68,texture2D(uNoise,p*.0135+vec2(uTime*.0022,uTime*.0011)).r);}
vec3 hazeTo(vec3 c,float d){float h=smoothstep(uHaze.x,uHaze.y,d);return mix(c,${C('#d9e6e4')},h*.62);}
`;
const G_TILES = `
uniform sampler2D uT;uniform vec2 uDim;uniform vec3 uPeople[5];
ivec2 hexCell(vec2 p,out vec2 l){float r=p.y*.66666667,q=p.x*.57735027-r*.5;vec3 c=vec3(q,r,-q-r),rc=floor(c+.5),d=abs(rc-c);if(d.x>d.y&&d.x>d.z)rc.x=-rc.y-rc.z;else if(d.y>d.z)rc.y=-rc.x-rc.z;l=p-vec2(1.7320508*(rc.x+rc.y*.5),1.5*rc.y);return ivec2(rc.xy);}
ivec4 tileAt(ivec2 a){ivec2 o=ivec2(a.x+(a.y-(a.y&1))/2,a.y);if(o.x<0||o.y<0||o.x>=int(uDim.x)||o.y>=int(uDim.y))return ivec4(0);return ivec4(texelFetch(uT,o,0)*255.+.5);}
void ov(inout vec4 c,vec3 k,float m){float a=m+c.a*(1.-m);c.rgb=(k*m+c.rgb*c.a*(1.-m))/max(a,.001);c.a=a;}
float seg(vec2 p,vec2 b){float t=clamp(dot(p,b)/dot(b,b),0.,1.);return length(p-b*t);}
vec2 dirV(int k){float a=float(k-1)*1.0471976;return vec2(cos(a),sin(a))*.8660254;}
// everything the player reads off the ground: borders, reach, targets, path, sites, coming shoreline
void groundMarks(vec2 p,float h,float view,inout vec4 c){
 vec2 l;ivec2 id=hexCell(p,l);ivec4 t=tileAt(id);float px=fwidth(p.x)+fwidth(p.y);px=clamp(px*.6,.004,.08);
 int own=t.r&7;int g=t.g;float sel=float((t.r>>3)&1);float edge=9.,pulse=.5+.5*sin(uTime*3.2);
 float bE=9.,bT=0.,rE=9.;
 for(int k=0;k<3;k++){vec2 n=k==0?vec2(1.,0.):k==1?vec2(.5,.8660254):vec2(-.5,.8660254);float e=dot(l,n);float d=.8660254-abs(e);edge=min(edge,d);
  if((own>0||(g&1)==1)&&d<.62){ivec2 q=k==0?ivec2(1,0):k==1?ivec2(0,1):ivec2(-1,1);ivec4 o=tileAt(id+(e>0.?q:-q));if((o.r&7)!=own&&d<bE){bE=d;bT=dot(l,vec2(-n.y,n.x));}if((o.g&1)==0)rE=min(rE,d);}}
 float line=max(px,.018*uZoom);
 if(own>0&&bE<.6&&t.a>0){vec3 k=uPeople[own];ov(c,k,.34*smoothstep(.55,.05,bE)*view);
  ov(c,k*.35,.75*smoothstep(line*2.6,line*1.6,abs(bE-.07))*view);ov(c,mix(k,vec3(1.),.02),smoothstep(line*1.7,line*.9,abs(bE-.07))*view);
  float u=(fract(bT/.217+.5)-.5)*.217,v=bE-.07;float s;if(own==1)s=abs(u)*1.5+v-.13;else if(own==2)s=length(vec2(u*1.2,v-.03))-.075;else if(own==3)s=max(abs(u)-.05,v-.10);else s=abs(v-.075-.028*sin(u*29.))-.022;
  if(v>0.)ov(c,mix(k,vec3(1.),.02),smoothstep(px,-px,s)*view);}
 if((g&1)==1){ov(c,vec3(1.,.98,.86),.10+.05*pulse);float w=.030*uZoom+px;ov(c,${C('#0c4a55')},.55*smoothstep(w*2.2,w*1.3,rE));ov(c,vec3(1.),.95*smoothstep(w*1.2,w*.7,rE));ov(c,vec3(1.),.35*smoothstep(px*1.5,0.,edge-.012));
  float dt=length(l);if((g&14)==0){ov(c,${C('#0c4a55')},.5*smoothstep(.10+px,.10-px,dt));ov(c,vec3(1.),smoothstep(.07+px,.07-px,dt));}}
 if((g&8)==8){int lv=(g>>4)&3;float d=length(l);vec3 k=lv==3?${C('#ffd23f')}:lv==2?${C('#fff1b8')}:${C('#e9e4d8')};float q=.56+.02*pulse;
  ov(c,k,.20*smoothstep(q+px,q-px,d));ov(c,${C('#3b2a12')},.8*smoothstep(.055+px,.055-px,abs(d-q)));ov(c,k,smoothstep(.034+px,.034-px,abs(d-q)));
  for(int i=0;i<lv;i++){vec2 o=l-vec2((float(i)-float(lv-1)*.5)*.24,.0);float s=abs(o.x)+abs(o.y);ov(c,${C('#3b2a12')},smoothstep(.135+px,.135-px,s));ov(c,k,smoothstep(.095+px,.095-px,s));}}
 if((g&2)==2){float d=length(l),a=atan(l.y,l.x),q=.60-.05*pulse;ov(c,${C('#e0281e')},.30*smoothstep(q+px,q-px,d));
  float ring=abs(d-q)-.05;ov(c,${C('#4a0703')},smoothstep(.035+px,.035-px,ring));ov(c,${C('#ff3b2b')},smoothstep(px,-px,ring));
  float tk=max(abs(abs(sin(a*2.))*d)-.055,abs(d-q)-.17);if(abs(sin(a*2.))<.5){ov(c,${C('#4a0703')},smoothstep(.03+px,.03-px,tk));ov(c,vec3(1.,.95,.9),smoothstep(px,-px,tk));}}
 if((g&4)==4){int a=t.b/7,b=t.b-a*7;float d=9.,s=0.;if(a>0){vec2 v=dirV(a);d=seg(l,v);s=-dot(l,normalize(v));}if(b>0){vec2 v=dirV(b);float e=seg(l,v);if(e<d){d=e;s=dot(l,normalize(v));}}
  float dash=step(.36,fract(s/.2887-uTime*.9+.5));ov(c,${C('#0b3b45')},.75*smoothstep(.105+px,.105-px,d));ov(c,${C('#ffe25a')},dash*smoothstep(.062+px,.062-px,d));
  if(b==0){float r=length(l);ov(c,${C('#0b3b45')},smoothstep(.27+px,.27-px,r));ov(c,${C('#ffe25a')},smoothstep(.22+px,.22-px,r));ov(c,${C('#0b3b45')},smoothstep(.11+px,.11-px,r));}}
 if(sel>.5){float w=.045;float cor=smoothstep(.80,.88,max(max(abs(dot(l,vec2(0.,1.))),abs(dot(l,vec2(.866,.5)))),abs(dot(l,vec2(.866,-.5)))));float d=abs(edge-.10+.02*pulse);
  ov(c,${C('#ffe25a')},.10);ov(c,${C('#2b1a08')},.7*smoothstep(w*1.7+px,w*1.7-px,d));ov(c,mix(vec3(1.,.97,.85),${C('#ffd23f')},cor),smoothstep(w+px,w-px,d));}
 if(uEbb>.01){float hp=max(fwidth(h),.002);float in_=smoothstep(uNext-hp,uNext+hp,h)*smoothstep(uSea+.03,uSea-.03,h);
  float st=smoothstep(.40,.5,abs(fract((p.x+p.y)*1.25-uTime*.12)-.5)*1.0+.12);ov(c,${C('#f6d88c')},in_*(.50+.22*st)*uEbb*view);
  float e=abs(h-uNext)/hp;float dh=step(.3,fract((p.x-p.y*.6)*1.1+uTime*.25));float zz=smoothstep(uNext-.25,uNext,h)*step(h,uSea);
  ov(c,${C('#6b2a08')},.8*smoothstep(4.6,3.4,e)*uEbb*view*step(h,uSea));ov(c,${C('#ff8a3c')},smoothstep(3.0,1.9,e)*uEbb*view*step(h,uSea)*(.35+.65*dh));}
}`;
const bindU = sh => { for (const k in U) sh.uniforms[k] = U[k]; };

/* ---------- terrain material ---------- */
function terrainMat() {
  const m = new T3.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = sh => { bindU(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying vec3 vWN;varying float vMist;uniform sampler2D uF;uniform float uFogMix,uSea;uniform vec4 uFMap;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vec4 f0=texture2D(uF,(position.xz-uFMap.xy)*uFMap.zw);float kn=smoothstep(.0,.38,mix(f0.r,f0.b,uFogMix));transformed.y=mix(uSea+.16,position.y,kn);vWP=vec3(position.x,position.y,position.z);vMist=kn;vWN=normal;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying vec3 vWN;varying float vMist;uniform sampler2D uH,uA,uB,uL;uniform vec3 uSunV;
${G_COMMON}${G_TILES}
float gWet,gShade,gCloud,gPool,gSpec;vec2 gFog;vec3 gN;`)
    .replace('#include <color_fragment>', `
 vec2 p=vWP.xz,uv=(p-uMap.xy)*uMap.zw;float h=vWP.y;vec4 a=texture2D(uA,uv),b=texture2D(uB,uv),L=texture2D(uL,uv);float reef=L.b,silt=clamp(1.-dot(a,vec4(1.))-dot(b,vec4(1.))-reef,0.,1.);
 vec4 n1=texture2D(uNoise,p*.071),n2=texture2D(uNoise,p*.29+n1.r*.12),n3=texture2D(uNoise,p*1.07),rp=texture2D(uNoise,p*.52+n1.r*.35);gN=normalize(vWN);float slope=1.-gN.y;
 float g=n1.r*.6+n2.r*.4;vec3 bump=vec3(0.);
 float blade=n3.a;
 vec3 cM=mix(${C('#5f9a3c')},${C('#a3c257')},smoothstep(.3,.7,g));cM*=.80+.42*blade;cM=mix(cM,${C('#fff6d8')},smoothstep(.83,.90,n3.a*.6+n2.a*.45)*step(.52,n2.r)*.85);
 vec3 cS=mix(${C('#b39a4f')},${C('#8f9a55')},smoothstep(.42,.6,n2.r));cS=mix(cS,${C('#a4688a')},smoothstep(.62,.72,n2.r)*.55);cS*=.80+.38*n3.a;
 vec3 cD=mix(${C('#e3bf7c')},${C('#f5e0ab')},smoothstep(.1,.9,rp.g*.38+n1.r*.62));cD*=.92+.14*n3.r;
 vec3 cW=mix(${C('#3f6b33')},${C('#6f8a3c')},n2.r);cW*=.72+.45*n3.a;
 float ly=h*5.+n1.r*1.6+n2.r*.5;float band=smoothstep(.10,.46,abs(fract(ly)-.5));vec3 plain=${C('#f7f0de')}*(.86+.22*n3.r);vec3 chalk=mix(${C('#fffaec')},${C('#e6d6b8')},band*.6);chalk=mix(chalk,${C('#c2a987')},smoothstep(.43,.48,abs(fract(ly*.37+.2)-.5))*.5);chalk=mix(chalk,${C('#cfc6a0')},smoothstep(.55,.75,texture2D(uNoise,vec2(p.x*.5+p.y*.5,h*.10)).r)*.45);chalk*=.86+.22*n3.r;
 vec3 cC=mix(plain,${C('#c9cdb4')},smoothstep(.5,.66,n2.r)*.5);
 vec3 cU=mix(${C('#a98e6c')},${C('#dcc096')},smoothstep(.2,.8,rp.g*.35+n1.r*.65));cU=mix(cU,${C('#8f9a62')},smoothstep(.56,.70,n2.r)*.55);
 vec3 cK=mix(${C('#5d6a1f')},${C('#b3a33a')},smoothstep(.25,.8,texture2D(uNoise,p*vec2(.22,.9)+n1.r*.5).r));cK*=.78+.45*n3.a;
 float ck=texture2D(uNoise,p*.21).b,ck2=n2.b;vec3 cL=mix(${C('#d99f8c')},${C('#fffaf2')},smoothstep(.02,.20,ck)*(.75+.25*smoothstep(.0,.2,ck2)));
 float rc=texture2D(uNoise,p*.26+.3).b,r2=n3.b;vec3 cR=mix(${C('#a4553f')},mix(${C('#f08a5d')},${C('#f3c7a0')},smoothstep(.4,.65,n2.r)),smoothstep(.05,.4,rc));cR=mix(cR,${C('#3f9c92')},smoothstep(.58,.68,n1.a*.4+n2.r*.6)*.7);cR*=.75+.4*smoothstep(0.,.5,r2);
 vec3 cT=mix(${C('#b79f78')},${C('#d8c49b')},rp.g*.35+n1.r*.65);
 vec3 alb=cM*a.r+cS*a.g+cD*a.b+cW*a.a+cU*b.r+cK*b.g+cL*b.b+cC*b.a+cR*reef+cT*silt;
 float cliff=smoothstep(.20,.36,slope+(n2.r-.5)*.10);float shoreL=max(smoothstep(.34,.10,h-uSea+(n2.r-.5)*.16),.75*smoothstep(.12,.00,h+(n2.r-.5)*.16));
 vec3 sand=mix(${C('#e6c88d')},${C('#f3deac')},rp.g*.25+n1.r*.75);float land=clamp(dot(a,vec4(1.)),0.,1.);
 alb=mix(alb,sand,shoreL*land*(1.-cliff*.6)*(1.-a.b*.6));
 float old=smoothstep(-.30,-.10,h);vec3 rock=mix(mix(${C('#d2b98f')},${C('#bfa67c')},band),chalk,old);rock=mix(rock,${C('#6f7a3a')},(1.-smoothstep(.0,.10,abs(h+.24+(n2.r-.5)*.1)))*.55*step(uSea,-.3));
 alb=mix(alb,rock,cliff);
 float bare=1.-old;float rip=(rp.g-.5)*(a.b*.9+silt*.5+b.r*.55+shoreL*.4)*(1.-cliff);
 gWet=smoothstep(.115+.03*n2.r,.02,h-uSea)*(1.-.4*cliff);float fresh=smoothstep(uWetTop+.05,uWetTop-.12,h)*uWetAmt*bare;gWet=max(gWet,max(fresh,b.r*.42));
 gPool=smoothstep(.34,.52,L.a+(n2.r-.5)*.15)*clamp(b.r+fresh*1.2,0.,1.)*step(uSea,h)*(1.-cliff);
 alb*=mix(vec3(1.),vec3(.60,.58,.60),gWet*.85);gFog=fogAt(p);gCloud=cloudAt(p);gShade=L.r;
 alb*=mix(.55,1.,L.g);
 vec2 l0;hexCell(p,l0);float he=.8660254-max(max(abs(l0.x),abs(dot(l0,vec2(.5,.8660254)))),abs(dot(l0,vec2(-.5,.8660254))));alb*=1.-.11*smoothstep(.05,.0,he)*(1.-cliff)*land/uZoom;
 diffuseColor.rgb=alb;gSpec=rip;`)
    .replace('#include <normal_fragment_maps>', `
 {vec2 e=vec2(.02,0.);float q=texture2D(uNoise,p*.29+n1.r*.12+e.xy).r-n2.r,q2=texture2D(uNoise,p*.29+n1.r*.12+e.yx).r-n2.r;vec3 nn=normalize(gN+vec3(-q,0.,-q2)*(1.4+cliff*2.)+vec3(.03,0.,.20)*gSpec);gN=mix(nn,vec3(0.,1.,0.),gPool*.9);normal=normalize((viewMatrix*vec4(gN,0.)).xyz);}`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 float lit=gShade*(1.-.42*gCloud);reflectedLight.directDiffuse*=lit;`)
    .replace('#include <opaque_fragment>', `
 vec3 vd=normalize(cameraPosition-vWP);
 {float sp=pow(max(dot(reflect(-uSunV,gN),vd),0.),18.);float gl=smoothstep(.62,.86,n3.a*.55+texture2D(uWave,p*.9+uTime*.02).b*.5);outgoingLight+=vec3(1.,.9,.72)*(sp*.55+gl*.55*uWetAmt+gl*.10)*gWet*lit*step(uSea,h);
  vec3 sky=mix(${C('#2f9a9a')},${C('#8fd6cf')},smoothstep(.40,.80,texture2D(uWave,p*.13+uTime*.006).b));sky+=vec3(1.,.95,.8)*smoothstep(.80,.92,texture2D(uWave,p*1.1+uTime*.012).b);outgoingLight=mix(outgoingLight,sky*(.72+.28*lit),gPool*.84);outgoingLight+=smoothstep(.30,.36,L.a+(n2.r-.5)*.15)*(1.-smoothstep(.36,.44,L.a+(n2.r-.5)*.15))*b.r*vec3(.10,.08,.05);}
 float d=uSea-h;if(d>0.){vec2 cq=p*.33;float ca=min(texture2D(uNoise,cq+uTime*.011).b,texture2D(uNoise,cq*1.17-uTime*.009+.4).b);outgoingLight*=1.+1.15*pow(1.-clamp(ca*1.6,0.,1.),5.)*exp(-d*2.2)*smoothstep(0.,.12,d)*lit;
  float weed=smoothstep(.54,.66,n1.r*.5+n2.r*.5);outgoingLight=mix(outgoingLight,outgoingLight*${C('#8aa06a')},weed*.35);
  outgoingLight*=1.12*exp(-d*vec3(2.1,.32,.40));outgoingLight=mix(outgoingLight,mix(${C('#3cc3b4')},${C('#075a6c')},smoothstep(.15,1.30,d))*(.80+.2*lit),1.-exp(-d*1.75));}
 else{vec4 oc=vec4(outgoingLight,1.);groundMarks(p,h,gFog.x,oc);outgoingLight=oc.rgb;}
 float lum=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=mix(mix(vec3(lum),outgoingLight,.42)*vec3(.56,.62,.68)+.03,outgoingLight,gFog.y);
 outgoingLight=hazeTo(outgoingLight,length(cameraPosition-vWP));outgoingLight=mix(mistSeen(vec3(p.x,mix(uSea+.16,vWP.y,vMist),p.y)),outgoingLight,gFog.x);
 #include <opaque_fragment>`); };
  return m;
}

/* ---------- water, mist ---------- */
function waterMat() {
  return new T3.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vWP;uniform float uSea;void main(){vWP=vec3(position.x,uSea,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader: `varying vec3 vWP;uniform sampler2D uH;uniform vec3 uSunV;${G_COMMON}${G_TILES}
void main(){vec2 p=vWP.xz;vec2 f=fogAt(p);if(f.x<.01)discard;float h=texture2D(uH,(p-uMap.xy)*uMap.zw).r,d=uSea-h;if(d<-.05)discard;
 vec4 w1=texture2D(uWave,p*.105+vec2(uTime*.012,uTime*.006)),w2=texture2D(uWave,p*.27-vec2(uTime*.013,-uTime*.017)),w3=texture2D(uWave,p*.75+vec2(-uTime*.03,uTime*.025));
 float deep=smoothstep(.0,.7,d);vec2 s=((w1.rg-.5)*.9+(w2.rg-.5)*.8+(w3.rg-.5)*.45)*(.35+.65*deep);vec3 n=normalize(vec3(-s.x,1.6,-s.y)),v=normalize(cameraPosition-vWP);
 float cl=1.-.4*cloudAt(p);float fr=.04+.75*pow(1.-max(dot(n,v),0.),3.);vec3 hv=normalize(normalize(vec3(-.45,.75,-.62))+v);float sp=pow(max(dot(n,hv),0.),90.);
 float g1=texture2D(uWave,p*vec2(.55,1.25)+vec2(uTime*.021,uTime*.013)).b,g2=texture2D(uWave,p*vec2(.71,1.5)-vec2(uTime*.024,-uTime*.017)).b;float tw=smoothstep(.43,.54,g1*g2)*smoothstep(.40,.66,w1.b*.55+w2.b*.45);
 vec4 c=vec4(mix(${C('#9fdcd2')},${C('#cbe8ea')},fr),clamp(fr*.42+.02,0.,.42)*smoothstep(0.,.10,d));
 ov(c,${C('#0b6470')},.16*smoothstep(.55,.35,w1.b)*deep);ov(c,${C('#8fe0d4')},.16*smoothstep(.56,.72,w1.b*.6+w2.b*.4)*deep*cl);
 ov(c,vec3(1.,.96,.85),clamp(sp*.08+tw*.62,0.,.8)*cl*(.35+.65*deep)*mix(1.,.45,smoothstep(1.2,2.6,uZoom)));
 float lace=w2.a*.6+w3.a*.5;float n0=w1.b*2.2+w2.b*.7;float ph=fract(d*5.2+uTime*.11+n0*.45);float wave=smoothstep(.80,.97,ph)*smoothstep(1.,.985,ph)*smoothstep(.36,.10,d);
 float foam=smoothstep(.085+.03*sin(uTime*.9+n0*5.),.0,d);foam=max(foam*smoothstep(.95,.25,lace*(1.-foam*.8)),wave*smoothstep(.75,.30,lace)*.8);
 foam=max(foam,uDrain*smoothstep(.34,.02,d)*smoothstep(.70,.25,lace-.15+.4*fract(n0+uTime*.6)));
 ov(c,vec3(1.,1.,.97)*(.78+.22*cl),clamp(foam,0.,1.)*.94);
 groundMarks(p,h,f.x,c);
 float lum=dot(c.rgb,vec3(.3,.6,.1));c.rgb=mix(mix(vec3(lum),c.rgb,.42)*vec3(.56,.62,.68),c.rgb,f.y);c.rgb=hazeTo(c.rgb,length(cameraPosition-vWP));c.rgb=mix(mistSeen(vWP),c.rgb,f.x);
 c.a*=smoothstep(-.012,.012,d)*smoothstep(0.,.35,f.x);gl_FragColor=c;
 #include <colorspace_fragment>
}` });
}
function mistMat(shell) {
  return new T3.ShaderMaterial({ uniforms: U, transparent: !!shell, depthWrite: !shell,
    vertexShader: `varying vec3 vWP;uniform float uSea;void main(){vWP=vec3(position.x,uSea+${shell ? '.62' : '.16'},position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
    fragmentShader: `varying vec3 vWP;${G_COMMON}
void main(){vec2 p=vWP.xz;${shell ? `vec4 f=texture2D(uF,(p-uFMap.xy)*uFMap.zw);float k=mix(f.r,f.b,uFogMix);float n=texture2D(uNoise,p*.045+vec2(uTime*.007,uTime*.002)).r,m=texture2D(uNoise,p*.13-vec2(uTime*.006,0.)).r;float a=smoothstep(.80,.10,k+(n*.65+m*.35-.5)*1.1)*smoothstep(.36,.72,n*.7+m*.3)*.8;if(a<.01)discard;gl_FragColor=vec4(mistSeen(vWP),a);` : `gl_FragColor=vec4(mistAt(p),1.);`}
 #include <colorspace_fragment>
}` });
}

/* ---------- object material (trees, towns, units) ---------- */
function objMat(kind) {
  const m = new T3.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T3.DoubleSide }); m.defines = { ['K_' + kind]: 1 };
  m.onBeforeCompile = sh => { bindU(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aK;varying vec3 vWP;varying float vFlash;varying float vFol;uniform float uTime,uSea;uniform vec4 uPop;
#ifdef K_unit
attribute vec4 iA;attribute vec3 iC;
#endif`)
    .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef K_unit
 vColor.xyz=mix(vColor.xyz,iC*(.55+.9*vColor.xyz),aK.x);
#endif`)
    .replace('#include <begin_vertex>', `vec3 transformed=position;float kd=floor(aK.y+.001),ph=fract(aK.y)*6.2832;vFlash=0.;vFol=kd==7.?1.:kd>7.?2.:0.;vec3 org=vec3(0.);
#ifdef USE_INSTANCING
 org=instanceMatrix[3].xyz;
#endif
#ifdef K_unit
 float wk=iA.x+ph;if(kd==1.){float q=sin(wk);transformed.z+=(aK.z-transformed.y)*q*aK.w*iA.y;transformed.y+=max(0.,cos(wk))*.35*aK.w*(aK.z-transformed.y)*iA.y;}
 else if(kd==3.){transformed.z+=aK.w*iA.z;}else if(kd==4.){transformed.z+=(transformed.y-aK.z)*aK.w*iA.z;transformed.y-=abs(aK.w*iA.z)*.3*(transformed.y-aK.z);}
 else if(kd==6.){float q=sin(uTime*1.6+iA.x*1.2+ph);transformed.y+=abs(transformed.x)*q*aK.w*(.25+iA.y);transformed.z+=abs(transformed.x)*cos(uTime*1.6+iA.x*1.2+ph)*aK.w*(.25+iA.y);}
 if(kd<2.||kd==3.||kd==4.)transformed.y+=abs(sin(wk))*.035*iA.y+.007*sin(uTime*2.2+ph+org.x*3.)*step(.12,position.y);vFlash=iA.w;
#endif
 if(kd==2.){transformed.z+=sin(uTime*3.4+position.x*11.+position.y*5.+ph+org.x)*aK.w;transformed.x+=cos(uTime*2.6+position.y*7.+org.z)*aK.w*.4;}
 else if(kd==7.||kd==9.){float q=sin(uTime*1.25+org.x*.9+org.z*.6+position.y*2.)+.4*sin(uTime*2.7+org.x*3.);transformed.x+=q*aK.w*position.y;transformed.z+=q*aK.w*.5*position.y;}
 else if(kd==8.){float up=smoothstep(-.02,.30,uSea-org.y+.04);float q=sin(uTime*1.1+org.x*2.+position.y*6.);transformed.x+=q*.10*position.y*up+position.y*(1.-up)*.85;transformed.z+=(1.-up)*position.y*.4*sin(org.x*9.);transformed.y*=mix(.16,.85,up);}
#ifdef K_town
 {float q=smoothstep(1.2,.9,distance(position.xz,uPop.xy));transformed.y=mix(transformed.y,uPop.z+(transformed.y-uPop.z)*uPop.w,q);}
#endif`)
    .replace('#include <project_vertex>', `#include <project_vertex>
 {vec4 w=vec4(transformed,1.);
#ifdef USE_INSTANCING
 w=instanceMatrix*w;
#endif
 vWP=(modelMatrix*w).xyz;}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying float vFlash;varying float vFol;${G_COMMON}`)
    .replace('#include <normal_fragment_maps>', `if(vFol>1.5)normal=normalize((viewMatrix*vec4(-.35,1.,.25,0.)).xyz);else if(vFol>.5){vec4 q=texture2D(uNoise,vWP.xz*1.9+vWP.y*1.3);normal=normalize(normal+(vec3(q.r,q.a,q.g)-.5)*1.1);diffuseColor.rgb*=.72+.62*q.a*(.6+.8*q.r);}`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 float lit=1.-.42*cloudAt(vWP.xz);reflectedLight.directDiffuse*=lit;`)
    .replace('#include <opaque_fragment>', `vec2 fg=fogAt(vWP.xz);outgoingLight+=vFlash*vec3(1.,.75,.6);
 {float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=rim*vec3(.10,.10,.08)*lit;}
 float d=uSea-vWP.y;if(d>0.){outgoingLight*=exp(-d*vec3(2.1,.32,.40));outgoingLight=mix(outgoingLight,mix(${C('#3cc3b4')},${C('#075a6c')},smoothstep(.15,1.30,d)),1.-exp(-d*1.75));}
 float lum=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=mix(mix(vec3(lum),outgoingLight,.42)*vec3(.56,.62,.68)+.03,outgoingLight,fg.y);
 outgoingLight=hazeTo(outgoingLight,length(cameraPosition-vWP));outgoingLight=mix(mistSeen(vWP),outgoingLight,smoothstep(0.,.6,fg.x));
 #include <opaque_fragment>`); };
  return m;
}
/* ---------- model kit: primitives merged into one vertex format ---------- */
const _m = new T3.Matrix4(), _q = new T3.Quaternion(), _e = new T3.Euler(), _p = new T3.Vector3(), _s = new T3.Vector3(), _v = new T3.Vector3(), _n3 = new T3.Matrix3(), _c = new T3.Color();
const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = (() => { const g = f(); const n = g.index ? g.toNonIndexed() : g; return { p: n.attributes.position.array, n: n.attributes.normal.array }; })());
const BOX = () => geo('box', () => new T3.BoxGeometry(1, 1, 1).translate(0, .5, 0));
const CYL = (n, top) => geo('cyl' + n + '_' + top, () => new T3.CylinderGeometry(top, 1, 1, n, 1, false).translate(0, .5, 0));
const BALL = (w, h) => geo('ball' + w, () => new T3.SphereGeometry(1, w, h || Math.max(4, w * .6 | 0)));
const DOME = n => geo('dome' + n, () => new T3.LatheGeometry([[1, 0], [1.04, .18], [.98, .42], [.78, .70], [.46, .92], [.14, 1.06], [.05, 1.22], [0, 1.42]].map(a => new T3.Vector2(a[0], a[1])), n));
const ROOF = () => geo('roof', () => { const g = new T3.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.28, 1, 0], f = [.28, 1, 0]; g.setAttribute('position', new T3.Float32BufferAttribute([].concat(a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e), 3)); g.computeVertexNormals(); return g; });
const CLOTH = (a, b) => geo('cl' + a + b, () => new T3.PlaneGeometry(1, 1, a, b));
const SAIL = () => geo('sail', () => { const g = new T3.PlaneGeometry(1, 1, 5, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5; p.setXYZ(i, x * (1 - y * .55), y, .30 * Math.sin(y * 3.0) * (1 - 3 * x * x)); } g.computeVertexNormals(); return g; });
// a hull: rounded boat shape along z, open deck
const HULL = () => geo('hull', () => { const g = new T3.BufferGeometry(), v = [], S = 9, R = 6, P = (i, j) => { const t = i / S, a = Math.PI * j / R, w = Math.pow(Math.sin(Math.PI * Math.min(.97, t * .92 + .06)), .62), sh = 1 + .55 * Math.pow(Math.abs(t * 2 - 1), 2.6); return [Math.cos(a) * w * .5, sh - Math.sin(a) * (sh * .95) * (.35 + .65 * w), t - .5]; };
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); v.push(...a, ...c, ...b, ...a, ...d, ...c); } for (let i = 0; i < S; i++) { const q = k => { const a = P(k, 0), b = P(k, R); a[1] = b[1] = a[1] * .72; a[0] *= .92; b[0] *= .92; return [a, b]; }; const [a, b] = q(i), [c, d] = q(i + 1); v.push(...a, ...b, ...d, ...a, ...d, ...c); }
  g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
function smoothN(p, n, f) { for (let i = 0; i < p.length; i += 3) f(p, n, i); }
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.base = new T3.Matrix4(); this.stack = []; }
  push(x, y, z, ry, s, rx, rz) { this.stack.push(this.base.clone()); _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(s || 1)); this.base.multiply(_m); return this; }
  pop() { this.base = this.stack.pop(); return this; }
  // o: x y z, sx sy sz (or s), rx ry rz, k:[tint,kind,pivot,amp], hi: colour at the top
  add(g, color, o) { o = o || {}; const s = o.s || 1; _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _m.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e), _s.set(o.sx || s, o.sy || s, o.sz || s)); _m.premultiply(this.base); _n3.getNormalMatrix(_m);
    const a = col(color), b = o.hi ? col(o.hi) : null, k = o.k || [0, 0, 0, 0]; let lo = 1e9, hi = -1e9; for (let i = 1; i < g.p.length; i += 3) { if (g.p[i] < lo) lo = g.p[i]; if (g.p[i] > hi) hi = g.p[i]; }
    for (let i = 0; i < g.p.length; i += 3) { _v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const t = hi > lo ? (g.p[i + 1] - lo) / (hi - lo) : 1, ao = .74 + .26 * t; if (b) this.c.push(lerp(a.r, b.r, t), lerp(a.g, b.g, t), lerp(a.b, b.b, t)); else this.c.push(a.r * ao, a.g * ao, a.b * ao); this.k.push(k[0], k[1], k[2], k[3]); }
    return this; }
  box(c, x, y, z, sx, sy, sz, o) { return this.add(BOX(), c, Object.assign({ x, y, z, sx, sy, sz }, o)); }
  cyl(c, x, y, z, r, h, o) { o = o || {}; return this.add(CYL(o.n || 8, o.top === undefined ? 1 : o.top), c, Object.assign({ x, y, z, sx: r, sy: h, sz: r }, o)); }
  ball(c, x, y, z, r, o) { o = o || {}; return this.add(BALL(o.n || 8), c, Object.assign({ x, y, z, s: r }, o)); }
  // rod between two points
  rod(c, a, b, r, o) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz); return this.add(CYL((o && o.n) || 5, o && o.top !== undefined ? o.top : 1), c, Object.assign({ x: a[0], y: a[1], z: a[2], sx: r, sy: L, sz: r, ry: Math.atan2(dx, dz), rx: Math.atan2(h, dy) }, o)); }
  merge(o) { for (const f of ['p', 'n']) { } const M = this.base; _n3.getNormalMatrix(M); for (let i = 0; i < o.p.length; i += 3) { _v.set(o.p[i], o.p[i + 1], o.p[i + 2]).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z); _v.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z); } for (const x of o.c) this.c.push(x); for (const x of o.k) this.k.push(x); return this; }
  geom() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('aK', new T3.Float32BufferAttribute(this.k, 4)); return g; }
}
const PAL = { chalk: '#f3ead6', stone: '#d9cbb0', shade: '#b8a88c', wood: '#8a5f3a', dark: '#5a3d28', plank: '#b98a58', rope: '#d9c08a', copper: '#4fa58c', copperHi: '#8fd6b8', bronze: '#b87a3c', iron: '#6d7072', skin: '#c98d62', skin2: '#8f5b3c', cloth: '#efe3c6', straw: '#dcb865', leather: '#7a4a2c', white: '#fbf7ec' };
const TINT = [1, 0, 0, 0];

/* figures: ~.4 tall, facing +z. role adds gear */
function man(K, x, z, o) { o = o || {}; const ph = (o.ph || 0), s = o.s || 1, L = d => [0, 1 + ((ph + d) % 1) * .99, .17, .9]; K.push(x, 0, z, o.ry || 0, s);
  K.cyl(PAL.leather, -.038, 0, 0, .026, .17, { n: 6, k: L(0) }); K.cyl(PAL.leather, .038, 0, 0, .026, .17, { n: 6, k: L(.5) });
  const body = o.robe || '#ffffff', bt = o.robe ? [0, ph * .99, 0, 0] : [1, ph * .99, 0, 0];
  K.cyl(body, 0, .12, 0, .092, .20, { n: 9, top: .62, k: bt }); K.cyl(PAL.leather, 0, .195, 0, .076, .025, { n: 9, k: [0, ph * .99, 0, 0] });
  K.ball(o.dark ? PAL.skin2 : PAL.skin, 0, .375, 0, .056, { n: 8, k: [0, ph * .99, 0, 0] });
  const arm = (sx, to, k) => K.rod(body, [sx * .065, .295, 0], to, .023, { k: k || bt });
  if (o.role === 'spear') { const k = [0, 3 + ph * .99, 0, .16]; arm(1, [.095, .22, .09], [1, 3 + ph * .99, 0, .16]); arm(-1, [-.06, .23, .09]); K.rod(PAL.wood, [.10, .05, -.02], [.10, .66, .12], .010, { k }); K.add(CYL(4, 0), '#cfd4d2', { x: .10, y: .65, z: .117, sx: .022, sy: .10, sz: .022, rx: .22, k });
    K.add(CYL(12, .9), '#ffffff', { x: -.05, y: .23, z: .10, sx: .092, sy: .022, sz: .115, rx: 1.5, k: bt }); K.ball(PAL.bronze, -.05, .23, .125, .026, { n: 6, k: [0, ph * .99, 0, 0] }); K.add(DOME(8), PAL.bronze, { y: .375, sx: .064, sy: .062, sz: .064, k: [0, ph * .99, 0, 0] }); }
  else if (o.role === 'bow') { const k = [0, 3 + ph * .99, 0, -.03]; arm(-1, [-.05, .29, .15]); arm(1, [.04, .30, .05], [1, 3 + ph * .99, 0, -.09]); for (let i = 0; i < 6; i++) { const a = -1.15 + i * .383, b = a + .383, P = t => [-.05, .29 + Math.sin(t) * .19, .10 + Math.cos(t) * .10]; K.rod(PAL.dark, P(a), P(b), .011, { k }); } K.rod('#fff6dd', [-.05, .117, .14], [-.05, .463, .14], .004, { n: 3 }); K.rod(PAL.plank, [-.03, .29, .02], [-.05, .29, .24], .007, { n: 4, k: [0, 3, 0, .9] });
    K.cyl(PAL.leather, .05, .20, -.085, .028, .17, { n: 6, rx: -.25 }); K.cyl('#fff', .05, .36, -.12, .026, .03, { n: 5, rx: -.25 }); K.add(CYL(8, .15), '#ffffff', { y: .385, sx: .075, sy: .075, sz: .075, k: bt }); }
  else if (o.role === 'staff') { arm(1, [.11, .24, .06]); arm(-1, [-.10, .24, .05]); K.rod(PAL.wood, [.12, 0, .07], [.12, .56, .07], .011); K.ball(PAL.copperHi, .12, .59, .07, .035); K.add(CYL(9, .2), PAL.white, { y: .385, sx: .085, sy: .06, sz: .085 }); }
  else if (o.role === 'pack') { arm(1, [.09, .2, .05]); arm(-1, [-.09, .2, .05]); K.ball(PAL.straw, 0, .27, -.10, .075, { n: 7, k: [0, ph * .99, 0, 0] }); K.add(CYL(10, .3), PAL.straw, { y: .39, sx: .095, sy: .045, sz: .095, k: [0, ph * .99, 0, 0] }); }
  else if (o.role === 'scout') { arm(1, [.10, .23, .08]); arm(-1, [-.06, .36, .06]); K.rod(PAL.wood, [.11, 0, .09], [.11, .50, .09], .012); K.add(CLOTH(3, 3), '#ffffff', { x: 0, y: .22, z: -.10, sx: .17, sy: .26, rx: .28, k: [1, 2, 0, .012] }); K.add(CYL(8, .5), PAL.leather, { y: .39, sx: .07, sy: .05, sz: .07, k: [0, ph * .99, 0, 0] }); }
  else { arm(1, [.095, .19, .04]); arm(-1, [-.095, .19, .04]); K.ball(PAL.dark, 0, .39, -.008, .056, { n: 7, k: [0, ph * .99, 0, 0] }); }
  return K.pop(); }

/* marsh rider: a tall long-legged wading beast (our own invention: crest, shell-plated back) */
function strider(K, x, z, ph) { K.push(x, 0, z, 0, 1); const L = d => [0, 1 + ((ph + d) % 1) * .99, .42, .55];
  for (const [sx, sz, d] of [[-.07, .13, 0], [.07, .13, .5], [-.07, -.15, .5], [.07, -.15, 0]]) { K.rod('#6b4a35', [sx, .44, sz], [sx * 1.25, .22, sz + .05], .020, { k: L(d) }); K.rod('#8d6a4c', [sx * 1.25, .22, sz + .05], [sx * 1.3, .01, sz], .013, { k: L(d) }); K.add(CYL(6, .5), '#4a3426', { x: sx * 1.3, z: sz + .02, sx: .035, sy: .025, sz: .05, k: L(d) }); }
  K.ball('#9a7350', 0, .50, 0, .13, { n: 10, sx: .115, sy: .115, sz: .235, hi: '#c79a6c' }); K.rod('#a57c56', [0, .53, .18], [0, .78, .32], .050, { n: 7, top: .62 }); K.ball('#b58a60', 0, .81, .36, .055, { n: 8, sx: .045, sy: .045, sz: .085 });
  K.add(CLOTH(2, 4), PAL.straw, { x: 0, y: .74, z: .235, sx: .16, sy: .22, ry: 1.57, k: [0, 2, 0, .01] }); K.rod('#efe6d0', [.02, .85, .33], [.09, .97, .26], .010, { top: .2 }); K.rod('#efe6d0', [-.02, .85, .33], [-.09, .97, .26], .010, { top: .2 });
  K.add(CYL(10, .7), '#ffffff', { x: 0, y: .555, z: -.01, sx: .115, sy: .05, sz: .15, k: TINT }); K.add(CLOTH(2, 2), '#ffffff', { x: .118, y: .47, z: -.01, sx: .22, sy: .17, ry: 1.57, k: [1, 2, 0, .008] }); K.add(CLOTH(2, 2), '#ffffff', { x: -.118, y: .47, z: -.01, sx: .22, sy: .17, ry: 1.57, k: [1, 2, 0, .008] });
  K.push(0, .52, -.02, 0, .92); K.cyl('#ffffff', 0, .08, 0, .085, .19, { n: 8, top: .62, k: TINT }); K.ball(PAL.skin2, 0, .335, 0, .054); K.add(DOME(8), PAL.bronze, { y: .335, sx: .062, sy: .066, sz: .062 }); K.rod('#ffffff', [.06, .25, 0], [.12, .18, .10], .022, { k: TINT }); K.rod(PAL.wood, [.13, .06, -.20], [.13, .40, .50], .011, { k: [0, 3, 0, .18] }); K.add(CYL(4, 0), '#d5d9d6', { x: .13, y: .395, z: .49, sx: .024, sy: .11, sz: .024, rx: 1.12, k: [0, 3, 0, .18] }); K.pop();
  return K.pop(); }

function mast(K, x, z, h, w, o) { o = o || {}; K.cyl(PAL.dark, x, .1, z, .018, h, { n: 6 }); K.add(SAIL(), '#ffffff', { x, y: .1 + h * .20, z: z + .02, sx: w, sy: h * .74, sz: w * 1.1, k: [o.tint === undefined ? 1 : o.tint, 2, 0, .012] }); K.rod(PAL.wood, [x - w * .52, .1 + h * .21, z + .02], [x + w * .52, .1 + h * .21, z + .02], .012); if (o.stripe) { K.add(SAIL(), PAL.white, { x, y: .1 + h * .42, z: z + .035, sx: w * .84, sy: h * .16, sz: w * .4, k: [0, 2, 0, .012] }); } }

const UNITS = {
  skiff(K) { K.add(HULL(), '#9a6a40', { y: -.03, sx: .34, sy: .17, sz: .92, hi: '#d9a769' }); K.box('#ffffff', 0, .115, -.36, .2, .02, .12, { k: TINT }); mast(K, 0, .06, .92, .52, { stripe: 1 }); K.add(CLOTH(4, 1), '#ffffff', { x: .11, y: 1.06, z: .06, sx: .22, sy: .08, k: [1, 2, 0, .035] }); man(K, .02, -.26, { ph: .2, s: .72, role: 'none' }); K.rod(PAL.wood, [.1, .22, -.38], [.16, -.06, -.58], .014); },
  wader(K) { man(K, -.16, .10, { ph: .1, role: 'scout', s: 1.12 }); man(K, .17, -.05, { ph: .55, role: 'scout', dark: 1, s: 1.06 }); },
  barge(K) { K.add(HULL(), '#8a5f3a', { y: -.05, sx: .60, sy: .24, sz: 1.15, hi: '#c8935a' }); K.box(PAL.plank, 0, .13, -.18, .36, .19, .36); K.add(CYL(12, 1), '#ffffff', { x: 0, y: .31, z: -.36, sx: .19, sy: .36, sz: .13, rx: 1.5708, k: [.85, 0, 0, 0] }); for (const [x, z, s] of [[-.13, .36, .07], [.12, .32, .085], [.0, .43, .06]]) K.box(PAL.straw, x, .13, z, s * 1.6, s * 1.5, s * 1.5, { ry: x * 3 }); K.cyl(PAL.bronze, -.15, .13, .16, .05, .11, { n: 8 }); mast(K, 0, .10, .78, .62, { tint: 0 }); man(K, .15, .14, { ph: .3, s: .7, role: 'pack' }); },
  wagon(K) { K.box(PAL.wood, 0, .15, -.10, .32, .11, .54); K.add(CYL(12, 1), PAL.cloth, { x: 0, y: .25, z: -.36, sx: .175, sy: .50, sz: .20, rx: 1.5708 }); K.add(CYL(12, 1), '#ffffff', { x: 0, y: .252, z: -.22, sx: .182, sy: .10, sz: .207, rx: 1.5708, k: TINT }); for (const x of [-.19, .19]) for (const z of [-.28, .10]) { K.add(CYL(12, 1), PAL.dark, { x: x - .015, y: .11, z, sx: .115, sy: .035, sz: .115, rz: -1.5708 }); K.ball(PAL.rope, x + (x > 0 ? .02 : -.02), .11, z, .03, { n: 6 }); } K.rod(PAL.wood, [0, .15, .15], [0, .17, .46], .014); man(K, -.10, .42, { ph: .0, role: 'pack' }); man(K, .11, .46, { ph: .5, role: 'pack', dark: 1 }); man(K, .33, -.10, { ph: .3, role: 'staff', robe: PAL.cloth, s: .95 }); },
  spear(K) { let i = 0; for (const [x, z] of [[-.27, .15], [0, .21], [.27, .15], [-.14, -.12], [.14, -.12]]) man(K, x, z, { role: 'spear', ph: (i++ * .37) % 1, dark: i % 2 }); },
  slinger(K) { let i = 0; for (const [x, z] of [[-.23, .10], [.05, .20], [.26, -.02], [-.04, -.18]]) man(K, x, z, { role: 'bow', ph: (i++ * .41) % 1, dark: i % 2 }); },
  strider(K) { strider(K, -.19, .10, 0); strider(K, .20, -.12, .45); },
  raft(K) { K.add(HULL(), '#6f4630', { y: -.07, sx: .56, sy: .32, sz: 1.45, hi: '#a8703f' }); K.add(HULL(), '#ffffff', { y: .10, sx: .585, sy: .13, sz: 1.47, k: TINT }); K.box(PAL.plank, 0, .22, -.50, .30, .15, .24); mast(K, 0, .20, 1.02, .66, { stripe: 1 }); mast(K, 0, -.28, .82, .50, {}); K.add(CYL(5, 0), PAL.bronze, { x: 0, y: .05, z: .68, sx: .065, sy: .30, sz: .055, rx: 1.45 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.rod(PAL.rope, [s * .24, .13, .28 - i * .18], [s * .56, -.03, .22 - i * .18], .012, { n: 4, k: [0, 6, 0, .10] }); K.box(PAL.dark, 0, .20, .42, .12, .05, .12); K.rod(PAL.wood, [-.15, .29, .46], [.15, .29, .46], .016); K.rod(PAL.bronze, [0, .28, .34], [0, .29, .62], .013, { k: [0, 3, 0, .2] }); },
  crab(K) { // siege engine: wide wheeled frame with a swinging arm
    for (const x of [-.22, .22]) { K.box(PAL.wood, x, .14, 0, .06, .08, .84); K.rod(PAL.wood, [x, .18, .20], [x, .58, .0], .032); K.rod(PAL.wood, [x, .18, -.24], [x, .58, .0], .032); for (const z of [-.30, .30]) { K.add(CYL(14, 1), PAL.dark, { x: x + (x > 0 ? .04 : -.09), y: .15, z, sx: .155, sy: .05, sz: .155, rz: -1.5708 }); K.add(CYL(10, 1), PAL.bronze, { x: x + (x > 0 ? .055 : -.105), y: .15, z, sx: .05, sy: .05, sz: .05, rz: -1.5708 }); } } for (const z of [-.36, 0, .36]) K.box(PAL.plank, 0, .16, z, .44, .05, .07); K.rod(PAL.bronze, [-.26, .57, 0], [.26, .57, 0], .034);
    const k = [0, 4, .57, 1.5]; K.rod(PAL.plank, [0, .36, .22], [0, .98, -.36], .032, { k }); K.ball(PAL.iron, 0, .35, .25, .10, { k, n: 8 }); K.ball(PAL.chalk, 0, 1.02, -.38, .072, { k, n: 7 }); K.add(CLOTH(3, 3), '#ffffff', { x: 0, y: .33, z: .43, sx: .42, sy: .28, rx: -.35, k: [1, 2, 0, .01] }); man(K, .42, -.10, { ph: .2 }); man(K, -.42, .05, { ph: .7, dark: 1 }); },
  tender(K) { man(K, .24, .12, { role: 'staff', robe: PAL.white, ph: .1, s: 1.08 }); K.box(PAL.plank, -.10, .16, -.04, .26, .05, .46); for (const x of [-.25, .05]) K.add(CYL(12, 1), PAL.dark, { x: x - .015, y: .11, z: -.04, sx: .115, sy: .03, sz: .115, rz: -1.5708 }); for (const x of [-.21, .01]) for (const z of [-.24, .16]) K.rod(PAL.wood, [x, .18, z], [x, .50, z], .011); K.add(ROOF(), PAL.white, { x: -.10, y: .49, z: -.04, sx: .50, sy: .13, sz: .34, ry: 1.5708 }); K.box('#ffffff', -.10, .47, -.04, .35, .035, .52, { k: TINT }); K.box('#e9efe6', -.10, .21, -.06, .19, .06, .34); K.box(PAL.copper, -.10, .27, -.06, .20, .012, .07); K.box(PAL.copper, -.10, .271, -.06, .07, .012, .20); man(K, -.10, .36, { ph: .6, robe: PAL.white, dark: 1 }); },
  float(K) { for (let i = 0; i < 6; i++) K.rod(PAL.wood, [-.35 + i * .14, .0, -.44], [-.35 + i * .14, .0, .44], .066, { n: 7 }); for (const z of [-.28, .28]) K.box(PAL.rope, 0, .045, z, .84, .035, .05); },
};

/* landscape pieces */
const blob = (K, c, hi, x, y, z, r, sy, seed, sway, n) => { const g = geo('blob' + n, () => new T3.IcosahedronGeometry(1, n)); const s = K.p.length; K.add(g, c, { x, y, z, sx: r, sy: r * sy, sz: r, hi, k: [0, sway ? 7 : 0, 0, sway] }); for (let i = s; i < K.p.length; i += 3) { const w = 1 + .16 * vn(K.p[i] * 9 + seed, K.p[i + 1] * 9 + K.p[i + 2] * 7, 3); K.p[i] = x + (K.p[i] - x) * w; K.p[i + 1] = y + (K.p[i + 1] - y) * w; K.p[i + 2] = z + (K.p[i + 2] - z) * w; const dx = (K.p[i] - x) / r, dy = (K.p[i + 1] - y) / (r * sy), dz = (K.p[i + 2] - z) / r, L = Math.hypot(dx, dy, dz) || 1; K.n[i] = dx / L; K.n[i + 1] = dy / L; K.n[i + 2] = dz / L; } };
const leaf = (K, c, hi, a, b, w, k) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w, mx = lerp(a[0], b[0], .55), my = Math.max(a[1], b[1]) * .75 + .02, mz = lerp(a[2], b[2], .55), A = col(c), B = col(hi); const tri = (P, Q, R, ca, cb, cc) => { for (const [v, q] of [[P, ca], [Q, cb], [R, cc]]) { K.p.push(...v); K.n.push(0, 1, .2); K.c.push(q.r, q.g, q.b); K.k.push(...k); } }; const M1 = [mx - nx, my, mz - nz], M2 = [mx + nx, my, mz + nz], A1 = [a[0] - nx * .5, a[1], a[2] - nz * .5], A2 = [a[0] + nx * .5, a[1], a[2] + nz * .5], m = A.clone().lerp(B, .6); tri(A1, M1, M2, A, m, m); tri(A1, M2, A2, A, m, A); tri(M1, b, M2, m, B, m); };
const DECOR = {
  oak(K) { K.rod(PAL.dark, [0, 0, 0], [.02, .30, 0], .045, { top: .6, k: [0, 7, 0, .02] }); blob(K, '#2d5c2c', '#86b244', -.05, .42, -.02, .21, .82, 1, .03, 1); blob(K, '#35682e', '#a2c84e', .10, .50, .05, .19, .85, 5, .03, 1); blob(K, '#3a6b2f', '#94bd48', .06, .35, .15, .14, .8, 8, .03, 1); },
  pine(K) { K.rod('#7a5236', [0, 0, 0], [.07, .56, .02], .032, { top: .6, k: [0, 7, 0, .03] }); blob(K, '#1f4d3f', '#5c9a5a', .07, .56, .02, .26, .30, 9, .035, 1); blob(K, '#285843', '#74ad62', .00, .67, -.03, .18, .32, 14, .035, 1); blob(K, '#285843', '#86ba68', .13, .74, .03, .12, .36, 17, .035, 1); },
  bush(K) { blob(K, '#6b7a34', '#b9b452', 0, .07, 0, .13, .75, 3, .03, 1); blob(K, '#7d6a78', '#c78fb4', .10, .05, .06, .075, .8, 7, .03, 0); },
  tuft(K) { for (let i = 0; i < 6; i++) { const a = i * 1.05; leaf(K, '#6f9c3c', '#c3d468', [0, 0, 0], [Math.cos(a) * .09, .13 + .04 * (i % 3), Math.sin(a) * .09], .016, [0, 9, 0, .12]); } },
  reed(K) { for (let i = 0; i < 6; i++) { const a = i * 1.2, r = .05 + .02 * (i % 3); leaf(K, '#a8a452', '#f0dc94', [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 2.2, .25 + .05 * (i % 3), Math.sin(a) * r * 2.2], .012, [0, 9, 0, .10]); } },
  rock(K) { blob(K, '#a8987c', '#f6eedd', 0, .03, 0, .15, .8, 21, 0, 1); blob(K, '#a8987c', '#efe4cd', .15, .01, .07, .08, .8, 25, 0, 0); },
  kelp(K) { for (let i = 0; i < 5; i++) { const a = i * 1.3; leaf(K, '#7d8a2c', '#d6bd45', [Math.cos(a) * .05, 0, Math.sin(a) * .05], [Math.cos(a) * .11, .25 + .06 * (i % 3), Math.sin(a) * .11], .024, [0, 8, 0, 0]); } },
  coral(K) { const c = [['#b8503c', '#ff9a72'], ['#c98a3c', '#ffd98a'], ['#2f8a80', '#8fe0cc']]; for (let j = 0; j < 3; j++) { const x = [0, .17, -.12][j], z = [0, .09, .13][j]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + j, h = .20 - j * .035; K.rod(c[j][0], [x, 0, z], [x + Math.cos(a) * .09, h, z + Math.sin(a) * .09], .030, { top: .75, hi: c[j][1], n: 6 }); K.ball(c[j][1], x + Math.cos(a) * .09, h, z + Math.sin(a) * .09, .028, { n: 6 }); } } K.add(CYL(10, 1.5), '#a45fae', { x: -.16, z: -.10, sx: .07, sy: .07, sz: .07, hi: '#e0a5dc' }); },
  salt(K) { for (const [x, z, s, r] of [[0, 0, .15, .2], [.09, .05, .10, .9], [-.07, .07, .08, 1.6]]) K.box('#eebfb0', x, -.02, z, s, s * .95, s, { ry: r, rz: .12, hi: '#ffffff' }); },
};

/* finds: one per tile, merged */
const FINDS = {
  spring(K) { K.cyl('#5fc4c0', 0, .0, 0, .23, .035, { n: 18, hi: '#b8f0ea' }); for (let i = 0; i < 9; i++) { const a = i * .698; blob(K, '#a8987c', '#f6eedd', Math.cos(a) * .27, .03, Math.sin(a) * .25, .065 + .02 * (i % 3), .8, i, 0, 0); } K.cyl('#e6fbf8', 0, .03, 0, .05, .13, { n: 8, top: .3 }); for (let i = 0; i < 4; i++) leaf(K, '#3f7a33', '#a5cf5a', [.27, 0, .1 * i - .15], [.36, .26, .13 * i - .2], .02, [0, 9, 0, .08]); },
  clay(K) { K.cyl('#a04a2a', 0, 0, 0, .34, .13, { n: 12, top: .72, hi: '#d9764a' }); K.cyl('#8a3c22', 0, .125, 0, .19, .02, { n: 12 }); for (const [x, z, s] of [[.31, .16, 1], [.38, -.03, .8], [-.33, .2, .9]]) { K.ball('#c8643a', x, .07 * s, z, .075 * s, { n: 9, hi: '#ef9a6a' }); K.cyl('#8a3c22', x, .125 * s, z, .038 * s, .035, { n: 8 }); } },
  shellbank(K) { for (const [x, z, s, r] of [[0, 0, .24, .3], [.25, .13, .15, 1.4], [-.22, .15, .17, 2.4], [.08, .28, .11, 4]]) for (let i = 0; i < 7; i++) { const a = r + (i - 3) * .26; K.rod(i % 2 ? '#f7d9c4' : '#e79a86', [x, .015, z], [x + Math.sin(a) * s, .06 + s * .5, z + Math.cos(a) * s], .034 * s / .2, { n: 5, top: 1.35, hi: '#fff4e8' }); } K.ball('#fffaf0', .02, .10, .16, .05, { n: 9 }); },
  timber(K) { for (const [x, y, z] of [[-.13, .07, 0], [0, .07, .02], [.13, .07, 0], [-.06, .18, 0], [.07, .18, .01], [0, .285, 0]]) { K.rod('#7a5233', [x, y, z - .30], [x, y, z + .30], .063, { n: 8 }); K.add(CYL(8, 1), '#e8c48e', { x, y, z: z + .295, sx: .054, sy: .012, sz: .054, rx: 1.5708 }); } K.cyl('#7a5233', .32, 0, .16, .06, .09, { n: 8 }); K.rod(PAL.wood, [.33, .06, .15], [.42, .27, .12], .013); K.box('#cfd4d2', .43, .24, .12, .10, .06, .02); },
  copper(K) { blob(K, '#6b5a48', '#a3917a', 0, .08, 0, .25, 1.0, 31, 0, 1); for (let i = 0; i < 8; i++) { const a = i * .8, r = .17 + .05 * (i % 2); K.add(CYL(5, .1), '#2f9a80', { x: Math.cos(a) * r, y: .08 + .05 * (i % 3), z: Math.sin(a) * r, sx: .042, sy: .20, sz: .042, rx: Math.sin(a) * .8, rz: -Math.cos(a) * .8, hi: '#a8f0d2' }); } K.ball('#e0884a', .27, .04, .21, .055, { n: 7 }); K.ball('#e0884a', .19, .04, .28, .042, { n: 7 }); },
  wreck(K) { K.push(0, .0, 0, .7, 1, 0, .32); K.rod('#4a3626', [0, .03, -.62], [0, .03, .58], .035); K.rod('#4a3626', [0, .03, .58], [0, .44, .78], .03); for (let i = 0; i < 8; i++) { const z = -.5 + i * .14, w = .27 * Math.sin((i + 1.4) / 9.6 * 3.14), h = .22 + .20 * ((i * 7) % 5) / 5; for (const s of [-1, 1]) { K.rod('#6b4d34', [0, .03, z], [s * w, .12, z], .02); K.rod('#7d5c3e', [s * w, .12, z], [s * w * 1.2, .10 + h * (s > 0 ? 1 : .6), z], .017); } } for (const y of [.13, .20]) K.rod('#8a6a48', [.29, y, -.38], [.31, y + .02, .36], .018); K.rod('#5a4330', [0, .05, 0], [.26, .75, -.12], .022); K.pop(); K.box('#d9a94a', .36, 0, .28, .15, .09, .10, { ry: .5 }); K.box('#7a5233', .36, .085, .28, .16, .035, .11, { ry: .5 }); },
  ruin(K) { K.cyl('#a99c80', 0, -.03, 0, .52, .08, { n: 6, hi: '#d8ccb0' }); K.cyl('#b8ab8e', 0, .04, 0, .42, .06, { n: 6, hi: '#e6dbc2' }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .52, h = [.62, .60, .24, .42, .62, .14][i]; K.cyl('#b5a98c', Math.cos(a) * .33, .09, Math.sin(a) * .33, .052, h, { n: 8, hi: '#efe6d0' }); if (h > .5) K.box('#d8ccb0', Math.cos(a) * .33, .09 + h, Math.sin(a) * .33, .14, .04, .14, { ry: -a }); } K.rod('#d8ccb0', [Math.cos(.52) * .33, .76, Math.sin(.52) * .33], [Math.cos(1.567) * .33, .74, Math.sin(1.567) * .33], .05, { n: 4 }); K.rod('#c4b798', [-.10, .12, .10], [.26, .12, .40], .05, { n: 8 }); K.add(DOME(10), PAL.copper, { x: 0, y: .10, z: 0, s: .12, hi: PAL.copperHi }); },
};

/* ---------- cities ---------- */
const has = (t, re) => (t.has || []).some(b => re.test(String(b)));
function house(K, x, z, s, ry, kind, tint) { const y = 0; K.push(x, y, z, ry, s);
  if (kind === 'tent') { K.add(CYL(4, .04), '#ffffff', { ry: .785, sx: .20, sy: .27, sz: .20, k: [.0, 0, 0, 0], hi: PAL.cloth }); K.add(CYL(4, .5), tint, { ry: .785, y: .002, sx: .205, sy: .10, sz: .205 }); K.cyl(PAL.wood, 0, .24, 0, .01, .10, { n: 4 }); }
  else if (kind === 'hut') { K.box(PAL.plank, 0, -.06, 0, .27, .20, .22); K.add(ROOF(), PAL.straw, { y: .14, sx: .37, sy: .16, sz: .32, hi: '#f0d68e' }); K.box(PAL.dark, 0, 0, .112, .06, .10, .01); }
  else if (kind === 'stone') { K.box(PAL.chalk, 0, -.08, 0, .27, .29, .23); K.add(ROOF(), '#a84e36', { y: .21, sx: .33, sy: .13, sz: .29, hi: '#dc8257' }); K.box('#4b4a48', -.06, .09, .116, .04, .06, .008); K.box('#4b4a48', .06, .09, .116, .04, .06, .008); K.add(CLOTH(2, 2), tint, { x: 0, y: .115, z: .165, sx: .20, sy: .11, rx: -1.0 }); }
  else if (kind === 'tall') { K.box(PAL.chalk, 0, -.08, 0, .24, .48, .23); K.box(PAL.stone, 0, .395, 0, .28, .035, .27); K.add(ROOF(), '#a84e36', { y: .43, sx: .29, sy: .12, sz: .28, hi: '#dc8257' }); for (const h of [.10, .26]) for (const w of [-.06, .06]) K.box('#4b4a48', w, h, .116, .038, .07, .008); K.add(CLOTH(2, 2), tint, { x: 0, y: .22, z: .15, sx: .22, sy: .09, rx: -1.0 }); }
  else if (kind === 'dome') { K.cyl(PAL.chalk, 0, -.08, 0, .15, .30, { n: 12 }); K.cyl(PAL.stone, 0, .20, 0, .165, .03, { n: 12 }); K.add(DOME(14), '#3f9179', { y: .23, sx: .145, sy: .135, sz: .145, hi: '#a5e6c9' }); K.ball('#f0c24a', 0, .43, 0, .018, { n: 6 }); }
  else if (kind === 'tower') { K.cyl(PAL.chalk, 0, -.08, 0, .095, .66, { n: 12, top: .86 }); K.cyl(PAL.stone, 0, .56, 0, .115, .05, { n: 12 }); K.add(DOME(12), '#3f9179', { y: .61, sx: .09, sy: .10, sz: .09, hi: '#a5e6c9' }); K.box('#4b4a48', 0, .36, .08, .035, .08, .02); }
  K.pop(); }
function banner(K, x, y, z, h, tint, s) { s = s || 1; K.cyl(PAL.wood, x, y, z, .013, h, { n: 5 }); K.add(CLOTH(5, 2), tint, { x: x + .13 * s, y: y + h - .07 * s, z, sx: .26 * s, sy: .14 * s, k: [0, 2 + rnd(x * 99 | 0, 2) * .9, 0, .03] }); K.ball('#f0c24a', x, y + h, z, .02, { n: 5 }); }
function townKit(t, i) { const K = new Kit(), p = st.players[t.owner] || {}, tint = (PEOPLE[p.people] || PEOPLE.crimson)[0], x0 = cx(i), z0 = cz(i), pop = t.pop || 1, dry = t.harbour === 'dry';
  const put = (x, z, f) => { const y = hAt(x0 + x, z0 + z); K.push(x0 + x, y, z0 + z, 0, 1); f(); K.pop(); };
  const camp = pop <= 1, mid = pop >= 4, big = pop >= 7, out = t.answer === 'dig';
  // direction to nearest water, for the harbour side
  let wx = 0, wz = 0, bestD = 9; for (let a = 0; a < 24; a++) { const A = a * .2618; for (let r = .7; r < 2.3; r += .15) { if (hAt(x0 + Math.cos(A) * r, z0 + Math.sin(A) * r) < (dry ? HX[4] - .25 : U.uSea.value - .03)) { const w = r - .28 * Math.sin(A); if (w < bestD) { bestD = w; wx = Math.cos(A); wz = Math.sin(A); } break; } } }
  // centre: hall grows into a domed keep
  put(0, 0, () => { if (camp) { house(K, 0, 0, 1.35, .3, 'tent', tint); K.cyl('#6b4a35', .30, 0, .22, .06, .02, { n: 7 }); K.add(CYL(5, 0), '#ff9a3c', { x: .30, y: .02, z: .22, sx: .035, sy: .09, sz: .035 }); }
    else { const s = mid ? 1 : .82, tall = big ? .16 : 0; K.cyl(PAL.stone, 0, -.12, 0, .31 * s, .20, { n: 8 }); K.cyl(PAL.chalk, 0, .06, 0, .245 * s, .24 + tall, { n: 16 }); for (let k = 0; k < 8; k++) K.box('#565350', Math.sin(k * .785) * .238 * s, .13 + tall * .6, Math.cos(k * .785) * .238 * s, .045, .10, .03, { ry: k * .785 }); K.cyl(PAL.stone, 0, .30 + tall, 0, .275 * s, .04, { n: 16 }); K.add(DOME(18), '#3f9179', { y: .34 + tall, sx: .235 * s, sy: .24 * s, sz: .235 * s, hi: '#a9ead0' }); K.cyl('#f0c24a', 0, .34 + tall + .30 * s, 0, .012, .10, { n: 5 }); }
    banner(K, camp ? -.24 : 0, camp ? 0 : .60 + (big ? .16 : 0), camp ? -.1 : 0, camp ? .62 : .34, tint, 1.25); });
  // homes on two rings, leaving the shore side open
  const n = Math.min(26, camp ? 2 : 3 + pop * 2); let made = 0; for (let k = 0; k < 46 && made < n; k++) { const ring = k < 9 ? .46 : k < 24 ? .68 : .90, A = k * 2.399 + (t.id || 1) * 1.7, r = ring + (rnd(i, k) - .5) * .10, x = Math.cos(A) * r, z = Math.sin(A) * r * .96; if (bestD < 9 && x * wx + z * wz > .50) continue; const y = hAt(x0 + x, z0 + z); if (y < U.uSea.value + .06 || Math.abs(hAt(x0 + x + .12, z0 + z) - hAt(x0 + x - .12, z0 + z)) > .22) continue;
    let ok = true; for (const o of K.homes || []) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < .052) { ok = false; break; } if (!ok) continue; (K.homes = K.homes || []).push([x, z]); made++; const q = rnd(i, k + 60); const kind = camp ? 'tent' : !mid ? (q < .62 ? 'hut' : 'stone') : big ? (q < .34 ? 'tall' : q < .62 ? 'stone' : q < .84 ? 'dome' : 'tower') : (q < .16 ? 'hut' : q < .70 ? 'stone' : q < .88 ? 'dome' : 'tall'); put(x, z, () => house(K, 0, 0, .80 + .2 * q, Math.round(q * 9) * .7, kind, tint)); }
  if (has(t, /^walls$/)) for (let k = 0; k < 18; k++) { const A = k * .349 + .1, B = A + .349, r = 1.06, ax = Math.cos(A) * r, az = Math.sin(A) * r, bx = Math.cos(B) * r, bz = Math.sin(B) * r; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (bestD < 9 && (mx * wx + mz * wz) > .78) continue; const y = Math.min(hAt(x0 + ax, z0 + az), hAt(x0 + bx, z0 + bz)); if (y < U.uSea.value) continue; K.push(x0 + mx, y, z0 + mz, -(A + B) / 2 + 1.5708, 1); K.box(PAL.stone, 0, -.15, 0, .385, .40, .075); for (const u of [-.13, 0, .13]) K.box(PAL.chalk, u, .25, 0, .065, .05, .08); K.pop(); if (k % 3 === 0) put(ax, az, () => { K.cyl(PAL.chalk, 0, -.15, 0, .085, .58, { n: 9 }); K.add(CYL(9, 0), tint, { y: .43, sx: .11, sy: .15, sz: .11 }); }); }
  if (has(t, /^market$/)) put(wx * -.05 + .34, .52, () => { for (let k = 0; k < 4; k++) { const x = (k % 2) * .19 - .1, z = (k >> 1) * .17; for (const u of [-.06, .06]) K.rod(PAL.wood, [x + u, 0, z], [x + u, .15, z], .008); K.add(CLOTH(2, 2), k % 2 ? PAL.white : tint, { x, y: .165, z, sx: .17, sy: .15, rx: -1.35 }); K.box([PAL.straw, '#d9764a', '#7fae4a', PAL.copper][k], x, 0, z, .11, .07, .07); } });
  if (has(t, /^store$/)) put(-.52, .42, () => { for (const x of [-.09, .09]) { K.cyl(PAL.chalk, x, -.05, 0, .085, .27, { n: 10 }); K.add(CYL(10, .08), PAL.straw, { x, y: .21, sx: .11, sy: .12, sz: .11 }); } });
  if (has(t, /^tower$/)) put(wx * .74 - wz * .42, wz * .74 + wx * .42, () => { K.cyl(PAL.stone, 0, -.2, 0, .14, .26, { n: 10 }); K.cyl(PAL.chalk, 0, .05, 0, .10, .82, { n: 12, top: .72 }); K.cyl(tint, 0, .42, 0, .091, .12, { n: 12, top: .95 }); K.cyl(PAL.stone, 0, .86, 0, .105, .03, { n: 12 }); K.cyl('#ffd873', 0, .89, 0, .055, .09, { n: 8 }); K.add(DOME(10), '#3f9179', { y: .98, s: .075, hi: '#a5e6c9' }); });
  if (has(t, /^school$/)) put(.02, -.62, () => { K.box(PAL.stone, 0, -.1, 0, .46, .14, .28); K.box(PAL.chalk, 0, .04, -.02, .38, .22, .20); for (let k = 0; k < 5; k++) K.cyl(PAL.white, -.17 + k * .085, .04, .115, .018, .21, { n: 6 }); K.add(ROOF(), '#3f9179', { y: .25, sx: .46, sy: .11, sz: .30, hi: '#a5e6c9' }); });
  if (has(t, /^workshop$/)) put(.60, -.24, () => { K.box('#a5784f', 0, -.05, 0, .30, .22, .20); K.add(ROOF(), '#6b4a35', { y: .17, sx: .36, sy: .11, sz: .26 }); K.cyl('#8a4a36', .10, 0, -.04, .04, .44, { n: 7, top: .75 }); K.ball('#e9e4d8', .11, .50, -.04, .05, { n: 7, k: [0, 7, 0, .1] }); });
  if (has(t, /^drill$/)) put(-.60, -.26, () => { K.box(PAL.stone, 0, -.05, 0, .32, .22, .20); K.add(ROOF(), tint, { y: .17, sx: .38, sy: .11, sz: .26 }); for (const x of [-.1, .0, .1]) K.rod(PAL.wood, [x, 0, .16], [x + .03, .28, .13], .008); });
  if (has(t, /^hall$/)) put(-.34, .66, () => { for (let k = 0; k < 3; k++) K.cyl(PAL.chalk, 0, k * .05 - .02, 0, .19 - k * .045, .055, { n: 8 }); K.cyl(PAL.white, 0, .12, 0, .035, .34, { n: 8, top: .7 }); K.ball('#f0c24a', 0, .50, 0, .05, { n: 9 }); });
  if (has(t, /^farm$/)) put(.66, .30, () => { for (let k = 0; k < 5; k++) K.box(k % 2 ? '#c9b045' : '#7fa548', -.16 + k * .08, -.05, 0, .05, .085, .40, { ry: .1 }); K.box(PAL.chalk, -.02, -.05, -.28, .15, .16, .12); K.add(ROOF(), PAL.straw, { x: -.02, y: .11, z: -.28, sx: .21, sy: .10, sz: .18 }); });
  if (has(t, /^saltworks$/)) put(-.72, .10, () => { for (let k = 0; k < 4; k++) { const x = (k % 2) * .19 - .09, z = (k >> 1) * .19 - .09; K.box(PAL.wood, x, -.05, z, .175, .075, .175); K.box(k % 3 ? '#fff6ef' : '#8fd6cf', x, -.03, z, .145, .06, .145); } K.add(CYL(8, 0), '#fffaf4', { x: .20, y: 0, z: 0, sx: .08, sy: .13, sz: .08 }); });
  if (has(t, /^pumps$/)) put(.40, -.62, () => { K.cyl(PAL.chalk, 0, -.1, 0, .11, .50, { n: 8, top: .65 }); K.add(DOME(8), '#3f9179', { y: .40, s: .08, hi: '#a5e6c9' }); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .5; K.rod(PAL.wood, [0, .36, .12], [Math.cos(a) * .27, .36 + Math.sin(a) * .27, .12], .010, { n: 4 }); K.add(CLOTH(1, 1), PAL.white, { x: Math.cos(a) * .17, y: .36 + Math.sin(a) * .17, z: .125, sx: .20, sy: .07, rz: a }); } });
  if (has(t, /^archive$/)) put(-.30, -.50, () => { for (let k = 0; k < 4; k++) K.box(k % 2 ? PAL.stone : PAL.chalk, 0, -.1 + k * .17, 0, .50 - k * .10, .19, .42 - k * .08); K.add(DOME(12), '#3f9179', { y: .57, s: .11, hi: '#a9ead0' }); });
  if (has(t, /^dome$/)) put(.28, -.44, () => { K.cyl(PAL.stone, 0, -.12, 0, .37, .22, { n: 18 }); K.cyl(PAL.chalk, 0, .08, 0, .32, .20, { n: 18 }); for (let k = 0; k < 12; k++) K.cyl(PAL.white, Math.cos(k * .5236) * .335, .08, Math.sin(k * .5236) * .335, .02, .20, { n: 6 }); K.add(DOME(22), '#d9983c', { y: .28, sx: .33, sy: .33, sz: .33, hi: '#ffe39a' }); });
  if (has(t, /^causeway$/)) for (let k = 0; k < 7; k++) { const r = .75 + k * .20, X = -wx * r, Z = -wz * r; K.push(x0 + X, Math.max(hAt(x0 + X, z0 + Z), U.uSea.value) + .02, z0 + Z, Math.atan2(wx, wz)); K.box(PAL.stone, 0, -.3, 0, .20, .34, .215); K.box(PAL.chalk, .10, .04, 0, .03, .05, .215); K.box(PAL.chalk, -.10, .04, 0, .03, .05, .215); K.pop(); }
  if (t.harbour && t.harbour !== 'none' && bestD < 9 || has(t, /^harbour$/) && bestD < 9) { const sea = dry ? HX[4] - .20 : U.uSea.value, a = Math.atan2(wx, wz), top = Math.max(sea + .12, HX[4] - .02), full = has(t, /^harbour$/); K.push(x0 + wx * .62, top, z0 + wz * .62, a, 1); const len = Math.max(.75, bestD - .1 + (full ? .42 : .1)) - .3; K.box(PAL.plank, 0, 0, len / 2, .13, .03, len); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) K.cyl(PAL.dark, s * .06, -.55, len * k / 4.2, .015, .62, { n: 5 });
    if (full) { K.box(PAL.stone, -.32, -.5, len * .55, .16, .54, len * .62); K.box(PAL.stone, .34, -.5, len * .5, .13, .54, len * .5); K.box(PAL.plank, 0, 0, len, .56, .03, .12); K.rod(PAL.wood, [.30, 0, len * .5], [.30, .38, len * .5], .018); K.rod(PAL.wood, [.30, .37, len * .5], [.10, .43, len * .75], .013); K.rod(PAL.rope, [.10, .43, len * .75], [.10, .15, len * .75], .005, { n: 3 }); }
    const boats = full ? 3 : 1; for (let k = 0; k < boats; k++) { const bx = [.24, -.22, .28][k], bz = len * [.82, 1.02, .3][k] + (k ? 0 : .05), gy = hAt(x0 + wx * .62 + Math.cos(a) * bx + Math.sin(a) * bz, z0 + wz * .62 - Math.sin(a) * bx + Math.cos(a) * bz) - top; K.push(bx, dry ? gy + .02 : Math.max(sea - top - .02, gy), bz, k * .5 - .2, .62, 0, dry ? .5 : 0); K.add(HULL(), '#9a6a40', { sx: .27, sy: .15, sz: .66, hi: '#d9a769' }); if (!dry) { K.cyl(PAL.dark, 0, .08, .04, .014, .52, { n: 5 }); K.add(SAIL(), k % 2 ? PAL.white : tint, { y: .17, z: .05, sx: .32, sy: .40, sz: .3, k: [0, 2, 0, .01] }); } K.pop(); } K.pop(); }
  const gs = gateStage(t); if (gs) { const A = Math.atan2(wx || 0, wz || 1); K.push(x0 - wx * .1, Math.max(hAt(x0, z0) + .1, U.uSea.value + .1), z0 - wz * .1 - .05, A * .0, 1); gate(K, gs, tint); K.pop(); }
  return K; }
const gateStage = t => has(t, /^gate3$/) ? 3 : has(t, /^gate2$/) ? 2 : has(t, /^gate1$/) ? 1 : 0;
// the Sea Gate: twin sea-worn pylons, then a great arch, then a lit bronze ring
function gate(K, s, tint) { for (const d of [-1, 1]) { K.push(d * .78, 0, -.55, 0, 1); K.cyl(PAL.stone, 0, -.6, 0, .27, .75, { n: 8 }); K.cyl(PAL.chalk, 0, .12, 0, .20, s > 1 ? 1.75 : 1.05, { n: 8, top: .72 }); for (let k = 0; k < (s > 1 ? 4 : 2); k++) K.cyl(PAL.copper, 0, .35 + k * .42, 0, .195 - k * .012, .06, { n: 8 }); if (s > 1) K.add(DOME(12), '#3f9179', { y: 1.87, s: .15, hi: '#a9ead0' }); else { for (const u of [-.2, .2]) K.rod(PAL.wood, [u, -.1, .2], [u, 1.35, .2], .016); K.rod(PAL.wood, [-.24, .8, .2], [.24, .8, .2], .014); K.rod(PAL.wood, [-.24, 1.25, .2], [.24, 1.25, .2], .014); } K.add(CLOTH(2, 5), tint, { x: 0, y: s > 1 ? 1.1 : .6, z: .20, sx: .16, sy: .7, k: [0, 2, 0, .012] }); K.pop(); }
  if (s > 1) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI, b = (k + 1) / 14 * Math.PI, P = q => [Math.cos(q) * .78, 1.72 + Math.sin(q) * .62, -.55]; K.rod(k % 2 ? PAL.chalk : PAL.stone, P(a), P(b), .10, { n: 7 }); }
  if (s > 2) { for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832, b = (k + 1) / 28 * 6.2832, P = q => [Math.cos(q) * .56, 1.30 + Math.sin(q) * .56, -.55]; K.rod('#d9983c', P(a), P(b), .042, { n: 6, hi: '#ffe08a' }); } for (let k = 0; k < 8; k++) { const a = k * .7854; K.rod('#ffe9a8', [Math.cos(a) * .12, 1.3 + Math.sin(a) * .12, -.55], [Math.cos(a) * .54, 1.3 + Math.sin(a) * .54, -.55], .014); } K.ball('#fff3c0', 0, 1.30, -.55, .14, { n: 12 }); } }

/* ---------- terrain fields ---------- */
function hexAt(x, z) { const r = z / 1.5, q = x / S3 - r / 2, s = -q - r; let Q = Math.round(q), R = Math.round(r); const S = Math.round(s), a = Math.abs(Q - q), b = Math.abs(R - r), c = Math.abs(S - s); if (a > b && a > c) Q = -R - S; else if (b > c) R = -Q - S; const X = Q + (R - (R & 1)) / 2; return X < 0 || R < 0 || X >= W || R >= H ? -1 : R * W + X; }
function hAt(x, z) { const u = clamp((x - X0) / GRID, 0, GW - 1.001), v = clamp((z - Z0) / GRID, 0, GH - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * GW + i; return (hgt[k] * (1 - f) + hgt[k + 1] * f) * (1 - g) + (hgt[k + GW] * (1 - f) + hgt[k + GW + 1] * f) * g; }
const GROUND = { meadow: 0, scrub: 1, dune: 2, wood: 3, mud: 4, kelpbed: 5, saltpan: 6, crag: 7, reef: 8, silt: 9 };
let gIdx;   // ground id per tile as drawn
const groundOf = t => { if (t.elev < st.sea) return 9; const g = GROUND[t.ground]; return g === undefined ? 9 : g; };
const _nb = new Int32Array(7), _w = new Float32Array(7), _bw = new Float32Array(10);
function around(x, z) { // tile plus neighbours, into _nb; returns count
  const r0 = Math.round(z / 1.5); let n = 0; for (let r = r0 - 1; r <= r0 + 1; r++) { const o = .5 * (r & 1), c0 = Math.round(x / S3 - o); for (let c = c0 - 1; c <= c0 + 1; c++) { const dx = x - S3 * (c + o), dz = z - 1.5 * r, d = 1 - (dx * dx + dz * dz) / 3; if (d <= 0) continue; if (n >= 7) break; _nb[n] = c < 0 || r < 0 || c >= W || r >= H ? -1 : r * W + c; _w[n++] = d; } } return n; }
const warp = (x, z, k) => vn(x * .95, z * .95, k) * .20 + vn(x * 2.3, z * 2.3, k + 1) * .09;
function buildFields() {
  const mx = S3 * (W - .5) + .87, mz = 1.5 * (H - 1) + 1; X0 = -.87 - PAD; Z0 = -1 - PAD; GW = Math.ceil((mx + PAD - X0) / GRID) + 1; GH = Math.ceil((mz + PAD - Z0) / GRID) + 1;
  const M = GW * GH; hgt = new Float32Array(M); carve = new Float32Array(M); A8 = new Uint8Array(M * 4); B8 = new Uint8Array(M * 4); L8 = new Uint8Array(M * 4);
  const TH = new Float32Array(N), CR = new Uint8Array(N); for (let i = 0; i < N; i++) { TH[i] = hOf(st.tiles[i].elev); CR[i] = st.tiles[i].ground === 'crag' ? 1 : 0; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = X0 + i * GRID, z = Z0 + j * GRID, wx = x + warp(x, z, 11), wz = z + warp(x, z, 21), n = around(wx, wz); let a = 0, b = 0, sa = 0, sb = 0, cr = 0;
    for (let k = 0; k < n; k++) { const t = _nb[k], h = t < 0 ? HX[0] : TH[t], d = _w[k], w2 = d * d * d, w4 = w2 * w2, w8 = w4 * w4 * w2; sa += w2; a += w2 * h; sb += w8; b += w8 * h; if (t >= 0 && CR[t]) cr += w8; }
    a /= sa; b /= sb; cr /= sb; const hard = ss(.1, .55, a), e1 = vn(x * .55, z * .55, 31), e2 = vn(x * 1.7, z * 1.7, 32); let h = lerp(a, b, .25 + .75 * hard) + e1 * .05 + e2 * .035;
    if (cr > .01) { const rg = 1 - Math.abs(vn(x * 1.15, z * 1.15, 41)), r2 = 1 - Math.abs(vn(x * 2.6, z * 2.6, 42)); h += cr * cr * (rg * rg * 1.15 + r2 * .38 - .15); }
    // tidal channels wander over the seabed
    const c1 = Math.abs(vn(x * .42 + e1 * .6, z * .42, 51)), c2 = Math.abs(vn(x * .9, z * .9 + e1 * .5, 52)), ch = Math.max(ss(.11, .0, c1), .75 * ss(.10, 0, c2)) * ss(.0, -.32, h); carve[j * GW + i] = ch; hgt[j * GW + i] = h - ch * .13; }
  for (let pass = 0; pass < 1; pass++) { const src = hgt.slice(); for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; hgt[k] = src[k] * .28 + (src[k - 1] + src[k + 1] + src[k - GW] + src[k + GW]) * .12 + (src[k - GW - 1] + src[k - GW + 1] + src[k + GW - 1] + src[k + GW + 1]) * .06; } }
  // keep every low tile's centre on its right side of every sea level
  for (let t = 0; t < N; t++) { const x = cx(t), z = cz(t), e = st.tiles[t].elev; if (e > 0) continue; const y = hAt(x, z), want = clamp(y, hOf(e) - .10, hOf(e) + .12) - y; if (Math.abs(want) < .01) continue; const R = 5, i0 = Math.round((x - X0) / GRID), j0 = Math.round((z - Z0) / GRID); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) / R; if (d < 1 && i0 + i >= 0 && j0 + j >= 0 && i0 + i < GW && j0 + j < GH) hgt[(j0 + j) * GW + i0 + i] += want * (1 - d * d) * (1 - d * d); } }
  // baked sun and hollow shading
  const lx = SUN.x / SUN.y, lz = SUN.z / SUN.y, STEPS = []; for (let s = 1; s <= 13; s++) { const t = s * .16; STEPS.push([Math.round(lx * t / GRID), Math.round(lz * t / GRID), t]); }
  const RING = []; for (let a = 0; a < 8; a++) RING.push([Math.round(Math.cos(a * .785) * 4), Math.round(Math.sin(a * .785) * 4)]);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, h = hgt[k]; let sh = 1; for (const [du, dv, t] of STEPS) { const u = i + du, v = j + dv; if (u < 0 || v < 0 || u >= GW || v >= GH) break; const o = hgt[v * GW + u] - h - t; if (o > -.05) { sh = Math.min(sh, clamp(1 - (o + .05) / (.07 + t * .09), 0, 1)); if (sh === 0) break; } }
    let ao = 0; for (const [ca, sa] of RING) ao += clamp(hgt[clamp(j + sa, 0, GH - 1) * GW + clamp(i + ca, 0, GW - 1)] - h, -.1, .7);
    L8[k * 4] = sh * 255; L8[k * 4 + 1] = clamp(1.02 - ao / 8 * 1.5, 0, 1) * 255; L8[k * 4 + 3] = carve[k] * 255; }
  const tex = (a, f, ty) => { const t = new T3.DataTexture(a, GW, GH, f || T3.RGBAFormat, ty || T3.UnsignedByteType); t.magFilter = t.minFilter = T3.LinearFilter; if (f) t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const hf = new Uint16Array(M); for (let k = 0; k < M; k++) hf[k] = T3.DataUtils.toHalfFloat(hgt[k]);
  for (const t of [texH, texA, texB, texL]) if (t) t.dispose(); texH = tex(hf, T3.RedFormat, T3.HalfFloatType); texA = tex(A8); texB = tex(B8); texL = tex(L8);
  U.uH.value = texH; U.uA.value = texA; U.uB.value = texB; U.uL.value = texL; U.uMap.value.set(X0 - GRID / 2, Z0 - GRID / 2, 1 / (GW * GRID), 1 / (GH * GRID)); }
function paint(i0, j0, i1, j1) { // ground weights for a block of samples
  for (let j = Math.max(0, j0); j <= Math.min(GH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GW - 1, i1); i++) { const x = X0 + i * GRID, z = Z0 + j * GRID, n = around(x + warp(x, z, 11) * 1.5, z + warp(x, z, 21) * 1.5); _bw.fill(0); let s = 0; for (let k = 0; k < n; k++) { const t = _nb[k], d = _w[k], w = d * d * d * d * d * d; s += w; _bw[t < 0 ? 9 : gIdx[t]] += w; } const k = (j * GW + i) * 4, m = 255 / s;
    A8[k] = _bw[0] * m; A8[k + 1] = _bw[1] * m; A8[k + 2] = _bw[2] * m; A8[k + 3] = _bw[3] * m; B8[k] = _bw[4] * m; B8[k + 1] = _bw[5] * m; B8[k + 2] = _bw[6] * m; B8[k + 3] = _bw[7] * m; L8[k + 2] = _bw[8] * m; } }
const gDirty = [];
function paintChanged() { for (let t = 0; t < N; t++) { const g = groundOf(st.tiles[t]); if (g !== gIdx[t]) { gIdx[t] = g; gDirty.push(t); } } if (!gDirty.length) return; if (gDirty.length > N * .4) paint(0, 0, GW, GH); else for (const t of gDirty) { const i = Math.round((cx(t) - X0) / GRID), j = Math.round((cz(t) - Z0) / GRID); paint(i - 11, j - 11, i + 11, j + 11); } gDirty.length = 0; texA.needsUpdate = texB.needsUpdate = texL.needsUpdate = true; }
let terrMat;
function buildMesh() { for (const c of chunks) { scene.remove(c); c.geometry.dispose(); } chunks = []; const mat = terrMat || (terrMat = terrainMat()), Q = 64;
  // split each quad along the diagonal with the smaller drop, so cliff lines stay clean
  const index = (a0, b0, w, h, s) => { const a = [], H_ = (i, j) => hgt[(b0 + j) * GW + a0 + i]; for (let j = 0; j < h; j += s) for (let i = 0; i < w; i += s) { const i2 = Math.min(w, i + s), j2 = Math.min(h, j + s), p = j * (w + 1) + i, q = j * (w + 1) + i2, r = j2 * (w + 1) + i, t = j2 * (w + 1) + i2; if (Math.abs(H_(i, j) - H_(i2, j2)) < Math.abs(H_(i2, j) - H_(i, j2))) a.push(p, r, t, p, t, q); else a.push(p, r, q, q, r, t); } return new T3.BufferAttribute(new Uint16Array(a), 1); };
  for (let b = 0; b < GH - 1; b += Q) for (let a = 0; a < GW - 1; a += Q) { const w = Math.min(Q, GW - 1 - a), h = Math.min(Q, GH - 1 - b), n = (w + 1) * (h + 1), p = new Float32Array(n * 3), m = new Float32Array(n * 3); let k = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, k += 3) { const u = a + i, v = b + j, l = hgt[v * GW + Math.max(0, u - 1)], r = hgt[v * GW + Math.min(GW - 1, u + 1)], t = hgt[Math.max(0, v - 1) * GW + u], d = hgt[Math.min(GH - 1, v + 1) * GW + u]; p[k] = X0 + u * GRID; p[k + 1] = hgt[v * GW + u]; p[k + 2] = Z0 + v * GRID; const nx = (l - r) / (2 * GRID), nz = (t - d) / (2 * GRID), L = 1 / Math.sqrt(nx * nx + nz * nz + 1); m[k] = nx * L; m[k + 1] = L; m[k + 2] = nz * L; }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(m, 3)); const e = new T3.Mesh(g, mat); e.userData.lod = [index(a, b, w, h, 1), index(a, b, w, h, 2)]; g.setIndex(e.userData.lod[0]); g.computeBoundingSphere(); g.boundingSphere.radius += 1; e.receiveShadow = true; scene.add(e); chunks.push(e); } }

// open mist beyond the edge of the map: a frame round the terrain, so it never covers the water
let backdrop;
function frameMist() { const x0 = X0, z0 = Z0, x1 = X0 + (GW - 1) * GRID, z1 = Z0 + (GH - 1) * GRID, F = 160, v = [], q = (a, b, c, d) => v.push(a, 0, b, a, 0, d, c, 0, b, c, 0, b, a, 0, d, c, 0, d); q(x0 - F, z0 - F, x1 + F, z0); q(x0 - F, z1, x1 + F, z1 + F); q(x0 - F, z0, x0, z1); q(x1, z0, x1 + F, z1); backdrop.geometry.dispose(); const g = backdrop.geometry = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); water.geometry.dispose(); water.geometry = new T3.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2); }

/* ---------- fog of war and tile marks ---------- */
const FG = .3;
function buildFog() { FW = Math.ceil(GW * GRID / FG); FH = Math.ceil(GH * GRID / FG); const M = FW * FH; F8 = new Uint8Array(M * 4); wI = new Int16Array(M * 4); wW = new Float32Array(M * 4);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const n = around(X0 + i * FG, Z0 + j * FG), o = (j * FW + i) * 4; let s = 0; for (let k = 0; k < 4; k++) { let b = -1, bw = 0; for (let q = 0; q < n; q++) if (_w[q] > bw) { bw = _w[q]; b = q; } if (b < 0) { wI[o + k] = -1; continue; } wI[o + k] = _nb[b]; const w = bw * bw * bw; wW[o + k] = w; s += w; _w[b] = 0; } const X = X0 + i * FG, Z = Z0 + j * FG, ed = Math.min(X + .9, Z + .9, S3 * (W - .5) + .9 - X, 1.5 * (H - 1) + .9 - Z); s /= Math.max(1e-6, ss(-.3, 3.0, ed)); for (let k = 0; k < 4; k++) wW[o + k] /= s; }
  if (texF) texF.dispose(); texF = new T3.DataTexture(F8, FW, FH); texF.magFilter = texF.minFilter = T3.LinearFilter; U.uF.value = texF; U.uFMap.value.set(X0 - FG / 2, Z0 - FG / 2, 1 / (FW * FG), 1 / (FH * FG)); }
const seenOf = i => { const p = st.players[st.you], s = p && p.seen; return s ? s[i] | 0 : 2; };
let seenPrev;
function syncFog(snap) { let ch = !seenPrev; if (!seenPrev) seenPrev = new Uint8Array(N); for (let i = 0; i < N; i++) { const s = seenOf(i); if (s !== seenPrev[i]) { ch = true; seenPrev[i] = s; } } if (!ch) return; const m = snap ? 1 : U.uFogMix.value, s = seenPrev;
  for (let k = 0, M = FW * FH; k < M; k++) { const o = k * 4; let a = 0, b = 0; for (let q = 0; q < 4; q++) { const t = wI[o + q]; if (t < 0) continue; const v = s[t]; if (v > 0) a += wW[o + q]; if (v > 1) b += wW[o + q]; } a *= 255; b *= 255; if (snap) { F8[o] = a; F8[o + 1] = b; } else { F8[o] = lerp(F8[o], F8[o + 2], m); F8[o + 1] = lerp(F8[o + 1], F8[o + 3], m); } F8[o + 2] = a; F8[o + 3] = b; }
  texF.needsUpdate = true; if (snap) U.uFogMix.value = 1; else { tween(900, t => { U.uFogMix.value = t; }, 'fog'); U.uFogMix.value = 0; } }
function colorIdx(o) { const p = st.players[o]; return p ? (PEOPLE[p.people] || PEOPLE.crimson)[1] + 1 : 0; }
function syncMarks() { T8.fill(0); for (let i = 0; i < N; i++) { const s = seenOf(i), t = st.tiles[i]; if (s === 2 || ownSeen[i] === -9) ownSeen[i] = s ? t.owner : -1; T8[i * 4] = ownSeen[i] >= 0 && s ? colorIdx(ownSeen[i]) : 0; T8[i * 4 + 3] = s ? 1 : 0; }
  const ok = i => i >= 0 && i < N; if (ok(mk.selected)) T8[mk.selected * 4] |= 8; for (const i of mk.reach) if (ok(+i)) T8[i * 4 + 1] |= 1; for (const i of mk.targets) if (ok(i)) T8[i * 4 + 1] = (T8[i * 4 + 1] & ~1) | 2;
  let P = mk.path; if (P.length) { if (mk.selected >= 0 && P[0] !== mk.selected) P = [mk.selected].concat(P); const dir = (a, b) => 1 + ((Math.round(Math.atan2(cz(b) - cz(a), cx(b) - cx(a)) / 1.0472) + 6) % 6); for (let k = 0; k < P.length; k++) { if (!ok(P[k])) continue; T8[P[k] * 4 + 1] |= 4; T8[P[k] * 4 + 2] = (k ? dir(P[k], P[k - 1]) : 0) * 7 + (k < P.length - 1 ? dir(P[k], P[k + 1]) : 0); } }
  if (mk.sites.length) { let lo = 1e9, hi = -1e9; for (const s of mk.sites) { lo = Math.min(lo, s.score); hi = Math.max(hi, s.score); } for (const s of mk.sites) if (ok(s.i)) { const q = hi > lo ? (s.score - lo) / (hi - lo) : 1; T8[s.i * 4 + 1] |= 8 | ((q > .66 ? 3 : q > .33 ? 2 : 1) << 4); } }
  texT.needsUpdate = true; }

/* ---------- landscape dressing ---------- */
const DCAP = { oak: 900, pine: 700, bush: 900, tuft: 2200, reed: 900, rock: 520, kelp: 900, coral: 520, salt: 520 };
function initDecor() { const mat = objMat('decor'); for (const k in DECOR) { const K = new Kit(); DECOR[k](K); const m = new T3.InstancedMesh(K.geom(), mat, DCAP[k]); m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(DCAP[k] * 3), 3); m.castShadow = !/tuft|kelp|reed/.test(k); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); decor[k] = { m, n: 0, M: new Float32Array(DCAP[k] * 16), C: new Float32Array(DCAP[k] * 3), X: new Float32Array(DCAP[k] * 2) }; } }
function drop(k, x, z, s, a, y, g) { const d = decor[k]; if (d.n >= DCAP[k]) return; const i = d.n++; _e.set(0, a, 0); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(s, s, s)); _m.toArray(d.M, i * 16); d.C[i * 3] = g; d.C[i * 3 + 1] = g * (.96 + .08 * ((a * 7) % 1)); d.C[i * 3 + 2] = g * .95; d.X[i * 2] = x; d.X[i * 2 + 1] = z; }
// kind, how many, inner and outer radius, size
const PLAN = { wood: [['oak', 7, .46, .92, .85], ['pine', 3, .50, .92, .95], ['tuft', 4, .2, .8, 1]], meadow: [['tuft', 9, .1, .9, .8], ['oak', 1, .6, .85, .7], ['bush', 1, .5, .9, .8]], scrub: [['bush', 7, .32, .92, 1], ['tuft', 5, .1, .9, .9], ['rock', 1, .5, .9, .7], ['pine', 1, .55, .85, .8]], dune: [['reed', 5, .35, .92, .8], ['rock', 1, .6, .9, .5]], crag: [['rock', 3, .3, .92, .8], ['pine', 2, .6, .92, .8]], mud: [['reed', 1, .5, .9, .6], ['rock', 2, .4, .9, .6]], kelpbed: [['reed', 5, .3, .9, .8]], reef: [['coral', 9, .30, .92, 1.15], ['rock', 2, .5, .9, .7]], saltpan: [['salt', 8, .30, .92, 1]], silt: [['reed', 5, .4, .9, .9], ['tuft', 3, .3, .9, .9], ['rock', 1, .5, .9, .6]] };
function buildDecor() { for (const k in decor) decor[k].n = 0; const sea = st.sea, lv = level(sea), dens = tierV === 0 ? .6 : 1;
  for (let i = 0; i < N; i++) { if (!seenOf(i)) continue; const t = st.tiles[i], x = cx(i), z = cz(i), wet = t.elev < sea; if (t.town) continue;
    if (t.elev < 0 && t.elev >= sea - 2 && (wet || t.ground === 'mud' || t.ground === 'kelpbed')) { const n = t.ground === 'kelpbed' ? 9 : 1 + (rnd(i, 5) * 5 | 0); for (let k = 0; k < n * dens; k++) { const a = rnd(i, k * 3 + 200) * 6.283, r = .25 + .65 * Math.sqrt(rnd(i, k * 3 + 201)), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; drop('kelp', X, Z, .8 + .6 * rnd(i, k * 3 + 202), a * 3, hAt(X, Z) - .01, .8 + .4 * rnd(i, k + 300)); } }
    if (wet) continue; const plan = PLAN[t.ground]; if (!plan) continue; let q = 0;
    for (const [k, n, r0, r1, s] of plan) { const cnt = n === 1 ? (rnd(i, q * 17 + 9) < .5 ? 1 : 0) : Math.round(n * dens * (.75 + .5 * rnd(i, q * 17 + 9))); for (let j = 0; j < cnt; j++) { const a = (j + rnd(i, q * 61 + j * 3 + 20) * .8) / cnt * 6.283 + rnd(i, q + 40) * 6, r = lerp(r0, r1, Math.sqrt(rnd(i, q * 61 + j * 3 + 21))), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r * .95, y = hAt(X, Z); if (y < lv + (k === 'reed' ? .05 : .13)) continue; const sl = Math.abs(hAt(X + .12, Z) - hAt(X - .12, Z)) + Math.abs(hAt(X, Z + .12) - hAt(X, Z - .12)); if (sl > (k === 'rock' ? .5 : .26)) continue; const v = rnd(i, q * 61 + j * 3 + 22); drop(k, X, Z, s * (.72 + .56 * v), v * 40, y - .015, .82 + .36 * rnd(i, q * 61 + j + 50)); } q++; } }
  cullKey = ''; shadowDirty = true; }
let cullKey = '', shadowDirty = true;
function cullDecor() { const sz = 3, a0 = Math.floor(T.x / sz), b0 = Math.floor(T.z / sz), c0 = Math.round(T.span / 2), key = a0 * 1e6 + b0 * 1e3 + c0; if (key === cullKey) return; cullKey = key; const e = view, x0 = T.x - e.hx - sz - 1, x1 = T.x + e.hx + sz + 1, z0 = T.z - e.hzT - sz - 1, z1 = T.z + e.hzB + sz + 2, far = T.span > 34;
  for (const k in decor) { const d = decor[k], M = d.m.instanceMatrix.array, c = d.m.instanceColor.array; let n = 0; const step = far && (k === 'tuft' || k === 'reed' || k === 'kelp') ? 3 : 1; for (let i = 0; i < d.n; i += step) { const x = d.X[i * 2], z = d.X[i * 2 + 1]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const a = i * 16, b = n * 16; for (let q = 0; q < 16; q++) M[b + q] = d.M[a + q]; c[n * 3] = d.C[i * 3]; c[n * 3 + 1] = d.C[i * 3 + 1]; c[n * 3 + 2] = d.C[i * 3 + 2]; n++; } d.m.count = n; d.m.visible = n > 0; d.m.instanceMatrix.needsUpdate = true; d.m.instanceColor.needsUpdate = true; } shadowDirty = true; }
const townKits = new Map(), findKits = {}, objMats = {};
function setMesh(old, K, mat) { if (old) { scene.remove(old); old.geometry.dispose(); } shadowDirty = true; if (!K.p.length) return null; const m = new T3.Mesh(K.geom(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }
function syncProps() { let sig = '' + st.sea; const L = []; for (let i = 0; i < N; i++) { const t = st.tiles[i]; if (t.find && !t.town && t.elev >= st.sea && seenOf(i) && FINDS[t.find]) { sig += '|' + i + t.find; L.push(i); } } if (sig === propSig) return; propSig = sig; const K = new Kit(); for (const i of L) { const f = st.tiles[i].find, big = /wreck|ruin/.test(f); let F = findKits[f]; if (!F) { F = findKits[f] = new Kit(); FINDS[f](F); } const x = cx(i) + (big ? .05 : -.36), z = cz(i) + (big ? -.22 : -.26); K.push(x, hAt(x, z) - .01, z, big ? rnd(i, 4) * 1.2 - .6 : 0, big ? 1.1 : 1.12); K.merge(F); K.pop(); } propMesh = setMesh(propMesh, K, objMats.prop); }
function syncTowns() { let sig = ''; const L = []; for (const t of st.towns) { if (t.pop <= 0) continue; const s = seenOf(t.i); if (s === 2 || t.owner === st.you) knownTown.add(t.id); if (!s || !knownTown.has(t.id)) continue; const k = [t.id, t.i, t.owner, t.pop, (t.has || []).join(), t.harbour, t.answer, st.sea].join('/'); sig += k + ';'; L.push(t, k); } if (sig === townSig) return; townSig = sig; const K = new Kit(), keep = new Set(); for (let i = 0; i < L.length; i += 2) { const t = L[i], k = L[i + 1]; keep.add(k); let q = townKits.get(k); if (!q) townKits.set(k, q = townKit(t, t.i)); K.merge(q); } for (const k of townKits.keys()) if (!keep.has(k)) townKits.delete(k); townMesh = setMesh(townMesh, K, objMats.town); }

/* ---------- units ---------- */
const UCAP = 64, SHIP = /^(skiff|raft)$/, TOPH = { skiff: 1.15, barge: .98, raft: 1.28, strider: 1.08, crab: 1.12, spear: .74, slinger: .62, wader: .72, tender: .74, wagon: .72 };
function initUnits() { const mat = objMats.unit = objMat('unit'); for (const k in UNITS) { const K = new Kit(); UNITS[k](K); const g = K.geom(); g.setAttribute('iA', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.setAttribute('iC', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 3), 3).setUsage(T3.DynamicDrawUsage)); const m = new T3.InstancedMesh(g, mat, UCAP); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); unitMesh[k] = m; }
  // standards: a small cloth sign over each unit, shaped and badged per power, with health pips
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = c.lineCap = 'round'; const P = a => { c.beginPath(); a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
  P([[8, 50], [5, 18], [19, 32], [32, 10], [45, 32], [59, 18], [56, 50]]); c.fillRect(8, 53, 48, 5);
  c.save(); c.translate(96, 32); c.rotate(.6); c.beginPath(); c.moveTo(0, -27); c.bezierCurveTo(23, -12, 19, 16, 0, 25); c.bezierCurveTo(-19, 16, -23, -12, 0, -27); c.fill(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 27); c.moveTo(0, 0); c.lineTo(9, -8); c.moveTo(0, 9); c.lineTo(-10, 1); c.stroke(); c.restore();
  c.beginPath(); c.arc(160, 32, 13, 0, 7); c.fill(); for (let i = 0; i < 8; i++) { c.save(); c.translate(160, 32); c.rotate(i * .7854); P([[-5, -17], [5, -17], [0, -29]]); c.restore(); }
  c.lineWidth = 8; for (const y of [20, 40]) { c.beginPath(); c.moveTo(198, y + 5); c.bezierCurveTo(206, y - 12, 214, y - 10, 222, y + 3); c.bezierCurveTo(230, y + 13, 240, y + 8, 250, y - 7); c.stroke(); }
  const tx = new T3.CanvasTexture(cv); tx.anisotropy = 4; const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.setAttribute('iD', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.instanceCount = 0;
  standMesh = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: Object.assign({ uE: { value: tx } }, U), transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 iP,iD;varying vec2 vU;varying vec4 vD;uniform float uZoom;void main(){vU=position.xy+vec2(.5,0.);vD=iD;vec4 v=viewMatrix*vec4(iP.xyz,1.);float s=.52*iP.w*min(uZoom,2.1);v.xy+=vec2(position.x*s,position.y*s*1.35);v.z+=.45;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 vU;varying vec4 vD;uniform sampler2D uE;uniform vec3 uPeople[5];uniform float uTime;
void main(){int o=int(vD.x+.5);vec3 k=uPeople[o];vec2 u=vU;float px=fwidth(u.x)*1.1;vec2 q=u;q.y+=.012*sin(u.x*9.+uTime*3.+vD.w*7.);vec2 c=q-vec2(.5,.62);float x=abs(c.x);
 float cut=o==1?(.10-x*.45):o==2?(x*.42-.10):o==3?0.:(.035*sin(c.x*18.));float d=max(x-.36,max(c.y-.32,-(c.y+.33+cut)));
 vec4 r=vec4(0.);float pole=max(abs(u.x-.5)-.022,max(u.y-.40,-u.y));r=mix(r,vec4(.16,.09,.05,1.),smoothstep(px,-px,pole));
 r=mix(r,vec4(.05,.03,.02,1.),smoothstep(px,-px,d-.045));vec3 cl=k*(.92+.16*sin(u.x*9.+uTime*3.+vD.w*7.));r=mix(r,vec4(mix(vec3(1.,.97,.88),cl,smoothstep(-px,-px*2.-.02,d+.02)),1.),smoothstep(px,-px,d));
 vec2 e=(c-vec2(0.,.03))/.50+.5;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){float m=texture2D(uE,vec2((float(o-1)+e.x)*.25,e.y)).a;r.rgb=mix(r.rgb,o==3?vec3(.16,.07,.02):vec3(1.,.98,.92),m*r.a);}
 if(vD.y<.995){vec2 b=u-vec2(.5,.13);float bx=max(abs(b.x)-.42,abs(b.y)-.085);r=mix(r,vec4(.05,.03,.02,1.),smoothstep(px,-px,bx));float f=(b.x+.38)/.76;if(f>0.&&f<1.&&abs(b.y)<.05){vec3 hc=vD.y>.6?${C('#8fe05a')}:vD.y>.3?${C('#ffc83a')}:${C('#ff5a3c')};r.rgb=f<vD.y?hc:vec3(.16);if(fract(f*5.)<.07)r.rgb*=.3;}}
 r.rgb=mix(r.rgb,r.rgb*.55+.12,vD.z);if(r.a<.02)discard;gl_FragColor=r;
 #include <colorspace_fragment>
}` })); standMesh.frustumCulled = false; standMesh.renderOrder = 6; scene.add(standMesh); }
let nStand = 0;
function syncUnits() { const live = new Set(); for (const u of st.units) { if (u.hp <= 0) continue; if (u.owner !== st.you && seenOf(u.i) !== 2) continue; live.add(u.id); let o = units.get(u.id); if (!o) units.set(u.id, o = mkUnit(u, u.i)); o.kind = u.kind; o.owner = u.owner; o.i = u.i; o.hp = clamp(u.hp / 10, 0, 1); o.beached = !!u.beached; o.dim = u.owner === st.you && (u.acted || u.moves <= 0) ? 1 : 0; o.town = !!st.tiles[u.i].town; o.x = cx(u.i); o.z = cz(u.i); o.wa = o.die = o.lx = o.lz = 0; } for (const id of units.keys()) if (!live.has(id)) units.delete(id); }
function mkUnit(u, i) { return { id: u.id, kind: u.kind, owner: u.owner, i, x: cx(i), z: cz(i), ry: (rnd(u.id, 1) - .5) * 1.4, wp: 0, wa: 0, atk: 0, fl: 0, die: 0, hp: 1, dim: 0, beached: false, town: false, lean: 0, lx: 0, lz: 0 }; }
function put1(key, o, y, s, roll, pitch) { const m = unitMesh[key], n = m.count; if (n >= UCAP) return; m.count = n + 1; _e.set(pitch, o.ry, roll, 'YXZ'); _m.compose(_p.set(o.x + o.lx, y, o.z + o.lz + (o.town ? .74 : 0)), _q.setFromEuler(_e), _s.set(s, s, s)); _m.toArray(m.instanceMatrix.array, n * 16); const a = m.geometry.attributes.iA.array, c = m.geometry.attributes.iC.array, k = U.uPeople.value[colorIdx(o.owner)]; a[n * 4] = o.wp; a[n * 4 + 1] = o.wa; a[n * 4 + 2] = o.atk; a[n * 4 + 3] = o.fl; c[n * 3] = k.r; c[n * 3 + 1] = k.g; c[n * 3 + 2] = k.b; }
function drawUnits(time) { for (const k in unitMesh) unitMesh[k].count = 0; nStand = 0; const sea = U.uSea.value, ip = standMesh.geometry.attributes.iP, id = standMesh.geometry.attributes.iD, big = T.span > 16 ? 1 + Math.min(.9, (T.span - 16) * .035) : 1;
  for (const o of units.values()) { if (o.die >= 1) continue; const dz = o.town ? .74 : 0, ti = hexAt(o.x, o.z); if (o.owner !== st.you && ti >= 0 && seenOf(ti) !== 2) continue; const gy = hAt(o.x, o.z + dz), wet = gy < sea - .02, ship = SHIP.test(o.kind); let key = o.kind, y = gy, roll = 0, pitch = 0; const s = (1 - o.die * .5) * big, bob = Math.sin(time * 1.5 + o.id * 2.1);
    if (key === 'barge' && !wet) key = 'wagon'; if (!unitMesh[key]) key = 'wader';
    const lean = ship && !wet ? 1 : 0; o.lean += (lean - o.lean) * (U.uDrain.value > 0 ? .06 : 1);
    if (wet || ship) { y = Math.max(gy + (ship ? .05 : 0), sea) + bob * .018 * (1 - o.lean); roll = Math.sin(time * 1.1 + o.id) * .05 * (1 - o.lean) + o.lean * (o.id % 2 ? .46 : -.46); pitch = Math.sin(time * .9 + o.id * 3) * .035 * (1 - o.lean); if (!ship && key !== 'barge') { put1('float', o, y - .01, s, roll * .6, pitch); y += .06; } }
    y -= o.die * .35; roll += o.die * 1.1 * (o.id % 2 ? 1 : -1); put1(key, o, y, s, roll, pitch);
    if (nStand < UCAP && o.die < .3 && !o.noflag) { const n = nStand++; ip.setXYZW(n, o.x + o.lx, y + (TOPH[key] || .8) * s * (1 - o.lean * .25), o.z + o.lz + dz, 1); id.setXYZW(n, colorIdx(o.owner), o.hp, o.dim * .8, (o.id * .37) % 1); } }
  for (const k in unitMesh) { const m = unitMesh[k]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.geometry.attributes.iA.needsUpdate = m.geometry.attributes.iC.needsUpdate = true; } standMesh.geometry.instanceCount = nStand; standMesh.visible = nStand > 0; ip.needsUpdate = id.needsUpdate = true; }

/* ---------- gulls and puffs ---------- */
const NG = 90, NP = 96;
function initFx() { const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([0, 0, .05, 0, 0, -.05, .13, .03, 0, .13, .03, 0, 0, 0, -.05, .27, 0, -.04, 0, 0, .05, -.13, .03, 0, 0, 0, -.05, -.13, .03, 0, -.27, 0, -.04, 0, 0, -.05, 0, .01, .10, .025, 0, -.08, -.025, 0, -.08], 3)); g.setAttribute('iG', new T3.InstancedBufferAttribute(new Float32Array(NG * 4), 4)); g.setAttribute('iH', new T3.InstancedBufferAttribute(new Float32Array(NG * 4), 4)); g.instanceCount = 0;
  gulls = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: U, side: T3.DoubleSide, vertexShader: `attribute vec4 iG,iH;uniform float uTime,uGull,uSea;varying float vS;void main(){float b=iH.w,t=clamp(uGull*1.3-iH.z*.3,0.,1.);float A=iG.w+uTime*iH.y;float r=iG.z*(b>.5?(.15+t*1.6):1.);vec3 c=vec3(iG.x+cos(A)*r,uSea+iH.x*(b>.5?t:1.)+.12*sin(uTime+iG.w*5.),iG.y+sin(A)*r*.8);vec2 d=normalize(vec2(-sin(A),cos(A)*.8))*sign(iH.y);float s=b>.5?smoothstep(0.,.08,t)*smoothstep(1.,.85,t)*1.15:1.;vec3 q=position;q.y+=abs(q.x)*sin(uTime*(b>.5?13.:5.)+iG.w*9.)*.55;q*=s;vec3 w=c+vec3(d.y*q.x+d.x*q.z,q.y,-d.x*q.x+d.y*q.z);vS=abs(position.x)>.2?.35:1.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying float vS;void main(){gl_FragColor=vec4(mix(vec3(.25,.28,.32),vec3(1.,.99,.95),vS),1.);\n#include <colorspace_fragment>\n}` })); gulls.frustumCulled = false; scene.add(gulls);
  const h = new T3.InstancedBufferGeometry(); h.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); h.setIndex([0, 1, 2, 0, 2, 3]); h.setAttribute('iP', new T3.InstancedBufferAttribute(new Float32Array(NP * 4), 4)); h.setAttribute('iC', new T3.InstancedBufferAttribute(new Float32Array(NP * 4), 4)); h.instanceCount = 0;
  puffs = new T3.Mesh(h, new T3.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 iP,iC;varying vec2 u;varying vec4 c;void main(){u=position.xy;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;v.z+=.2;gl_Position=projectionMatrix*v;}`, fragmentShader: `varying vec2 u;varying vec4 c;void main(){float d=length(u);if(d>1.)discard;gl_FragColor=vec4(c.rgb*(.86+.2*u.y),c.a*smoothstep(1.,.45,d));\n#include <colorspace_fragment>\n}` })); puffs.frustumCulled = false; puffs.renderOrder = 7; scene.add(puffs); puffs.userData.l = Array.from({ length: NP }, () => ({ t: 1, d: 1 })); puffs.userData.n = 0; }
function puff(x, y, z, vx, vy, vz, r, dur, c, a, grav) { const p = puffs.userData.l[puffs.userData.n++ % NP]; Object.assign(p, { x, y, z, vx, vy, vz, r, t: 0, d: dur, a: a || .8, g: grav || 0 }); _c.set(c); p.cr = _c.r; p.cg = _c.g; p.cb = _c.b; wake(dur * 1000); }
function burst(x, z, c, n, sp) { if (rush) return; const y = Math.max(hAt(x, z), U.uSea.value); for (let i = 0; i < n; i++) { const a = i * 2.4, q = .5 + Math.random() * .6; puff(x + Math.cos(a) * .1, y + .12, z + Math.sin(a) * .1, Math.cos(a) * sp * q, sp * 1.2 * q, Math.sin(a) * sp * q, .07 + Math.random() * .07, .5 + Math.random() * .35, c, .85, 1.8); } }
function drawPuffs(dt) { const P = puffs.geometry.attributes.iP, K = puffs.geometry.attributes.iC; let n = 0; for (const p of puffs.userData.l) { if (p.t >= p.d) continue; p.t += dt; const q = p.t / p.d; if (q >= 1) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; P.setXYZW(n, p.x, p.y, p.z, p.r * (1 + q * 1.4)); K.setXYZW(n++, p.cr, p.cg, p.cb, p.a * (1 - q)); } puffs.geometry.instanceCount = n; puffs.visible = n > 0; if (n) P.needsUpdate = K.needsUpdate = true; }
function syncGulls(from) { const G = gulls.geometry.attributes.iG, Q = gulls.geometry.attributes.iH; let n = 0; const set = (i, r, h, sp, d, b) => { if (n >= NG) return; G.setXYZW(n, cx(i) + (rnd(n, 1) - .5), cz(i) + (rnd(n, 2) - .5), r, rnd(n, 3) * 6.28); Q.setXYZW(n++, h, sp, d, b); };
  const co = []; for (let i = 0; i < N; i++) if (seenOf(i) === 2 && st.tiles[i].elev === st.sea - 1) co.push(i); for (let k = 0; k < Math.min(16, co.length); k++) set(co[rnd(k, 77) * co.length | 0], .9 + rnd(k, 78) * 1.3, 1.1 + rnd(k, 79) * .8, (rnd(k, 80) < .5 ? -1 : 1) * (.35 + .3 * rnd(k, 81)), 0, 0);
  if (from && from.length) for (let k = 0; k < 70; k++) set(from[rnd(k, 90) * from.length | 0], .7 + rnd(k, 91) * 1.4, 2.2 + rnd(k, 92) * 1.6, (rnd(k, 93) < .5 ? -1 : 1) * (.7 + rnd(k, 94)), rnd(k, 95), 1); gulls.geometry.instanceCount = n; G.needsUpdate = Q.needsUpdate = true; }

/* ---------- time ---------- */
function tween(ms, f, tag) { if (tag) for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].tag === tag) { const o = tweens[i]; tweens.splice(i, 1); clearTimeout(o.to); o.res(); } if (rush && !tag) ms = 0; if (ms <= 0) { f(1); return Promise.resolve(); } return new Promise(res => { const o = { t0: performance.now(), ms, f, res, tag }; o.to = setTimeout(() => endTween(o), ms + 1500); tweens.push(o); wake(ms); }); }
function endTween(o) { const i = tweens.indexOf(o); if (i < 0) return; tweens.splice(i, 1); clearTimeout(o.to); o.f(1); o.res(); }
const wait = ms => tween(ms, () => { }), onScreen = i => V.project(i).on, yaw = (a, b) => Math.atan2(cx(b) - cx(a), cz(b) - cz(a));
function turnTo(o, a) { let d = a - o.ry; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; const r0 = o.ry; tween(170, t => { o.ry = r0 + d * ease(t); }, 'turn' + o.id); }
async function playMove(e) { const P = (e.path || []).slice(); let o = units.get(e.unit); const u = st.units.find(q => q.id === e.unit); if (!P.length) return; if (!o) { if (!u) return; units.set(u.id, o = mkUnit(u, P[0])); o.hp = clamp(u.hp / 10, 0, 1); } else if (o.i !== P[0] && Math.hypot(cx(o.i) - cx(P[0]), cz(o.i) - cz(P[0])) < 1.8) P.unshift(o.i);
  o.town = false; o.x = cx(P[0]); o.z = cz(P[0]); if (P.length < 2) return; const show = onScreen(P[0]) || onScreen(P[P.length - 1]), own = o.owner === st.you, step = !show ? 0 : clamp(900 / (P.length - 1), own ? 130 : 90, own ? 230 : 170); syncFog(false);
  for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; turnTo(o, yaw(a, b)); const w0 = o.wp; let dust = 0; await tween(step, t => { o.x = lerp(cx(a), cx(b), t); o.z = lerp(cz(a), cz(b), t); o.wp = w0 + t * 7; o.wa = t < 1 || k < P.length - 1 ? 1 : 0; if (t > .5 && !dust && step) { dust = 1; const y = hAt(o.x, o.z), s = U.uSea.value; puff(o.x, Math.max(y, s) + .05, o.z, 0, .15, 0, .09, .45, y < s ? '#f4fffc' : '#e6d0a0', .5, 0); } }); }
  o.wa = 0; o.i = P[P.length - 1]; o.town = !!st.tiles[o.i].town; }
async function playAttack(e) { const a = units.get(e.unit), at = e.at; let d = null; for (const o of units.values()) if (o.i === at && o !== a && o.die === 0) { d = o; break; } const from = e.from !== undefined ? e.from : a ? a.i : at; if (!onScreen(at) && !onScreen(from)) { if (d && e.killed) d.die = 1; if (a && e.died) a.die = 1; return; }
  const x0 = cx(from), z0 = cz(from), x1 = cx(at), z1 = cz(at), dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, ranged = L > 1.9 || (a && /slinger|raft|crab/.test(a.kind)); if (a) turnTo(a, Math.atan2(dx, dz)); if (d) turnTo(d, Math.atan2(-dx, -dz)); await wait(110);
  if (ranged) { if (a) tween(420, t => { a.atk = t < .3 ? -t / .3 * .5 : Math.sin(clamp((t - .3) / .7, 0, 1) * Math.PI); }); await wait(150); const big = a && a.kind === 'crab', ya = Math.max(hAt(x0, z0), U.uSea.value) + .4, yb = Math.max(hAt(x1, z1), U.uSea.value) + .2, F = big ? .5 : .34; if (!rush) for (let k = 0; k < (big ? 1 : 4); k++) { const j = (k - 1.5) * .09; puff(x0 + j, ya, z0 + j * .5, dx / F, (yb - ya + 3 * F * F) / F, dz / F, big ? .11 : .045, F, big ? '#efe4cd' : '#4a3020', 1, 6); } await wait(F * 1000); }
  else if (a) { tween(380, t => { const q = Math.sin(t * Math.PI); a.lx = dx * .30 * q; a.lz = dz * .30 * q; a.atk = q; a.wa = q; a.wp += .5; }).then(() => { a.lx = a.lz = a.atk = a.wa = 0; }); await wait(170); }
  burst(x1, z1, '#fff2cf', 9, 1.1); const hit = (o, killed, hp) => { if (!o) return; const g = o === d ? 1 : -1, nx = dx / L * g, nz = dz / L * g; tween(300, t => { o.fl = (1 - t) * .9; o.lx = nx * .13 * Math.sin(t * 3.14); o.lz = nz * .13 * Math.sin(t * 3.14); }); if (!isNaN(hp)) o.hp = clamp(hp, 0, 1); if (killed) { burst(o.x, o.z, '#d8c7a4', 7, .7); return tween(520, t => { o.die = t * t; }); } };
  const w = [hit(d, e.killed, d ? d.hp - (e.deal || 0) / 10 : 0)]; if (a && (e.take > 0 || e.died)) { await wait(140); w.push(hit(a, e.died, a.hp - (e.take || 0) / 10)); } await wait(230); await Promise.all(w); }
async function playPop(i, quiet) { syncNow(true); if (!(i >= 0) || !onScreen(i)) return; U.uPop.value.set(cx(i), cz(i), hAt(cx(i), cz(i)), 1); burst(cx(i), cz(i), '#f3deac', quiet ? 8 : 16, 1.0); await tween(quiet ? 320 : 620, t => { U.uPop.value.w = quiet ? 1 + .13 * Math.sin(t * Math.PI) : t < .7 ? 1.12 * ease(t / .7) : lerp(1.12, 1, (t - .7) / .3); }); U.uPop.value.w = 1; }
// a city packs up, a convoy crosses the new sand, and it rises again by the water
async function playMoved(e) { const a = e.from, b = e.i, t = st.towns.find(q => q.id === e.town); if (!t || !(a >= 0) || !(b >= 0) || (!onScreen(a) && !onScreen(b))) return syncNow(true); U.uPop.value.set(cx(a), cz(a), hAt(cx(a), cz(a)), 1); burst(cx(a), cz(a), '#e6d0a0', 14, .9); await tween(520, q => { U.uPop.value.w = 1 - ease(q) * .97; });
  const V3 = []; for (let k = 0; k < 3; k++) { const o = mkUnit({ id: -10 - k, kind: 'barge', owner: t.owner }, a); o.noflag = true; o.ry = yaw(a, b); units.set(o.id, o); V3.push(o); } await tween(1100, q => { V3.forEach((o, k) => { const s = clamp(q * 1.35 - k * .16, 0, 1); o.x = lerp(cx(a), cx(b), s); o.z = lerp(cz(a), cz(b), s); o.wp = q * 26; o.wa = 1; }); }); for (const o of V3) units.delete(o.id); await playPop(b, false); }
// THE SEA FALL
async function playBare(e) { const from = U.uSea.value, to = level(st.sea), tiles = (e.tiles || []).filter(i => seenOf(i)); if (from <= to + .001) return syncNow(true);
  paintChanged(); syncFog(false); syncMarks(); syncDecor(); syncProps(); for (const u of st.units) { const o = units.get(u.id); if (o) o.beached = !!u.beached; } syncGulls(tiles); const s0 = T.span, want = Math.max(T.span, Math.min(maxSpan(), 17 * Math.max(1, view.w / view.h * .8))); U.uWetTop.value = from; U.uWetAmt.value = 1; mk.ebb = false; U.uEbb.value = 0;
  await tween(EBB_MS, t => { const q = t * t * (3 - 2 * t); U.uSea.value = lerp(from, to, .15 * t + .85 * q); U.uDrain.value = Math.pow(Math.max(0, Math.sin(Math.min(1, t * 1.05) * Math.PI)), .7); U.uGull.value = t; if (!goal.on) { T.span = lerp(s0, want, ease(Math.min(1, t * 1.6))); clampT(); } }); U.uSea.value = to; U.uDrain.value = 0; setNext(); syncGulls(); U.uGull.value = 0; tween(6500, t => { U.uWetAmt.value = 1 - t; if (t >= 1) U.uWetTop.value = -9; }, 'dry'); syncTowns(); }
const setNext = () => { U.uNext.value = level(Math.max(-3, st.sea - 1)); };
const PLAY = { move: playMove, attack: playAttack, bare: playBare, moved: playMoved, found: e => playPop(e.i !== undefined ? e.i : (st.towns.find(t => t.id === e.town) || {}).i, false), find: async e => { if (e.i >= 0 && onScreen(e.i)) { burst(cx(e.i), cz(e.i), '#ffd873', 14, 1.1); await wait(220); } } };
PLAY.grow = PLAY.built = PLAY.capture = PLAY.stranded = async e => { const t = st.towns.find(q => q.id === e.town); if (t) await playPop(t.i, true); };
V.play = (events, state) => { const run = async () => { playing = true; rush = false; st = state || st; for (const e of events || []) if (e && e.seen && PLAY[e.type]) { try { await PLAY[e.type](e); } catch (x) { console.error('View.play', x); } } playing = rush = false; syncNow(false); }; return chain = chain.then(run); };
V.hurry = () => { if (!playing) return; rush = true; for (const o of tweens.slice()) if (o.tag !== 'fog' && o.tag !== 'dry') endTween(o); };

/* ---------- state in ---------- */
function syncDecor() { let s = st.sea + ':'; for (let i = 0; i < N; i++) s += seenOf(i) ? String.fromCharCode(48 + groundOf(st.tiles[i]) + (st.tiles[i].town ? 20 : 0)) : '.'; if (s === decorSig) return; decorSig = s; buildDecor(); }
function syncNow(mid) { if (!st) return; if (!mid) { U.uSea.value = level(st.sea); setNext(); } paintChanged(); syncFog(false); syncMarks(); syncDecor(); syncProps(); syncTowns(); if (!mid) { syncUnits(); syncGulls(); } shadowDirty = true; wake(200); }
V.sync = state => { if (state) st = state; if (!playing) syncNow(false); };
V.load = state => { const t0 = performance.now(); st = state; W = st.W; H = st.H; N = W * H; for (const o of tweens.slice()) endTween(o); units.clear(); knownTown = new Set(st.towns.map(t => t.id)); ownSeen = new Int8Array(N).fill(-9); seenPrev = null; decorSig = townSig = propSig = ''; townKits.clear(); U.uDim.value.set(W, H); U.uSea.value = level(st.sea); U.uWetAmt.value = 0; U.uWetTop.value = -9; U.uEbb.value = 0; mk = { selected: -1, reach: [], targets: [], path: [], sites: [], ebb: false };
  buildFields(); gIdx = new Uint8Array(N); for (let i = 0; i < N; i++) gIdx[i] = groundOf(st.tiles[i]); paint(0, 0, GW, GH); texA.needsUpdate = texB.needsUpdate = texL.needsUpdate = true; buildMesh(); frameMist(); buildFog(); T8 = new Uint8Array(N * 4); if (texT) texT.dispose(); texT = new T3.DataTexture(T8, W, H); texT.magFilter = texT.minFilter = T3.NearestFilter; U.uT.value = texT; syncFog(true); syncNow(false);
  const me = st.players[st.you], t = st.towns.find(q => q.id === (me && me.home)) || st.towns.find(q => q.owner === st.you), u = st.units.find(q => q.owner === st.you), i = t ? t.i : u ? u.i : N >> 1; T.x = cx(i); T.z = cz(i); T.span = base(); clampT(); vel.x = vel.z = 0; goal.on = false; wake(600); stat.load = Math.round(performance.now() - t0); };
V.mark = o => { o = o || {}; const e0 = mk.ebb; mk = { selected: o.selected === undefined || o.selected === null ? -1 : o.selected, reach: o.reach || [], targets: o.targets || [], path: o.path || [], sites: o.sites || [], ebb: !!o.ebb }; if (!st) return; syncMarks(); if (mk.ebb !== e0) { const a = U.uEbb.value, b = mk.ebb && st.sea > -3 ? 1 : 0; setNext(); tween(420, t => { U.uEbb.value = lerp(a, b, t); }, 'ebb'); } wake(150); };

/* ---------- camera ---------- */
const view = { w: 1, h: 1, hx: 6, hzT: 10, hzB: 8, half: 12, pitch: 1 };
const FOV = 26, TF = Math.tan(FOV * Math.PI / 360), wide = () => Math.max(1, view.w / view.h * .95);
const base = () => 10.5 * wide(), minSpan = () => 8.4 * wide() * .8, maxSpan = () => Math.max(S3 * W + 3, (1.5 * H + 4) * view.w / view.h);
const maxX = () => S3 * (W - .5), maxZ = () => 1.5 * (H - 1);
function clampT() { T.span = clamp(T.span, minSpan(), maxSpan()); const k = ss(16, 36, T.span / wide()), vh = T.span * view.h / view.w / Math.sin(pitchOf()), mx = k * Math.min(maxX() / 2, Math.max(0, T.span * .34 - .8)), mz = maxZ() / 2, a = k * Math.min(mz, Math.max(0, vh * .30 - .8)), b = k * Math.min(mz, Math.max(0, vh * .24 - .8)); T.x = clamp(T.x, mx, maxX() - mx); T.z = clamp(T.z, a, maxZ() - b); }
const pitchOf = () => lerp(.86, 1.27, ss(8, 46, T.span / wide()));
function placeCam() { const asp = view.w / view.h, pitch = view.pitch = pitchOf(), dist = T.span / 2 / (TF * asp); cam.aspect = asp; cam.near = Math.max(1, dist * .3); cam.far = dist * 2.4 + 20; cam.position.set(T.x, U.uSea.value * .5 + Math.sin(pitch) * dist, T.z + Math.cos(pitch) * dist); cam.rotation.set(-pitch, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const vh = T.span / asp / Math.sin(pitch), z = T.span / wide(); view.hx = T.span * .62; view.hzT = vh * .72; view.hzB = vh * .5; view.half = Math.min(32, Math.max(T.span * .62, vh * .62)); U.uHaze.value.set(dist * 1.02, dist * 1.02 + 46); U.uZoom.value = clamp(z / 11, .9, 3.2);
  const lod = tierV === 0 || z > 26 ? 1 : 0; for (const c of chunks) if (c.geometry.index !== c.userData.lod[lod]) c.geometry.setIndex(c.userData.lod[lod]);
  const S = sunL.shadow.camera, h = view.half; if (view.sx === undefined || Math.abs(view.tx - T.x) > h * .15 || Math.abs(view.tz - T.z) > h * .15 || Math.abs(view.sh / h - 1) > .12) { view.tx = T.x; view.tz = T.z; view.sx = T.x; view.sz = T.z - vh * .06; view.sh = h; S.left = S.bottom = -h * 1.12; S.right = S.top = h * 1.12; S.near = 1; S.far = 100; S.updateProjectionMatrix(); sunL.target.position.set(view.sx, 0, view.sz); sunL.position.copy(SUN).multiplyScalar(50).add(sunL.target.position); sunL.target.updateMatrixWorld(); shadowDirty = true; } }
const _r = new T3.Vector3(), _o = new T3.Vector3(), hitP = { x: 0, z: 0 };
function surf(x, z) { const i = hexAt(x, z); return i < 0 || !seenOf(i) ? U.uSea.value + .15 : Math.max(hAt(x, z), U.uSea.value); }
function cast(px, py) { const r = canvas.getBoundingClientRect(); _r.set((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position).normalize(); _o.copy(cam.position); let t = (_o.y - 4) / -_r.y; const end = (_o.y + 2.5) / -_r.y, under = t => _o.y + _r.y * t <= surf(_o.x + _r.x * t, _o.z + _r.z * t); let a = t; for (; t < end; t += .06) { if (under(t)) { let lo = a, hi = t; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (under(m)) hi = m; else lo = m; } t = hi; break; } a = t; } hitP.x = _o.x + _r.x * t; hitP.z = _o.z + _r.z * t; return hitP; }
V.pick = (x, y) => { if (!st) return -1; placeCam(); const p = cast(x, y); return hexAt(p.x, p.z); };
V.project = i => { if (!st || !(i >= 0)) return { x: 0, y: 0, on: false, scale: 1 }; placeCam(); const x = cx(i), z = cz(i); _v.set(x, surf(x, z), z).project(cam); const X = (_v.x + 1) / 2 * view.w, Y = (1 - _v.y) / 2 * view.h; return { x: X, y: Y, on: X > -40 && Y > -40 && X < view.w + 40 && Y < view.h + 40, scale: base() / T.span }; };
V.camera = () => ({ x: T.x, z: T.z, span: T.span / wide() });
V.setCamera = c => { if (!c || !isFinite(c.x) || !isFinite(c.z)) return; T.x = c.x; T.z = c.z; if (c.span > 0) T.span = c.span * wide(); goal.on = false; vel.x = vel.z = 0; clampT(); wake(200); };
// zoom: 1 = normal, larger is closer
V.focus = (i, o) => { if (!st || !(i >= 0)) return; o = o || {}; const sp = o.zoom ? clamp(base() / o.zoom, minSpan(), maxSpan()) : T.span, ms = o.ms === undefined ? 420 : o.ms; vel.x = vel.z = 0; if (ms <= 0) { T.x = cx(i); T.z = cz(i); T.span = sp; goal.on = false; clampT(); wake(200); return; } Object.assign(goal, { on: true, x: cx(i), z: cz(i), span: sp, t0: performance.now(), ms, x0: T.x, z0: T.z, s0: T.span }); wake(ms + 100); };
V.pan = (dx, dy) => { goal.on = false; vel.x = vel.z = 0; const k = T.span / view.w; T.x -= dx * k; T.z -= dy * k / Math.sin(view.pitch); clampT(); wake(250); };
V.zoomBy = (f, x, y) => { if (!st || !(f > 0)) return; goal.on = false; if (x === undefined) { const r = canvas.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } placeCam(); const a = cast(x, y), ax = a.x, az = a.z; T.span = clamp(T.span / f, minSpan(), maxSpan()); placeCam(); const b = cast(x, y); T.x += ax - b.x; T.z += az - b.z; clampT(); wake(250); };
V.fling = (vx, vy) => { const k = T.span / view.w, s = Math.max(Math.abs(vx), Math.abs(vy)) < 20 ? 1000 : 1; vel.x = clamp(-vx * s * k, -60, 60); vel.z = clamp(-vy * s * k / Math.sin(view.pitch), -60, 60); wake(1500); };
Object.defineProperty(V, 'tier', { get: () => tierV, set: v => { tierPinned = true; setTier(v); } });
function setTier(v) { v = clamp(v | 0, 0, 2); tierV = v; if (!rend) return; rend.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][v])); const ms = [0, 1024, 2048][v]; sunL.castShadow = ms > 0; if (ms && sunL.shadow.mapSize.x !== ms) { sunL.shadow.mapSize.set(ms, ms); if (sunL.shadow.map) { sunL.shadow.map.dispose(); sunL.shadow.map = null; } } size(true); shadowDirty = true; if (st) { decorSig = ''; syncDecor(); } }
function size(force) { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (!force && w === view.w && h === view.h) return; const k = wide(); view.w = w; view.h = h; T.span *= wide() / k; rend.setSize(w, h, false); if (st) { clampT(); cullKey = ''; } wake(200); }

/* ---------- frame ---------- */
const stat = V.stats = { calls: 0, tris: 0, load: 0, ms: 0 }; let fN = 0, fSum = 0, lastRaf = 0, lastTouch = 0;
function frame(now) { requestAnimationFrame(frame); if (!st || document.hidden) return; const active = now < activeUntil || tweens.length > 0 || goal.on; if (active) lastTouch = now; const gap = now - lastRaf; lastRaf = now; if (active && gap < 200 && !tierPinned) { fSum += gap; if (++fN >= 50) { if (fSum / fN > 27 && tierV > 0) setTier(tierV - 1); fN = fSum = 0; } } if (!active && now - lastRender < (now - lastTouch < 5000 ? 32 : 75)) return;
  const dt = Math.min(.05, (now - lastRender) / 1000); lastRender = now; render(now, dt); }
function render(now, dt) { size(); U.uTime.value = now / 1000 % 4000; for (let i = tweens.length - 1; i >= 0; i--) { const o = tweens[i]; if (!o) continue; const t = (now - o.t0) / o.ms; if (t >= 1) endTween(o); else o.f(Math.max(0, t)); }
  if (goal.on) { const t = clamp((now - goal.t0) / goal.ms, 0, 1), e = 1 - Math.pow(1 - t, 3); T.x = lerp(goal.x0, goal.x, e); T.z = lerp(goal.z0, goal.z, e); T.span = lerp(goal.s0, goal.span, e); clampT(); if (t >= 1) goal.on = false; }
  if (vel.x || vel.z) { T.x += vel.x * dt; T.z += vel.z * dt; const d = Math.exp(-dt * 4.2); vel.x *= d; vel.z *= d; if (Math.abs(vel.x) + Math.abs(vel.z) < .15) vel.x = vel.z = 0; else wake(100); clampT(); }
  placeCam(); cullDecor(); drawUnits(now / 1000); drawPuffs(dt); if (tweens.length) shadowDirty = true; rend.shadowMap.needsUpdate = shadowDirty && sunL.castShadow; shadowDirty = false; const t0 = performance.now(); rend.render(scene, cam); stat.ms = performance.now() - t0; stat.calls = rend.info.render.calls; stat.tris = rend.info.render.triangles; if (V.onframe) V.onframe(); }
V.init = c => { try { canvas = c; rend = new T3.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; } if (!rend.capabilities.isWebGL2) return false;
  rend.shadowMap.enabled = true; rend.shadowMap.type = T3.PCFSoftShadowMap; rend.shadowMap.autoUpdate = false; rend.toneMapping = T3.NoToneMapping; rend.setClearColor('#cfe0de'); scene = new T3.Scene(); cam = new T3.PerspectiveCamera(FOV, 1, 1, 200); cam.rotation.order = 'YXZ';
  scene.add(new T3.HemisphereLight('#cfe6f5', '#c9a97c', 1.45)); sunL = new T3.DirectionalLight('#ffe3b4', 2.75); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -.0012; sunL.shadow.normalBias = .02; sunL.shadow.radius = 2.5; scene.add(sunL, sunL.target);
  makeNoise(); objMats.town = objMat('town'); objMats.prop = objMat('prop'); initDecor(); initUnits(); initFx();
  const flat = (w, h) => new T3.PlaneGeometry(w, h, 1, 1).rotateX(-Math.PI / 2).translate(26, 0, 16), layer = (g, m, o) => { const e = new T3.Mesh(g, m); e.frustumCulled = false; e.renderOrder = o; scene.add(e); return e; };
  backdrop = layer(flat(1, 1), mistMat(false), 1); water = layer(flat(64, 46), waterMat(), 2); mistShell = layer(flat(400, 400), mistMat(true), 4);
  tierV = (navigator.deviceMemory || 4) <= 2 ? 0 : 2; size(true); setTier(tierV); c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', () => { view.sx = undefined; shadowDirty = true; wake(500); }); requestAnimationFrame(frame); return true; };

})();
