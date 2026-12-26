// Grafik-Grundlage: Renderer, Himmel und Licht, Nachbearbeitung, Leucht-Sprites, Leistungsstufen.
import * as T from '../vendor/three.min.js';
export { T };
export const V3 = (a = 0, b = 0, c = 0) => new T.Vector3(a, b, c), lin = (h, k = 1) => { const c = new T.Color(h); return V3(c.r * k, c.g * k, c.b * k); };

export const m4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));

/* ---------- gemeinsame Uniforms: Wetter, Sonne, Dunst, Scheinwerfer ---------- */
export const U = {
  uTime: { value: 0 }, uSky: { value: null }, uNoise: { value: null }, uSunD: { value: V3(0, .2, 1) }, uSunC: { value: V3(1, 1, 1) }, uSunAz: { value: 0 },
  uAmbU: { value: V3(.2, .2, .3) }, uAmbD: { value: V3(.1, .08, .08) }, uGnd: { value: V3(.05, .05, .06) }, uHaze: { value: new T.Vector2(.0012, .9) }, uHazeC: { value: V3(1, 1, 1) },
  uNacht: { value: 0 }, uNass: { value: 0 }, uHP: { value: V3() }, uHD: { value: V3(0, 0, 1) }, uHI: { value: 0 }, uBlitz: { value: 0 }, uPr: { value: null }, uPn: { value: 0 }, uPP: { value: Array.from({ length: 48 }, () => V3()) }, uHz: { value: Array.from({ length: 7 }, () => V3()) },
};
export const GL = `
#define PI 3.14159265
uniform float uTime,uSunAz,uNacht,uNass,uHI,uBlitz; uniform sampler2D uSky,uNoise; uniform vec3 uSunD,uSunC,uAmbU,uAmbD,uGnd,uHazeC,uHP,uHD; uniform vec2 uHaze; uniform vec3 uHz[7];
vec3 skyT(vec3 d,float l){ float e=asin(clamp(d.y,0.,1.))*.63662; vec3 y=textureLod(uSky,vec2(.5-(atan(d.x,d.z)-uSunAz)*.159155,sqrt(e)),l).rgb; y=pow(y,vec3(2.2)); return y/(1.004-y); }
vec3 env(vec3 d,float l){ vec3 s=skyT(vec3(d.x,max(d.y,.004),d.z),l); return mix(uGnd,s,smoothstep(-.10,.07,d.y)); }
vec3 hz(vec2 d){ float a=acos(clamp(dot(normalize(d+1e-5),normalize(uSunD.xz)),-1.,1.))*1.9098; int i=int(min(a,5.)); return mix(uHz[i],uHz[i+1],smoothstep(0.,1.,clamp(a-float(i),0.,1.))); }
vec4 dunst(vec3 w){ vec3 v=w-cameraPosition; float D=length(v); vec3 c=hz(v.xz)*uHazeC; return vec4(c,uHaze.y*(1.-exp(-D*uHaze.x*exp(-max(w.y-4.,0.)*.009)))); }
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// Rundumbilder entlang der Strecke: 48 Standpunkte als Oktaeder-Kacheln, vier Unschärfen (0 = klar, 3 = reines Umgebungslicht)
uniform sampler2D uPr; uniform float uPn;
vec3 pro1(float k,vec3 d,int lv){ d/=abs(d.x)+abs(d.y)+abs(d.z); vec2 u=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.); u=u*.5+.5; vec2 t=vec2(mod(k,8.),floor(k/8.)); float S=lv==0?128.:lv==3?32.:64.; vec2 o=lv==0?vec2(0.):lv==1?vec2(0.,768.):lv==2?vec2(512.,768.):vec2(0.,1152.); return textureLod(uPr,(o+(t+.5)*S+(u-.5)*(S-1.5))/vec2(1024.,1344.),0.).rgb; }
// Straßenschlucht: der Strahl trifft links und rechts auf eine Wand in 16 m Abstand, so wandern die Spiegelungen beim Fahren mit
vec3 pbox(vec3 o,vec3 T,vec3 R){ float q=abs(R.x*T.z-R.z*T.x); float t=min(16./max(q,.05),320.); if(R.y<0.) t=min(t,(1.3+max(o.y,0.))/max(-R.y,.004)); return o+R*t; }
vec3 kegel(vec3 w,vec3 N){ if(uHI<.01) return vec3(0.); vec3 v=w-uHP; float D=length(v); v/=D; float a=dot(v,uHD); float side=length(v-uHD*a); float k=smoothstep(.34,.05,side)*step(0.,a); return vec3(1.,.93,.82)*uHI*k*(.25+.75*max(dot(N,-v),0.))/(1.+D*D*.0016)*smoothstep(150.,40.,D); }
`;
const FS_VS = `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const mat = (vs, fs, u = {}, o = {}) => new T.ShaderMaterial({ vertexShader: GL + vs, fragmentShader: 'precision highp float; precision highp sampler2DArray;\n' + GL + fs, uniforms: { ...U, ...u }, ...o });

/* ---------- Texturen ---------- */
export function noiseTex(n = 256) {
  const rnd = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), oct = [4, 8, 16, 32, 64].map(c => ({ c, a: Float32Array.from({ length: c * c }, rnd), b: Float32Array.from({ length: c * c }, rnd) })), d = new Uint8Array(n * n * 4), sm = t => t * t * (3 - 2 * t);
  const smp = (g, c, x, y) => { const X = x * c / n, Y = y * c / n, i = Math.floor(X), j = Math.floor(Y), u = sm(X - i), v = sm(Y - j), i1 = (i + 1) % c, j1 = (j + 1) % c; return (g[j * c + i] * (1 - u) + g[j * c + i1] * u) * (1 - v) + (g[j1 * c + i] * (1 - u) + g[j1 * c + i1] * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let r = 0, g = 0, b = 0, w = .5, s = 0; for (const o of oct) { const p = smp(o.a, o.c, x, y), q = smp(o.b, o.c, x, y); r += p * w; g += q * w; b += Math.abs(p - .5) * 2 * w; s += w; w *= .55; } const k = (y * n + x) * 4; d[k] = r / s * 255; d[k + 1] = g / s * 255; d[k + 2] = b / s * 255; d[k + 3] = rnd() * 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const bild = (src, o = {}) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (o.clampT) t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = o.aniso || 1; t.needsUpdate = true; ok(t); }; i.onerror = () => no(new Error(src)); i.src = src; });
export const leinwand = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); f(x, w, h); return c; };
export const vonLeinwand = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.wrapS = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.minFilter = o.nomip ? T.LinearFilter : T.LinearMipmapLinearFilter; t.generateMipmaps = !o.nomip; t.anisotropy = o.aniso || 1; return t; };
// Stapel gleich großer Leinwände als Array-Textur; optional zweite Leinwand als Alphakanal
export function stapel(w, h, L, o = {}) { const d = new Uint8Array(w * h * 4 * L.length); L.forEach((c, i) => { const p = Array.isArray(c) ? c : [c], a = p[0].getContext('2d').getImageData(0, 0, w, h).data, m = p[1]?.getContext('2d').getImageData(0, 0, w, h).data, b = i * w * h * 4; for (let y = 0; y < h; y++) { const q = (h - 1 - y) * w * 4, z = b + y * w * 4; d.set(a.subarray(q, q + w * 4), z); if (m) for (let x = 0; x < w; x++) d[z + x * 4 + 3] = m[q + x * 4]; } }); const t = new T.DataArrayTexture(d, w, h, L.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.wrapS = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.wrapT = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = o.aniso || 1; t.needsUpdate = true; return t; }

/* ---------- Leucht-Sprites: Lichthöfe, Rauch, Funken, Gischt, Konfetti ---------- */
export const S = { GLOW: 0, RAUCH: 1, FUNKE: 2, STERN: 3, RING: 4, STREIF: 5, FEUER: 6, SCHNIPSEL: 7, SAEULE: 8 };
const SPR_VS = `attribute vec4 iA,iB,iC; varying vec2 vU; varying vec4 vC; varying vec2 vT; varying float vF;
void main(){ vU=position.xy*2.; vC=iC; vT=iB.zw; vec4 v=viewMatrix*vec4(iA.xyz,1.); vec2 p=position.xy*iB.xy; float c=cos(iA.w),s=sin(iA.w); vF=smoothstep(.5,2.2,-v.z);
 if(vT.x>7.5){ v=viewMatrix*vec4(iA.xyz+vec3(0.,(position.y+.5)*iB.y,0.),1.); v.x+=position.x*iB.x; } else v.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vec4 h=dunst(iA.xyz); vF*=1.-h.a*.7; gl_Position=projectionMatrix*v; }`;
const SPR_FS = `varying vec2 vU; varying vec4 vC; varying vec2 vT; varying float vF;
void main(){ int t=int(vT.x+.5); float d=length(vU); vec3 c=vC.rgb; float a=vC.a*vF; vec4 o=vec4(0.);
 if(t==0){ float k=max(0.,1.-d); o.rgb=c*a*(k*k*.7+pow(k,7.)*2.); }
 else if(t==1){ float n=texture2D(uNoise,vU*.17+vT.y).r,m=texture2D(uNoise,vU*.4-vT.y+uTime*.02).g; float k=smoothstep(1.,.1,d+(n-.5)*1.1)*smoothstep(.2,.75,m+.18)*a; o=vec4(c*k,k); }
 else if(t==2){ float k=max(0.,1.-abs(vU.x)),y=max(0.,1.-abs(vU.y)); o.rgb=mix(c,vec3(1.),.4)*a*k*y*y*2.5; }
 else if(t==3){ float k=max(0.,1.-d); o.rgb=c*a*(k*k*k*k*2.+.3*k*(max(0.,1.-abs(vU.y)*16.)+max(0.,1.-abs(vU.x)*16.))); }
 else if(t==4){ float k=smoothstep(vT.y,0.,abs(d-(1.-vT.y))); o.rgb=c*a*k*k; }
 else if(t==5){ float k=max(0.,1.-abs(vU.x)),y=smoothstep(1.,0.,abs(vU.y)); o.rgb=c*a*k*k*y; }
 else if(t==6){ float n=texture2D(uNoise,vU*.2+vT.y-vec2(uTime*.4,0.)).r; float k=smoothstep(1.,0.,d+(n-.5)*1.2)*a; o=vec4(mix(c,vec3(2.2,1.7,1.),smoothstep(.4,.9,k))*k,k*.5); }
 else if(t==7){ o=vec4(c*a,a)*step(max(abs(vU.x),abs(vU.y)),.9); }
 else { float y=clamp(vU.y*.5+.5,0.,1.); o.rgb=c*a*pow(max(0.,1.-abs(vU.x)),2.5)*pow(1.-y,1.6)*smoothstep(0.,.04,y); }
 if(max(o.a,max(o.r,max(o.g,o.b)))<.002) discard; gl_FragColor=o; }`;
export class Sprites {
  constructor(max) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ['iA', 'iB', 'iC'].map(n => { const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }); this.g = g; this.max = max; this.n = 0;
    this.mesh = new T.Mesh(g, mat(SPR_VS, SPR_FS, {}, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 30;
  }
  add(type, x, y, z, sx, sy, rot, r, g, b, a, p = 0) { if (this.n >= this.max) return; const k = this.n++ * 4, A = this.a[0].array, B = this.a[1].array, C = this.a[2].array; A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = rot; B[k] = sx; B[k + 1] = sy; B[k + 2] = type; B[k + 3] = p; C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = a; }
  flush() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.n = 0; }
}

/* ---------- Nachbearbeitung ---------- */
const PRE_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex; uniform vec2 px; uniform float th;
void main(){ vec3 c=texture2D(tex,vU+px*vec2(-.5,-.5)).rgb+texture2D(tex,vU+px*vec2(.5,-.5)).rgb+texture2D(tex,vU+px*vec2(-.5,.5)).rgb+texture2D(tex,vU+px*vec2(.5,.5)).rgb; c=min(c*.25,vec3(18.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,th*2.6,l),1.); }`;
const DN_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex; uniform vec2 px; void main(){ vec3 c=texture2D(tex,vU).rgb*4.; c+=texture2D(tex,vU+px).rgb+texture2D(tex,vU-px).rgb+texture2D(tex,vU+vec2(px.x,-px.y)).rgb+texture2D(tex,vU+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`;
const UP_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex,add; uniform vec2 px; void main(){ vec2 h=px*.5; vec3 c=texture2D(tex,vU+vec2(-px.x,0.)).rgb+texture2D(tex,vU+vec2(px.x,0.)).rgb+texture2D(tex,vU+vec2(0.,px.y)).rgb+texture2D(tex,vU+vec2(0.,-px.y)).rgb+2.*(texture2D(tex,vU+h).rgb+texture2D(tex,vU-h).rgb+texture2D(tex,vU+vec2(h.x,-h.y)).rgb+texture2D(tex,vU+vec2(-h.x,h.y)).rgb); gl_FragColor=vec4(c/12.*.85+texture2D(add,vU).rgb,1.); }`;
const RAY_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex,uNoise; uniform vec2 uSo; void main(){ vec2 d=(uSo-vU)*.90/16.; vec2 u=vU; vec3 c=vec3(0.); float w=1.; for(int i=0;i<16;i++){ c+=min(texture2D(tex,u).rgb,vec3(5.))*w; w*=.92; u+=d; } gl_FragColor=vec4(c/9.2,1.); }`;
const OUT_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex,bloom,rays,uNoise; uniform vec2 uAsp,uFlucht,uSo; uniform float uStr; uniform float uTime,uRad,uSat,uBl,uRegen,uKante,uExp; uniform vec4 uFlash; uniform vec3 uWi;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
#ifdef REGEN
vec3 tropfen(vec2 p,float g,float sp){ vec2 q=p*g; vec2 id=floor(q); vec2 f=fract(q)-.5; float r=h1(id+g),s=h1(id*1.7+3.); float t=fract(uTime*sp*(.5+s)+r); vec2 c=vec2(r-.5,s-.5)*.55; float sz=(.12+.2*s)*smoothstep(0.,.08,t)*smoothstep(1.,.55,t); vec2 d=f-c; float l=length(d*vec2(1.15,1.)); float m=smoothstep(sz,sz*.55,l)*step(r,.42); return vec3(d/(sz+.001)*m,m); }
#endif
void main(){ vec2 u=vU; vec2 c=u-.5; float glanz=0.;
#ifdef REGEN
 { vec2 p=vU*uAsp; float vis=smoothstep(uKante,uKante+.05,vU.y); vec3 a=tropfen(p,7.,.30),b=tropfen(p+7.,13.,.5);
   vec2 rr=(vU-vec2(uWi.y,uKante-.16))*uAsp; float an=atan(rr.x,rr.y); float w=1.-exp(-max(0.,uWi.x)*0.)*1.; // Wischerspur
   float frei=smoothstep(.0,1.,abs(an-uWi.z)/2.2+.25); vec3 k=(a+b*.8)*frei; u+=k.xy*vec2(.010,.018)*vis*uRegen; glanz=k.z*vis*uRegen; }
#endif
 vec3 s=texture2D(tex,u).rgb;
 if(uRad>.004){ vec2 d=(u-uFlucht); float m=smoothstep(.10,.62,length(d*vec2(1.,.8))); d*=uRad*m*(.80+.40*fract(texture2D(uNoise,vU*uAsp*3.7).a+uTime*3.1)); s=s*.28+texture2D(tex,u-d*.25).rgb*.24+texture2D(tex,u-d*.5).rgb*.20+texture2D(tex,u-d*.75).rgb*.16+texture2D(tex,u-d).rgb*.12; }
 s+=texture2D(bloom,u).rgb*uBl; s*=1.+glanz*.25;
 if(uStr>.01){ s+=texture2D(rays,vU).rgb*uStr*vec3(1.,.78,.58)*mix(.05,1.,smoothstep(.30,.50,vU.y)); vec2 g=(uSo-.5)*uAsp, p=(vU-.5)*uAsp; float f=0.; vec3 fl=vec3(0.); fl+=vec3(1.,.45,.2)*smoothstep(.09,.07,length(p+g*.45))*.05; fl+=vec3(.3,.8,1.)*smoothstep(.045,.03,length(p+g*.8))*.07; fl+=vec3(1.,.3,.7)*smoothstep(.16,.145,length(p+g*1.25))*smoothstep(.11,.15,length(p+g*1.25))*.06; float ey=abs(vU.y-uSo.y); fl+=vec3(1.,.55,.35)*exp(-ey*150.)*exp(-abs(p.x-g.x)*2.2)*.5; s+=fl*uStr*1.6; } float v=1.-dot(c*vec2(.95,1.1),c*vec2(.95,1.1))*.85; s*=v*uExp; s=mix(s,uFlash.rgb,uFlash.a);
 s=aces(s); float g=dot(s,vec3(.3,.59,.11)); s=mix(vec3(g),s,uSat); s=mix(s,s*s*(3.-2.*s),.30); s*=mix(vec3(.955,1.,1.045),vec3(1.03,1.,.955),smoothstep(.08,.75,g)); // Schatten kühl, Lichter warm
 s=pow(max(s,0.),vec3(1./2.2)); s+=(texture2D(uNoise,vU*uAsp*3.1+fract(uTime*vec2(7.13,3.71))).a-.5)*.018; gl_FragColor=vec4(s,1.); }`;

// Leistungsstufen wie bei Standgas: 0 = volle Pracht, 3 = das Handy glüht
export const LEVELS = [{ px: 1, aa: 4, fps: 60, fx: 1, sp: 1 }, { px: .7, aa: 4, fps: 60, fx: .7, sp: 1 }, { px: .5, aa: 2, fps: 60, fx: .5, sp: 0 }, { px: .42, aa: 0, fps: 30, fx: .4, sp: 0 }];
export class Gfx {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.info.autoReset = false;
    const gl = r.getContext(); this.pack = !!gl.getExtension('EXT_color_buffer_float'); this.hdr = this.pack || !!gl.getExtension('EXT_color_buffer_half_float'); const ss = this.hdr ? gl.getInternalformatParameter(gl.RENDERBUFFER, this.pack ? gl.R11F_G11F_B10F : gl.RGBA16F, gl.SAMPLES) : [4, 2]; this.aaOk = [...(ss || [])]; this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.level = 0; this.car = false; this.rad = 0; this.flash = [0, 0, 0, 0]; this.regen = 0; this.wisch = [0, .5, 0]; this.exp = 1; this.kante = .4; this.tick = 0;
    U.uNoise.value = noiseTex(); this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true; this.cam = new T.PerspectiveCamera(60, 1, .14, 5200); this.spr = new Sprites(1600); this.scene.add(this.spr.mesh);
    this.fsS = new T.Scene(); this.fsC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.tri = new T.Mesh(tri); this.tri.frustumCulled = false; this.fsS.add(this.tri);
    const fm = (fs, u, d) => new T.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: fs, uniforms: u, defines: d || {}, depthTest: false, depthWrite: false, blending: T.NoBlending }), tx = () => ({ value: null }), v2 = () => ({ value: new T.Vector2() });
    this.pre = fm(PRE_FS, { tex: tx(), px: v2(), th: { value: 1.1 } }); this.dn = fm(DN_FS, { tex: tx(), px: v2() }); this.up = fm(UP_FS, { tex: tx(), add: tx(), px: v2() });
    this.ray = fm(RAY_FS, { tex: tx(), uNoise: U.uNoise, uSo: v2() }); this.str = 0;
    const ou = { rays: tx(), uSo: v2(), uStr: { value: 0 }, tex: tx(), bloom: tx(), uNoise: U.uNoise, uAsp: v2(), uFlucht: { value: new T.Vector2(.5, .5) }, uTime: U.uTime, uRad: { value: 0 }, uSat: { value: 1.03 }, uBl: { value: .22 }, uRegen: { value: 0 }, uKante: { value: .4 }, uExp: { value: 1 }, uFlash: { value: new T.Vector4() }, uWi: { value: V3() } }; this.ou = ou; this.out = fm(OUT_FS, ou); this.outR = fm(OUT_FS, ou, { REGEN: 1 });
    // Himmel: ein großes Dreieck ganz hinten, kommt erst nach der Welt und füllt nur, was frei blieb
    this.sky = new T.Mesh(tri, mat(`uniform mat4 uInv; varying vec3 vD; void main(){ vec4 a=uInv*vec4(position.xy,1.,1.); vD=a.xyz/a.w-cameraPosition; gl_Position=vec4(position.xy,.99999,1.); }`, `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyT(d,0.); c=mix(c,hz(d.xz)*uHazeC,smoothstep(.055,-.01,d.y)*uHaze.y); gl_FragColor=vec4(c+uBlitz*vec3(.5,.55,.8)*smoothstep(-.1,.5,d.y),1.); }`, { uInv: { value: new T.Matrix4() } }, { depthWrite: false })); this.sky.frustumCulled = false; this.sky.renderOrder = 20; this.sky.layers.enable(1); this.sky.layers.enable(2); this.scene.add(this.sky);
    this.sky.onBeforeRender = (r, s, c) => { this.sky.material.uniforms.uInv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); this.sky.material.uniformsNeedUpdate = true; };
    this.rtm = new T.WebGLRenderTarget(320, 84, { type: this.pack ? T.UnsignedInt101111Type : this.hdr ? T.HalfFloatType : T.UnsignedByteType, format: this.pack ? T.RGBFormat : T.RGBAFormat, depthBuffer: true, generateMipmaps: false, minFilter: T.LinearFilter }); this.mcam = new T.PerspectiveCamera(13, 320 / 84, 1.2, 420); this.mcam.layers.set(1); this.vcam = new T.PerspectiveCamera(); this.vcam.layers.set(2); this.vcam.matrixAutoUpdate = true; this.uRM = { value: new T.Matrix4() }; this.uRef = { value: null }; this.uRO = { value: 0 };
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; const Q = LEVELS[this.level], k = Math.min(dpr, Math.sqrt((this.car ? 1.0e6 : 1.3e6) * Q.px / (w * h))), aa = this.aaOk.filter(n => n <= Q.aa).sort((a, b) => b - a)[0] || (Q.aa && this.level < 2 && this.aaOk.length ? Math.min(...this.aaOk) : 0), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); for (const t of this.rts || []) t.dispose();
    const o = { type: this.pack ? T.UnsignedInt101111Type : this.hdr ? T.HalfFloatType : T.UnsignedByteType, format: this.pack ? T.RGBFormat : T.RGBAFormat, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
    this.rt = new T.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: aa > 1 ? aa : 0 }); this.mips = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.mips.push([new T.WebGLRenderTarget(a, b, o), new T.WebGLRenderTarget(a, b, o)]); a >>= 1; b >>= 1; }
    const rm = this.mips[Math.min(1, this.mips.length - 1)][0]; this.rray = new T.WebGLRenderTarget(rm.width, rm.height, o); this.rref?.dispose(); this.rref = new T.WebGLRenderTarget(Math.round(W * .36), Math.round(H * .36), { ...o, depthBuffer: true }); this.rts = [this.rt, this.rray, this.rref, ...this.mips.flat()]; this.edel = this.level === 0; this.fps = Q.fps; this.fxk = Q.fx; this.spiegel = !!Q.sp; this.aa = aa; this.cam.aspect = w / h; this.a2c?.(aa > 1);
  }
  // Spiegelwelt für nasse Straßen: Kamera an der Fahrbahn gespiegelt, kleines Bild, nur Häuser, Lichter, Autos und Himmel
  spiegele() {
    const an = this.edel && this.nassH !== undefined && U.uNass.value > .1; this.uRO.value = an ? 1 : 0; if (!an || this.tick % 2) return; const c = this.cam, v = this.vcam, h = this.nassH, d = V3(0, 0, -1).transformDirection(c.matrixWorld), u = V3(0, 1, 0).transformDirection(c.matrixWorld); v.position.set(c.position.x, 2 * h - c.position.y, c.position.z); v.up.set(-u.x, u.y, -u.z); v.lookAt(v.position.x + d.x, v.position.y - d.y, v.position.z + d.z); v.fov = c.fov + 6; v.aspect = c.aspect; v.near = .5; v.far = 1200; v.updateProjectionMatrix(); v.updateMatrixWorld(); this.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse); this.uRef.value = null; this.r.setRenderTarget(this.rref); this.r.clear(true, true, false); this.r.render(this.scene, v); this.uRef.value = this.rref.texture;
  }
  pass(m, t) { this.tri.material = m; this.r.setRenderTarget(t); this.r.render(this.fsS, this.fsC); }
  render(dt) {
    const { r, cam } = this; U.uTime.value = (U.uTime.value + dt) % 3600; r.info.reset(); this.spr.flush(); this.tick++;
    this.spiegele(); if (this.spiegel && this.spOn && this.tick % 4 === 0) { r.setRenderTarget(this.rtm); r.clear(true, true, false); r.render(this.scene, this.mcam); }
    r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.scene, cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
    const M = this.mips; let src = this.rt; M.forEach((m, i) => { const q = i ? this.dn : this.pre; q.uniforms.tex.value = src.texture; q.uniforms.px.value.set(1 / src.width, 1 / src.height); this.pass(q, m[0]); src = m[0]; });
    let acc = M[M.length - 1][0]; for (let i = M.length - 2; i >= 0; i--) { this.up.uniforms.tex.value = acc.texture; this.up.uniforms.add.value = M[i][0].texture; this.up.uniforms.px.value.set(1 / acc.width, 1 / acc.height); this.pass(this.up, M[i][1]); acc = M[i][1]; }
    const o = this.ou, as = this.w / this.h; // Strahlen: helle Stellen zur Sonne hin verwischen, alles davor wirft Schatten in die Luft
    let st = 0; if (this.str > 0 && this.level < 3) { const v = this._s ||= V3(); v.copy(U.uSunD.value).multiplyScalar(1000).add(cam.position).project(cam); if (v.z < 1 && Math.abs(v.x) < 1.7 && Math.abs(v.y) < 1.7) { st = this.str * Math.min(1, (1.7 - Math.abs(v.x)) * 2); o.uSo.value.set(v.x * .5 + .5, v.y * .5 + .5); this.ray.uniforms.uSo.value.copy(o.uSo.value); this.ray.uniforms.tex.value = M[Math.min(1, M.length - 1)][0].texture; this.pass(this.ray, this.rray); o.rays.value = this.rray.texture; } } o.uStr.value = st; o.tex.value = this.rt.texture; o.bloom.value = acc.texture; o.uAsp.value.set(as > 1 ? as : 1, as > 1 ? 1 : 1 / as); o.uRad.value = this.rad; o.uFlash.value.set(...this.flash); this.flash[3] = Math.max(0, this.flash[3] - dt * 3.2); o.uRegen.value = this.regen; o.uKante.value = this.kante; o.uWi.value.set(...this.wisch); o.uExp.value = this.exp; this.pass(this.regen > .01 && this.level < 3 ? this.outR : this.out, null);
  }
}

