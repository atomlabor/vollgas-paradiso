// Fahren auf den Schleichwegen: rein, durchbrettern, wieder raus. Dazu Bretterzaun an der Einfahrt und Belohnungen unterwegs.
import { S as SP } from './gl.js';
import { T as S, HW, at, wrap, ABK, ABK_HW, pfad } from './plan.js';
import { Sorte } from './dinge.js';
const LEN = S.len, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), zuf = (a, b) => a + Math.random() * (b - a);
const seite = (A, i, x, z) => -(x - A.x[i]) * A.tz[i] + (z - A.z[i]) * A.tx[i], laengs = (A, i, x, z) => (x - A.x[i]) * A.tx[i] + (z - A.z[i]) * A.tz[i];
export class Wege {
  constructor(G) { this.G = G; this.so = { brett: new Sorte(G.g, 'brett', 22) }; this.W = ABK.map(A => { let z = 0; while (z < A.N && A.md[z] < HW + 2.7) z++; return { A, zaun: z, ganz: 1, tz: 0, D: [] }; }); this.neu(); }
  // Belohnungen jedes Mal anders verteilen
  neu() { for (const w of this.W) { const { A } = w, sd = Math.random() < .5 ? -1 : 1; w.ganz = 1; w.tz = 0; w.D = [.24, .36, .60, .72, .84].map((q, i) => ({ k: 'blitz', u: A.len * (q + zuf(-.02, .02)), d: (i % 2 ? sd : -sd) * 1.5, t: 0 })); w.D.push({ k: ['rakete', 'granate', 'flamme', 'hupe'][Math.floor(Math.random() * 4)], u: A.len * .48, d: 0, t: 0 }); } }
  // Sucht auf dem Weg A den nächsten Punkt, ausgehend vom letzten
  such(A, i, x, z, r = 7) { let b = i, bd = 1e18; for (let o = -r; o <= r; o++) { const j = i + o; if (j < 0 || j > A.N) continue; const d = (A.x[j] - x) ** 2 + (A.z[j] - z) ** 2; if (d < bd) { bd = d; b = j; } } return b; }
  // Hauptstraße: Biegt der Wagen gerade ab?
  rein() { const G = this.G, P = G.P; if (P.d > -(HW - .5)) return false; for (const w of this.W) { const { A } = w, x = P.s - A.s0; if (x < -12 || x > 60) continue; const i = this.such(A, 14, P.x, P.z, 24), q = seite(A, i, P.x, P.z); if (i > A.N / 2 || A.md[i] < HW + .6 || Math.abs(q) > A.lim + 1.5) continue; P.abk = A.nr; P.ai = i; if (!(this.gT > G.t)) { this.gT = G.t + 12; G.ui.pop(G.ui.tx('abk'), 'gross', 1.2); G.punkt(50); G.ton.wusch(); } return true; } return false; }
  orten() { // auf dem Schleichweg
    const G = this.G, P = G.P, A = ABK[P.abk - 1], i = P.ai = this.such(A, P.ai, P.x, P.z); P.q = seite(A, i, P.x, P.z); P.u = clamp(i * A.ds + laengs(A, i, P.x, P.z), 0, A.len); P.s = A.s0 + (A.s1 - A.s0) * P.u / A.len; P.d = 99 * A.side;
    if (A.innen[i] && (i > A.N / 2 || P.vx < 1 || A.md[i] < HW - .4)) { let b = 0, bd = 1e18; const c = Math.round(P.s / S.ds); for (let o = -45; o <= 45; o++) { const j = wrap(c + o), d = (S.x[j] - P.x) ** 2 + (S.z[j] - P.z) ** 2; if (d < bd) { bd = d; b = j; } } P.i = b; P.abk = 0; if (i > A.N / 2) G.punkt(150, G.ui.tx('abkG'), 'platz'); return false; }
    const p = pfad(A, P.u); P.tx = p.tx; P.tz = p.tz; P.k = p.k; P.sl = p.sl; P.ry = p.y + .165; return true; }
  blick(v) { const P = this.G.P, A = ABK[P.abk - 1], x = P.u + 7 + v * .28; if (x > A.len - 1) return at(A.s1 + (x - A.len)); return pfad(A, x); }
  breit() { const P = this.G.P, A = ABK[P.abk - 1]; return A.lim + 3.2 * Math.max(0, Math.min(1, (HW + 9 - A.md[P.ai]) / 7)); } // an der Einfahrt ist es noch breiter
  tempo(v) { const P = this.G.P, A = ABK[P.abk - 1]; return Math.min(pfad(A, P.u + v * .12).vm, pfad(A, P.u + v * .45).vm); }
  update(dt) {
    const G = this.G, P = G.P; for (const w of this.W) { if (w.tz > 0 && (w.tz -= dt) <= 0) w.ganz = 1; for (const b of w.D) if (b.t > 0) b.t -= dt; }
    if (!P.abk) return; const w = this.W[P.abk - 1], { A } = w; if (w.ganz && P.ai >= w.zaun - 2 && P.ai < A.N / 2) { w.ganz = 0; w.tz = 26; const p = pfad(A, w.zaun * A.ds); for (let i = 0; i < 9; i++) G.wf.tr.push({ k: 'brett', x: p.x + zuf(-2, 2), y: p.y + zuf(.4, 1.5), z: p.z + zuf(-2, 2), vx: p.tx * P.vx * zuf(.6, 1.2) + zuf(-6, 6), vy: zuf(3, 10), vz: p.tz * P.vx * zuf(.6, 1.2) + zuf(-6, 6), rx: 0, ry: zuf(0, 6), rz: 0, wx: zuf(-12, 12), wz: zuf(-12, 12), t: 0, g: zuf(.5, 1) }); G.kam.sh = Math.min(1, G.kam.sh + .5); G.ton.holz(); G.funken(6); }
    if (G.mode !== 'rennen' && G.mode !== 'bonus') return; const vor = Math.max(2.6, P.vx * dt + 1.6); for (const b of w.D) { const x = b.u - P.u; if (b.t > 0 || x > vor || x < -1.6 || Math.abs(b.d - P.q) > 1.9) continue; b.t = 30; if (b.k === 'blitz') { P.kette++; P.kT = 2.4; G.schub(.8 + Math.min(.5, P.kette * .1)); P.strom = Math.min(1, P.strom + .06); G.punkt(10, P.kette > 1 ? 'BOOST ×' + P.kette : 'BOOST', 'boost'); } else G.wf.nimm(b.k); }
    // Staub auf Schotter und Feldweg
    if (A.art && P.vx > 12 && Math.random() < dt * 30 * G.fxk) { const [x, y, z] = G.vorn(-1.8, .3, Math.random() < .5 ? -.8 : .8), n = G.E.nass > .5; G.p({ T: SP.RAUCH, x, y, z, vx: P.tx * P.vx * .4, vy: 1.4, vz: P.tz * P.vx * .4, l: 1.1, sx: 1.3, sy: 1.1, k: 2.6, r: n ? .16 : .42, gr: n ? .15 : .34, b: n ? .15 : .24, a: .3 }); }
  }
  zeichne() {
    const G = this.G, P = G.P, e = G.eye, t = G.t, sp = G.g.spr; for (const w of this.W) { const { A } = w, z = pfad(A, w.zaun * A.ds), dz = Math.hypot(z.x - e.x, z.z - e.z), a = Math.atan2(z.tx, z.tz); if (w.ganz && dz < 190) for (let i = 0; i < 4; i++) { const h = [.42, .82, 1.22, .85][i]; this.so.brett.add(z.x, z.y + .16 + h, z.z, 0, a + Math.PI / 2 * 0, i === 3 ? .36 : [.03, -.04, .02][i], 2.7, 1); }
      for (const b of w.D) { if (b.t > 0) continue; const p = pfad(A, b.u, b.d); if ((p.x - e.x) ** 2 + (p.z - e.z) ** 2 > 210 * 210) continue; const y = p.y + 1.35 + Math.sin(t * 3 + b.u) * .10, ry = Math.atan2(-p.tx, -p.tz); if (b.k === 'blitz') { G.so.blitz.add(p.x, y, p.z, 0, ry + Math.sin(t * 2.4 + b.u) * .35, 0, 1, 1 + .25 * Math.sin(t * 7)); sp.add(SP.GLOW, p.x, y, p.z, 4.6, 4.6, 0, .10, .75, .9, .4); } else { G.wf.so[b.k].add(p.x, y, p.z, 0, ry + t * 1.5, 0, 1, 1); sp.add(SP.GLOW, p.x, y, p.z, 4.2, 4.2, 0, 1.3, .52, .08, .42); } } }
    this.so.brett.flush();
  }
}
