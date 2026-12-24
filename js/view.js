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
const COLORS = { crimson: '#d63b34', jade: '#2f9468', gold: '#efb12c', azure: '#3f6fd1', persia: '#7d4bb0', mongol: '#58b9dc', inca: '#e8752a', aztec: '#17a39a', ottoman: '#8f2742', han: '#e88fa8', aksum: '#efe6d2', egypt: '#8a5a34' };   // only if Core gives none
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
  uPeople: { value: [col('#fff'), col('#d63b34'), col('#2f9468'), col('#efb12c'), col('#3f6fd1')] }, uEdge: { value: [0, 1, 2, 3, 4].map(() => col('#222')) }, uInk: { value: [0, 1, 2, 3, 4].map(() => col('#fff')) }, uZoom: { value: 1 }, uPop: { value: new T3.Vector4(0, 0, 0, 1) }, uSunV: { value: SUN }, uGull: { value: 0 },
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
uniform sampler2D uT;uniform vec2 uDim;uniform vec3 uPeople[5],uEdge[5];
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
  ov(c,uEdge[own],.9*smoothstep(line*2.9,line*2.0,abs(bE-.07))*view);ov(c,mix(k,vec3(1.),.02),smoothstep(line*1.7,line*.9,abs(bE-.07))*view);
  float u=(fract(bT/.217+.5)-.5)*.217,v=bE-.07;float s;if(own==1)s=abs(u)*1.5+v-.13;else if(own==2)s=length(vec2(u*1.2,v-.03))-.075;else if(own==3)s=max(abs(u)-.05,v-.10);else s=abs(v-.075-.028*sin(u*29.))-.022;
  if(v>-.02)ov(c,uEdge[own],.8*smoothstep(line*.8+px,line*.8-px,s)*view);if(v>0.)ov(c,mix(k,vec3(1.),.02),smoothstep(px,-px,s)*view);}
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
 vColor.xyz=mix(vColor.xyz,iC*(.50+.62*vColor.xyz),aK.x);