/* ---------- Rundumbilder: die Stadt aus 48 Standpunkten, einmal je Etappe gerechnet ---------- */
const PRO_FS = `precision highp float; varying vec2 vU; uniform sampler2D tex; uniform vec2 uR; // Kegelweite, Streuproben
#define PI 3.14159265
vec3 hol(vec3 d,float l){ vec3 a=abs(d); vec2 u; vec2 f; if(a.x>=a.y&&a.x>=a.z){ f=vec2(d.x>0.?0.:1.,0.); u=vec2(d.x>0.?d.z:-d.z,d.y)/a.x; } else if(a.y>=a.z){ f=vec2(d.y>0.?2.:0.,d.y>0.?0.:1.); u=vec2(d.y>0.?d.x:-d.x,d.z)/a.y; } else { f=vec2(d.z>0.?1.:2.,1.); u=vec2(d.z>0.?-d.x:d.x,d.y)/a.z; } float r=.5*exp2(l)/128.; u=clamp(u*.5+.5,r,1.-r); return min(textureLod(tex,(f+u)/vec2(3.,2.),l).rgb,vec3(30.)); }
void main(){ vec2 e=(vU-.5)*2.*uR.y; e=clamp(e,-1.,1.); vec3 d=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y); if(d.y<0.) d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.); d=normalize(d);
 if(uR.x<.01){ gl_FragColor=vec4(hol(d,0.),1.); return; } vec3 t=normalize(abs(d.y)<.9?cross(d,vec3(0.,1.,0.)):cross(d,vec3(1.,0.,0.))),b=cross(d,t); vec3 c=vec3(0.); float w=0.; float n=uR.x>.9?40.:20.; for(float i=0.;i<n;i++){ float r=sqrt((i+.5)/n)*uR.x,p=i*2.39996; float z=sqrt(max(0.,1.-r*r)); vec3 q=normalize(d*max(z,.02)+(t*cos(p)+b*sin(p))*r); c+=min(hol(q,uR.x>.9?4.:uR.x>.4?3.:2.),vec3(12.)); w+=1.; } gl_FragColor=vec4(c/w,1.); }`;
