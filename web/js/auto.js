// Autos: Netze aus netze.js, Lackschalter, Cockpit mit Display, Lenkrad, Händen und Spiegel.
import { T, V3, U, GL, mat, lin, bild, leinwand, vonLeinwand, m4 } from './gl.js';
import { schilder } from './plakate.js';
// Modelle: Radradius, Vorderachse, Hinterachse, Höhe des Kennzeichens, halbe Länge für den Schatten
const VAR = { ss: [.385, 1.49, -1.31, .52, 2.5], mu: [.352, 1.50, -1.30, .47, 2.55], su: [.395, 1.46, -1.44, .72, 2.5], ro: [.335, 1.32, -1.24, .565, 2.25], li: [.345, 1.52, -1.38, .635, 2.6], pi: [.40, 1.66, -1.66, .505, 3.0] };
// Wer was fährt: Modell, Lack, Dekor (0 ohne, 1 weiße Streifen, 2 schwarze Streifen, 3 Taxi, 4 Ordnungsamt, 5 zweifarbig), Metallic, Anbauten (1 Taxischild, 2 Lichtbalken, 4 Surfbrett)
export const TYPEN = [
  { v: 'ss', c: '#aeb6c0', st: 0, me: .85, x: 0 }, { v: 'ss', c: '#c40d1c', st: 0, me: .55, x: 0 }, { v: 'ro', c: '#0f8f86', st: 0, me: .5, x: 0 }, { v: 'pi', c: '#1f4a34', st: 5, me: .6, x: 0 },
  { v: 'mu', c: '#7a1fb0', st: 1, me: .6, x: 0 }, { v: 'li', c: '#f0a800', st: 3, me: 0, x: 1 }, { v: 'su', c: '#e6e2d8', st: 0, me: .25, x: 4 }, { v: 'ss', c: '#0a49d6', st: 1, me: .6, x: 0 }, { v: 'su', c: '#eef0f2', st: 4, me: 0, x: 2 }, { v: 'mu', c: '#e2620c', st: 2, me: .4, x: 0 }];
