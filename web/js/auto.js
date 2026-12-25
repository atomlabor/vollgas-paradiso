// Autos: Netze aus netze.js, Lackschalter, Cockpit mit Display, Lenkrad, Händen und Spiegel.
import { T, V3, U, GL, mat, lin, leinwand, vonLeinwand, m4 } from './gl.js';
import { schilder } from './plakate.js';
export const RADV = [.385, 1.49], RADH = [.385, -1.31];
export const FARBEN = ['#e8eef4', '#ff2f6e', '#12b5b0', '#ffb01f', '#7a5cff', '#f4f1ea', '#ff6a2b', '#3aa0ff'], KENNZ = ['ATOM 64', 'P-ARK 64', 'SLOMO', 'B-SEITE', 'TURBO?', 'NO TÜV', 'TANKE', 'LEASING'];
// Grundfarbe und Rauheit je Material, Metallanteil getrennt
const PB = [[.035, .036, .04, .5], [.012, .016, .02, .04], [.020, .019, .022, .42], [.050, .043, .045, .5], [.012, .011, .010, .9], [.45, .45, .47, .3], [.30, .115, .042, .42], [.01, .01, .012, .2], [.6, .6, .6, .4], [.02, .02, .024, .25], [.7, .72, .76, .22], [.5, .2, .02, .2], [.35, .01, .01, .2], [.7, .75, .8, .1], [.8, .8, .82, .05], [.5, .10, .02, .4], [.30, .30, .31, .35], [.016, .016, .017, .8], [.26, .26, .28, .28]], PM = [.7, 0, 0, 0, 0, 1, 0, 0, 0, .3, .55, 0, 0, 0, 1, .3, 1, 0, 1];
const VS = `attribute vec2 aM; attribute vec4 iC,iW;
varying vec3 vN,vW,vL,vC; varying vec4 vH,vF; varying float vAO; flat varying float vId;
#ifdef INST
#define MM (modelMatrix*instanceMatrix)
#else
#define MM modelMatrix
uniform vec4 uC,uW;
#define iC uC
#define iW uW
#endif
void main(){ vec3 p=position,n=normal; float id=floor(aM.x*255.+.5); if(id>15.5){ float z0=p.z>0.?${RADV[1]}:${RADH[1]}; float c=cos(iW.x),s=sin(iW.x); p.yz-=vec2(.385,z0); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); p.yz+=vec2(.385,z0); }
 vec4 w=MM*vec4(p,1.); vW=w.xyz; vN=mat3(MM)*n; vL=p; vC=iC.rgb; vF=vec4(iC.a,iW.yzw); vAO=aM.y; vId=id; vH=dunst(vW); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `varying vec3 vN,vW,vL,vC; varying vec4 vH,vF; varying float vAO; flat varying float vId; uniform vec4 uP[19]; uniform float uM[19]; uniform sampler2D tK; uniform float uLicht;