export class Proben {
  constructor(g) { this.g = g; const o = { type: g.pack ? T.UnsignedInt101111Type : g.hdr ? T.HalfFloatType : T.UnsignedByteType, format: g.pack ? T.RGBFormat : T.RGBAFormat, magFilter: T.LinearFilter }; this.face = new T.WebGLRenderTarget(384, 256, { ...o, depthBuffer: true, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }); this.atlas = new T.WebGLRenderTarget(1024, 1344, { ...o, depthBuffer: false, minFilter: T.LinearFilter, generateMipmaps: false }); this.cam = new T.PerspectiveCamera(90, 1, .6, 2600); this.m = new T.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: PRO_FS, uniforms: { tex: { value: this.face.texture }, uR: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, blending: T.NoBlending }); }
  async rechnen(P, aus, schritt) { // P: Standpunkte; aus: Dinge, die nicht mit aufs Bild sollen
    const { g, face: F, atlas: A, cam } = this, r = g.r, n = this.max || 48, D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], sp = g.spr.n; U.uPn.value = 0; U.uPr.value = null; const an = aus.map(o => o.visible); F.scissorTest = A.scissorTest = true;
    for (let k = 0; k < 48; k++) { U.uPP.value[k].copy(P[k]); const kk = Math.floor(k * n / 48); if (kk !== Math.floor((k - 1) * n / 48) || k === 0) { aus.forEach(o => o.visible = false); g.spr.mesh.visible = false; for (let i = 0; i < 6; i++) { cam.position.copy(P[k]); cam.up.set(0, i === 2 || i === 3 ? 0 : 1, i === 2 || i === 3 ? 1 : 0); cam.lookAt(P[k].x + D[i][0], P[k].y + D[i][1], P[k].z + D[i][2]); cam.updateMatrixWorld(); F.viewport.set(i % 3 * 128, (i / 3 | 0) * 128, 128, 128); F.scissor.copy(F.viewport); r.setRenderTarget(F); r.clear(true, true, false); r.render(g.scene, cam); } aus.forEach((o, i) => o.visible = an[i]); }
      for (const [S, ox, oy, w] of [[128, 0, 0, 0], [64, 0, 768, .22], [64, 512, 768, .55], [32, 0, 1152, 1]]) { A.viewport.set(ox + k % 8 * S, oy + (k >> 3) * S, S, S); A.scissor.copy(A.viewport); this.m.uniforms.uR.value.set(w, S / (S - 1.5)); g.pass(this.m, A); } if (k % 3 === 2) { schritt?.(k / 48); await new Promise(q => setTimeout(q, 0)); } }
    U.uPr.value = A.texture; U.uPn.value = 48; g.spr.n = sp; r.setRenderTarget(null);
  }
}
