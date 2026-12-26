// Verrückte Zwischenfälle: Schweinerotte, Riesendonut vom Himmel, Quietscheente im Regen, UFO in der Nacht.
// Alle halbe Minute einer davon, an wechselnder Stelle, nie auf Rampen, an Abzweigen oder mitten in einer Action-Sequenz.
import { T, V3, U, S as SP, mat, m4 } from './gl.js';
import { T as S, HW, at, val, ABK } from './plan.js';
import { Koerper, Schatten } from './koerper.js';
const LEN = S.len, LIM = HW + 1.12, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, zuf = (a, b) => a + Math.random() * (b - a), W = s => ((s % LEN) + LEN) % LEN, glatt = t => t * t * (3 - 2 * t);
const JE = [['schwein', 'donut'], ['ente', 'schwein'], ['ufo', 'schwein']]; // je Etappe
const RAMPE = [340, 1930, 3165], DS = 1.3, DR = 3.4 * DS, DT = 1.28 * DS, DY = 1.35, ES = 1.45, UH = 10.4; // Maße: Donut, Ente, Flughöhe
export class Irre {
  constructor(G) {
    this.G = G; const g = G.g; this.ko = { schwein: new Koerper(g, 'schwein', 10), ente: new Koerper(g, 'ente', 1), donut: new Koerper(g, 'donut', 1), ufo: new Koerper(g, 'ufo', 1) }; this.sch = new Schatten(g); this.reset();
    // Lichtstrahl des UFOs: Kegel mit wandernden Ringen und ein Lichtkreis auf der Straße
    const kg = new T.CylinderGeometry(1.15, 3.7, 1, 40, 1, true); kg.translate(0, -.5, 0); const o = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };
    this.strahl = new T.Mesh(kg, mat(`varying float vY; varying vec3 vN,vV,vP; void main(){ vY=-position.y; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(normal.x,0.,normal.z)); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`, `uniform float uK; varying float vY; varying vec3 vN,vV,vP; void main(){ float k=pow(abs(dot(normalize(vN),normalize(vV))),1.6); float n=texture2D(uNoise,vec2(atan(vN.x,vN.z)*.4,vY*.7+uTime*.55)).r,r=pow(.5+.5*sin(vY*26.+uTime*9.),6.); vec3 c=mix(vec3(.55,1.,1.05),vec3(.10,.72,1.),vY); gl_FragColor=vec4(c*k*uK*(.16+.34*n+.30*r)*mix(1.5,.55,vY),1.); }`, { uK: { value: 1 } }, o));
    this.kreis = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(`varying vec2 vU2; void main(){ vU2=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); gl_Position.z-=.0007*gl_Position.w; }`, `uniform float uK; varying vec2 vU2; void main(){ float d=length(vU2)*1.5,r=pow(.5+.5*sin(d*17.+uTime*9.),4.); float k=smoothstep(1.02,.9,d)*(.32+.55*r)+.35*smoothstep(.05,.0,abs(d-.97))+.30*exp(-d*2.2)*step(d,1.5); gl_FragColor=vec4(vec3(.22,.95,1.15)*k*uK,1.); }`, { uK: { value: 1 } }, o));
    for (const m of [this.strahl, this.kreis]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.renderOrder = 29; g.scene.add(m); }
  }
  reset() { this.e = null; this.warte = zuf(9, 15); this.folge = []; this.flieg = []; this.zug = null; if (this.strahl) this.strahl.visible = this.kreis.visible = false; }
  D(s) { let x = s - this.G.P.s; if (x > LEN / 2) x -= LEN; else if (x < -LEN / 2) x += LEN; return x; }
  get an() { return this.G.art === 'rennen' && this.G.mode === 'rennen'; }
  // Freie Stelle voraus: nicht an Rampen, Abzweigen oder Start und Ziel, für Donut und UFO außerdem halbwegs gerade
  platz(vor, gerade) { const P = this.G.P; for (let v = vor; v < vor + 420; v += 12) { const s = W(P.s + v); if (s < 40 || s > LEN - 90 || RAMPE.some(r => s > r - 95 && s < r + 120) || ABK.some(A => (s > A.s0 - 75 && s < A.s0 + 60) || (s > A.s1 - 60 && s < A.s1 + 60))) continue; if (gerade) { let k = 0; for (let i = -40; i < 90; i += 15) k = Math.max(k, Math.abs(val(S.k, W(s + i)))); if (k > gerade) continue; } return s; } return -1; }
  los(art) {
    const G = this.G, P = G.P, tx = q => G.ui.tx(q); const s = this.platz(art === 'schwein' ? 240 : 270, art === 'schwein' || art === 'ente' ? 0 : .0125); if (s < 0) return false; const e = this.e = { art, s, t: 0, z: 0, hit: 0 };
    if (art === 'schwein') { const sd = e.sd = Math.random() < .5 ? -1 : 1, n = G.fxk > .6 ? 8 : 6; e.v = Array.from({ length: n }, (_, i) => ({ s: s + zuf(-5.5, 5.5), d: sd * (10.4 + i * 1.15 + zuf(0, .6)), v: zuf(6.3, 7.6), ph: zuf(0, 6), y: 0, vy: 0, z: 0, f: Math.random(), g: zuf(.86, 1.16), w: 0, dreh: 0, kipp: 0 })); }
    if (art === 'donut') Object.assign(e, { d: zuf(-1.1, 1.1), h: 80, w: 0, a: 0 });
    if (art === 'ente') Object.assign(e, { d: zuf(-2, 2), y: 0, vy: 8, v: 11, q: 0, vq: 0, a: 0 });
    if (art === 'ufo') { Object.assign(e, { d: zuf(-1.6, 1.6), h: 70, a: zuf(0, 6), k: 0 }); G.ton.ufo(); }
    return true;
  }
  ende() { this.e = null; this.warte = zuf(17, 30); this.strahl.visible = this.kreis.visible = false; }
  update(dt) {
    const G = this.G, P = G.P; if (!this.an) { if (this.e && G.mode !== 'pause' && G.mode !== 'rennen') this.ende(); this.fluege(dt); return; }
    if (this.e) { this.e.t += dt; this[this.e.art](dt, this.e); } else if (P.lap >= 0 && P.vx > 22 && (this.warte -= dt) <= 0) { if (P.abk || P.luft || G.akt.e || G.akt.film || G.zt < 7) this.warte = 1.5; else { if (!this.folge.length) { this.folge = [...JE[G.e]]; if (Math.random() < .5 && this.letzte) this.folge.reverse(); if (this.folge[0] === this.letzte) this.folge.reverse(); } const a = this.folge[0]; if (this.los(a)) { this.folge.shift(); this.letzte = a; } else this.warte = 1.2; } }
    this.fluege(dt); this.zieh(dt);
  }
  /* ---------- 1. Die Rotte ---------- */
  schwein(dt, e) {
    const G = this.G, P = G.P, tx = q => G.ui.tx(q), x = this.D(e.s); if (!e.z && x < Math.max(50, P.vx * 2.05)) { e.z = 1; if (!P.abk) { G.ui.pop(tx('schweinT'), 'gross', 1.2); G.ton.schwein(1); } } if (x < -45 || x > 420) { this.ende(); return; }
    const vor = Math.max(2.5, P.vx * dt + 1.7); for (const p of e.v) {
      if (p.z) continue; p.ph += dt * (e.z ? 17 : 1.2) * p.g; if (e.z) { p.d -= e.sd * p.v * dt; const innen = p.d * e.sd; if (!p.j1 && innen < 10.9) { p.j1 = 1; p.vy = 5.7; } if (!p.j2 && innen < -6.6) { p.j2 = 1; p.vy = 5.7; } if (innen < -17) { p.weg = 1; continue; } } if (p.vy || p.y > 0) { p.vy -= 14 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
      const q = this.D(p.s); if (q < vor && q > -2 && Math.abs(p.d - P.d) < 1.42 && Math.abs(p.y - P.yo) < 1.3) { this.abheben(p, P.vx * 1.1 + 7, Math.sign(p.d - P.d || 1)); P.vx *= .982; G.kam.sh = Math.min(1, G.kam.sh + .28); e.hit++; G.punkt(e.hit === 1 ? 80 : 30, e.hit === 1 ? tx('schweinF') : 'OINK ×' + e.hit, e.hit === 1 ? 'gross' : 'stil'); P.strom = Math.min(1, P.strom + .06); continue; }
      for (const k of G.ki) if (!k.aus && k.y < 1 && Math.abs(this.D(k.s) - q) < 2.6 && Math.abs(k.d - p.d) < 1.4) { this.abheben(p, k.v * .7, Math.sign(p.d - k.d || 1)); k.spin = 1.3; k.dv = zuf(-7, 7); k.stoss = zuf(-5, 5); k.v *= .8; break; }
    }
    if (x < -5 && !e.lob && e.z) { e.lob = 1; if (!e.hit && !P.abk) { G.punkt(150, tx('schweinG'), 'platz'); P.strom = Math.min(1, P.strom + .3); } }
  }
  // Getroffen: Flügelchen raus und ab nach oben. Keinem Schwein geschieht etwas.
  abheben(p, v, sd) { const G = this.G; p.z = 1; this.flieg.push({ s: p.s, d: p.d, y: p.y + .1, vy: zuf(6.5, 8.5), v, vd: sd * zuf(1, 2.6), t: 0, f: p.f, g: p.g, ph: p.ph, rx: 0, rz: 0, wx: zuf(-7, -3), wz: sd * zuf(3, 7), ry: -this.e.sd * Math.PI / 2 }); G.ton.schwein(0); const q = at(p.s, p.d); G.federn({ x: q.x, y: q.y + .4, z: q.z }, 7); }
  treffer(s, d, r) { const e = this.e; if (e?.art !== 'schwein') { if (e?.art === 'donut' && e.z === 2 && Math.abs(this.D(e.s) - this.D(W(s))) < r + 1) this.weg(e, 40); return; } for (const p of e.v) if (!p.z && !p.weg && Math.hypot(this.D(p.s) - this.D(W(s)), p.d - d) < r) { this.abheben(p, zuf(14, 26), Math.sign(p.d - d || 1)); e.hit++; if (e.hit === 1) this.G.punkt(80, this.G.ui.tx('schweinF'), 'gross'); } }
  fluege(dt) { for (const q of this.flieg) { q.t += dt; q.s = W(q.s + q.v * dt); q.d += q.vd * dt; q.v = mix(q.v, 15, Math.min(1, dt * (q.t < 1.2 ? .25 : 1.1))); q.vd *= Math.exp(-dt * .5); if (q.t < .55) { q.vy -= 13 * dt; q.rx += q.wx * dt; q.rz += q.wz * dt; } else { q.vy = mix(q.vy, 2.6 + Math.sin(q.t * 21) * 1.6, Math.min(1, dt * 5)); const z = Math.min(1, dt * 5); q.rx = mix(q.rx - Math.round(q.rx / 6.283) * 6.283, -.28, z); q.rz = mix(q.rz - Math.round(q.rz / 6.283) * 6.283, 0, z); q.ry = mix(q.ry, 0, Math.min(1, dt * 2)); } q.y = Math.max(.1, q.y + q.vy * dt); q.ph += dt * 9; } this.flieg = this.flieg.filter(q => q.t < 7 && this.D(q.s) > -90); }

  /* ---------- 2. Der Donut fällt vom Himmel und bleibt im Asphalt stecken: durchs Loch! ---------- */
  donut(dt, e) {
    const G = this.G, P = G.P, tx = q => G.ui.tx(q), x = this.D(e.s), p = at(e.s, e.d); if (e.z === 0) { if (x < Math.max(90, P.vx * 3.1)) { e.z = 1; e.f = 0; if (!P.abk) { G.ui.pop(tx('donutT'), 'gross', 1.3); G.ton.fall(); } } else if (x < -30) this.ende(); return; }
    if (e.z === 1) { e.f += dt / 1.15; e.h = 80 * (1 - e.f * e.f); if (e.f >= 1) { e.z = 2; e.h = 0; e.w = 1; const n = clamp(1.15 - Math.abs(x) / 210, .25, 1); G.kam.sh = Math.max(G.kam.sh, n); G.ton.boom(1.2, Math.abs(x) * .4); for (let i = 0; i < 26 * G.fxk; i++) { const a = zuf(0, 6.283), r = zuf(1, 5.6); G.p({ T: SP.RAUCH, x: p.x + p.tz * Math.cos(a) * r, y: p.y + .4, z: p.z - p.tx * Math.cos(a) * r, vx: Math.cos(a) * zuf(3, 9), vy: zuf(1, 5), vz: Math.sin(a) * zuf(3, 9), l: zuf(1, 1.9), sx: 2.4, sy: 2.2, k: 2.2, r: .30, gr: .27, b: .24, a: .5 }); } this.kruemel(p, 26, 0); G.wf.truemmer({ ...p }, 0, 4); } return; }
    if (e.z === 2) { e.w *= Math.exp(-dt * 2.6); e.a += dt; const letzte = e.x ?? x; if (letzte > 0 && x <= Math.max(.2, P.vx * dt * .5) && !e.an && !P.abk) { e.an = 1; const o = Math.abs(P.d - e.d); if (o < 1.62 || P.yo > 6) { G.punkt(180, tx('donutL'), 'gross'); G.schub(1.5); G.ton.happs(4); G.zeit = .5; this.kruemel(p, 16, 1); P.strom = Math.min(1, P.strom + .25); } else if (o < DR + DT + .7 && P.yo < 4) { const hart = P.boost > 0 || G.wf.eff.schild > 0; P.vx *= hart ? .92 : .52; G.kam.sh = 1; G.ton.schlag(.8); G.punkt(hart ? 100 : 20, tx('donutR'), 'drift'); this.weg(e, P.vx + 16); } }
      e.x = x; for (const k of G.ki) { const q = this.D(k.s); if (k.dx !== undefined && k.dx < x && q >= x && Math.abs(q - x) < 8 && !k.aus && Math.abs(k.d - e.d) > 2.2 && k.y < 2) { k.v *= .45; k.spin = 1.1; k.dv = zuf(-5, 5); k.stoss = Math.sign(e.d - k.d) * 6; } k.dx = q; } }
    if (e.z === 3) { e.t3 = (e.t3 || 0) + dt; e.s = W(e.s + e.v * dt); e.vy -= 15 * dt; e.h += e.vy * dt; if (e.h < DR + DT - DY && e.vy < 0) { e.h = DR + DT - DY; e.vy *= -.5; G.ton.boom(.4, Math.abs(x)); } e.roll = (e.roll || 0) + e.v / 6 * dt; e.d += e.vd * dt; if (e.t3 > 5) { this.ende(); return; } }
    if (x < -70) this.ende();
  }
  weg(e, v) { e.z = 3; e.v = Math.min(v, 60); e.vy = 11; e.vd = zuf(-4, 4); e.h = Math.max(e.h, .2); this.kruemel(at(e.s, e.d), 40, 1); }
  kruemel(p, n, mit) { const G = this.G, C = [[1.3, .22, .5], [1.1, 1.05, .95], [.1, .7, 1.1], [1.2, .8, .1], [.55, .27, .09], [.55, .27, .09]]; for (let i = 0; i < n * G.fxk; i++) { const a = zuf(0, 6.283), c = C[i % 6], v = mit ? G.P.vx * .85 : 0; G.p({ T: SP.SCHNIPSEL, x: p.x + p.tz * Math.cos(a) * DR, y: Math.max(p.y + .3, p.y + DY + Math.sin(a) * DR), z: p.z - p.tx * Math.cos(a) * DR, vx: p.tx * v + zuf(-7, 7), vy: zuf(2, 9), vz: p.tz * v + zuf(-7, 7), g: 12, l: zuf(.8, 1.5), sx: zuf(.10, .30), sy: zuf(.08, .2), dr: zuf(-9, 9), r: c[0], gr: c[1], b: c[2], a: 1 }); } }

  /* ---------- 3. Die Quietscheente hüpft durch den Regen ---------- */
  ente(dt, e) {
    const G = this.G, P = G.P, tx = q => G.ui.tx(q); e.s = W(e.s + e.v * dt); const x = this.D(e.s); if (!e.z && x < 170 && !e.da) { e.da = 1; if (!P.abk) G.ui.pop(tx('enteT'), 'gross', 1.2); }
    e.vy -= 17 * dt; e.y += e.vy * dt; e.d = e.z ? e.d + e.vd * dt : clamp(e.d + Math.sin(e.t * .9) * 2.4 * dt, -3.4, 3.4); if (e.y <= 0) { e.y = 0; e.vy = e.z ? Math.max(3, -e.vy * .55) : 9.6; e.vq = -9; const n = clamp(1 - Math.abs(x) / 190, 0, 1); G.ton.quietsch(n); const p = at(e.s, e.d); if (Math.abs(x) < 130) for (let i = 0; i < 14 * G.fxk; i++) { const a = i / 14 * 6.283; G.p({ T: SP.RAUCH, x: p.x + Math.cos(a) * 1.5, y: p.y + .25, z: p.z + Math.sin(a) * 1.5, vx: Math.cos(a) * 7 + p.tx * e.v * .5, vy: zuf(2, 4.5), vz: Math.sin(a) * 7 + p.tz * e.v * .5, g: 6, l: .8, sx: 1.1, sy: .9, k: 2.2, r: .20, gr: .20, b: .24, a: .42 }); } if (Math.abs(x) < 40) G.kam.sh = Math.min(1, G.kam.sh + .18 * n); }
    e.vq += (-e.q * 260 - e.vq * 13) * dt; e.q += e.vq * dt; e.a += (e.z ? 5 : Math.sin(e.t * .9 + 1.6) * .5 - e.a) * Math.min(1, dt * (e.z ? 1 : 3)); const nah = x < Math.max(3.4, P.vx * dt + 2.6) && x > -3.4, dy = Math.abs(e.d - P.d); if (!e.z && nah && dy < 2.55 && !P.abk) { if (e.y > 1.55 + P.yo) e.unter = 1; else if (!e.unter && P.yo < e.y + 3.4) { this.boing(e); } }
    if (!e.z && !e.lob && x < -3.4) { e.lob = 1; if (e.unter) { G.punkt(200, tx('enteU'), 'gross'); P.strom = 1; G.ton.hoch(); } }
    for (const k of G.ki) if (!k.aus && k.y <= 0 && Math.abs(this.D(k.s) - x) < 3.4 && Math.abs(k.d - e.d) < 2.4 && e.y < 1.4) { k.vy = 6.5; k.y = .01; k.rv = 0; G.ton.quietsch(.6); }
    if (x < -80 || (e.z && e.t > e.tz + 5)) this.ende();
  }
  boing(e) { const G = this.G, P = G.P; e.z = 1; e.tz = e.t; e.v = P.vx + 9; e.vy = 13; e.vd = (Math.random() < .5 ? -1 : 1) * 4; e.vq = -16; P.vx *= .9; this.hoch(7.4, 1.15); G.kam.sh = Math.min(1, G.kam.sh + .5); G.zeit = .5; G.punkt(120, G.ui.tx('enteB'), 'gross'); G.ton.quietsch(1.3); P.strom = Math.min(1, P.strom + .25); }

  /* ---------- 4. Das UFO parkt über der Straße: Wer durch den Strahl fährt, wird geschleudert ---------- */
  ufo(dt, e) {
    const G = this.G, P = G.P, x = this.D(e.s); e.a += dt * .55; const T0 = 2.1, u = clamp(e.t / T0, 0, 1); e.h = e.z === 2 ? e.h + (e.vh += dt * 90) * dt : UH + (1 - u) ** 3 * 62 + Math.sin(e.t * 1.7) * .22; e.k = e.z === 2 ? Math.max(0, e.k - dt * 3) : clamp((e.t - T0 * .7) / .6, 0, 1); if (!e.da && u >= .55) { e.da = 1; if (!P.abk) G.ui.pop(G.ui.tx('ufoT'), 'gross', 1.2); }
    if (e.z === 0 && e.k > .6 && !P.abk && x < Math.max(2.4, P.vx * dt + 1.2) && x > -2.6 && Math.abs(P.d - e.d) < 3.35) { e.z = 1; e.tz = e.t; G.schub(2.6); P.vx = Math.min(96, P.vx + 9); this.hoch(9.4, 1.6); G.zeit = .38; G.g.flash = [.35, 1, 1.1, .55]; G.punkt(250, G.ui.tx('ufoB'), 'gross'); G.ton.strahl(); P.strom = Math.min(1, P.strom + .3); }
    for (const k of G.ki) if (!k.aus && k.y <= 0 && e.k > .6 && e.z < 2 && Math.abs(this.D(k.s) - x) < 3 && Math.abs(k.d - e.d) < 3.2) { k.vy = 9.2; k.y = .01; k.rv = 0; k.boost = 2.2; }
    if ((e.z === 1 && e.t > e.tz + .9) || (e.z === 0 && x < -26)) { e.z = 2; e.vh = 2; e.t2 = e.t; } if (e.z === 2 && e.t > e.t2 + 2.6) this.ende(); if (x < -160) this.ende();
  }
  // Der Wagen hebt ab und wird in der Luft auf Kurs gehalten
  hoch(v, dauer) { const P = this.G.P; P.luft = 1; P.flug = 0; P.yo = Math.max(P.yo, .06); P.vyo = v; P.auf = 0; P.r *= .3; this.zug = dauer; this.G.ton.wusch(); }
  zieh(dt) { const P = this.G.P; if (!(this.zug > 0)) return; this.zug -= dt; if (!P.luft) { this.zug = 0; return; } const sh = Math.sin(P.h), ch = Math.cos(P.h), eh = Math.atan2(P.tx * ch - P.tz * sh, P.tx * sh + P.tz * ch); P.h += (eh + clamp(P.d * .025, -.08, .08)) * Math.min(1, dt * 9); P.vy *= Math.exp(-dt * 9); P.r *= Math.exp(-dt * 9); }
  // Spur für die Fahrhilfe: auf Loch oder Strahl zu, solange der Finger nicht selbst lenkt
  spur() { const e = this.e; if (!e || this.G.P.abk || !(e.art === 'donut' && e.z > 0 && e.z < 3 || e.art === 'ufo' && e.z === 0)) return null; const x = this.D(e.s); return x > 2 && x < 130 ? e.d : null; }
  // Wohin steuern die Gegner?
  ziel(k) { const e = this.e; if (!e || !(e.art === 'donut' && e.z > 0 && e.z < 3)) return null; let x = e.s - k.s; if (x < -LEN / 2) x += LEN; if (x > LEN / 2) x -= LEN; return x > -3 && x < 120 ? e.d + ((k.i % 3) - 1) * .5 : null; }

  /* ---------- Zeichnen ---------- */
  zeichne() {
    const G = this.G, e = this.e, K = this.ko, w = G.w, sp = G.g.spr, t = G.t, licht = (s, d) => { const [a, b] = w.licht(s, clamp(d, -9, 9)); return [a, b]; };
    const x = e ? this.D(e.s) : 999; if (e && x > -90 && x < 330) {
      if (e.art === 'schwein') for (const p of e.v) { if (p.z || p.weg) continue; const q = at(p.s, p.d), [a, b] = licht(p.s, p.d), geh = Math.abs(p.d) > HW + 2.2 ? .14 : 0, lauf = e.z ? 1 : .0, ry = Math.atan2(q.tx, q.tz) + (e.sd > 0 ? -1 : 1) * -Math.PI / 2 + Math.sin(p.ph * .2 + p.f * 9) * (e.z ? .10 : .5), hub = Math.abs(Math.sin(p.ph)) * .07 * lauf; const M = m4(q.x, q.y + geh + p.y + hub, q.z, ry, p.g, p.g, p.g, Math.sin(p.ph + .8) * .09 * lauf - (p.y > 0 ? clamp(p.vy * .07, -.35, .35) : 0), 0); K.schwein.add(M, [a, b, p.s, p.f], [p.ph, p.y > 0 ? .55 : e.z ? .78 : .04, 0, .0]); if (x < 160) this.sch.add(q.x, q.y + geh, q.z, .95 * p.g, 0, a, ry, p.y, [.30 * p.g, .46 * p.g, .25 * p.g, .8], q.tx * q.sl, q.tz * q.sl); }
      if (e.art === 'donut' && e.z) { const p = at(e.s, e.d), [a, b] = licht(e.s, e.d), ry = Math.atan2(p.tx, p.tz), wo = e.z === 2 ? e.w : 0, M = m4(p.x, p.y + DY + e.h, p.z, ry + (e.z === 1 ? e.f * .5 - .5 : 0), DS, DS, DS, e.z === 1 ? (1 - e.f) * 1.2 : Math.sin(e.a * 15) * .10 * wo + (e.roll || 0) - Math.atan(p.sl || 0), Math.sin(e.a * 11 + 1) * .05 * wo); M.multiply(m4(0, 0, 0, Math.PI)); K.donut.add(M, [a, b, e.s, .3]); this.sch.add(p.x, p.y, p.z, DR + DT + .8, 2, a, ry, e.h, [DR, DY, DT, DY + DR + DT], p.tx * p.sl, p.tz * p.sl, clamp(1 - e.h / 90, .15, 1)); }
      if (e.art === 'ente') { const p = at(e.s, e.d), [a, b] = licht(e.s, e.d), ry = Math.atan2(p.tx, p.tz) + e.a + Math.PI, q = clamp(e.q, -.35, .35) + clamp(e.vy * .008, -.06, .08); K.ente.add(m4(p.x, p.y + e.y, p.z, ry, ES * (1 - q * .5), ES * (1 + q), ES * (1 - q * .5), clamp(-e.vy * .018, -.2, .2), 0), [a, b, e.s, .5]); this.sch.add(p.x, p.y, p.z, 2.7, 1, a, ry, e.y, [ES, .9 * ES, 1.0 * ES, 4.2], p.tx * p.sl, p.tz * p.sl); }
      if (e.art === 'ufo') { const p = at(e.s, e.d), kipp = Math.sin(t * 1.3) * .05, y = p.y + e.h, k = e.k * (e.z === 1 ? 1.8 : 1); K.ufo.add(m4(p.x, y, p.z, e.a, 1, 1, 1, kipp + (1 - clamp(e.t / 2.1, 0, 1)) * .5, Math.cos(t * 1.1) * .05), [0, .2, e.s, .5]); const L = e.h - 1.0; this.strahl.visible = this.kreis.visible = k > .01; if (k > .01) { this.strahl.matrix.copy(m4(p.x, y - 1.0, p.z, 0, 1, L, 1)); this.kreis.matrix.copy(m4(p.x, p.y + .05, p.z, 0, 5.6, 1, 5.6)); this.strahl.matrixWorldNeedsUpdate = this.kreis.matrixWorldNeedsUpdate = true; this.strahl.material.uniforms.uK.value = k * .85; this.kreis.material.uniforms.uK.value = k * .9; sp.add(SP.GLOW, p.x, p.y + 1, p.z, 13, 6, 0, .10, .75, .95, .5 * k); if (Math.random() < .6 * G.fxk) { const a = zuf(0, 6.28), r = zuf(.5, 3.2); G.p({ T: SP.STERN, x: p.x + Math.cos(a) * r, y: p.y + zuf(.2, 3), z: p.z + Math.sin(a) * r, vx: 0, vy: zuf(5, 10), vz: 0, l: .8, sx: .5, sy: .5, r: .5, gr: 1.8, b: 2, a: .9 }); } }
        sp.add(SP.GLOW, p.x, y - 1.2, p.z, 9, 6, 0, .25, 1, 1.15, .8); for (let i = 0; i < 6; i++) { const a = e.a + i * 1.0472 + t * 1.6, c = i % 2 ? [1.6, .62, .16] : [.15, 1.2, 1.5]; sp.add(SP.GLOW, p.x + Math.cos(a) * 6, y + .15, p.z + Math.sin(a) * 6, 1.0, 1.0, 0, c[0], c[1], c[2], .75); } } }
    if (e?.art !== 'ufo' || x < -90 || x > 330) this.strahl.visible = this.kreis.visible = false;
    for (const q of this.flieg) { const y = this.D(q.s); if (y < -60 || y > 260) continue; const p = at(q.s, q.d), wi = glatt(clamp((q.t - .10) / .35, 0, 1)), [a, b] = licht(q.s, q.d); K.schwein.add(m4(p.x, p.y + q.y, p.z, Math.atan2(p.tx, p.tz) + q.ry, q.g, q.g, q.g, q.rx, q.rz), [Math.max(a, q.y > 4 ? .9 : 0), b, q.s, q.f], [q.ph, q.t < .5 ? .9 : .35, Math.sin(q.t * 21) * .75 + .15, wi * 1.25]); if (q.y < 9) this.sch.add(p.x, p.y, p.z, 1, 0, a, 0, q.y, [.3, .46, .25, .8], 0, 0, .8); }
    for (const k in K) K[k].flush(); this.sch.flush();
  }
}