export const FARBEN = ['#dfe6ee', '#ff2f3e', '#16c2b4', '#3f9a68', '#b050f0', '#ffb400', '#f4efe2', '#3a82ff'], KENNZ = ['ATOM 64', 'P-ARK 64', 'SLOMO', 'B-SEITE', 'TURBO?', 'NO TÜV', 'TANKE', 'LEASING', 'AMT 110', '1STEHTZEIT', 'TAXI'];
const PLACKE = ['#e9e8e4', '#17181b', '#8d9196', '#3b3f45', '#0e2a4f', '#6d1218', '#c9c4b6', '#27352f', '#a8adb3', '#d8d4ca'];
// Grundfarbe und Rauheit je Material, Metallanteil getrennt. Ab 19: LED-Band, Klarglas, Carbon, Chrom, Fuge, Stoff, Pink, Haut, Scheibe, Taxischild, Blaulicht, Surfbrett
const PB = [[.035, .036, .04, .5], [.010, .013, .015, .04], [.018, .018, .019, .55], [.040, .036, .036, .6], [.012, .011, .010, .9], [.45, .45, .47, .3], [.078, .038, .021, .5], [.01, .01, .012, .2], [.6, .6, .6, .4], [.012, .012, .014, .18], [.7, .72, .76, .22], [.5, .2, .02, .2], [.30, .006, .008, .12], [.75, .78, .8, .1], [.8, .8, .82, .05], [.42, .03, .02, .35], [.30, .30, .31, .3], [.013, .013, .014, .85], [.46, .46, .48, .25], [.5, .01, .01, .15], [.9, .9, .92, .1], [.018, .019, .021, .28], [.72, .73, .75, .1], [.004, .004, .004, .9], [.62, .58, .50, .8], [.72, .07, .22, .5], [.38, .20, .13, .6], [.02, .025, .03, .04], [.9, .62, .08, .4], [.03, .08, .5, .15], [.80, .76, .66, .25], [.80, .14, .30, .25]], PM = [.7, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, .2, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], NM = PB.length;
const VS = `uniform vec3 uPP[48]; attribute vec2 aM; attribute vec4 iC,iW,iR,iX;
varying vec3 vN,vW,vL,vC; varying vec4 vH,vF; varying float vAO; flat varying float vId; varying vec3 vOa,vOb; flat varying vec4 vPr; flat varying vec3 vTa; flat varying vec4 vX;
#ifdef INST
#define MM (modelMatrix*instanceMatrix)
#else
#define MM modelMatrix
uniform vec4 uC,uW,uR,uX;
#define iC uC
#define iW uW
#define iR uR
#define iX uX
#endif
void main(){ vec3 p=position,n=normal; float id=floor(aM.x*255.+.5); int f=int(iX.y+.5); if((id==28.&&(f&1)==0)||(id==29.&&(f&2)==0)||(id>29.5&&(f&4)==0)) p=vec3(0.,.6,0.);
 if(id>15.5&&id<18.5){ vec2 o=vec2(iR.x,p.z>0.?iR.y:iR.z); float c=cos(iW.x),s=sin(iW.x); p.yz-=o; p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); p.yz+=o; }
 vec4 w=MM*vec4(p,1.); vW=w.xyz; vN=mat3(MM)*n; vL=p; vC=iC.rgb; vF=vec4(iC.a,iW.yzw); vAO=aM.y; vId=id; vX=iX; vH=dunst(vW); float k=floor(iX.x),k2=mod(k+1.,48.); vPr=vec4(k,k2,iX.x-k,iR.w); vOa=vW-uPP[int(k)]; vOb=vW-uPP[int(k2)]; vTa=normalize((MM*vec4(0.,0.,1.,0.)).xyz*vec3(1.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `varying vec3 vN,vW,vL,vC; varying vec4 vH,vF; varying float vAO; flat varying float vId; varying vec3 vOa,vOb; flat varying vec4 vPr; flat varying vec3 vTa; flat varying vec4 vX; uniform vec4 uP[${NM}]; uniform float uM[${NM}]; uniform sampler2D tK; uniform float uLicht,uGanz;