#ifdef COCK
uniform sampler2D tD; uniform mat3 uInvR; uniform vec4 uCab; uniform vec3 uFarbL;
#endif
void main(){ int id=int(vId+.5); vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec4 P=uP[id]; vec3 a=P.rgb; float ro=P.a,me=uM[id],ao=vAO*vAO*.35+vAO*.65; float sicht=vF.y; vec3 em=vec3(0.);
 if(id==10) a=vC; else if(id==9) a=mix(vC*.12,vec3(.015),.6);
 if(id==8){ vec2 q=vec2(.5-vL.x/.35,(vL.y-.262)/.105); if(vL.z<0.) q.x=.5-vL.x/-.35*-1.; a=pow(texture2D(tK,vec2(q.x,1.-(vF.z+1.-clamp(q.y,0.,1.))/8.)).rgb,vec3(2.2)); em=a*uNacht*.35; }
 if(id==12) em=vec3(1.,.018,.02)*(.35+.9*uNacht+vF.x*4.5); if(id==13) em=vec3(1.,.95,.86)*(.6+5.*uLicht); if(id==11) em=vec3(1.,.30,.02)*(.15+.4*uNacht);
 vec3 R=reflect(-V,N); float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
#ifdef COCK
 // Innenraum: Sonne fällt nur durch Scheiben, der Rest lebt vom Himmel über der Haube
 vec3 S=uInvR*uSunD; float innen=step(vL.z,1.72)*step(abs(vL.x),1.03)*(1.-step(8.5,vId)*step(vId,10.5)); if(innen>.5){ float tx=S.x>0.?(.86-vL.x)/max(S.x,.001):(-.86-vL.x)/min(S.x,-.001); float tz=S.z>0.?(1.5-vL.z)/max(S.z,.001):(-.6-vL.z)/min(S.z,-.001); float te=min(tx,tz); float ye=vL.y+S.y*te; float o=tx<tz?smoothstep(.78,.86,ye):smoothstep(.76,.84,ye); sicht*=o; ao=min(1.25,ao*(1.1+.7*smoothstep(.3,.8,vL.y))); }
 if(id==7){ vec2 q=vec2(.5-vL.x/.40,(vL.y-.672)/.135); if(N.y*0.+dot(N,uInvR[2])*0.<1.&&vL.z<1.36&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) em=pow(texture2D(tD,q).rgb,vec3(2.2))*mix(1.1,.8,uNacht); }
#endif
 vec3 L=mix(uAmbD,uAmbU,N.y*.5+.5)*ao+uSunC*max(dot(N,uSunD),0.)*sicht+uBlitz*vec3(.9,1.,1.4)*.6;
#ifdef COCK
 { vec3 Nl=uInvR*N; if(innen>.5){ float vorn=max(dot(Nl,vec3(0.,.55,.83)),0.),oben=max(Nl.y,0.); L*=.42+.55*oben+.75*vorn; // das Licht kommt durch die Frontscheibe
   if(id==6||id==3){ vec2 q=abs(Nl.y)>.55?vL.xz:vL.xy; float ko=texture2D(uNoise,q*9.).b,gr=texture2D(uNoise,q*1.7).r; a*=.72+.4*ko+.3*(gr-.5); float n1=abs(abs(vL.x)-.50-.10*(vL.z-1.2)); float na=smoothstep(.0035,.0015,abs(n1-.006))*step(.45,fract(vL.z*62.)); a=mix(a,vec3(.75,.62,.48),na*.8*step(.35,vL.y)); a*=1.-.55*smoothstep(.004,.0,n1)*step(.35,vL.y); }
   L+=vec3(1.,.10,.42)*uNacht*.32*exp(-abs(vL.y-.70)*5.)*(.4+.6*max(-Nl.z,0.)); } }
 L+=uFarbL*(.25+.75*max(N.y,0.))*ao;
#else
 L+=kegel(vW,N)*1.2+vec3(1.,.62,.32)*vF.w*max(N.y,0.)*uNacht*1.6;
#endif
 vec3 c=a*(1.-me)*L; vec3 F0=mix(vec3(.04),a,me); float glanz=1.-ro; float lod=ro*6.5;
 vec3 e=env(R,lod)*mix(.45,1.,ao)*mix(.55,1.,sicht); vec3 h=normalize(uSunD+V); float nh=max(dot(N,h),0.); float a2=ro*ro+.002; a2*=a2; float Dg=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));
 c+=e*(F0+(1.-F0)*fr*glanz)*mix(.35,1.,glanz)*ao; c+=min(Dg,40.)*F0*uSunC*sicht*max(dot(N,uSunD),0.)*.25;
 if(id==10||id==9||id==1||id==14){ float fk=(id==1?.09:.045)+.95*fr; c+=env(R,id==1?1.:.6)*fk*ao*mix(.6,1.,sicht); float s=max(dot(R,uSunD),0.); c+=uSunC*sicht*(pow(s,700.)*14.+pow(s,60.)*.35)*(.12+fk)*ao; c+=uNass*.04*env(R,3.)*ao; }
 if(id==6||id==3){ c+=a*env(N,5.)*fr*.6; }
 c+=em; gl_FragColor=vec4(mix(c,vH.rgb,vH.a),1.); }`;

export class Autos {
  constructor(g) { this.g = g; }
  async laden() {
    const roh = atob((await import('./netze.js')).default), by = new Uint8Array(roh.length); for (let i = 0; i < roh.length; i++) by[i] = roh.charCodeAt(i); const b = by.buffer, dv = new DataView(b), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), o0 = 4 + hl; this.geo = {};
    for (const h of H) { const n = h.v, P = new Float32Array(n * 3), M = new Uint8Array(n * 2), N = new Int8Array(n * 4), q = new Uint8Array(b, o0 + h.o, n * 12), d = new DataView(b, o0 + h.o, n * 12); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = h.lo[k] + d.getUint16(i * 12 + k * 2, true) / 65535 * h.s; M[i * 2] = q[i * 12 + 6]; M[i * 2 + 1] = q[i * 12 + 7]; for (let k = 0; k < 3; k++) N[i * 4 + k] = d.getInt8(i * 12 + 8 + k); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aM', new T.BufferAttribute(M, 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(o0 + h.o + n * 12, o0 + h.o + n * 12 + h.i * 2)), 1)); g.computeBoundingSphere(); this.geo[h.n] = g; }
    this.uC = { uP: { value: PB.map(p => new T.Vector4(...p)) }, uM: { value: PM }, tK: { value: schilder(KENNZ) }, uLicht: { value: 0 } }; const mk = d => { const m = mat(VS, FS, this.uC, { side: T.DoubleSide, defines: d }); return m; }; this.mI = mk({ INST: 1 });
    // Gegner in drei Detailstufen, dazu die geparkten Autos am Straßenrand
    this.lod = ['nah', 'fern', 'weit'].map((n, k) => this.pool(this.geo[n], [3, 7, 9][k])); this.park = null; { const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); q.setIndex([0, 2, 1, 0, 3, 2]); this.sA = new T.InstancedBufferAttribute(new Float32Array(24 * 4), 4); this.sB = new T.InstancedBufferAttribute(new Float32Array(24 * 4), 4); q.setAttribute('iA', this.sA); q.setAttribute('iB', this.sB); this.sG = q; this.sm = new T.Mesh(q, mat(`attribute vec4 iA,iB; varying vec2 vV; varying vec2 vS; varying float vK; void main(){ vV=position.xz; vS=iB.xy; vK=iB.z; float c=cos(iA.w),s=sin(iA.w); vec2 p=position.xz*iB.xy; vec3 w=iA.xyz+vec3(p.x*c+p.y*s,p.y*iB.w,-p.x*s+p.y*c); vK*=1.-dunst(w).a; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z-=.0004*gl_Position.w; }`, `varying vec2 vV; varying vec2 vS; varying float vK; void main(){ vec2 p=abs(vV)*vS; vec2 q=max(p-(vS-.75),0.); float a=1.-smoothstep(0.,.75,length(q)); gl_FragColor=vec4(vec3(.012,.004,.02),a*a*vK); }`, {}, { transparent: true, depthWrite: false })); this.sm.frustumCulled = false; this.sm.renderOrder = 12; this.g.scene.add(this.sm); }
    this.uF = { ...this.uC, tD: { value: null }, uInvR: { value: new T.Matrix3() }, uCab: { value: new T.Vector4() }, uFarbL: { value: V3() }, uC: { value: new T.Vector4(.62, .66, .74, 0) }, uW: { value: new T.Vector4(0, 1, 0, 0) } }; this.mC = mat(VS, FS, this.uF, { side: T.DoubleSide, defines: { COCK: 1 } });
    this.disp = document.createElement('canvas'); this.disp.width = 640; this.disp.height = 224; this.dx = this.disp.getContext('2d'); this.uF.tD.value = vonLeinwand(this.disp, { nomip: 1 }); this.cock = new T.Group(); this.cock.matrixAutoUpdate = false; this.g.scene.add(this.cock);
    const add = (g, m = this.mC, r = -5) => { const q = new T.Mesh(g, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = r; this.cock.add(q); return q; }; { const g = this.geo.cockpit, P = g.attributes.position.array, I = g.index.array, k = [], ok = i => { const x = P[i * 3], y = P[i * 3 + 1] - 1.06, z = P[i * 3 + 2] - .30; return z > .02 && Math.abs(x) < z * 2.9 + .08 && y > -z * 1.05 - .06; }; for (let i = 0; i < I.length; i += 3) if (ok(I[i]) || ok(I[i + 1]) || ok(I[i + 2])) k.push(I[i], I[i + 1], I[i + 2]); g.setIndex(new T.BufferAttribute(new Uint16Array(k), 1)); this.ckTris = k.length / 3; } add(this.geo.cockpit); this.lenk = add(this.geo.lenkrad, this.mC, -8); this.wis = add(this.geo.wischer, this.mC, -4); this.haende(add); this.schirm = add(new T.PlaneGeometry(.44, .154), mat(`varying vec2 vV; void main(){ vV=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform sampler2D tD; varying vec2 vV; void main(){ gl_FragColor=vec4(pow(texture2D(tD,vV).rgb,vec3(2.2))*mix(1.5,1.,uNacht)+.004,1.); }`, { tD: this.uF.tD }), -8); this.schirm.matrix.copy(m4(0, .775, 1.16, Math.PI, 1, 1, 1, -.38)); { const b = (w, h, x, y, z, rx, col, k) => { const q = add(new T.BoxGeometry(w, h, .006), mat(`void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform vec3 uF; uniform float uK; void main(){ gl_FragColor=vec4(uF*mix(.55,1.,uNacht)*uK,1.); }`, { uF: { value: lin(col) }, uK: { value: k } }), -8); q.matrix.copy(m4(x, y, z, 0, 1, 1, 1, rx)); }; b(.47, .184, 0, .772, 1.171, .38, '#0a0710', .5); for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const u = i / 7, x = s * (.27 + u * .56), y = .842 - u * u * .03, z = 1.30 - u * u * .16; b(.084, .0035, x, y, z, .4, i < 4 ? '#ff2f9a' : '#b04cff', 2.6); } } }
    this.spiegel = add(new T.PlaneGeometry(.235, .062), mat(`varying vec2 vV; void main(){ vV=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform sampler2D tR; uniform float uAn; varying vec2 vV; void main(){ vec2 q=(vV-.5)*vec2(3.8,1.); vec2 d=max(abs(q)-vec2(1.62,.22),0.); float r=length(d); if(r>.27) discard; vec3 c=mix(env(vec3(0.,.2,-1.),4.)*.4,texture2D(tR,vec2(1.-vV.x,vV.y)).rgb*.9,uAn); gl_FragColor=vec4(mix(c,vec3(.008),smoothstep(.17,.21,r)),1.); }`, { tR: { value: this.g.rtm.texture }, uAn: { value: 1 } }), -9); this.spiegel.matrix.copy(m4(0, 1.262, .96, Math.PI, 1, 1, 1, .20));
  }
  pool(g, n) { const q = g.clone(), m = new T.InstancedMesh(q, this.mI, n); m.frustumCulled = false; m.count = 0; m.layers.enable(1); m.layers.enable(2); m.renderOrder = 0; const c = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), w = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setAttribute('iC', c); q.setAttribute('iW', w); this.g.scene.add(m); return { m, c, w, n: 0, max: n }; }
  parken(L) { const p = this.pool(this.geo.weit, L.length); L.forEach((l, i) => { p.m.setMatrixAt(i, m4(l.x, l.y, l.z, l.a)); const c = lin(FARBEN[i % 8], .8); p.c.array.set([c.x, c.y, c.z, 0], i * 4); p.w.array.set([0, l.v ?? 1, i % 8, .3], i * 4); }); p.m.count = L.length; p.m.frustumCulled = true; p.m.computeBoundingSphere(); this.park = p; }
  // Eine Hand in Fahrerhandschuhen aus Kapseln, dazu der Unterarm im Palmenhemd
  haende(add) {
    const cap = (a, b, r0, r1 = r0) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, 8, 1, true), s0 = new T.SphereGeometry(r0, 8, 6), s1 = new T.SphereGeometry(r1, 8, 6), q = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, V3(1, 1, 1))); s0.translate(...a); s1.translate(...b); return [g, s0, s1]; };
    const zus = (L, m) => { const P = [], N = [], M = [], I = []; for (const g of L) { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0); M.push(m, 215); } for (const i of g.index.array) I.push(o + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aM', new T.BufferAttribute(new Uint8Array(M), 2, true)); g.setIndex(I); return g; };
    // Koordinaten im Lenkradsystem: Kranz als Kreis mit r = .15 in der Ebene z = 0, Fahrer schaut nach +z
    this.hand = []; const R = .152; for (const s of [-1, 1]) { const L = []; const X = s * R; for (let i = 0; i < 4; i++) { const y = .040 - i * .0205; L.push(...cap([X + s * .030, y - .006, -.026], [X + s * .012, y, -.034], .0105), ...cap([X + s * .012, y, -.034], [X - s * .014, y + .003, -.022], .0098, .009), ...cap([X - s * .014, y + .003, -.022], [X - s * .018, y + .004, .006], .009, .0082)); } L.push(...cap([X + s * .026, -.030, -.012], [X - s * .004, .012 + .034, .020], .0125, .0095)); L.push(...cap([X + s * .040, .026, -.012], [X + s * .044, -.040, -.016], .0205, .022), ...cap([X + s * .030, .018, -.010], [X + s * .034, -.034, -.014], .020, .021)); const h = add(zus(L, 2), this.mC, -8); this.hand.push(h); }
    this.arm = [-1, 1].map(() => add(zus(cap([0, 0, 0], [0, 1, 0], 1, 1).slice(0, 1), 6), this.mC, -7));
  }
  cockpit(M, o) { // o: lenk (rad), wisch (0..1), sicht, licht, farbL
    this.cock.matrix.copy(M); this.cock.matrixWorldNeedsUpdate = true; this.uF.uInvR.value.setFromMatrix4(M).transpose(); this.uF.uW.value.set(0, o.sicht, 0, 0); this.uF.uFarbL.value.copy(o.farbL);
    const C = V3(0, .652, .933), t = -.42, ax = V3(0, Math.sin(t), Math.cos(t)), q = new T.Quaternion().setFromAxisAngle(ax, o.lenk), D = new T.Matrix4().makeTranslation(C.x, C.y, C.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-C.x, -C.y, -C.z)); this.lenk.matrix.copy(D);
    const K = new T.Matrix4().makeTranslation(C.x, C.y, C.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeRotationX(-t)); this.hand.forEach((h, i) => { h.matrix.copy(K); const s = i ? 1 : -1, a = V3(s * .196, -.052, -.024).applyMatrix4(K), b = V3(s * .33, .40, .34), d = b.clone().sub(a), L = d.length(); this.arm[i].matrix.compose(a, new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(.036, L, .036)); });
    for (const c of this.cock.children) c.matrixWorldNeedsUpdate = true; this.uF.uC.value.w = 0; this.spiegel.material.uniforms.uAn.value = o.spiegel ? 1 : 0;
  }
  schatten(L) { let n = 0; const S0 = U.uSunD.value, C = U.uSunC.value.x > 1, A = this.sA.array, B = this.sB.array, tan = S0.y / Math.hypot(S0.x, S0.z), az = Math.atan2(S0.x, S0.z); for (const a of L) { if (n > 21) break; const e = a.M.elements, h = Math.atan2(e[8], e[10]), y = a.yb ?? e[13], k = Math.max(0, 1 - (e[13] - y) * .35); A.set([e[12], y + .035, e[14], h], n * 4); B.set([1.42, 2.55, .82 * k, a.sl || 0], n * 4); n++; if (C && a.sicht > .15) { const l = 1.05 / tan * .5, b = Math.abs(Math.sin(h - az)) * 2.1 + Math.abs(Math.cos(h - az)) * .95 + .35; A.set([e[12] - Math.sin(az) * (l + 1), y + .03, e[14] - Math.cos(az) * (l + 1), az], n * 4); B.set([b, l + 1.9, .62 * a.sicht * k, 0], n * 4); n++; } } this.sG.instanceCount = n; this.sm.visible = n > 0; this.sA.needsUpdate = this.sB.needsUpdate = true; }
  gegner(L, eye) { this.schatten(L.filter(a => (a.M.elements[12] - eye.x) ** 2 + (a.M.elements[14] - eye.z) ** 2 < 120 * 120)); // L: {M, f, br, w, sicht, k, lamp}
    for (const p of this.lod) p.n = 0; const D = L.map(a => [a, (a.M.elements[12] - eye.x) ** 2 + (a.M.elements[14] - eye.z) ** 2]).sort((a, b) => a[1] - b[1]); D.forEach(([a, d], i) => { let k = i < 2 && d < 22 * 22 ? 0 : d < 60 * 60 && i < 5 ? 1 : 2; if (this.sparsam) k = Math.min(2, k + 1); const p = this.lod[k]; if (p.n >= p.max) return; const n = p.n++; a.M.toArray(p.m.instanceMatrix.array, n * 16); p.c.array.set([a.f.x, a.f.y, a.f.z, a.br], n * 4); p.w.array.set([a.w, a.sicht, a.k, a.lamp || 0], n * 4); });
    for (const p of this.lod) { p.m.count = p.n; p.m.visible = p.n > 0; if (p.n) { p.m.instanceMatrix.needsUpdate = true; p.c.needsUpdate = true; p.w.needsUpdate = true; } }
  }
}