#endif`)
    .replace('#include <begin_vertex>', `vec3 transformed=position;float kd=floor(aK.y+.001),ph=fract(aK.y)*6.2832;vFlash=0.;vFol=kd==7.?1.:kd==10.?3.:kd>7.?2.:0.;vec3 org=vec3(0.);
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
    .replace('#include <normal_fragment_maps>', `if(vFol>2.5){vec4 q=texture2D(uWave,vWP.xz*.9+uTime*vec2(.02,.03));normal=normalize((viewMatrix*vec4((q.r-.5)*.5,1.,(q.g-.5)*.5,0.)).xyz);diffuseColor.rgb*=.8+.5*q.b;diffuseColor.rgb+=vec3(.7,.75,.7)*smoothstep(.70,.80,texture2D(uWave,vWP.xz*vec2(1.7,2.6)-uTime*.03).b);}else if(vFol>1.5)normal=normalize((viewMatrix*vec4(-.35,1.,.25,0.)).xyz);else if(vFol>.5){vec4 q=texture2D(uNoise,vWP.xz*1.9+vWP.y*1.3);normal=normalize(normal+(vec3(q.r,q.a,q.g)-.5)*1.1);diffuseColor.rgb*=.72+.62*q.a*(.6+.8*q.r);}`)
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
const PAL = { dome: '#3f9179', domeHi: '#a5e6c9', chalk: '#f3ead6', stone: '#d9cbb0', shade: '#b8a88c', wood: '#8a5f3a', dark: '#5a3d28', plank: '#b98a58', rope: '#d9c08a', copper: '#4fa58c', copperHi: '#8fd6b8', bronze: '#b87a3c', iron: '#6d7072', skin: '#c98d62', skin2: '#8f5b3c', cloth: '#efe3c6', straw: '#dcb865', leather: '#7a4a2c', white: '#fbf7ec' };
const TINT = [1, 0, 0, 0];

/* ---------- troops: one figure kit, dressed per empire ---------- */
// hat, shield, rig, hull, mount, skins, hem and sash colours, spear tip length
const LOOK = {
  crimson: { hat: 'crest', shield: 'tall', rig: 'square', hull: 'ram', mount: 'horse', skin: ['#d0986c', '#b57a50'], hem: '#fbf3e2', sash: '#c9a24a' },
  jade: { hat: 'knot', shield: 'long', rig: 'batten', hull: 'long', mount: 'elephant', skin: ['#b0764c', '#96603c'], hem: '#f0c24a', sash: '#f7e7bd' },
  gold: { hat: 'turban', shield: 'oval', rig: 'mat', hull: 'canoe', mount: 'horse', skin: ['#6b442c', '#573522'], hem: '#fff8e6', sash: '#7a3f22' },
  azure: { hat: 'wrap', shield: 'round', rig: 'twin', hull: 'deep', mount: 'elephant', skin: ['#8f5b3a', '#774a2e'], hem: '#f3d27a', sash: '#d8553a' },
  persia: { hat: 'felt', shield: 'waist', rig: 'stripe', hull: 'ram', mount: 'horse', skin: ['#cf9a70', '#b98258'], hem: '#f0c24a', sash: '#e8803a' },
  mongol: { hat: 'cone', shield: 'small', rig: 'batten', hull: 'deep', mount: 'horse', skin: ['#d3a274', '#bd8a5c'], hem: '#7a4a2c', sash: '#c9542f' },
  inca: { hat: 'plume', shield: 'square', rig: 'trap', hull: 'reed', mount: 'llama', skin: ['#b47a50', '#9a643e'], hem: '#fff3d6', sash: '#b52f3a' },
  aztec: { hat: 'fan', shield: 'feather', rig: 'mat', hull: 'canoe', mount: 'punt', skin: ['#b0754a', '#985f39'], hem: '#fff6e4', sash: '#e2643a' },
  ottoman: { hat: 'sleeve', shield: 'boss', rig: 'lateen', hull: 'ram', mount: 'horse', skin: ['#d6a27a', '#bd865c'], hem: '#f0c24a', sash: '#3f8f86' },
  han: { hat: 'lamellar', shield: 'notch', rig: 'batten', hull: 'deep', mount: 'horse', skin: ['#dcb088', '#c8966a'], hem: '#3d3634', sash: '#a8322a' },
  aksum: { hat: 'band', shield: 'hide', rig: 'square', hull: 'deep', mount: 'camel', skin: ['#6f4730', '#5b3824'], hem: '#c4452f', sash: '#c9a24a' },
  egypt: { hat: 'cloth', shield: 'arch', rig: 'trap', hull: 'reed', mount: 'chariot', skin: ['#a86e46', '#8f5a37'], hem: '#fdf6e6', sash: '#2f8fa0' },
};
let LK = LOOK.crimson;
const IRON = '#c3cacb', BRZ = '#c98f45';
function hat(K, k, big) { const h = LK.hat, T = [1, k[1], 0, 0], y = .375, c = (n, col_, o) => K.add(CYL(n, o.top === undefined ? 1 : o.top), col_, Object.assign({ k }, o));
  if (h === 'crest') { K.add(DOME(9), IRON, { y: y - .004, sx: .066, sy: .058, sz: .068, k }); K.box(BRZ, 0, y - .012, .062, .085, .014, .012, { k }); for (const s of [-1, 1]) K.box(IRON, s * .052, y - .055, .025, .014, .058, .035, { k }); K.box('#ffffff', 0, y + .058, -.008, big ? .13 : .026, .056, big ? .026 : .125, { k: T }); }
  else if (h === 'knot') { K.ball('#2a1d16', 0, y + .010, -.010, .058, { n: 8, k }); K.ball('#2a1d16', 0, y + .078, -.018, .028, { n: 6, k }); c(9, '#f0c24a', { y: y + .018, sx: .061, sy: .013, sz: .061 }); }
  else if (h === 'turban') { K.ball(LK.hem, 0, y + .030, 0, .07, { n: 9, sx: .074, sy: .046, sz: .076, k }); K.add(CYL(8, .2), IRON, { y: y + .055, sx: .036, sy: .050, sz: .036, k }); K.box('#ffffff', 0, y - .06, -.058, .075, .085, .014, { k: T }); }
  else if (h === 'wrap') { K.ball('#ffffff', 0, y + .028, 0, .07, { n: 9, sx: .072, sy: .044, sz: .072, k: T }); K.ball('#ffffff', .058, y + .050, -.02, .030, { n: 6, k: T }); c(9, '#f0c24a', { y: y + .004, sx: .064, sy: .014, sz: .064 }); }
  else if (h === 'felt') { K.add(DOME(9), '#e9c98c', { y: y - .006, sx: .068, sy: .062, sz: .070, k }); K.box('#e9c98c', 0, y - .085, -.052, .10, .10, .022, { k }); c(9, '#ffffff', { y: y + .0, sx: .070, sy: .016, sz: .072, k: T }); }
  else if (h === 'cone') { K.add(CYL(10, .08), IRON, { y: y + .015, sx: .066, sy: .098, sz: .066, k }); c(10, '#6b4a33', { y: y - .012, sx: .080, sy: .038, sz: .080 }); K.add(CYL(5, 0), '#ffffff', { y: y + .108, sx: .020, sy: .060, sz: .020, k: T }); }
  else if (h === 'plume') { K.box('#e9dcc0', 0, y + .008, 0, .110, .052, .110, { k }); c(9, '#ffffff', { y: y + .004, sx: .066, sy: .022, sz: .066, k: T }); for (const s of [-1, 0, 1]) leaf(K, '#fff3d6', s ? '#e2643a' : '#f0c24a', [s * .018, y + .05, .045], [s * .045, y + .135, .035], .012, k); }
  else if (h === 'fan') { K.ball('#241914', 0, y + .006, -.008, .057, { n: 8, k }); c(9, '#ffffff', { y: y + .012, sx: .062, sy: .020, sz: .062, k: T }); for (let s = -3; s <= 3; s++) leaf(K, s % 2 ? '#2f9a78' : '#f3e3b8', s % 2 ? '#7fe0b8' : '#fffbe8', [s * .013, y + .025, -.035], [s * .040, y + .155 - Math.abs(s) * .016, -.055], .012, k); }
  else if (h === 'sleeve') { c(9, '#fbf6ea', { y: y + .008, sx: .064, sy: .115, sz: .064, top: .9 }); K.box('#fbf6ea', 0, y - .045, -.066, .092, .165, .024, { k, rx: .12 }); c(9, '#f0c24a', { y: y + .006, sx: .068, sy: .022, sz: .068 }); }
  else if (h === 'lamellar') { K.add(DOME(8), '#5d6466', { y: y - .004, sx: .066, sy: .062, sz: .068, k }); c(9, '#4a5052', { y: y - .062, sx: .086, sy: .060, sz: .086, top: .76 }); K.add(CYL(5, .2), '#ffffff', { y: y + .072, sx: .022, sy: .062, sz: .022, k: T }); K.ball(LK.skin[0], 0, y - .004, .022, .052, { n: 7, k }); }
  else if (h === 'band') { K.ball('#1f1613', 0, y + .010, -.008, .062, { n: 8, k }); c(9, '#fffaf0', { y: y + .008, sx: .065, sy: .022, sz: .065 }); K.box('#fffaf0', .01, y - .06, -.064, .024, .080, .010, { k }); }
  else if (h === 'cloth') { K.ball('#fdf6e6', 0, y + .014, -.006, .064, { n: 9, k }); for (const s of [-1, 1]) K.box('#fdf6e6', s * .058, y - .075, .012, .030, .095, .050, { k }); K.box('#ffffff', 0, y + .014, .052, .090, .018, .018, { k: T }); K.box('#fdf6e6', 0, y - .085, -.052, .095, .10, .020, { k }); } }
// shield held at the left, face forward
function shield(K, x, y, z, s, k, type) { const T = [1, k[1], k[2], k[3]], N_ = [0, k[1], k[2], k[3]], t = type || LK.shield; K.push(x, y, z, 0, s); const disc = (c, r, d, kk, n) => K.add(CYL(n || 12, .92), c, { z: 0, sx: r, sy: d, sz: r, rx: 1.5708, k: kk });
  if (t === 'tall') { K.box('#ffffff', 0, -.13, 0, .125, .255, .018, { k: T }); for (const q of [-1, 1]) K.box('#ffffff', q * .072, -.13, -.010, .034, .255, .016, { ry: q * .6, k: T }); K.box(BRZ, 0, -.13, .010, .012, .255, .008, { k: N_ }); K.ball(BRZ, 0, 0, .012, .026, { n: 6, k: N_ }); for (const q of [-.128, .112]) K.box(BRZ, 0, q, .009, .130, .013, .008, { k: N_ }); }
  else if (t === 'long') { K.add(CYL(10, .92), '#ffffff', { sx: .060, sy: .020, sz: .15, rx: 1.5708, k: T }); K.add(CYL(10, .92), '#f0c24a', { z: .010, sx: .035, sy: .014, sz: .11, rx: 1.5708, k: N_ }); }
  else if (t === 'oval') { K.add(CYL(12, .92), '#b9804a', { sx: .080, sy: .018, sz: .155, rx: 1.5708, k: N_ }); K.box('#ffffff', 0, -.15, .013, .020, .30, .008, { k: T }); for (const q of [-.06, .06]) K.box('#fff3d6', 0, q, .014, .10, .012, .008, { k: N_ }); }
  else if (t === 'round' || t === 'hide') { disc(t === 'hide' ? '#8a5a38' : '#ffffff', .108, .020, t === 'hide' ? N_ : T, 14); disc(t === 'hide' ? '#ffffff' : BRZ, .058, .030, t === 'hide' ? T : N_); K.ball(BRZ, 0, 0, .030, .028, { n: 7, k: N_ }); }
  else if (t === 'waist') { K.add(CYL(12, .92), '#ffffff', { sx: .082, sy: .018, sz: .14, rx: 1.5708, k: T }); for (const q of [-1, 1]) disc('#c9a06a', .030, .026, N_, 8), K.ball(BRZ, 0, 0, .02, .03, { n: 6, k: N_ }); }
  else if (t === 'small' || t === 'boss') { disc(t === 'boss' ? '#ffffff' : '#c9a06a', .080, .018, t === 'boss' ? T : N_); disc(t === 'boss' ? '#f3e3b8' : '#ffffff', .056, .024, t === 'boss' ? N_ : T); K.ball(IRON, 0, 0, .024, .028, { n: 7, k: N_ }); }
  else if (t === 'square') { K.box('#ffffff', 0, -.075, 0, .145, .145, .018, { k: T }); K.box('#fff3d6', 0, -.030, .008, .060, .055, .010, { k: N_ }); K.box(LK.sash, 0, -.150, 0, .115, .085, .008, { k: N_ }); }
  else if (t === 'feather') { disc('#f7ecd2', .095, .016, N_, 14); disc('#ffffff', .062, .022, T); for (let q = -3; q <= 3; q++) leaf(K, '#2f9a78', '#f0c24a', [q * .022, -.075, .004], [q * .034, -.175, .010], .012, N_); }
  else if (t === 'notch') { K.box('#ffffff', 0, -.10, 0, .115, .20, .018, { k: T }); for (const q of [-1, 1]) K.box('#ffffff', q * .062, q > 0 ? -.13 : -.13, 0, .032, .10, .018, { k: T }), K.box('#ffffff', q * .062, .045, 0, .032, .085, .018, { k: T }); K.box('#3d3634', 0, -.10, .010, .020, .20, .010, { k: N_ }); }
  else if (t === 'arch') { K.box('#f3e4c2', 0, -.13, 0, .135, .175, .018, { k: N_ }); K.add(CYL(12, 1), '#f3e4c2', { y: .045, z: -.009, sx: .0675, sy: .018, sz: .0675, rx: 1.5708, k: N_ }); K.box('#ffffff', 0, -.13, .010, .040, .235, .008, { k: T }); K.box('#6b4428', 0, -.04, .012, .135, .020, .006, { k: N_ }); }
  else if (t === 'wicker') { K.box('#d9b06a', 0, -.24, 0, .185, .42, .020, { k: N_ }); for (let q = 0; q < 6; q++) K.box(q % 2 ? '#ffffff' : '#a87a40', 0, -.215 + q * .068, .010, .187, .018, .010, { k: q % 2 ? T : N_ }); for (const q of [-1, 1]) K.box('#8a5f30', q * .090, -.24, .004, .014, .43, .022, { k: N_ }); }
  K.pop(); }
const spearRod = (K, a, b, k, len) => { K.rod(PAL.wood, a, b, .0095, { k }); const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), l = len || .085; K.rod(IRON, b, [b[0] + dx / L * l, b[1] + dy / L * l, b[2] + dz / L * l], .021, { n: 4, top: 0, k }); };
// one figure, ~.45 tall, facing +z. o: role, ph (step phase), s size, ry, robe, dark, lean, shield, big
function man(K, x, z, o) { o = o || {}; const ph = o.ph || 0, s = o.s || 1, st_ = o.stride || .9, L = d => [0, 1 + ((ph + d) % 1) * .99, .17, st_], k0 = [0, ph * .99, 0, 0], kA = a => [0, 3 + ph * .99, 0, a], kT = a => [1, 3 + ph * .99, 0, a], skin = LK.skin[o.dark ? 1 : 0]; K.push(x, o.y || 0, z, o.ry || 0, s, o.lean || 0);
  if (!o.sit) { for (const [sx, d] of [[-.038, 0], [.038, .5]]) { K.cyl(skin, sx, .02, 0, .023, .15, { n: 6, k: L(d) }); K.cyl(PAL.leather, sx, 0, .006, .029, .05, { n: 6, k: L(d) }); } }
  const body = o.robe || '#ffffff', bt = o.robe ? k0 : [1, ph * .99, 0, 0]; K.cyl(body, 0, .12, 0, .094, .20, { n: 9, top: .64, k: bt }); K.cyl(LK.hem, 0, .118, 0, .097, .020, { n: 9, k: k0 }); K.cyl(LK.sash, 0, .20, 0, .078, .024, { n: 9, k: k0 }); if (o.armor) { K.cyl(o.armor, 0, .215, 0, .080, .105, { n: 9, top: .78, k: k0 }); for (const q of [-1, 1]) K.ball(o.armor, q * .068, .300, 0, .030, { n: 6, k: k0 }); }
  K.ball(skin, 0, .375, 0, .055, { n: 8, k: k0 }); if (!o.bare) hat(K, k0, o.big);
  const arm = (sx, to, k) => { K.rod(o.armor && !o.robe ? '#ffffff' : body, [sx * .068, .295, 0], [(sx * .068 + to[0]) / 2, (.295 + to[1]) / 2, to[2] / 2], .024, { k: k || bt }); K.rod(skin, [(sx * .068 + to[0]) / 2, (.295 + to[1]) / 2, to[2] / 2], to, .018, { k: k ? [0, k[1], k[2], k[3]] : k0 }); };
  const R = o.role;
  if (R === 'spear') { arm(1, [.10, .23, .09], kT(.16)); spearRod(K, [.105, .06, -.05], [.105, .66, .13], kA(.16)); arm(-1, [-.065, .23, .08]); shield(K, -.055, .235, .11, 1, k0, o.shield); }
  else if (R === 'bow') { const k = kA(-.02); arm(-1, [-.05, .30, .16]); arm(1, [.045, .31, .04], kT(-.10)); for (let i = 0; i < 6; i++) { const a = -1.2 + i * .4, P = t => [-.05, .30 + Math.sin(t) * .21, .09 + Math.cos(t) * .11]; K.rod(PAL.dark, P(a), P(a + .4), .0115, { k }); } K.rod('#fff6dd', [-.05, .105, .13], [-.05, .495, .13], .004, { n: 3, k }); K.rod(PAL.plank, [-.02, .305, .02], [-.05, .30, .25], .007, { n: 4, k: kA(.9) }); K.cyl(PAL.leather, .05, .19, -.085, .027, .17, { n: 6, rx: -.25, k: k0 }); K.cyl('#ffffff', .05, .35, -.125, .027, .035, { n: 5, rx: -.25, k: [1, ph * .99, 0, 0] }); }
  else if (R === 'sword') { const k = [0, 4 + ph * .99, .30, 1.1], kt = [1, 4 + ph * .99, .30, 1.1]; arm(1, [.115, .42, .02], kt); K.rod(IRON, [.115, .41, .02], [.13, .60, -.02], .017, { n: 4, top: .9, k }); K.rod(IRON, [.13, .60, -.02], [.12, .70, .04], .015, { n: 4, top: .1, k }); K.box(BRZ, .115, .41, .02, .05, .014, .03, { k }); arm(-1, [-.07, .24, .09]); shield(K, -.055, .24, .12, 1, k0, o.shield); }
  else if (R === 'gladius') { arm(1, [.095, .24, .10], kT(.20)); K.rod(IRON, [.095, .24, .11], [.090, .27, .27], .016, { n: 4, top: .2, k: kA(.20) }); arm(-1, [-.05, .23, .09]); shield(K, -.030, .225, .125, 1.12, k0, 'tall'); }
  else if (R === 'staff') { arm(1, [.11, .24, .06]); arm(-1, [-.10, .24, .05]); K.rod(PAL.wood, [.12, 0, .07], [.12, .56, .07], .011, { k: k0 }); K.ball('#8fd6b8', .12, .59, .07, .035, { k: k0 }); }
  else if (R === 'pack') { arm(1, [.09, .2, .05]); arm(-1, [-.09, .2, .05]); K.ball(PAL.straw, 0, .27, -.10, .075, { n: 7, k: k0 }); }
  else if (R === 'scout') { arm(1, [.10, .23, .08]); arm(-1, [-.06, .36, .06]); spearRod(K, [.11, 0, .09], [.11, .50, .09], k0, .05); K.add(CLOTH(3, 3), '#ffffff', { x: 0, y: .22, z: -.10, sx: .17, sy: .26, rx: .28, k: [1, 2, 0, .012] }); }
  else if (R === 'paddle') { const q = o.sx || 1, k = [0, 6 + ph * .5, 0, .16]; arm(1, [.09, .25, .09]); arm(-1, [-.09, .25, .09]); K.rod(PAL.plank, [q * -.02, .36, .06], [q * .24, .02, .09], .010, { n: 4, k }); K.box(PAL.plank, q * .255, -.10, .09, .035, .13, .012, { k }); }
  else if (R === 'ride') { arm(1, [.07, .22, .12]); arm(-1, [-.07, .22, .12]); }
  else { arm(1, [.095, .19, .04]); arm(-1, [-.095, .19, .04]); }
  return K.pop(); }

/* mounts: all face +z */
const legs4 = (K, w, l, h, r, c, hoof, ph) => { for (const [sx, sz, d] of [[-1, 1, 0], [1, 1, .5], [-1, -1, .5], [1, -1, 0]]) { const k = [0, 1 + ((ph + d) % 1) * .99, h, .55]; K.rod(c, [sx * w, h, sz * l], [sx * w, h * .45, sz * l + .015], r, { n: 6, k, top: .75 }); K.rod(c, [sx * w, h * .45, sz * l + .015], [sx * w, .02, sz * l], r * .72, { n: 6, k }); K.cyl(hoof, sx * w, 0, sz * l + .006, r * .95, .035, { n: 6, k }); } };
function rider(K, y, z, o) { o = o || {}; K.push(0, y, z); for (const s of [-1, 1]) K.rod(PAL.leather, [s * .06, .13, 0], [s * .115, .0, .04], .024, { n: 5 }); K.push(0, 0, 0); man(K, 0, 0, Object.assign({ sit: 1, role: 'ride', ph: o.ph || 0 }, o)); K.pop(); if (o.lance) spearRod(K, [.12, .10, -.20], [.12, .42, .48], [0, 3, 0, .20], .10); K.pop(); }
function horse(K, x, z, ph, c, o) { o = o || {}; K.push(x, 0, z, o.ry || 0, 1); legs4(K, .055, .15, .27, .026, c, '#2f241d', ph); K.ball(c, 0, .33, 0, .1, { n: 10, sx: .088, sy: .095, sz: .235 }); K.ball(c, 0, .345, -.15, .09, { n: 8 }); K.rod(c, [0, .36, .17], [0, .56, .30], .062, { n: 7, top: .62 }); K.ball(c, 0, .565, .355, .05, { n: 7, sx: .036, sy: .042, sz: .088, rx: .45 }); for (const s of [-1, 1]) K.add(CYL(4, 0), c, { x: s * .022, y: .60, z: .31, sx: .014, sy: .045, sz: .014 }); K.add(CLOTH(1, 4), '#2f241d', { x: 0, y: .50, z: .215, sx: .11, sy: .24, ry: 1.57, rx: -.0, k: [0, 2, 0, .008] }); K.rod('#2f241d', [0, .37, -.23], [0, .16, -.31], .022, { n: 5, top: .5, k: [0, 2, 0, .012] }); K.cyl('#ffffff', 0, .395, -.01, .085, .035, { n: 10, k: TINT }); for (const s of [-1, 1]) K.box('#ffffff', s * .088, .27, -.02, .012, .14, .20, { k: TINT }), K.box(LK.hem, s * .090, .262, -.02, .012, .022, .21); if (!o.bare) rider(K, .30, -.02, Object.assign({ ph }, o)); return K.pop(); }
function elephant(K, x, z, ph, o) { o = o || {}; const c = '#8c8580'; K.push(x, 0, z, o.ry || 0, 1); legs4(K, .10, .17, .30, .058, c, '#6d6661', ph); K.ball(c, 0, .43, -.02, .2, { n: 12, sx: .185, sy: .19, sz: .30, hi: '#aaa39d' }); K.ball(c, 0, .52, .29, .13, { n: 10, hi: '#aaa39d' }); for (const s of [-1, 1]) { K.ball('#978f89', s * .13, .50, .23, .1, { n: 8, sx: .022, sy: .115, sz: .085, ry: s * .5, k: [0, 7, 0, .03] }); K.rod('#fdf3dc', [s * .05, .43, .37], [s * .065, .38, .53], .016, { n: 6, top: .3 }); } const P = [[0, .47, .39], [0, .33, .46], [0, .19, .46], [0, .10, .51]]; for (let i = 0; i < 3; i++) K.rod(c, P[i], P[i + 1], .046 - i * .010, { n: 7, top: .8, k: [0, 7, 0, .02] }); K.box('#ffffff', 0, .57, -.04, .30, .05, .32, { k: TINT }); for (const s of [-1, 1]) K.box('#ffffff', s * .185, .33, -.04, .014, .26, .32, { k: TINT }), K.box('#f0c24a', s * .188, .32, -.04, .014, .030, .33); K.box('#ffffff', 0, .56, .345, .12, .09, .03, { k: TINT, rx: -.5 }); K.box(PAL.plank, 0, .61, -.07, .25, .10, .22); for (const s of [-1, 1]) for (const q of [-1, 1]) K.rod(PAL.wood, [s * .115, .70, -.07 + q * .10], [s * .115, .98, -.07 + q * .10], .010, { n: 4 }); K.add(ROOF(), '#ffffff', { y: .97, z: -.07, sx: .32, sy: .11, sz: .29, k: TINT }); K.box('#f0c24a', 0, .955, -.07, .31, .018, .27); man(K, -.05, -.07, { y: .60, s: .72, sit: 1, role: 'spear', ph }); man(K, 0, .20, { y: .54, s: .62, sit: 1, role: 'ride', dark: 1 }); return K.pop(); }

/* ships */
const LAT = () => geo('lat', () => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-.5, 0, 0, .5, .12, 0, 0, .55, .12, .5, .12, 0, .32, 1, 0, 0, .55, .12, .32, 1, 0, -.5, 0, 0, 0, .55, .12], 3)); g.computeVertexNormals(); return g; });
function mast(K, x, z, h, w, o) { o = o || {}; const t = o.tint === undefined ? 1 : o.tint, S_ = [t, 2, 0, .012], W_ = [0, 2, 0, .012], b = .1 + h * .21, rig = LK.rig, yard = (y, q, e) => K.rod(PAL.wood, [x - w * q, y, z + .02], [x + w * q, y + (e || 0), z + .02], .012); K.cyl(PAL.dark, x, .1, z, .018, h, { n: 6 });
  if (rig === 'square' || rig === 'stripe') { K.add(SAIL(), '#ffffff', { x, y: .1 + h * .20, z: z + .02, sx: w, sy: h * .74, sz: w * 1.1, k: S_ }); yard(b, .52); yard(.1 + h * .93, .26); if (rig === 'stripe') for (const q of [.32, .56]) K.add(SAIL(), '#f7ecd2', { x, y: .1 + h * q, z: z + .035, sx: w * (1 - .55 * (q - .2)), sy: h * .10, sz: w * .3, k: W_ }); else if (o.stripe) K.add(SAIL(), PAL.white, { x, y: .1 + h * .42, z: z + .035, sx: w * .84, sy: h * .16, sz: w * .4, k: W_ }); }
  else if (rig === 'batten') { K.add(CLOTH(4, 4), '#ffffff', { x, y: .1 + h * .58, z: z + .05, sx: w * .84, sy: h * .74, k: S_ }); for (let k = 0; k < 5; k++) yard(b + h * (k * .18), .44, .03); }
  else if (rig === 'mat') { K.add(CLOTH(4, 4), '#e6cd92', { x, y: .1 + h * .56, z: z + .04, sx: w * .80, sy: h * .62, k: W_ }); for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) K.add(CLOTH(2, 2), '#ffffff', { x: x + (a - .5) * w * .40 , y: .1 + h * (.41 + c * .30), z: z + .048 , sx: w * .36, sy: h * .27, k: (a + c) % 2 ? S_ : W_ }); yard(.1 + h * .26, .43); yard(.1 + h * .88, .43); }
  else if (rig === 'lateen') { K.add(LAT(), '#ffffff', { x, y: .1 + h * .16, z: z + .03, sx: w * 1.4, sy: h * .95, sz: w, k: S_ }); K.rod(PAL.wood, [x - w * .70, .1 + h * .15, z + .03], [x + w * .46, .1 + h * 1.12, z + .03], .013, { n: 5 }); }
  else if (rig === 'twin') { K.add(SAIL(), '#ffffff', { x, y: .1 + h * .20, z: z + .02, sx: w, sy: h * .46, sz: w, k: S_ }); K.add(SAIL(), PAL.white, { x, y: .1 + h * .66, z: z + .02, sx: w * .68, sy: h * .32, sz: w * .7, k: W_ }); yard(b, .52); yard(.1 + h * .66, .36); }
  else { K.add(SAIL(), '#ffffff', { x, y: .1 + h * .95, z: z + .02, sx: w * 1.12, sy: -h * .66, sz: w, k: S_ }); yard(.1 + h * .94, .58); yard(.1 + h * .30, .30); }
  if (o.flag) K.add(CLOTH(4, 1), '#ffffff', { x: x + .11, y: .14 + h, z, sx: .22, sy: .08, k: [1, 2, 0, .035] }); }
function hull(K, w, h, l, y) { const T = LK.hull, base = T === 'reed' ? ['#c9a24e', '#ecd58c'] : T === 'canoe' ? ['#7a4f30', '#a8744a'] : ['#7d5232', '#b98350']; const w2 = T === 'canoe' || T === 'long' ? w * .78 : T === 'deep' ? w * 1.12 : w, l2 = T === 'canoe' || T === 'long' ? l * 1.14 : l, h2 = T === 'canoe' ? h * .72 : T === 'deep' ? h * 1.18 : h; K.add(HULL(), base[0], { y, sx: w2, sy: h2, sz: l2, hi: base[1] }); K.add(HULL(), '#ffffff', { y: y + h2 * .60, sx: w2 * 1.04, sy: h2 * .32, sz: l2 * 1.01, k: TINT }); const e = l2 * .5, t = y + h2 * 1.4;
  if (T === 'reed') { for (const s of [-1, 1]) { K.rod(base[1], [0, t - .03, s * e * .94], [0, t + .17, s * e * 1.10], .040, { n: 7, top: .7 }); K.rod(base[1], [0, t + .16, s * e * 1.10], [0, t + .24, s * e * 1.00], .030, { n: 7, top: .5 }); } for (let k = -2; k <= 2; k++) K.box('#8a6a2c', 0, y + .02, k * l2 * .17, w2 * 1.0, h2 * .72, .016); }
  else if (T === 'ram') { K.rod(BRZ, [0, y + .06, e * .86], [0, y + .05, e * 1.20], .038, { n: 6, top: .15 }); K.rod(base[1], [0, t - .02, -e * .92], [0, t + .20, -e * .92], .026, { n: 6 }); K.rod(base[1], [0, t + .19, -e * .92], [0, t + .23, -e * .72], .024, { n: 6, top: .4 }); }
  else if (T === 'long') for (const s of [-1, 1]) { K.rod('#f0c24a', [0, t - .03, s * e * .95], [0, t + .13, s * e * 1.10], .026, { n: 6, top: .8 }); K.rod('#f0c24a', [0, t + .125, s * e * 1.10], [0, t + .20, s * e * 1.02], .021, { n: 6, top: .4 }); }
  else if (T === 'deep') { K.box(base[1], 0, t - .06, -e * .72, w2 * .74, .11, l2 * .20); K.box(LK.sash, 0, t + .05, -e * .72, w2 * .78, .018, l2 * .21); K.rod(base[1], [0, t - .02, e * .90], [0, t + .11, e * 1.14], .022, { n: 6, top: .6 }); }
  else K.rod(base[1], [0, t - .03, e * .92], [0, t + .07, e * 1.10], .030, { n: 6, top: .5 }); return y + h2 * .78; }

const rowMen = (K, P, o) => { let i = 0; for (const [x, z, q] of P) man(K, x, z, Object.assign({ ph: (i * .37) % 1, dark: i++ % 2 }, o, q)); };
const wheel = (K, x, y, z, r, spokes) => { K.add(CYL(14, 1), PAL.dark, { x: x - .015, y, z, sx: r, sy: .03, sz: r, rz: -1.5708 }); K.add(CYL(12, 1), PAL.plank, { x: x - .019, y, z, sx: r * .74, sy: .038, sz: r * .74, rz: -1.5708 }); K.add(CYL(8, 1), BRZ, { x: x - .024, y, z, sx: r * .24, sy: .048, sz: r * .24, rz: -1.5708 }); };
const UNITS = {
  skiff(K) { const d = hull(K, .34, .17, .92, -.03); mast(K, 0, .06, .92, .52, { stripe: 1, flag: 1 }); man(K, .02, -.24, { y: d - .06, ph: .2, s: .72, role: 'none' }); K.rod(PAL.wood, [.1, .22, -.38], [.16, -.06, -.58], .014); },
  wader(K) { rowMen(K, [[-.16, .10], [.17, -.05]], { role: 'scout', s: 1.12 }); },
  barge(K) { hull(K, .60, .24, 1.15, -.05); K.box(PAL.plank, 0, .13, -.18, .36, .19, .36); K.add(CYL(12, 1), '#ffffff', { x: 0, y: .31, z: -.36, sx: .19, sy: .36, sz: .13, rx: 1.5708, k: [.85, 0, 0, 0] }); for (const [x, z, s] of [[-.13, .36, .07], [.12, .32, .085], [.0, .43, .06]]) K.box(PAL.straw, x, .13, z, s * 1.6, s * 1.5, s * 1.5, { ry: x * 3 }); mast(K, 0, .10, .78, .62, {}); man(K, .15, .16, { y: .10, ph: .3, s: .7, role: 'pack' }); },
  wagon(K) { K.box(PAL.wood, 0, .15, -.10, .32, .11, .54); K.add(CYL(12, 1), PAL.cloth, { x: 0, y: .25, z: -.36, sx: .175, sy: .50, sz: .20, rx: 1.5708 }); for (const z of [-.30, -.02]) K.add(CYL(12, 1), '#ffffff', { x: 0, y: .252, z, sx: .182, sy: .07, sz: .207, rx: 1.5708, k: TINT }); for (const x of [-.19, .19]) for (const z of [-.28, .10]) wheel(K, x, .11, z, .115); K.rod(PAL.wood, [0, .15, .15], [0, .17, .46], .014); rowMen(K, [[-.10, .42], [.11, .46], [.33, -.10, { robe: PAL.cloth, role: 'staff' }]], { role: 'pack' }); },
  spear(K) { rowMen(K, [[-.27, .15], [0, .21], [.27, .15], [-.14, -.12], [.14, -.12]], { role: 'spear' }); },
  slinger(K) { rowMen(K, [[-.23, .10], [.05, .20], [.26, -.02], [-.04, -.18]], { role: 'bow' }); },
  strider(K) { (MOUNTS[LK.mount] || MOUNTS.horse)(K); },
  raft(K) { hull(K, .52, .32, 1.35, -.07); K.box(PAL.plank, 0, .22, -.46, .28, .13, .24); const one = /mat|lateen/.test(LK.rig); mast(K, 0, .18, 1.02, one ? .74 : .66, { stripe: 1, flag: 1 }); if (!one) mast(K, 0, -.28, .82, .50, { tint: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.rod(PAL.rope, [s * .22, .13, .28 - i * .18], [s * .54, -.03, .22 - i * .18], .012, { n: 4, k: [0, 6, 0, .10] }); for (const x of [-.09, .09]) man(K, x, .44, { y: .10, s: .62, role: 'bow', dark: x > 0 }); },
  crab(K) { for (const x of [-.22, .22]) { K.box(PAL.wood, x, .14, 0, .06, .08, .84); K.rod(PAL.wood, [x, .18, .20], [x, .58, .0], .032); K.rod(PAL.wood, [x, .18, -.24], [x, .58, .0], .032); for (const z of [-.30, .30]) wheel(K, x + (x > 0 ? .05 : -.05), .15, z, .155); } for (const z of [-.36, 0, .36]) K.box(PAL.plank, 0, .16, z, .44, .05, .07); K.rod(BRZ, [-.26, .57, 0], [.26, .57, 0], .034); const k = [0, 4, .57, 1.5]; K.rod(PAL.plank, [0, .36, .22], [0, .98, -.36], .032, { k }); K.ball(PAL.iron, 0, .35, .25, .10, { k, n: 8 }); K.ball(PAL.chalk, 0, 1.02, -.38, .072, { k, n: 7 }); K.push(0, .33, .44, 0, 1.5); shield(K, -.11, 0, 0, 1, [0, 0, 0, 0]); shield(K, .11, 0, 0, 1, [0, 0, 0, 0]); K.pop(); rowMen(K, [[.44, -.10], [-.44, .05]], {}); },
  tender(K) { man(K, .24, .12, { role: 'staff', robe: PAL.white, ph: .1, s: 1.08 }); K.box(PAL.plank, -.10, .16, -.04, .26, .05, .46); for (const x of [-.25, .05]) wheel(K, x, .11, -.04, .115); for (const x of [-.21, .01]) for (const z of [-.24, .16]) K.rod(PAL.wood, [x, .18, z], [x, .50, z], .011); K.add(ROOF(), PAL.white, { x: -.10, y: .49, z: -.04, sx: .50, sy: .13, sz: .34, ry: 1.5708 }); K.box('#ffffff', -.10, .47, -.04, .35, .035, .52, { k: TINT }); K.box('#e9efe6', -.10, .21, -.06, .19, .06, .34); K.box('#4fa58c', -.10, .27, -.06, .20, .012, .07); K.box('#4fa58c', -.10, .271, -.06, .07, .012, .20); man(K, -.10, .36, { ph: .6, robe: PAL.white, dark: 1 }); },
  float(K) { for (let i = 0; i < 6; i++) K.rod(PAL.wood, [-.35 + i * .14, .0, -.44], [-.35 + i * .14, .0, .44], .066, { n: 7 }); for (const z of [-.28, .28]) K.box(PAL.rope, 0, .045, z, .84, .035, .05); },
};
const MOUNTS = {
  horse(K) { horse(K, -.17, .10, 0, '#7a4e30', { role: 'ride', lance: 1 }); horse(K, .19, -.10, .45, '#b08a62', { role: 'ride', lance: 1, dark: 1 }); },
  elephant(K) { K.push(0, 0, -.02, 0, .98); elephant(K, 0, 0, 0); K.pop(); man(K, .36, .20, { role: 'spear', ph: .3, s: .9 }); },
};
/* signature troops */
const parasol = (K, x, z, h, c, k) => { K.rod(PAL.wood, [x, 0, z], [x, h, z], .012, { n: 5 }); K.add(CYL(14, .10), c, { x, y: h - .03, z, sx: .20, sy: .11, sz: .20, k }); K.cyl('#f0c24a', x, h - .045, z, .203, .022, { n: 14 }); K.ball('#f0c24a', x, h + .09, z, .02, { n: 5 }); };
const SIGN = {
  // Legionaries: a closed front of tall shields, short swords, a cloth standard behind
  crimson(K) { rowMen(K, [[-.255, .20], [-.085, .22], [.085, .22], [.255, .20]], { role: 'gladius', armor: IRON, s: 1.06 }); rowMen(K, [[-.17, -.02], [.17, -.02]], { role: 'spear', armor: IRON, dark: 1, s: 1.06 }); man(K, 0, -.14, { armor: BRZ, big: 1, s: 1.14 }); K.rod(PAL.wood, [.12, 0, -.12], [.12, .92, -.12], .013); K.rod('#f0c24a', [-.01, .86, -.10], [.25, .86, -.10], .012, { n: 5 }); K.add(CLOTH(4, 4), '#ffffff', { x: .12, y: .74, z: -.095, sx: .22, sy: .22, k: [1, 2, 0, .012] }); K.box('#f0c24a', .12, .62, -.09, .22, .018, .008); K.add(CYL(10, 1), '#f0c24a', { x: .12, y: .95, z: -.13, sx: .045, sy: .018, sz: .045, rx: 1.5708 }); },
  // War Canoe: very long and low, gilded upswept ends, twelve paddlers, a canopy amidships
  jade(K) { K.add(HULL(), '#6f4630', { y: -.05, sx: .34, sy: .17, sz: 1.72, hi: '#a8703f' }); K.add(HULL(), '#ffffff', { y: .05, sx: .355, sy: .065, sz: 1.73, k: TINT }); for (const s of [-1, 1]) { K.rod('#f0c24a', [0, .16, s * .80], [0, .36, s * .97], .030, { n: 7, top: .75 }); K.rod('#f0c24a', [0, .355, s * .97], [0, .47, s * .90], .023, { n: 7, top: .4 }); } let i = 0; for (const z of [.60, .42, .24, -.24, -.42, -.60]) for (const s of [-1, 1]) man(K, s * .065, z, { y: -.03, sit: 1, s: .74, role: 'paddle', sx: s, ph: Math.abs(z) * .4, dark: i++ % 3 === 0 }); for (const s of [-1, 1]) for (const z of [-.12, .12]) K.rod(PAL.wood, [s * .10, .06, z], [s * .10, .44, z], .011, { n: 4 }); K.add(SWEEPISH(), '#ffffff', { y: .43, sx: .34, sy: .13, sz: .40, k: TINT }); K.box('#f0c24a', 0, .42, 0, .29, .018, .33); man(K, 0, 0, { y: .02, s: .8, role: 'spear' }); parasol(K, .0, -.74, .74, '#f7e7bd'); },
  // Sofa Guard: mounted captain with a long pennon, archers in quilted coats
  gold(K) { K.push(-.02, 0, -.12, 0, 1.06); horse(K, 0, 0, .2, '#e9dcc4', { role: 'ride', dark: 1, armor: '#f3e3b8' }); K.rod(PAL.wood, [.13, .30, -.05], [.13, 1.02, -.05], .012); K.add(CLOTH(6, 2), '#ffffff', { x: .29, y: .92, z: -.05, sx: .32, sy: .16, k: [1, 2, 0, .025] }); K.pop(); rowMen(K, [[-.31, .16], [.02, .33], [.32, .14]], { role: 'bow', armor: '#f3e3b8', s: 1.10 }); },
  // Velaikkara Guard: long blades raised, broad bossed shields, a white parasol of rank
  azure(K) { rowMen(K, [[-.27, .16], [0, .25], [.27, .16], [-.16, -.12], [.18, -.12]], { role: 'sword', armor: BRZ, s: 1.10 }); parasol(K, .01, -.02, .92, '#fffaf0'); },
};
// signature foot soldiers that cross the shallows ride in their own small boats
const SIGNSEA = {
  azure(K) { for (const [x, z, n] of [[-.23, .06, 3], [.23, -.06, 2]]) { K.push(x, 0, z); const d = hull(K, .30, .17, .98, -.05); for (let i = 0; i < n; i++) man(K, 0, .30 - i * .27, { y: d - .09, role: 'sword', armor: BRZ, dark: i % 2, ph: i * .37 }); if (n === 2) parasol(K, 0, -.27, .82, '#fffaf0'); K.pop(); } },
};
const SWEEPISH = () => geo('swp', () => { const v = [], n = 6; const f = t => [t, .22 * Math.pow(Math.abs(t * 2), 2.4)]; for (let i = 0; i < n; i++) { const [a, ya] = f(i / n - .5), [b, yb] = f((i + 1) / n - .5); for (const s of [-1, 1]) { const A = [s * .5, ya, a], B = [s * .5, yb, b], C_ = [0, 1 + ya * .6, a], D = [0, 1 + yb * .6, b]; v.push(...A, ...B, ...D, ...A, ...D, ...C_); } } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
// field fort: ditch bank, sharpened stakes, four corner platforms, a gate
function fortKit(K, tint) { const R = .74, keep = LK; const side = (x0, z0, x1, z1, gap) => { const n = 13; for (let i = 0; i <= n; i++) { const t = i / n; if (gap && Math.abs(t - .5) < .13) continue; const x = lerp(x0, x1, t), z = lerp(z0, z1, t); K.cyl('#8a5f3a', x, -.15, z, .034, .40, { n: 6 }); K.add(CYL(6, 0), '#c99a62', { x, y: .25, z, sx: .034, sy: .07, sz: .034 }); } K.rod('#5a3d28', [x0, .13, z0], [x1, .13, z1], .016, { n: 4, k: gap ? [0, 0, 0, 0] : undefined }); }; const r = R * .72; side(-R, -r, R, -r); side(-R, -r, -R, r); side(R, -r, R, r); side(-R, r, R, r, 1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { K.push(x * R, 0, z * r); for (const a of [-.07, .07]) for (const b of [-.07, .07]) K.rod('#5a3d28', [a, -.15, b], [a, .52, b], .014, { n: 4 }); K.box(PAL.plank, 0, .36, 0, .21, .03, .21); K.add(CYL(4, .05), tint, { y: .52, ry: .785, sx: .18, sy: .12, sz: .18 }); K.pop(); } for (const s of [-1, 1]) K.rod('#5a3d28', [s * .19, -.1, r], [s * .19, .46, r], .024, { n: 5 }); K.rod('#5a3d28', [-.21, .43, r], [.21, .43, r], .022, { n: 5 }); banner(K, -.40, 0, -.24, .62, tint, 1); }

/* ---------- emblems: our own drawings on a 64 grid ---------- */
const EMBLEM = (() => { const at = (c, x, y, a, l, b) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(b, -l * .5, 0, -l); c.quadraticCurveTo(-b, -l * .5, 0, 0); c.fill(); c.restore(); }, P = (c, a) => { c.beginPath(); a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); }, L = (c, w, f) => { c.lineWidth = w; c.beginPath(); f(); c.stroke(); }, cut = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
  return {
    crimson(c) { L(c, 3, () => c.arc(32, 32, 20, -.95, 4.09)); for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const th = 1.32 - k * .50, x = 32 + s * Math.cos(th) * 20, y = 32 + Math.sin(th) * 20; at(c, x, y, s * (th + .62), 14, 7); at(c, x, y, s * (th - .62), 13, 7); } },
    jade(c) { for (const [a, l, b] of [[-1.25, 27, 9], [1.25, 27, 9], [-.72, 33, 11], [.72, 33, 11]]) at(c, 32, 48, a, l, b); cut(c, () => at(c, 32, 51, 0, 44, 18)); at(c, 32, 48, 0, 38, 13); L(c, 5, () => { c.moveTo(12, 55); c.quadraticCurveTo(32, 62, 52, 55); }); },
    gold(c) { c.beginPath(); c.arc(32, 32, 12, 0, 7); c.fill(); L(c, 3.5, () => c.arc(32, 32, 17.5, 0, 7)); for (let i = 0; i < 12; i++) { c.save(); c.translate(32, 32); c.rotate(i * .5236); P(c, [[-3.6, -20.5], [3.6, -20.5], [0, -29]]); c.restore(); } },
    azure(c) { P(c, [[6, 43], [58, 43], [50, 56], [15, 56]]); L(c, 4, () => { c.moveTo(32, 45); c.lineTo(32, 5); }); c.beginPath(); c.moveTo(36, 8); c.quadraticCurveTo(58, 20, 54, 38); c.lineTo(36, 38); c.fill(); c.beginPath(); c.moveTo(28, 13); c.quadraticCurveTo(12, 24, 11, 38); c.lineTo(28, 38); c.fill(); },
    persia(c) { const a = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 13 : i % 4 ? 23 : 29, t = i * Math.PI / 8 - Math.PI / 2; a.push([32 + Math.cos(t) * r, 32 + Math.sin(t) * r]); } P(c, a); cut(c, () => { c.beginPath(); c.arc(32, 32, 7.5, 0, 7); c.fill(); }); c.beginPath(); c.arc(32, 32, 3.8, 0, 7); c.fill(); },
    mongol(c) { L(c, 6, () => { c.moveTo(20, 4); c.quadraticCurveTo(24, 12, 34, 14); c.quadraticCurveTo(50, 20, 46, 32); c.quadraticCurveTo(50, 44, 34, 50); c.quadraticCurveTo(24, 52, 20, 60); }); L(c, 2.5, () => { c.moveTo(20, 5); c.lineTo(20, 59); }); L(c, 4, () => { c.moveTo(8, 32); c.lineTo(52, 32); }); P(c, [[62, 32], [50, 25], [50, 39]]); P(c, [[4, 25], [12, 25], [17, 32], [12, 39], [4, 39], [9, 32]]); },
    inca(c) { P(c, [[-8, -26], [8, -26], [8, -17], [17, -17], [17, -8], [26, -8], [26, 8], [17, 8], [17, 17], [8, 17], [8, 26], [-8, 26], [-8, 17], [-17, 17], [-17, 8], [-26, 8], [-26, -8], [-17, -8], [-17, -17], [-8, -17]].map(q => [32 + q[0], 32 + q[1]])); cut(c, () => c.fillRect(24, 24, 16, 16)); },
    aztec(c) { c.beginPath(); c.ellipse(32, 45, 25, 8, 0, Math.PI, 0); c.fill(); for (const [x, a, l] of [[22, -.28, 30], [32, 0, 38], [42, .28, 30]]) at(c, x, 43, a, l, 9); for (const y of [51, 59]) L(c, 4, () => { c.moveTo(6, y); c.quadraticCurveTo(15, y - 6, 24, y); c.quadraticCurveTo(33, y + 5, 42, y); c.quadraticCurveTo(50, y - 5, 58, y); }); },
    ottoman(c) { c.beginPath(); c.moveTo(32, 40); c.bezierCurveTo(8, 38, 12, 16, 17, 5); c.quadraticCurveTo(23, 11, 25, 18); c.quadraticCurveTo(28, 9, 32, 3); c.quadraticCurveTo(36, 9, 39, 18); c.quadraticCurveTo(41, 11, 47, 5); c.bezierCurveTo(52, 16, 56, 38, 32, 40); c.fill(); L(c, 4, () => { c.moveTo(32, 38); c.lineTo(32, 61); }); at(c, 32, 60, -.75, 25, 8); at(c, 32, 60, .75, 25, 8); },
    han(c) { c.save(); c.translate(32, 27); c.rotate(.7854); for (const q of [-7, 7]) { L(c, 4.5, () => c.rect(-17, q - 5, 34, 10)); L(c, 4.5, () => c.rect(q - 5, -17, 10, 34)); } c.restore(); L(c, 3.5, () => { c.moveTo(32, 48); c.lineTo(32, 63); c.moveTo(29, 53); c.lineTo(26, 63); c.moveTo(35, 53); c.lineTo(38, 63); }); },
    aksum(c) { c.beginPath(); c.moveTo(21, 56); c.lineTo(24, 14); c.arc(32, 13, 8, Math.PI, 0); c.lineTo(43, 56); c.fill(); c.fillRect(13, 56, 38, 5); cut(c, () => { for (const y of [18, 28, 38]) { c.fillRect(27.5, y, 3.5, 5.5); c.fillRect(33, y, 3.5, 5.5); c.fillRect(22, y + 7.6, 20, 1.6); } c.fillRect(28.5, 48, 7, 8); }); },
    egypt(c) { L(c, 4, () => { c.moveTo(30, 62); c.quadraticCurveTo(30, 36, 36, 14); }); at(c, 36, 34, .18, 32, 15); for (const [y, a, l] of [[56, -.75, 30], [58, .85, 30], [46, -.5, 24]]) at(c, 30, y, a, l, 7); },
  }; })();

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
/* ---------- empires: each city style is our own composition from its building tradition. No figures. ---------- */
const DARK = '#4b4038';
const STYLE = {
  crimson: { chalk: '#f4ead8', stone: '#dccbaa', dome: '#b5563a', domeHi: '#e08a5e' },
  jade: { chalk: '#f0d9ad', stone: '#cfae7c', dome: '#c2a06c', domeHi: '#f3dfb4' },
  gold: { chalk: '#f2bd80', stone: '#dc9a5a', dome: '#cf8a4c', domeHi: '#f7cf98' },
  azure: { chalk: '#efe3d8', stone: '#cbb9ae', dome: '#c98a5c', domeHi: '#f4c89a' },
};
function arcade(K, a, b, n, h, c) { // open arches between two points, flat along the top
  const dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n, w = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), r = w * .36; for (let i = 0; i <= n; i++) K.box(c, a[0] + dx * i, -.3, a[1] + dz * i, w * .27, h + .3, .075, { ry });
  for (let i = 0; i < n; i++) { K.push(a[0] + dx * (i + .5), h - r, a[1] + dz * (i + .5), ry); for (let k = 0; k < 4; k++) { const p = k * .785, q = p + .785; K.rod(c, [Math.cos(p) * r, Math.sin(p) * r, 0], [Math.cos(q) * r, Math.sin(q) * r, 0], .032, { n: 4 }); } K.pop(); }
  K.box(c, (a[0] + b[0]) / 2, h - .01, (a[1] + b[1]) / 2, w * n + w * .27, .065, .10, { ry }); }
function portico(K, w, d, h, cols, roof) { K.box(PAL.stone, 0, -.12, 0, w + .10, .18, d + .10); K.box(PAL.chalk, 0, .06, -d * .08, w * .84, h, d * .74); for (let i = 0; i < cols; i++) for (const s of [-1, 1]) K.cyl('#fffaf0', -w / 2 + .02 + i * (w - .04) / (cols - 1), .06, s * d * .46, .019, h, { n: 7, top: .85 }); K.box(DARK, 0, .06, d * .295, .07, h * .72, .012); K.box(PAL.stone, 0, .06 + h, 0, w + .05, .03, d + .05); K.add(ROOF(), roof || '#b5563a', { y: .085 + h, sx: w + .10, sy: h * .55, sz: d + .10, hi: '#e08a5e' }); }
// a redented stone tower that swells and closes like a bud
function budTower(K, r, h) { const P = [1, 1, .95, .87, .75, .60, .42, .24], n = P.length; for (let i = 0; i < n; i++) { const y = h * (i ? .30 + (i - 1) * .10 : 0), t = h * (i ? .10 : .30), a = r * P[i]; K.box(PAL.chalk, 0, y, 0, a * 2, t * .80, a * 1.45); K.box(PAL.chalk, 0, y, 0, a * 1.45, t * .80, a * 2); K.box(PAL.stone, 0, y + t * .78, 0, a * 1.86, t * .24, a * 1.86); } K.add(DOME(8), PAL.stone, { y: h * .99, s: r * .26, hi: '#ead2a4' }); K.box(DARK, 0, .01, r * 1.0, r * .5, h * .19, .02); }
// earthen tower, tapering, with rows of projecting palm timbers
function pegTower(K, r, h, rows) { K.cyl(PAL.stone, 0, -.12, 0, r, h + .12, { n: 9, top: .56, hi: '#f8cd94' }); K.add(CYL(8, .15), PAL.chalk, { y: h, sx: r * .56, sy: r * .95, sz: r * .56, hi: '#f3c58a' }); K.ball('#fbf3df', 0, h + r * 1.0, 0, r * .13, { n: 6 }); for (let j = 0; j < rows; j++) { const y = h * (.34 + .5 * j / Math.max(1, rows - 1)), q = r * (1 - .44 * y / h); for (let k = 0; k < 6; k++) { const a = k * 1.047 + .3; K.rod('#6b4428', [Math.cos(a) * q * .8, y, Math.sin(a) * q * .8], [Math.cos(a) * (q + .045), y + .004, Math.sin(a) * (q + .045)], .0085, { n: 4 }); } } }
function earthHall(K, w, d, h) { K.box(PAL.stone, 0, -.12, 0, w, h + .12, d, { hi: '#f6c78c' }); const n = Math.round(w / .10); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -w / 2 + i * w / n; K.cyl(PAL.stone, x, -.12, s * d / 2, .026, h + .15, { n: 6, top: .7 }); K.add(CYL(6, 0), PAL.chalk, { x, y: h + .02, z: s * d / 2, sx: .026, sy: .085, sz: .026, hi: '#f3c58a' }); } for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) K.rod('#6b4428', [-w / 2 + (i + .5) * w / n, h * (.5 + .3 * j), d / 2 - .02], [-w / 2 + (i + .5) * w / n, h * (.5 + .3 * j), d / 2 + .05], .0085, { n: 4 }); K.box(DARK, 0, 0, d / 2 + .004, .06, h * .42, .02); }
// granite tower of many straight steps under a broad capstone
function stepTower(K, r, h, n) { K.box(PAL.stone, 0, -.14, 0, r * 2.5, .19, r * 2.5); K.box(PAL.chalk, 0, .05, 0, r * 2, h * .20, r * 2); for (let k = -2; k <= 2; k++) K.box(k ? PAL.stone : DARK, k * r * .42, .05, r, r * (k ? .11 : .30), h * (k ? .20 : .15), .03); for (let i = 0; i < n; i++) { const t = i / n, a = r * (.97 - .68 * t), y = .05 + h * (.20 + .62 * t), s = h * .62 / n; K.box(PAL.chalk, 0, y, 0, a * 2, s * .72, a * 2); K.box(PAL.stone, 0, y + s * .68, 0, a * 2.12, s * .34, a * 2.12); for (const q of [-.55, 0, .55]) K.box('#ead9c8', q * a, y + s * .9, a * 1.0, a * .24, s * .55, .025); } K.cyl(PAL.stone, 0, .05 + h * .82, 0, r * .30, h * .03, { n: 8 }); K.add(DOME(8), PAL.dome, { y: .05 + h * .85, sx: r * .36, sy: r * .27, sz: r * .36, hi: PAL.domeHi }); K.cyl('#f0c24a', 0, .05 + h * .85 + r * .33, 0, .014, .085, { n: 5, top: .2 }); }
function barrelGate(K, w, h, n) { for (let i = 0; i < n; i++) { const t = i / n, a = w * (1 - .42 * t), s = h / n; K.box(PAL.chalk, 0, -.1 * !i + h * t, 0, a, s * .74 + .1 * !i, a * .56); K.box(PAL.stone, 0, h * t + s * .7, 0, a * 1.07, s * .32, a * .63); } K.box(DARK, 0, 0, w * .285, w * .22, h * .22, .012); K.add(CYL(10, 1), PAL.dome, { x: -w * .30, y: h * 1.02, sx: w * .13, sy: w * .60, sz: w * .16, rz: -1.5708, hi: PAL.domeHi }); }
function shipyard(K, tint) { K.box(PAL.stone, 0, -.3, 0, .46, .32, .80); for (const z of [-.24, 0, .24]) K.box('#6b4428', 0, .02, z, .34, .035, .04); K.push(0, .05, 0, 0, 1); K.rod('#7a5233', [0, .02, -.36], [0, .02, .34], .025); for (let k = 0; k < 7; k++) { const z = -.28 + k * .095, w = .15 * Math.sin((k + 1.2) / 8.4 * 3.14); for (const s of [-1, 1]) { K.rod('#c8935a', [0, .02, z], [s * w, .08, z], .012, { n: 4 }); K.rod('#d9a769', [s * w, .08, z], [s * w * 1.15, .23, z], .011, { n: 4 }); } } for (const y of [.08, .14]) K.rod('#a8703f', [.13, y, -.24], [.13, y, .24], .012, { n: 4 }); K.pop(); K.rod(PAL.wood, [.24, 0, -.1], [.24, .52, -.1], .016); K.rod(PAL.wood, [.24, .50, -.1], [0, .56, .05], .012); K.add(CLOTH(2, 2), tint, { x: -.25, y: .30, z: -.18, sx: .22, sy: .15, rx: -1.2 }); }

const EMP = {
  crimson: { // Roman: terracotta roofs, colonnades, arches, aqueduct
    camp(K, tint) { for (const [x, z] of [[-.21, .06], [.17, -.10], [.02, .33]]) { K.push(x, 0, z); K.add(ROOF(), '#efe0c2', { sx: .34, sy: .23, sz: .28, ry: .15 }); K.box(tint, 0, .0, 0, .36, .03, .30, { ry: .15 }); K.pop(); } for (let k = 0; k < 14; k++) { const a = k * .449; K.rod(PAL.wood, [Math.cos(a) * .56, -.05, Math.sin(a) * .52], [Math.cos(a) * .57, .15, Math.sin(a) * .53], .017, { n: 5, top: .2 }); } },
    core(K, l) { K.push(0, 0, 0, 0, l === 1 ? 1.05 : l === 2 ? 1.35 : 1.6); if (l > 1) for (let k = 0; k < 3; k++) K.box(k % 2 ? PAL.chalk : PAL.stone, 0, -.12 + k * .05, .03, .62 - k * .05, .10, .50 - k * .06); if (l > 1) K.push(0, .10, 0); portico(K, .42, .30, l > 1 ? .25 : .19, 6); if (l > 1) K.pop(); K.pop(); },
    home(K, q, l, tint) { if (l > 1 && q > .62) { K.box(PAL.chalk, 0, -.1, 0, .25, .46, .23); K.box(PAL.stone, 0, .14, 0, .27, .02, .25); for (const x of [-.075, 0, .075]) { K.box(DARK, x, -.02, .117, .045, .10, .008); K.box(DARK, x, .21, .117, .035, .065, .008); } K.add(ROOF(), '#b5563a', { y: .36, sx: .31, sy: .11, sz: .29, hi: '#e08a5e' }); } else { K.box(PAL.chalk, 0, -.1, 0, .29, .26, .22); K.add(ROOF(), '#b5563a', { y: .16, sx: .35, sy: .12, sz: .29, hi: '#e08a5e' }); K.box(DARK, 0, 0, .112, .05, .10, .008); if (q < .3) K.add(CLOTH(2, 2), tint, { y: .10, z: .16, sx: .17, sy: .10, rx: -1 }); } },
    marks(K, l, put, side) { if (l > 1) put(0, .60, () => { K.box(PAL.chalk, -.13, -.1, 0, .09, .36, .12); K.box(PAL.chalk, .13, -.1, 0, .09, .36, .12); K.box(PAL.chalk, 0, .24, 0, .37, .11, .14); K.box(PAL.stone, 0, .23, 0, .40, .02, .16); K.box('#d9a94a', 0, .27, .072, .18, .045, .01); }); if (l > 1) put(0, -.80, () => arcade(K, [-.86, 0], [.86, 0], 9, l > 2 ? .72 : .56, '#f0e0bf')); if (l > 2) put(side * .56, .18, () => { for (let j = 0; j < 2; j++) { const r = .25 - j * .012; for (let k = 0; k < 16; k++) { const a = k * .3927; K.box(PAL.chalk, Math.cos(a) * r, -.08 + j * .17, Math.sin(a) * r * .82, .035, .20, .05, { ry: -a }); } K.cyl(PAL.stone, 0, .09 + j * .17, 0, 1, .025, { n: 18, sx: r + .035, sz: (r + .035) * .84 }); } K.cyl('#e9cf98', 0, .287, 0, 1, .006, { n: 16, sx: .17, sz: .135 }); }); }, // arena
    busy: (l, s) => [[0, .60, .16], [s * .56, .18, l > 2 ? .34 : 0]] },
  jade: { // Khmer: bud-shaped sandstone towers, causeway, square reservoir
    camp(K, tint) { for (const [x, z, r] of [[-.20, 0, .2], [.20, .05, -.2]]) { K.push(x, 0, z, r); EMP.jade.home(K, .1, 1, tint); K.pop(); } K.cyl('#5fc4c0', 0, 0, .36, .11, .015, { n: 12 }); },
    core(K, l) { if (l === 1) { K.box(PAL.stone, 0, -.12, 0, .50, .20, .44); K.push(0, .07, 0); budTower(K, .14, .62); K.pop(); return; } const w = l === 2 ? .58 : .74; for (let k = 0; k < 3; k++) K.box(k % 2 ? PAL.chalk : PAL.stone, 0, -.14 + k * .10, 0, w - k * .10, .16, (w - k * .10) * .86); K.box(PAL.stone, 0, -.05, w * .43, .13, .22, .16); K.push(0, .21, 0); budTower(K, l === 2 ? .165 : .18, l === 2 ? .95 : 1.25); K.pop(); if (l > 2) for (const x of [-1, 1]) for (const z of [-1, 1]) { K.push(x * .235, .16, z * .19); budTower(K, .098, .74); K.pop(); } },
    home(K, q, l, tint) { for (const x of [-.09, .09]) for (const z of [-.06, .06]) K.cyl('#6b4428', x, -.12, z, .011, .22, { n: 4 }); K.box('#9a6a40', 0, .09, 0, .25, .10, .18); K.box(DARK, 0, .10, .092, .05, .075, .006); const c = q > .5 ? '#9c5a38' : '#b99a5c', h = q > .5 ? '#cf8558' : '#e6cd92'; K.add(ROOF(), c, { y: .18, sx: .35, sy: .13, sz: .29, hi: h }); K.add(ROOF(), c, { y: .245, sx: .23, sy: .13, sz: .18, hi: h }); if (l > 1 && q > .8) K.box(tint, 0, .19, .15, .20, .012, .02); },
    marks(K, l, put, side) { if (l < 2) return; const w = l > 2 ? .46 : .36; put(side * .74, .40, () => { K.box(PAL.stone, 0, -.25, 0, w + .10, .30, w + .06); K.box('#3fb0a8', 0, -.1, 0, w, .157, w - .04, { hi: '#6fd0c4', k: [0, 10, 0, 0] }); K.box(PAL.chalk, 0, .02, 0, .10, .06, .09); }); put(0, .56, () => { K.box(PAL.chalk, 0, -.2, .04, .15, .24, .62); for (const x of [-.085, .085]) { K.rod(PAL.stone, [x, .075, -.24], [x, .075, .32], .014, { n: 5 }); for (let k = 0; k < 5; k++) K.box(PAL.stone, x, .02, -.22 + k * .13, .018, .06, .018); } }); },
    busy: (l, s) => [[s * .74, .40, l > 1 ? .34 : 0], [0, .50, l > 1 ? .15 : 0], [0, .72, l > 1 ? .15 : 0]] },
  gold: { // Mali: earthen walls, projecting timbers, tapering towers
    camp(K, tint) { for (const [x, z] of [[-.21, .0], [.20, .08], [.02, -.24]]) { K.cyl(PAL.chalk, x, -.05, z, .115, .19, { n: 10 }); K.add(CYL(10, .04), PAL.straw, { x, y: .13, z, sx: .17, sy: .16, sz: .17, hi: '#f3dc9a' }); } K.box(tint, .20, .02, .195, .05, .09, .008); },
    core(K, l) { const w = [.40, .56, .74][l - 1], h = [.22, .27, .32][l - 1]; earthHall(K, w, .32, h); const T = [[[0, 1.25]], [[0, 1.75], [-.21, 1.2], [.21, 1.2]], [[0, 2.3], [-.28, 1.6], [.28, 1.6]]][l - 1]; for (const [x, s] of T) { K.push(x, 0, .165); pegTower(K, .085 * Math.sqrt(s) * 1.1, .46 * s, l + 1); K.pop(); } },
    home(K, q, l, tint) { if (q < .25) { K.cyl(PAL.chalk, 0, -.1, 0, .10, .28, { n: 9 }); K.add(CYL(9, .05), PAL.straw, { y: .17, sx: .145, sy: .15, sz: .145, hi: '#f3dc9a' }); return; } const h = q > .72 && l > 1 ? .36 : .22; K.box(PAL.stone, 0, -.1, 0, .26, h + .1, .24, { hi: '#f6c78c' }); K.box('#8f5a32', 0, h - .012, 0, .21, .014, .19); for (const x of [-.12, .12]) for (const z of [-.11, .11]) K.add(CYL(5, 0), PAL.chalk, { x, y: h, z, sx: .022, sy: .06, sz: .022 }); for (const x of [-.07, 0, .07]) K.rod('#6b4428', [x, h * .78, .11], [x, h * .78, .165], .0085, { n: 4 }); K.box(DARK, .03, 0, .121, .05, .10, .008); if (q > .85) K.box(tint, -.07, .05, .124, .05, .08, .006); },
    marks(K, l, put, side) { if (l > 1) put(side * .60, .44, () => { K.push(0, 0, 0); earthHall(K, .30, .22, .20); K.pop(); K.push(.0, 0, 0); pegTower(K, .085, l > 2 ? .66 : .50, 3); K.pop(); }); if (l > 2) put(-side * .62, -.34, () => { earthHall(K, .34, .22, .24); for (const x of [-.14, .14]) { K.push(x, 0, .10); pegTower(K, .062, .50, 3); K.pop(); } }); },
    busy: (l, s) => [[s * .60, .44, l > 1 ? .26 : 0], [-s * .62, -.34, l > 2 ? .28 : 0]] },
  azure: { // Chola: stepped granite towers, long quay, shipyard
    camp(K, tint) { for (const [x, z, r] of [[-.22, .0, .3], [.17, .10, -.2]]) { K.push(x, 0, z, r); K.box('#b98a58', 0, -.05, 0, .27, .15, .18); K.add(ROOF(), '#a98f58', { y: .10, sx: .37, sy: .17, sz: .29, hi: '#e2cb8e' }); K.pop(); } K.push(.02, .05, .38, 1.2, .55); K.add(HULL(), '#9a6a40', { sx: .3, sy: .16, sz: .8, hi: '#d9a769' }); K.pop(); },
    core(K, l) { stepTower(K, [.165, .215, .26][l - 1], [.72, 1.15, 1.62][l - 1], [4, 6, 8][l - 1]); },
    home(K, q, l, tint) { const two = l > 1 && q > .68, h = two ? .33 : .17; K.box('#f0e6d8', 0, -.1, 0, .28, h + .1, .20); K.box(PAL.stone, 0, -.1, .125, .30, .11, .07); for (const x of [-.12, -.04, .04, .12]) K.cyl('#7a4a2c', x, 0, .145, .010, .14, { n: 5 }); K.box('#a5543a', 0, .14, .125, .32, .022, .10, { rx: .25 }); K.box(DARK, 0, 0, .102, .05, .11, .006); K.add(ROOF(), '#a5543a', { y: h, sx: .35, sy: .11, sz: .26, hi: '#d58a62' }); if (q < .2) K.box(tint, 0, .155, .175, .20, .014, .02); },
    marks(K, l, put, side) { if (l > 1) put(0, .60, () => barrelGate(K, l > 2 ? .34 : .28, l > 2 ? .56 : .40, l > 2 ? 5 : 4)); if (l > 2) for (const s of [-1, 1]) put(s * .52, -.42, () => stepTower(K, .12, .74, 5)); },
    busy: (l, s) => [[0, .60, l > 1 ? .22 : 0], [.52, -.42, l > 2 ? .22 : 0], [-.52, -.42, l > 2 ? .22 : 0]] },
};
// the way a canal takes from a stranded city to the nearest open water, as smoothed points
function canalPath(i) { const sea = st.sea, from = new Map([[i, -1]]), q = [i]; let end = -1; while (q.length && end < 0) { const a = q.shift(), x = a % W, y = a / W | 0, o = y & 1; const nb = [[x - 1, y], [x + 1, y], [x - 1 + o, y - 1], [x + o, y - 1], [x - 1 + o, y + 1], [x + o, y + 1]].filter(p => p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H).map(p => p[1] * W + p[0]).sort((a, b) => st.tiles[a].elev - st.tiles[b].elev); for (const b of nb) { if (from.has(b) || st.tiles[b].ground === 'crag') continue; from.set(b, a); if (st.tiles[b].elev < sea) { end = b; break; } q.push(b); } if (from.size > 400) break; }
  if (end < 0) return null; const t = []; for (let a = end; a >= 0; a = from.get(a)) t.unshift([cx(a), cz(a)]); const out = [], P = k => t[clamp(k, 0, t.length - 1)]; for (let k = 0; k < t.length - 1; k++) for (let s = 0; s < 10; s++) { const u = s / 10, a = P(k - 1), b = P(k), c = P(k + 1), d = P(k + 2), f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); out.push([f(0), f(1)]); }
  return out.filter(p => Math.hypot(p[0] - cx(i), p[1] - cz(i)) > .56); }
function canal(K, i, tint) { const P = canalPath(i), lv = level(st.sea); if (!P || P.length < 3) return null; const n = P.length, w = .135, Y = new Array(n), D = []; for (let k = 0; k < n; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; D.push([-dz / L, dx / L]); let y = -9; for (let s = -1; s <= 1; s += .5) y = Math.max(y, hAt(P[k][0] + D[k][0] * w * s * 1.4, P[k][1] + D[k][1] * w * s * 1.4)); Y[k] = y; } for (let k = n - 2; k >= 0; k--) Y[k] = Math.max(Y[k], Y[k + 1]); let m = n; for (let k = 0; k < n; k++) if (Y[k] < lv + .01) { m = Math.min(n, k + 2); break; }
  const V = (x, y, z, nx, ny, nz, c, kd) => { K.p.push(x, y, z); K.n.push(nx, ny, nz); K.c.push(c.r, c.g, c.b); K.k.push(0, kd, 0, 0); }, wc = col('#45b8b0'), bc = col(PAL.chalk), sc = col(PAL.stone), quad = (a, b, c, d, N, q, kd) => { for (const v of [a, b, c, a, c, d]) V(v[0], v[1], v[2], N[0], N[1], N[2], q, kd); };
  for (let k = 0; k < m - 1; k++) { const at = (j, s, y) => [P[j][0] + D[j][0] * s, Math.max(y + Y[j], lv - .02), P[j][1] + D[j][1] * s], N = [D[k][0], 0, D[k][1]], M = [-D[k][0], 0, -D[k][1]], up = [0, 1, 0]; quad(at(k, -w, .03), at(k + 1, -w, .03), at(k + 1, w, .03), at(k, w, .03), up, wc, 10); for (const s of [-1, 1]) { const o = s > 0 ? N : M; quad(at(k, s * w, .075), at(k + 1, s * w, .075), at(k + 1, s * (w + .06), .075), at(k, s * (w + .06), .075), up, bc, 0); quad(at(k, s * (w + .06), .075), at(k + 1, s * (w + .06), .075), at(k + 1, s * (w + .10), -.35), at(k, s * (w + .10), -.35), o, sc, 0); quad(at(k, s * w, .075), at(k + 1, s * w, .075), at(k + 1, s * w, .02), at(k, s * w, .02), s > 0 ? M : N, sc, 0); } }
  // basin beside the city, with boats, and one on its way down
  const b = P[0], y = Y[0]; K.push(b[0], y, b[1]); K.cyl(PAL.stone, 0, -.4, 0, .36, .47, { n: 14 }); K.cyl('#45b8b0', 0, .02, 0, .30, .058, { n: 14, k: [0, 10, 0, 0], hi: '#6fd0c4' }); K.pop(); const boat = (x, z, y, r, s) => { K.push(x, y, z, r, s); K.add(HULL(), '#9a6a40', { sx: .27, sy: .15, sz: .66, hi: '#d9a769' }); K.cyl(PAL.dark, 0, .08, .04, .014, .5, { n: 5 }); K.add(SAIL(), tint, { y: .17, z: .05, sx: .32, sy: .38, sz: .3, k: [0, 2, 0, .01] }); K.pop(); }; boat(b[0] - .10, b[1] + .04, y + .07, .7, .5); boat(b[0] + .12, b[1] - .05, y + .07, 2.2, .42); const j = Math.min(m - 2, Math.round(m * .6)); if (j > 3) boat(P[j][0], P[j][1], Y[j] + .02, Math.atan2(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]), .42);
  return [b[0] - cx(i), b[1] - cz(i)]; }

const has = (t, re) => (t.has || []).some(b => re.test(String(b)));
function house(K, x, z, s, ry, kind, tint) { const y = 0; K.push(x, y, z, ry, s);
  if (kind === 'tent') { K.add(CYL(4, .04), '#ffffff', { ry: .785, sx: .20, sy: .27, sz: .20, k: [.0, 0, 0, 0], hi: PAL.cloth }); K.add(CYL(4, .5), tint, { ry: .785, y: .002, sx: .205, sy: .10, sz: .205 }); K.cyl(PAL.wood, 0, .24, 0, .01, .10, { n: 4 }); }
  else if (kind === 'hut') { K.box(PAL.plank, 0, -.06, 0, .27, .20, .22); K.add(ROOF(), PAL.straw, { y: .14, sx: .37, sy: .16, sz: .32, hi: '#f0d68e' }); K.box(PAL.dark, 0, 0, .112, .06, .10, .01); }
  else if (kind === 'stone') { K.box(PAL.chalk, 0, -.08, 0, .27, .29, .23); K.add(ROOF(), '#a84e36', { y: .21, sx: .33, sy: .13, sz: .29, hi: '#dc8257' }); K.box('#4b4a48', -.06, .09, .116, .04, .06, .008); K.box('#4b4a48', .06, .09, .116, .04, .06, .008); K.add(CLOTH(2, 2), tint, { x: 0, y: .115, z: .165, sx: .20, sy: .11, rx: -1.0 }); }
  else if (kind === 'tall') { K.box(PAL.chalk, 0, -.08, 0, .24, .48, .23); K.box(PAL.stone, 0, .395, 0, .28, .035, .27); K.add(ROOF(), '#a84e36', { y: .43, sx: .29, sy: .12, sz: .28, hi: '#dc8257' }); for (const h of [.10, .26]) for (const w of [-.06, .06]) K.box('#4b4a48', w, h, .116, .038, .07, .008); K.add(CLOTH(2, 2), tint, { x: 0, y: .22, z: .15, sx: .22, sy: .09, rx: -1.0 }); }
  else if (kind === 'dome') { K.cyl(PAL.chalk, 0, -.08, 0, .15, .30, { n: 12 }); K.cyl(PAL.stone, 0, .20, 0, .165, .03, { n: 12 }); K.add(DOME(14), PAL.dome, { y: .23, sx: .145, sy: .135, sz: .145, hi: PAL.domeHi }); K.ball('#f0c24a', 0, .43, 0, .018, { n: 6 }); }
  else if (kind === 'tower') { K.cyl(PAL.chalk, 0, -.08, 0, .095, .66, { n: 12, top: .86 }); K.cyl(PAL.stone, 0, .56, 0, .115, .05, { n: 12 }); K.add(DOME(12), PAL.dome, { y: .61, sx: .09, sy: .10, sz: .09, hi: PAL.domeHi }); K.box('#4b4a48', 0, .36, .08, .035, .08, .02); }
  K.pop(); }
function banner(K, x, y, z, h, tint, s) { s = s || 1; K.cyl(PAL.wood, x, y, z, .013, h, { n: 5 }); K.add(CLOTH(5, 2), tint, { x: x + .13 * s, y: y + h - .07 * s, z, sx: .26 * s, sy: .14 * s, k: [0, 2 + rnd(x * 99 | 0, 2) * .9, 0, .03] }); K.ball('#f0c24a', x, y + h, z, .02, { n: 5 }); }
function townKit(t, i) { const p = st.players[t.owner] || {}, id = EMP[p.people] && STYLE[p.people] ? p.people : 'crimson', keep = Object.assign({}, PAL); Object.assign(PAL, STYLE[id]); try { return townBuild(t, i, id, tintOf(t.owner)); } finally { Object.assign(PAL, keep); } }
function townBuild(t, i, id, tint) { const K = new Kit(), E = EMP[id], lv = level(st.sea), x0 = cx(i), z0 = cz(i), pop = t.pop || 1, dry = t.harbour === 'dry';
  const put = (x, z, f) => { const y = hAt(x0 + x, z0 + z); K.push(x0 + x, y, z0 + z, 0, 1); f(); K.pop(); }, l = pop <= 1 ? 0 : pop < 4 ? 1 : pop < 7 ? 2 : 3;
  // direction to nearest water, for the harbour side
  let wx = 0, wz = 0, bestD = 9; const cut = t.answer === 'channel' ? canal(K, i, tint) : null; if (!cut) for (let a = 0; a < 24; a++) { const A = a * .2618; for (let r = .7; r < 2.3; r += .15) { if (hAt(x0 + Math.cos(A) * r, z0 + Math.sin(A) * r) < (dry ? HX[4] - .25 : lv - .03)) { const w = r - .28 * Math.sin(A); if (w < bestD) { bestD = w; wx = Math.cos(A); wz = Math.sin(A); } break; } } }
  const side = wx > .2 ? -1 : 1, busy = [[0, 0, l === 3 ? .47 : l === 2 ? .40 : .33]]; if (cut) busy.push([cut[0], cut[1], .44]);
  if (!l) put(0, 0, () => { E.camp(K, tint); banner(K, .02, 0, -.12, .66, tint, 1.25); });
  else { put(0, l === 3 ? -.06 : 0, () => E.core(K, l, tint)); E.marks(K, l, put, side); busy.push(...E.busy(l, side)); put(-.30 * side, .30, () => banner(K, 0, 0, 0, .62 + l * .07, tint, 1.35)); }
  // homes on rings, leaving the shore side open
  const n = l ? Math.min(22, 3 + pop * 2 + 2 * (t.has || []).filter(b => b === 'homes').length) : 0; let made = 0; for (let k = 0; k < 60 && made < n; k++) { const ring = k < 10 ? .50 : k < 30 ? .70 : .92, A = k * 2.399 + (t.id || 1) * 1.7, r = ring + (rnd(i, k) - .5) * .10, x = Math.cos(A) * r, z = Math.sin(A) * r * .96; if (bestD < 9 && x * wx + z * wz > .52) continue; const y = hAt(x0 + x, z0 + z); if (y < lv + .06 || Math.abs(hAt(x0 + x + .12, z0 + z) - hAt(x0 + x - .12, z0 + z)) > .22) continue; if (busy.some(o => o[2] && Math.hypot(o[0] - x, o[1] - z) < o[2] + (o[3] || 0))) continue; busy.push([x, z, .215]); made++; const q = rnd(i, k + 60); put(x, z, () => { K.push(0, 0, 0, Math.round(q * 9) * .35 - 1.5, .72 + .14 * q); E.home(K, q, l, tint); K.pop(); }); }
  if (has(t, /^walls$/)) for (let k = 0; k < 18; k++) { const A = k * .349 + .1, B = A + .349, r = 1.06, ax = Math.cos(A) * r, az = Math.sin(A) * r, bx = Math.cos(B) * r, bz = Math.sin(B) * r; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (bestD < 9 && (mx * wx + mz * wz) > .78) continue; const y = Math.min(hAt(x0 + ax, z0 + az), hAt(x0 + bx, z0 + bz)); if (y < lv) continue; K.push(x0 + mx, y, z0 + mz, -(A + B) / 2 + 1.5708, 1); K.box(PAL.stone, 0, -.15, 0, .385, .40, .075); for (const u of [-.13, 0, .13]) K.box(PAL.chalk, u, .25, 0, .065, .05, .08); K.pop(); if (k % 3 === 0) put(ax, az, () => { if (id === 'gold') pegTower(K, .10, .44, 2); else if (id === 'jade') budTower(K, .075, .46); else { K.box(PAL.chalk, 0, -.15, 0, .16, .58, .16); K.box(PAL.stone, 0, .42, 0, .20, .04, .20); if (id === 'azure') K.add(DOME(8), PAL.dome, { y: .46, s: .075, hi: PAL.domeHi }); else K.add(CYL(4, .05), '#b5563a', { y: .46, ry: .785, sx: .15, sy: .10, sz: .15, hi: '#e08a5e' }); } }); }
  if (has(t, /^market$/)) put(wx * -.05 + .34, .52, () => { for (let k = 0; k < 4; k++) { const x = (k % 2) * .19 - .1, z = (k >> 1) * .17; for (const u of [-.06, .06]) K.rod(PAL.wood, [x + u, 0, z], [x + u, .15, z], .008); K.add(CLOTH(2, 2), k % 2 ? PAL.white : tint, { x, y: .165, z, sx: .17, sy: .15, rx: -1.35 }); K.box([PAL.straw, '#d9764a', '#7fae4a', PAL.copper][k], x, 0, z, .11, .07, .07); } });
  if (has(t, /^store$/)) put(-.52, .42, () => { for (const x of [-.09, .09]) { K.cyl(PAL.chalk, x, -.05, 0, .085, .27, { n: 10 }); K.add(CYL(10, .08), PAL.straw, { x, y: .21, sx: .11, sy: .12, sz: .11 }); } });
  if (has(t, /^tower$/)) put(wx * .74 - wz * .42, wz * .74 + wx * .42, () => { K.cyl(PAL.stone, 0, -.2, 0, .14, .26, { n: 10 }); K.cyl(PAL.chalk, 0, .05, 0, .10, .82, { n: 12, top: .72 }); K.cyl(tint, 0, .42, 0, .091, .12, { n: 12, top: .95 }); K.cyl(PAL.stone, 0, .86, 0, .105, .03, { n: 12 }); K.cyl('#ffd873', 0, .89, 0, .055, .09, { n: 8 }); K.add(DOME(10), PAL.dome, { y: .98, s: .075, hi: PAL.domeHi }); });
  if (has(t, /^school$/)) put(.02, -.62, () => { K.box(PAL.stone, 0, -.1, 0, .46, .14, .28); K.box(PAL.chalk, 0, .04, -.02, .38, .22, .20); for (let k = 0; k < 5; k++) K.cyl(PAL.white, -.17 + k * .085, .04, .115, .018, .21, { n: 6 }); K.add(ROOF(), PAL.dome, { y: .25, sx: .46, sy: .11, sz: .30, hi: PAL.domeHi }); });
  if (has(t, /^workshop$/)) put(.60, -.24, () => { K.box('#a5784f', 0, -.05, 0, .30, .22, .20); K.add(ROOF(), '#6b4a35', { y: .17, sx: .36, sy: .11, sz: .26 }); K.cyl('#8a4a36', .10, 0, -.04, .04, .44, { n: 7, top: .75 }); K.ball('#e9e4d8', .11, .50, -.04, .05, { n: 7, k: [0, 7, 0, .1] }); });
  if (has(t, /^drill$/)) put(-.60, -.26, () => { K.box(PAL.stone, 0, -.05, 0, .32, .22, .20); K.add(ROOF(), tint, { y: .17, sx: .38, sy: .11, sz: .26 }); for (const x of [-.1, .0, .1]) K.rod(PAL.wood, [x, 0, .16], [x + .03, .28, .13], .008); });
  if (has(t, /^hall$/)) put(-.34, .66, () => { for (let k = 0; k < 3; k++) K.cyl(PAL.chalk, 0, k * .05 - .02, 0, .19 - k * .045, .055, { n: 8 }); K.cyl(PAL.white, 0, .12, 0, .035, .34, { n: 8, top: .7 }); K.ball('#f0c24a', 0, .50, 0, .05, { n: 9 }); });
  if (has(t, /^farm$/)) put(.66, .30, () => { for (let k = 0; k < 5; k++) K.box(k % 2 ? '#c9b045' : '#7fa548', -.16 + k * .08, -.05, 0, .05, .085, .40, { ry: .1 }); K.box(PAL.chalk, -.02, -.05, -.28, .15, .16, .12); K.add(ROOF(), PAL.straw, { x: -.02, y: .11, z: -.28, sx: .21, sy: .10, sz: .18 }); });
  if (has(t, /^saltworks$/)) put(-.72, .10, () => { for (let k = 0; k < 4; k++) { const x = (k % 2) * .19 - .09, z = (k >> 1) * .19 - .09; K.box(PAL.wood, x, -.05, z, .175, .075, .175); K.box(k % 3 ? '#fff6ef' : '#8fd6cf', x, -.03, z, .145, .06, .145); } K.add(CYL(8, 0), '#fffaf4', { x: .20, y: 0, z: 0, sx: .08, sy: .13, sz: .08 }); });
  if (has(t, /^pumps$/)) put(.40, -.62, () => { K.cyl(PAL.chalk, 0, -.1, 0, .11, .50, { n: 8, top: .65 }); K.add(DOME(8), PAL.dome, { y: .40, s: .08, hi: PAL.domeHi }); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .5; K.rod(PAL.wood, [0, .36, .12], [Math.cos(a) * .27, .36 + Math.sin(a) * .27, .12], .010, { n: 4 }); K.add(CLOTH(1, 1), PAL.white, { x: Math.cos(a) * .17, y: .36 + Math.sin(a) * .17, z: .125, sx: .20, sy: .07, rz: a }); } });
  if (has(t, /^archive$/)) put(-.30, -.50, () => { for (let k = 0; k < 4; k++) K.box(k % 2 ? PAL.stone : PAL.chalk, 0, -.1 + k * .17, 0, .50 - k * .10, .19, .42 - k * .08); K.add(DOME(12), PAL.dome, { y: .57, s: .11, hi: PAL.domeHi }); });
  if (has(t, /^dome$/)) put(.28, -.44, () => { K.cyl(PAL.stone, 0, -.12, 0, .37, .22, { n: 18 }); K.cyl(PAL.chalk, 0, .08, 0, .32, .20, { n: 18 }); for (let k = 0; k < 12; k++) K.cyl(PAL.white, Math.cos(k * .5236) * .335, .08, Math.sin(k * .5236) * .335, .02, .20, { n: 6 }); K.add(DOME(22), '#d9983c', { y: .28, sx: .33, sy: .33, sz: .33, hi: '#ffe39a' }); });
  if (has(t, /^causeway$/)) for (let k = 0; k < 7; k++) { const r = .75 + k * .20, X = -wx * r, Z = -wz * r; K.push(x0 + X, Math.max(hAt(x0 + X, z0 + Z), lv) + .02, z0 + Z, Math.atan2(wx, wz)); K.box(PAL.stone, 0, -.3, 0, .20, .34, .215); K.box(PAL.chalk, .10, .04, 0, .03, .05, .215); K.box(PAL.chalk, -.10, .04, 0, .03, .05, .215); K.pop(); }
  if (!cut && t.harbour && t.harbour !== 'none' && bestD < 9 || has(t, /^harbour$/) && bestD < 9) { const sea = dry ? HX[4] - .20 : lv, a = Math.atan2(wx, wz), top = Math.max(sea + .12, HX[4] - .02), full = has(t, /^harbour$/); K.push(x0 + wx * .62, top, z0 + wz * .62, a, 1); const len = Math.max(.75, bestD - .1 + (full ? .42 : .1)) - .3; K.box(PAL.plank, 0, 0, len / 2, .13, .03, len); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) K.cyl(PAL.dark, s * .06, -.55, len * k / 4.2, .015, .62, { n: 5 });
    if (full) { K.box(PAL.stone, -.32, -.5, len * .55, .16, .54, len * .62); K.box(PAL.stone, .34, -.5, len * .5, .13, .54, len * .5); K.box(PAL.plank, 0, 0, len, .56, .03, .12); K.rod(PAL.wood, [.30, 0, len * .5], [.30, .38, len * .5], .018); K.rod(PAL.wood, [.30, .37, len * .5], [.10, .43, len * .75], .013); K.rod(PAL.rope, [.10, .43, len * .75], [.10, .15, len * .75], .005, { n: 3 }); }
    const boats = full ? 3 : 1; for (let k = 0; k < boats; k++) { const bx = [.24, -.22, .28][k], bz = len * [.82, 1.02, .3][k] + (k ? 0 : .05), gy = hAt(x0 + wx * .62 + Math.cos(a) * bx + Math.sin(a) * bz, z0 + wz * .62 - Math.sin(a) * bx + Math.cos(a) * bz) - top; K.push(bx, dry ? gy + .02 : Math.max(sea - top - .02, gy), bz, k * .5 - .2, .62, 0, dry ? .5 : 0); K.add(HULL(), '#9a6a40', { sx: .27, sy: .15, sz: .66, hi: '#d9a769' }); if (!dry) { K.cyl(PAL.dark, 0, .08, .04, .014, .52, { n: 5 }); K.add(SAIL(), k % 2 ? PAL.white : tint, { y: .17, z: .05, sx: .32, sy: .40, sz: .3, k: [0, 2, 0, .01] }); } K.pop(); } K.pop(); }
  if (id === 'azure' && l && bestD < 9) { const a = Math.atan2(wx, wz), r = Math.max(.74, bestD - .12), y = Math.max(lv + .11, dry ? HX[4] - .06 : -9); K.push(x0 + wx * r, y, z0 + wz * r, a, 1); K.box(PAL.stone, 0, -.6, 0, l === 1 ? .9 : 1.45, .63, .15); K.box(PAL.chalk, 0, .02, 0, l === 1 ? .92 : 1.47, .025, .17); for (let k = 0; k < 6; k++) K.cyl(PAL.dark, -.62 + k * .25, .04, .05, .016, .06, { n: 5 }); if (l > 1) { K.push(side * .52, .02, -.02, side * .35, .92); shipyard(K, tint); K.pop(); } K.pop(); }
  const gs = gateStage(t); if (gs) { const A = Math.atan2(wx || 0, wz || 1); K.push(x0 - wx * .1, Math.max(hAt(x0, z0) + .1, lv + .1), z0 - wz * .1 - .05, A * .0, 1); gate(K, gs, tint); K.pop(); }
  return K; }
const gateStage = t => has(t, /^gate3$/) ? 3 : has(t, /^gate2$/) ? 2 : has(t, /^gate1$/) ? 1 : 0;
// the Sea Gate: twin sea-worn pylons, then a great arch, then a lit bronze ring
function gate(K, s, tint) { for (const d of [-1, 1]) { K.push(d * .78, 0, -.55, 0, 1); K.cyl(PAL.stone, 0, -.6, 0, .27, .75, { n: 8 }); K.cyl(PAL.chalk, 0, .12, 0, .20, s > 1 ? 1.75 : 1.05, { n: 8, top: .72 }); for (let k = 0; k < (s > 1 ? 4 : 2); k++) K.cyl(PAL.copper, 0, .35 + k * .42, 0, .195 - k * .012, .06, { n: 8 }); if (s > 1) K.add(DOME(12), PAL.dome, { y: 1.87, s: .15, hi: PAL.domeHi }); else { for (const u of [-.2, .2]) K.rod(PAL.wood, [u, -.1, .2], [u, 1.35, .2], .016); K.rod(PAL.wood, [-.24, .8, .2], [.24, .8, .2], .014); K.rod(PAL.wood, [-.24, 1.25, .2], [.24, 1.25, .2], .014); } K.add(CLOTH(2, 5), tint, { x: 0, y: s > 1 ? 1.1 : .6, z: .20, sx: .16, sy: .7, k: [0, 2, 0, .012] }); K.pop(); }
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
const colorIdx = o => o >= 0 && st.players[o] ? 1 + o % 4 : 0;
const peopleOf = o => (st.players[o] || {}).people, coreData = () => (window.Core && Core.DATA) || {};
const tintOf = o => { const d = (coreData().peoples || {})[peopleOf(o)]; return (d && d.colour) || COLORS[peopleOf(o)] || ['#d63b34', '#2f9468', '#efb12c', '#3f6fd1'][(o | 0) % 4]; };
// colours, outlines, inks and flag badges for the empires in this game
let emblemTex;
function setEmpires() { const c = emblemTex.image.getContext('2d'); c.clearRect(0, 0, 256, 64); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = c.lineCap = 'round';
  st.players.slice(0, 4).forEach((p, k) => { const q = col(tintOf(k)), lum = .3 * q.r + .6 * q.g + .1 * q.b; U.uPeople.value[k + 1].copy(q); U.uEdge.value[k + 1].set(lum > .10 ? '#2a1a10' : '#fff3d6'); U.uInk.value[k + 1].set(lum > .30 ? '#2e160a' : '#fffaf0'); c.save(); c.translate(k * 64, 0); c.beginPath(); c.rect(1, 1, 62, 62); c.clip(); (EMBLEM[p.people] || EMBLEM.gold)(c); c.restore(); }); emblemTex.needsUpdate = true;
  for (const k in unitMesh) { scene.remove(unitMesh[k]); unitMesh[k].geometry.dispose(); unitMesh[k].dispose(); delete unitMesh[k]; } }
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
const fortOf = i => { const f = st.tiles[i].fort; return f === undefined || f === null || f === false ? -1 : +f; };   // player 0 may own one
function syncProps() { let sig = '' + st.sea; const L = []; for (let i = 0; i < N; i++) { const t = st.tiles[i]; if (t.find && !t.town && t.elev >= st.sea && seenOf(i) && FINDS[t.find]) { sig += '|' + i + t.find; L.push(i); } } const FT = []; for (let i = 0; i < N; i++) if (fortOf(i) >= 0 && seenOf(i)) { sig += '^' + i + fortOf(i); FT.push(i); } if (sig === propSig) return; propSig = sig; const K = new Kit(); for (const i of L) { const f = st.tiles[i].find, big = /wreck|ruin/.test(f); let F = findKits[f]; if (!F) { F = findKits[f] = new Kit(); FINDS[f](F); } const x = cx(i) + (big ? .05 : -.36), z = cz(i) + (big ? -.22 : -.26); K.push(x, hAt(x, z) - .01, z, big ? rnd(i, 4) * 1.2 - .6 : 0, big ? 1.1 : 1.12); K.merge(F); K.pop(); } for (const i of FT) { K.push(cx(i), hAt(cx(i), cz(i)), cz(i)); fortKit(K, tintOf(fortOf(i))); K.pop(); } propMesh = setMesh(propMesh, K, objMats.prop); }
function syncTowns() { let sig = ''; const L = []; for (const t of st.towns) { if (t.pop <= 0) continue; const s = seenOf(t.i); if (s === 2 || t.owner === st.you) knownTown.add(t.id); if (!s || !knownTown.has(t.id)) continue; const k = [t.id, t.i, t.owner, t.pop, (t.has || []).join(), t.harbour, t.answer, st.sea].join('/'); sig += k + ';'; L.push(t, k); } if (sig === townSig) return; townSig = sig; const K = new Kit(), keep = new Set(); for (let i = 0; i < L.length; i += 2) { const t = L[i], k = L[i + 1]; keep.add(k); let q = townKits.get(k); if (!q) townKits.set(k, q = townKit(t, t.i)); K.merge(q); } for (const k of townKits.keys()) if (!keep.has(k)) townKits.delete(k); townMesh = setMesh(townMesh, K, objMats.town); }

/* ---------- units ---------- */
const UCAP = 40, SHIP = /^(skiff|raft)$/;
// a troop model is built the first time that empire fields it, then shared by all of its kind
const sigOf = (o, kind) => { const s = (coreData().signature || {})[peopleOf(o)]; return !!(s && s.base === kind && SIGN[peopleOf(o)]); };
function unitModel(owner, model) { const key = owner + model; let m = unitMesh[key]; if (m) return m; const K = new Kit(), keep = LK; LK = LOOK[peopleOf(owner)] || LOOK.crimson; try { (model === 'sig' ? SIGN[peopleOf(owner)] : model === 'sigsea' ? SIGNSEA[peopleOf(owner)] : UNITS[model])(K); } finally { LK = keep; } const g = K.geom(); g.setAttribute('iA', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.setAttribute('iC', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 3), 3)); m = new T3.InstancedMesh(g, objMats.unit, UCAP); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; let top = 0; for (let i = 1; i < K.p.length; i += 3) top = Math.max(top, K.p[i]); m.userData.top = top; scene.add(m); return unitMesh[key] = m; }
function initUnits() { objMats.unit = objMat('unit');
  // standards: a small cloth sign over each unit, shaped and badged per power, with health pips
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; 
  const tx = emblemTex = new T3.CanvasTexture(cv); tx.anisotropy = 4; const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.setAttribute('iD', new T3.InstancedBufferAttribute(new Float32Array(UCAP * 4), 4).setUsage(T3.DynamicDrawUsage)); g.instanceCount = 0;
  standMesh = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: Object.assign({ uE: { value: tx } }, U), transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 iP,iD;varying vec2 vU;varying vec4 vD;uniform float uZoom;void main(){vU=position.xy+vec2(.5,0.);vD=iD;vec4 v=viewMatrix*vec4(iP.xyz,1.);float s=.52*iP.w*min(uZoom,2.1);v.xy+=vec2(position.x*s,position.y*s*1.35);v.z+=.45;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 vU;varying vec4 vD;uniform sampler2D uE;uniform vec3 uPeople[5],uInk[5];uniform float uTime;
void main(){int o=int(vD.x+.5);bool sig=o>7;if(sig)o-=8;vec3 k=uPeople[o];vec2 u=vU;float px=fwidth(u.x)*1.1;vec2 q=u;q.y+=.012*sin(u.x*9.+uTime*3.+vD.w*7.);vec2 c=q-vec2(.5,.62);float x=abs(c.x);
 float cut=o==1?(.10-x*.45):o==2?(x*.42-.10):o==3?0.:(.035*sin(c.x*18.));float d=max(x-.36,max(c.y-.32,-(c.y+.33+cut)));
 vec4 r=vec4(0.);float pole=max(abs(u.x-.5)-.022,max(u.y-.40,-u.y));r=mix(r,vec4(.16,.09,.05,1.),smoothstep(px,-px,pole));
 r=mix(r,vec4(.05,.03,.02,1.),smoothstep(px,-px,d-.045));vec3 cl=k*(.92+.16*sin(u.x*9.+uTime*3.+vD.w*7.));r=mix(r,vec4(mix(vec3(1.,.97,.88),cl,smoothstep(px,-px,d+.045)),1.),smoothstep(px,-px,d));
 vec2 e=(c-vec2(0.,.03))/.50+.5;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){float m=texture2D(uE,vec2((float(o-1)+e.x)*.25,e.y)).a;r.rgb=mix(r.rgb,uInk[o],m*r.a);}
 if(vD.y<.995){vec2 b=u-vec2(.5,.13);float bx=max(abs(b.x)-.42,abs(b.y)-.085);r=mix(r,vec4(.05,.03,.02,1.),smoothstep(px,-px,bx));float f=(b.x+.38)/.76;if(f>0.&&f<1.&&abs(b.y)<.05){vec3 hc=vD.y>.6?${C('#8fe05a')}:vD.y>.3?${C('#ffc83a')}:${C('#ff5a3c')};r.rgb=f<vD.y?hc:vec3(.16);if(fract(f*5.)<.07)r.rgb*=.3;}}
 if(sig){vec2 q5=u-vec2(.80,.90);float a5=atan(q5.x,q5.y),w5=1.2566;float m5=abs(mod(a5+w5*.5,w5)-w5*.5);float r5=length(q5)*(cos(m5)+sin(m5)*1.05);r=mix(r,vec4(.12,.05,.02,1.),smoothstep(.155+px,.155-px,r5));r=mix(r,vec4(1.,.80,.22,1.),smoothstep(.115+px,.115-px,r5));}
 r.rgb=mix(r.rgb,r.rgb*.55+.12,vD.z);if(r.a<.02)discard;gl_FragColor=r;
 #include <colorspace_fragment>
}` })); standMesh.frustumCulled = false; standMesh.renderOrder = 6; scene.add(standMesh); }
let nStand = 0;
function syncUnits() { const live = new Set(); for (const u of st.units) { if (u.hp <= 0) continue; if (u.owner !== st.you && seenOf(u.i) !== 2) continue; live.add(u.id); let o = units.get(u.id); if (!o) units.set(u.id, o = mkUnit(u, u.i)); o.kind = u.kind; o.owner = u.owner; o.i = u.i; o.hp = clamp(u.hp / 10, 0, 1); o.beached = !!u.beached; o.dim = u.owner === st.you && (u.acted || u.moves <= 0) ? 1 : 0; o.town = !!st.tiles[u.i].town; o.x = cx(u.i); o.z = cz(u.i); o.wa = o.die = o.lx = o.lz = 0; } for (const id of units.keys()) if (!live.has(id)) units.delete(id); }
function mkUnit(u, i) { return { id: u.id, kind: u.kind, owner: u.owner, i, x: cx(i), z: cz(i), ry: (rnd(u.id, 1) - .5) * 1.4, wp: 0, wa: 0, atk: 0, fl: 0, die: 0, hp: 1, dim: 0, beached: false, town: false, lean: 0, lx: 0, lz: 0 }; }
function put1(model, o, y, s, roll, pitch) { const m = unitModel(o.owner, model), n = m.count; if (n >= UCAP) return m; m.count = n + 1; _e.set(pitch, o.ry, roll, 'YXZ'); _m.compose(_p.set(o.x + o.lx, y, o.z + o.lz + (o.town ? .74 : 0)), _q.setFromEuler(_e), _s.set(s, s, s)); _m.toArray(m.instanceMatrix.array, n * 16); const a = m.geometry.attributes.iA.array, c = m.geometry.attributes.iC.array, k = U.uPeople.value[colorIdx(o.owner)]; a[n * 4] = o.wp; a[n * 4 + 1] = o.wa; a[n * 4 + 2] = o.atk; a[n * 4 + 3] = o.fl; c[n * 3] = k.r; c[n * 3 + 1] = k.g; c[n * 3 + 2] = k.b; return m; }
function drawUnits(time) { for (const k in unitMesh) unitMesh[k].count = 0; nStand = 0; const sea = U.uSea.value, ip = standMesh.geometry.attributes.iP, id = standMesh.geometry.attributes.iD, big = T.span > 16 ? 1 + Math.min(.9, (T.span - 16) * .035) : 1;
  for (const o of units.values()) { if (o.die >= 1) continue; const dz = o.town ? .74 : 0, ti = hexAt(o.x, o.z); if (o.owner !== st.you && ti >= 0 && seenOf(ti) !== 2) continue; const gy = hAt(o.x, o.z + dz), wet = gy < sea - .02, ship = SHIP.test(o.kind); let key = o.kind, y = gy, roll = 0, pitch = 0; const s = (1 - o.die * .5) * big, bob = Math.sin(time * 1.5 + o.id * 2.1);
    if (key === 'barge' && !wet) key = 'wagon'; if (!UNITS[key]) key = 'wader'; const sig = sigOf(o.owner, o.kind); if (sig) key = 'sig';
    const lean = ship && !wet && !(sig && o.kind === 'raft') ? 1 : 0; const afloat = sig && wet && !ship && SIGNSEA[peopleOf(o.owner)]; if (afloat) key = 'sigsea'; o.lean += (lean - o.lean) * (U.uDrain.value > 0 ? .06 : 1);
    if (wet || ship) { y = Math.max(gy + (ship ? .05 : 0), sea) + bob * .018 * (1 - o.lean); roll = Math.sin(time * 1.1 + o.id) * .05 * (1 - o.lean) + o.lean * (o.id % 2 ? .46 : -.46); pitch = Math.sin(time * .9 + o.id * 3) * .035 * (1 - o.lean); if (!ship && !afloat && key !== 'barge') { put1('float', o, y - .01, s, roll * .6, pitch); y += .06; } }
    y -= o.die * .35; roll += o.die * 1.1 * (o.id % 2 ? 1 : -1); const mesh = put1(key, o, y, s, roll, pitch);
    if (nStand < UCAP && o.die < .3 && !o.noflag) { const n = nStand++; ip.setXYZW(n, o.x + o.lx, y + (mesh.userData.top + .03) * s * (1 - o.lean * .25), o.z + o.lz + dz, 1); id.setXYZW(n, colorIdx(o.owner) + (sig ? 8 : 0), o.hp, o.dim * .8, (o.id * .37) % 1); } }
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
PLAY.fort = async e => { const i = e.i !== undefined ? e.i : e.at; syncNow(true); if (i >= 0 && onScreen(i)) { burst(cx(i), cz(i), '#e6d0a0', 18, 1.1); await wait(350); } };
PLAY.grow = PLAY.built = PLAY.capture = PLAY.stranded = async e => { const t = st.towns.find(q => q.id === e.town); if (t) await playPop(t.i, true); };
V.play = (events, state) => { const run = async () => { playing = true; rush = false; st = state || st; for (const e of events || []) if (e && e.seen && PLAY[e.type]) { try { await PLAY[e.type](e); } catch (x) { console.error('View.play', x); } } playing = rush = false; syncNow(false); }; return chain = chain.then(run); };
V.hurry = () => { if (!playing) return; rush = true; for (const o of tweens.slice()) if (o.tag !== 'fog' && o.tag !== 'dry') endTween(o); };

/* ---------- state in ---------- */
function syncDecor() { let s = st.sea + ':'; for (let i = 0; i < N; i++) s += seenOf(i) ? String.fromCharCode(48 + groundOf(st.tiles[i]) + (st.tiles[i].town ? 20 : 0)) : '.'; if (s === decorSig) return; decorSig = s; buildDecor(); }
function syncNow(mid) { if (!st) return; if (!mid) { U.uSea.value = level(st.sea); setNext(); } paintChanged(); syncFog(false); syncMarks(); syncDecor(); syncProps(); syncTowns(); if (!mid) { syncUnits(); syncGulls(); } shadowDirty = true; wake(200); }
V.sync = state => { if (state) st = state; if (!playing) syncNow(false); };
V.load = state => { const t0 = performance.now(); st = state; W = st.W; H = st.H; N = W * H; for (const o of tweens.slice()) endTween(o); units.clear(); knownTown = new Set(st.towns.map(t => t.id)); ownSeen = new Int8Array(N).fill(-9); seenPrev = null; decorSig = townSig = propSig = ''; townKits.clear(); U.uDim.value.set(W, H); U.uSea.value = level(st.sea); U.uWetAmt.value = 0; U.uWetTop.value = -9; U.uEbb.value = 0; mk = { selected: -1, reach: [], targets: [], path: [], sites: [], ebb: false };
  buildFields(); gIdx = new Uint8Array(N); for (let i = 0; i < N; i++) gIdx[i] = groundOf(st.tiles[i]); paint(0, 0, GW, GH); texA.needsUpdate = texB.needsUpdate = texL.needsUpdate = true; buildMesh(); frameMist(); buildFog(); T8 = new Uint8Array(N * 4); if (texT) texT.dispose(); texT = new T3.DataTexture(T8, W, H); texT.magFilter = texT.minFilter = T3.NearestFilter; U.uT.value = texT; syncFog(true); setEmpires(); syncNow(false);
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