#ifdef COCK
uniform sampler2D tD,tLed; uniform mat3 uInvR; uniform vec4 uCab; uniform vec3 uFarbL;
#endif
vec3 sp(vec3 R,int lv){ if(uPn<.5) return env(R,lv==0?.5:float(lv)*2.); if(uGanz<.5) return vPr.z<.5?pro1(vPr.x,pbox(vOa,vTa,R),lv):pro1(vPr.y,pbox(vOb,vTa,R),lv); vec3 a=pro1(vPr.x,pbox(vOa,vTa,R),lv); return mix(a,pro1(vPr.y,pbox(vOb,vTa,R),lv),vPr.z); }
void main(){ int id=int(vId+.5);
#ifdef INST
 if(id==27&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard;
#endif
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec4 P=uP[id]; vec3 a=P.rgb; float ro=P.a,me=uM[id],ao=vAO*vAO*.35+vAO*.65; float sicht=vF.y; vec3 em=vec3(0.); float lack=0.,mt=0.;
 if(id==10){ a=vC; lack=1.; mt=vX.w; int st=int(vX.z+.5); float ax=abs(vL.x);
   if(st==1||st==2){ if(ax>.13&&ax<.37&&vL.y>.55&&!(vL.z<-1.7&&vL.y<.84)){ a=st==1?vec3(.80,.79,.76):vec3(.012); mt=0.; } }
   else if(st==3){ float y=(vL.y-.60)/.075; if(ax>.6&&y>0.&&y<2.&&abs(vL.z)<2.){ vec2 q=floor(vec2(vL.z/.075,y)); a=mod(q.x+q.y,2.)<.5?vec3(.012):vec3(.82); } }
   else if(st==4){ float y=vL.y-.62-.10*vL.z*.25; if(ax>.6&&y>0.&&y<.20){ a=y<.13?vec3(.012,.10,.52):vec3(.88,.62,.02); } if(vL.y>.95&&vL.z>.9&&ax<.5) a=mix(a,vec3(.012,.10,.52),step(.42,ax)); }
   else if(st==5){ if(vL.y<.70) { a=vec3(.62,.58,.48); mt=.3; } }
   float gl=texture2D(uNoise,(abs(N.y)>.6?vL.xz:vL.zy)*21.).a; a*=1.+mt*(gl-.5)*.35*smoothstep(26.,4.,length(cameraPosition-vW)); }
 // Straßenstaub unten an der Karosserie, Reifenabrieb hinter den Rädern
 float weitW=length(cameraPosition-vW); if(id==10||id==9||id==21||id==17){ float st=texture2D(uNoise,vL.zy*.9+vL.x*.3).r*.7+texture2D(uNoise,vL.zy*5.).g*.4; float k=smoothstep(.62,.16,vL.y+.12*st)*st*(id==17?.55:.42)*(1.-uNass*.6); a=mix(a,vec3(.16,.125,.095),k); ro=mix(ro,.8,k); lack*=1.-.75*k; mt*=1.-k; }
 if(id==8){ vec2 q=vec2(.5-vL.x/.52,(vL.y-vPr.w)/.115); if(vL.z>0.) q.x=1.-q.x; a=pow(texture2D(tK,vec2(q.x,1.-(vF.z+1.-clamp(q.y,0.,1.))/11.)).rgb,vec3(2.2)); em=a*uNacht*.35; }
 if(id==12) em=vec3(1.,.018,.02)*(.10+.8*uNacht+vF.x*4.2)*(.55+.45*step(.35,fract(vL.x*22.))); if(id==19) em=vec3(1.,.03,.03)*(1.0+1.2*uNacht+vF.x*6.); if(id==13) em=vec3(1.,.95,.86)*(.35+5.*uLicht); if(id==20) em=vec3(.92,.96,1.)*(1.3+3.*uLicht); if(id==11) em=vec3(1.,.30,.02)*(.10+.4*uNacht);
 if(id==28){ vec2 q=vec2(.5-vL.x/.58,(vL.y-1.475)/.15); if(vL.z>-.15) q.x=1.-q.x; a=pow(texture2D(tK,vec2(q.x,1.-(11.-clamp(q.y,0.,1.))/11.)).rgb,vec3(2.2)); em=a*(.25+2.*uNacht); } if(id==29) em=vec3(.03,.16,1.)*7.*step(.5,fract(uTime*2.2+step(0.,vL.x)*.5))*step(.3,fract(uTime*11.));
 vec3 R=reflect(-V,N); float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
#ifdef COCK
 // Innenraum: Sonne fällt nur durch Scheiben, der Rest lebt vom Himmel über der Haube
 vec3 S=uInvR*uSunD; float innen=step(vL.z,1.72)*step(abs(vL.x),1.03)*(1.-step(8.5,vId)*step(vId,10.5)); if(innen>.5){ float tx=S.x>0.?(.86-vL.x)/max(S.x,.001):(-.86-vL.x)/min(S.x,-.001); float tz=S.z>0.?(1.5-vL.z)/max(S.z,.001):(-.6-vL.z)/min(S.z,-.001); float te=min(tx,tz); float ye=vL.y+S.y*te; float o=tx<tz?smoothstep(.78,.86,ye):smoothstep(.76,.84,ye); sicht*=o; ao=min(1.25,ao*(1.1+.7*smoothstep(.3,.8,vL.y))); }
 if(id==7){ vec2 q=vec2(.5-vL.x/.40,(vL.y-.672)/.135); if(N.y*0.+dot(N,uInvR[2])*0.<1.&&vL.z<1.36&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) em=pow(texture2D(tD,q).rgb,vec3(2.2))*mix(1.1,.8,uNacht); }
#endif
 // Umgebungslicht aus dem Rundumbild: die sonnige Hauswand gegenüber färbt mit ab
 vec3 um=uPn>.5?sp(N,3)*1.15:mix(uAmbD,uAmbU,N.y*.5+.5); um=mix(um,mix(uAmbD,uAmbU,N.y*.5+.5),.35);
 vec3 L=um*ao+uSunC*max(dot(N,uSunD),0.)*sicht+uBlitz*vec3(.9,1.,1.4)*.6;
#ifdef COCK
 { vec3 Nl=uInvR*N; if(innen>.5){ float vorn=max(dot(Nl,vec3(0.,.55,.83)),0.),oben=max(Nl.y,0.); L*=.42+.55*oben+.75*vorn; // das Licht kommt durch die Frontscheibe
   if(id==6||id==3){ vec2 q=abs(Nl.y)>.55?vL.xz:abs(Nl.x)>.6?vL.zy:vL.xy; vec3 ln=texture2D(tLed,q*5.5).xyz*2.-1.; float gr=texture2D(uNoise,q*1.3).r; N=normalize(N+(cross(N,vec3(.3,.9,.2))*ln.x+vec3(0.,1.,0.)*ln.y)*.55); R=reflect(-V,N); a*=.82+.36*gr; a*=.80+.20*ln.z; float bo=vL.z*.8+vL.y*1.3; float n1=abs(vL.x)-.50-.10*(vL.z-1.2); float fw=fwidth(n1); float na=smoothstep(.0016+fw,.0008,abs(abs(n1)-.0065))*smoothstep(.5,.42,abs(fract(bo*95.)-.5)*1.25); a=mix(a,vec3(.40,.33,.25),na*.55*step(.35,vL.y)); a*=1.-.65*smoothstep(.0022+fw,.0,abs(n1))*step(.35,vL.y); }
   if(id==2){ float fe=texture2D(uNoise,vL.xz*24.).b; a*=.75+.5*fe; }
   L+=vec3(1.,.10,.42)*uNacht*.32*exp(-abs(vL.y-.70)*5.)*(.4+.6*max(-Nl.z,0.)); } }
 L+=uFarbL*(.25+.75*max(N.y,0.))*ao;
#else
 L+=kegel(vW,N)*1.2+vec3(1.,.62,.32)*vF.w*max(N.y,0.)*uNacht*1.6;
#endif
 float nh=max(dot(N,normalize(uSunD+V)),0.),nl=max(dot(N,uSunD),0.); float a2=ro*ro+.002; a2*=a2; float Dg=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)); vec3 c;
#ifdef COCK
 float besch=mix(.45,1.,ao)*(innen>.5?.42:1.);
#else
 float besch=mix(.30,1.,ao);
#endif
 if(id==10||id==9||id==1||id==14||id==27||id==12||id==13||id==20||id==30||id==31||id==21){ // Lack, Glas: matte Grundschicht mit Metallic, darüber blanker Klarlack
   vec3 F0=mix(vec3(.03),a*1.35,mt); c=a*(1.-mt*.72)*L; if(mt>.02) c+=sp(R,2)*F0*besch+min(a2=.12/(PI*pow(nh*nh*(.12-1.)+1.,2.)),6.)*F0*uSunC*nl*sicht*.55;
   float f0=id==14?.86:id==1||id==27?.075:id==9?.05:.042; float k=(id==10?max(lack,.15):1.); float fk=(f0+(1.-f0)*fr)*k; vec3 e=sp(R,0); c=c*(1.-fk)+e*fk*besch; float s=max(dot(R,uSunD),0.); c+=uSunC*sicht*(pow(s,1400.)*26.+pow(s,90.)*.30)*(.10+fk)*k; }
 else { vec3 F0=mix(vec3(.035),a,me); c=a*(1.-me)*L; float gl=1.-ro; vec3 e=ro<.32?sp(R,1):ro<.7?sp(R,2):vec3(0.); c+=e*(F0+(1.-F0)*fr*gl*gl)*besch*(me>.5?1.:gl); c+=min(Dg,30.)*F0*uSunC*sicht*nl*.25; if(id==6||id==3) c+=a*um*fr*.6; }
 c+=em; gl_FragColor=vec4(mix(c,vH.rgb,vH.a),1.); }`;
const lesen = t => { const roh = atob(t), by = new Uint8Array(roh.length); for (let i = 0; i < roh.length; i++) by[i] = roh.charCodeAt(i); const b = by.buffer, hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), o0 = 4 + hl, G = {};
  for (const h of H) { const n = h.v, P = new Float32Array(n * 3), M = new Uint8Array(n * 2), N = new Int8Array(n * 4), o = o0 + h.o, q = new Uint8Array(b, o, n * 12), u = new Uint16Array(b, o, n * 6), w = new Int16Array(b, o, n * 6), k = h.s / 65535; for (let i = 0; i < n; i++) { const j = i * 6; P[i * 3] = h.lo[0] + u[j] * k; P[i * 3 + 1] = h.lo[1] + u[j + 1] * k; P[i * 3 + 2] = h.lo[2] + u[j + 2] * k; M[i * 2] = q[i * 12 + 6]; M[i * 2 + 1] = q[i * 12 + 7]; let x = w[j + 4] / 32767, y = w[j + 5] / 32767, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } const l = 127 / Math.hypot(x, y, z); N[i * 4] = Math.round(x * l); N[i * 4 + 1] = Math.round(y * l); N[i * 4 + 2] = Math.round(z * l); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aM', new T.BufferAttribute(M, 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(o + n * 12, o + n * 12 + h.i * 2)), 1)); g.computeBoundingSphere(); G[h.n] = g; } return G; };

export class Autos {
  constructor(g) { this.g = g; }
  async laden() {
    const N = await import('./netze.js'); this.geo = { ...lesen(N.autos), ...lesen(N.cockpit) }; this.typ = TYPEN.map(t => ({ ...t, l: lin(t.c), r: VAR[t.v] }));
    this.uC = { uP: { value: PB.map(p => new T.Vector4(...p)) }, uM: { value: PM }, tK: { value: schilder(KENNZ) }, uLicht: { value: 0 }, uGanz: { value: 1 } }; const mk = d => { const m = mat(VS, FS, this.uC, { side: T.DoubleSide, defines: d }); return m; }; this.mI = mk({ INST: 1 });
    // Gegner in drei Detailstufen, dazu die geparkten Autos am Straßenrand
    this.lod = {}; for (const v in VAR) this.lod[v] = ['nah', 'fern', 'weit'].map((n, k) => this.pool(this.geo[v + '_' + n], [3, 6, 14][k])); this.steht = [];  { const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); q.setIndex([0, 2, 1, 0, 3, 2]); this.sA = new T.InstancedBufferAttribute(new Float32Array(40 * 4), 4); this.sB = new T.InstancedBufferAttribute(new Float32Array(40 * 4), 4); q.setAttribute('iA', this.sA); q.setAttribute('iB', this.sB); this.sG = q; this.sm = new T.Mesh(q, mat(`attribute vec4 iA,iB; varying vec2 vV; varying vec2 vS; varying float vK; void main(){ vV=position.xz; vS=iB.xy; vK=iB.z; float c=cos(iA.w),s=sin(iA.w); vec2 p=position.xz*iB.xy; vec3 w=iA.xyz+vec3(p.x*c+p.y*s,p.y*iB.w,-p.x*s+p.y*c); vK*=1.-dunst(w).a; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z-=.0004*gl_Position.w; }`, `varying vec2 vV; varying vec2 vS; varying float vK; void main(){ vec2 p=abs(vV)*vS; vec2 q=max(p-(vS-.75),0.); float a=1.-smoothstep(0.,.75,length(q)); gl_FragColor=vec4(vec3(.006,.006,.008),a*a*vK); }`, {}, { transparent: true, depthWrite: false })); this.sm.frustumCulled = false; this.sm.renderOrder = 12; this.g.scene.add(this.sm); }
    this.uF = { ...this.uC, tD: { value: null }, tLed: { value: await bild('bild/leder.webp', { aniso: 4 }) }, uInvR: { value: new T.Matrix3() }, uCab: { value: new T.Vector4() }, uFarbL: { value: V3() }, uC: { value: new T.Vector4(...this.typ[0].l, 0) }, uW: { value: new T.Vector4(0, 1, 0, 0) }, uR: { value: new T.Vector4(.385, 1.49, -1.31, .52) }, uX: { value: new T.Vector4(0, 0, 0, .85) } }; this.mC = mat(VS, FS, this.uF, { side: T.DoubleSide, defines: { COCK: 1 } });
    this.disp = document.createElement('canvas'); this.disp.width = 640; this.disp.height = 224; this.dx = this.disp.getContext('2d'); this.uF.tD.value = vonLeinwand(this.disp, { nomip: 1 }); this.cock = new T.Group(); this.cock.matrixAutoUpdate = false; this.g.scene.add(this.cock);
    const add = (g, m = this.mC, r = -5) => { const q = new T.Mesh(g, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = r; this.cock.add(q); return q; }; add(this.geo.cockpit); this.lenk = add(this.geo.lenkrad, this.mC, -8); this.wis = add(this.geo.wischer, this.mC, -4); this.haende(add); this.schirm = add(new T.PlaneGeometry(.44, .154), mat(`varying vec2 vV; void main(){ vV=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform sampler2D tD; varying vec2 vV; void main(){ gl_FragColor=vec4(pow(texture2D(tD,vV).rgb,vec3(2.2))*mix(1.5,1.,uNacht)+.004,1.); }`, { tD: this.uF.tD }), -8); this.schirm.matrix.copy(m4(0, .775, 1.16, Math.PI, 1, 1, 1, -.38)); { const b = (w, h, x, y, z, rx, col, k) => { const q = add(new T.BoxGeometry(w, h, .006), mat(`void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform vec3 uF; uniform float uK; void main(){ gl_FragColor=vec4(uF*mix(.22,1.,uNacht)*uK,1.); }`, { uF: { value: lin(col) }, uK: { value: k } }), -8); q.matrix.copy(m4(x, y, z, 0, 1, 1, 1, rx)); }; b(.47, .184, 0, .772, 1.171, .38, '#0a0710', .5); for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const u = i / 7, x = s * (.27 + u * .56), y = .842 - u * u * .03, z = 1.30 - u * u * .16; b(.084, .0035, x, y, z, .4, i < 4 ? '#ff2f9a' : '#b04cff', 2.6); } } }
    this.spiegel = add(new T.PlaneGeometry(.235, .062), mat(`varying vec2 vV; void main(){ vV=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, `uniform sampler2D tR; uniform float uAn; varying vec2 vV; void main(){ vec2 q=(vV-.5)*vec2(3.8,1.); vec2 d=max(abs(q)-vec2(1.62,.22),0.); float r=length(d); if(r>.27) discard; vec3 c=mix(env(vec3(0.,.2,-1.),4.)*.4,texture2D(tR,vec2(1.-vV.x,vV.y)).rgb*.9,uAn); gl_FragColor=vec4(mix(c,vec3(.008),smoothstep(.17,.21,r)),1.); }`, { tR: { value: this.g.rtm.texture }, uAn: { value: 1 } }), -9); this.spiegel.matrix.copy(m4(0, 1.312, .97, Math.PI, 1, 1, 1, .26));
  }
  pool(g, n) { const q = g.clone(), m = new T.InstancedMesh(q, this.mI, n), A = {}; m.frustumCulled = false; m.count = 0; m.visible = false; m.layers.enable(1); m.layers.enable(2); m.renderOrder = 0; for (const k of ['iC', 'iW', 'iR', 'iX']) { A[k] = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setAttribute(k, A[k]); } this.g.scene.add(m); return { m, A, n: 0, max: n }; }
  parken(L) { this.steht = L.map((l, i) => { const v = ['li', 'su', 'mu', 'pi', 'li', 'su', 'ss', 'ro'][(i * 5 + (i >> 2)) % 8]; return { M: m4(l.x, l.y, l.z, l.a), t: { v, l: lin(PLACKE[(i * 7 + 3) % 10]), st: v === 'pi' && i % 3 === 0 ? 5 : 0, me: .5, x: v === 'su' && i % 3 === 0 ? 4 : 0, r: VAR[v] }, br: 0, w: i, sicht: l.v ?? 1, k: i % 10, lamp: .3, x: l.x, z: l.z, yb: l.y - .14, park: 1, pr: l.s / 3749 * 48 }; }); }
  // Eine Hand in Fahrerhandschuhen aus Kapseln, dazu der Unterarm im Palmenhemd
  haende(add) {
    const cap = (a, b, r0, r1 = r0) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, 8, 1, true), s0 = new T.SphereGeometry(r0, 8, 6), s1 = new T.SphereGeometry(r1, 8, 6), q = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, V3(1, 1, 1))); s0.translate(...a); s1.translate(...b); return [g, s0, s1]; };
    const zus = (L, m) => { const P = [], N = [], M = [], I = []; for (const g of L) { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0); M.push(m, 215); } for (const i of g.index.array) I.push(o + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aM', new T.BufferAttribute(new Uint8Array(M), 2, true)); g.setIndex(I); return g; };
    // Koordinaten im Lenkradsystem: Kranz als Kreis mit r = .15 in der Ebene z = 0, Fahrer schaut nach +z
    this.hand = []; const R = .152; for (const s of [-1, 1]) { const L = []; const X = s * R; for (let i = 0; i < 4; i++) { const y = .040 - i * .0205; L.push(...cap([X + s * .030, y - .006, -.026], [X + s * .012, y, -.034], .0105), ...cap([X + s * .012, y, -.034], [X - s * .014, y + .003, -.022], .0098, .009), ...cap([X - s * .014, y + .003, -.022], [X - s * .018, y + .004, .006], .009, .0082)); } L.push(...cap([X + s * .026, -.030, -.012], [X - s * .004, .012 + .034, .020], .0125, .0095)); L.push(...cap([X + s * .040, .026, -.012], [X + s * .044, -.040, -.016], .0205, .022), ...cap([X + s * .030, .018, -.010], [X + s * .034, -.034, -.014], .020, .021)); const h = add(zus(L, 2), this.mC, -8); this.hand.push(h); }
    this.arm = [-1, 1].map(() => add(zus(cap([0, 0, 0], [0, 1, 0], 1, 1).slice(0, 1), 6), this.mC, -7));
  }
  cockpit(M, o) { // o: lenk (rad), wisch (0..1), sicht, licht, farbL
    this.cock.matrix.copy(M); this.cock.matrixWorldNeedsUpdate = true; this.uF.uInvR.value.setFromMatrix4(M).transpose(); this.uF.uW.value.set(0, o.sicht, 0, 0); this.uF.uFarbL.value.copy(o.farbL); this.uF.uX.value.x = o.pr || 0;
    const C = V3(0, .652, .933), t = -.42, ax = V3(0, Math.sin(t), Math.cos(t)), q = new T.Quaternion().setFromAxisAngle(ax, o.lenk), D = new T.Matrix4().makeTranslation(C.x, C.y, C.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-C.x, -C.y, -C.z)); this.lenk.matrix.copy(D);
    const K = new T.Matrix4().makeTranslation(C.x, C.y, C.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeRotationX(-t)); this.hand.forEach((h, i) => { h.matrix.copy(K); const s = i ? 1 : -1, a = V3(s * .196, -.052, -.024).applyMatrix4(K), b = V3(s * .33, .40, .34), d = b.clone().sub(a), L = d.length(); this.arm[i].matrix.compose(a, new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(.036, L, .036)); });
    for (const c of this.cock.children) c.matrixWorldNeedsUpdate = true; this.uF.uC.value.w = 0; this.spiegel.material.uniforms.uAn.value = o.spiegel ? 1 : 0;
  }
  schatten(L) { let n = 0; const S0 = U.uSunD.value, C = U.uSunC.value.x > 1, A = this.sA.array, B = this.sB.array, tan = S0.y / Math.hypot(S0.x, S0.z), az = Math.atan2(S0.x, S0.z); for (const a of L) { if (n > 37) break; const e = a.M.elements, h = Math.atan2(e[8], e[10]), y = a.yb ?? e[13], k = Math.max(0, 1 - (e[13] - y) * .35), hl = (a.t || this.typ[a.k]).r[4]; A.set([e[12], y + .035, e[14], h], n * 4); B.set([1.42, hl + .1, .86 * k, a.sl || 0], n * 4); n++; if (C && a.sicht > .15) { const l = 1.05 / tan * .5, b = Math.abs(Math.sin(h - az)) * (hl - .35) + Math.abs(Math.cos(h - az)) * .95 + .35; A.set([e[12] - Math.sin(az) * (l + 1), y + .03, e[14] - Math.cos(az) * (l + 1), az], n * 4); B.set([b, l + 1.9, .62 * a.sicht * k, 0], n * 4); n++; } } this.sG.instanceCount = n; this.sm.visible = n > 0; this.sA.needsUpdate = this.sB.needsUpdate = true; }
  gegner(L, eye) { // L: {M, br, w, sicht, k, lamp, pr}; dazu die geparkten Autos in der Nähe
    const q2 = a => (a.M.elements[12] - eye.x) ** 2 + (a.M.elements[14] - eye.z) ** 2, D = L.map(a => [a, q2(a)]).sort((a, b) => a[1] - b[1]), sp = this.sparsam, ed = !!this.edel, W = sp ? 80 : ed ? 190 : 125; this.uC.uGanz.value = ed ? 1 : 0; for (const a of this.steht) { const d = (a.x - eye.x) ** 2 + (a.z - eye.z) ** 2; if (d < W * W) D.push([a, d]); }
    this.schatten(D.filter(d => d[1] < 120 * 120).map(d => d[0])); for (const v in this.lod) for (const p of this.lod[v]) p.n = 0;
    D.forEach(([a, d], i) => { const t = a.t || this.typ[a.k]; let k = a.park ? (d < (ed ? 1100 : 300) ? 1 : 2) : i < (ed ? 2 : 1) && d < 24 * 24 ? 0 : d < (ed ? 3600 : 1500) && i < (ed ? 6 : 4) ? 1 : 2; if (sp) k = Math.min(2, k + 1); let p = this.lod[t.v][k]; if (p.n >= p.max) { if (k < 2) p = this.lod[t.v][2]; if (p.n >= p.max) return; } const n = p.n++ * 4, A = p.A; a.M.toArray(p.m.instanceMatrix.array, n * 4); const ru = 1 - .88 * (a.russ || 0); A.iC.array.set([t.l.x * ru, t.l.y * ru, t.l.z * ru, a.br], n); A.iW.array.set([a.w, a.sicht, a.k, a.lamp || 0], n); A.iR.array.set([t.r[0], t.r[1], t.r[2], t.r[3]], n); A.iX.array.set([a.pr || 0, t.x, a.russ > .5 ? 0 : t.st, t.me * ru], n); });
    for (const v in this.lod) for (const p of this.lod[v]) { p.m.count = p.n; p.m.visible = p.n > 0; if (p.n) { p.m.instanceMatrix.needsUpdate = true; for (const k in p.A) p.A[k].needsUpdate = true; } }
  }
}
