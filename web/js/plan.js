// Der Stadtplan: Streckenverlauf und alles, was an der Strecke steht. Reine Rechnung ohne Grafik,
// damit auch das Schattenbacken (werkzeug/licht.mjs) genau dieselbe Stadt sieht.
const P = [ // x, z, Höhe. +z = Norden, das Meer liegt im Westen (-x)
  [0, 0, 4], [0, 250, 4], [8, 520, 4], [58, 690, 4], [180, 775, 5], [330, 755, 6], [470, 702, 7], [600, 722, 8], [698, 640, 9], [690, 500, 10], [640, 395, 11], [705, 290, 14], [850, 245, 21], [1005, 175, 29], [1052, 25, 38],
  [958, -105, 45], [825, -88, 42], [722, -190, 35], [565, -168, 27], [470, -290, 19], [300, -328, 12], [130, -290, 7], [22, -175, 4.5],
];
export const HW = 6.6, DS = 2; // halbe Fahrbahnbreite, Abstand der Stützpunkte
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function strecke() {
  const n = P.length, fine = []; for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) { const t = k / 60, q = j => P[(i + j + n) % n]; fine.push([0, 1, 2].map(c => cr(q(-1)[c], q(0)[c], q(1)[c], q(2)[c], t))); }
  const L = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const len = L.at(-1), N = Math.round(len / DS), S = { N, len, x: [], z: [], y: [], tx: [], tz: [], k: [], sl: [] }; let j = 0;
  for (let i = 0; i < N; i++) { const s = i / N * len; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]), a = fine[j], b = fine[(j + 1) % fine.length]; S.x.push(a[0] + (b[0] - a[0]) * t); S.z.push(a[1] + (b[1] - a[1]) * t); S.y.push(a[2] + (b[2] - a[2]) * t); }
  const sm = (A, r, it) => { for (let q = 0; q < it; q++) { const B = A.slice(); for (let i = 0; i < N; i++) { let v = 0; for (let o = -r; o <= r; o++) v += B[(i + o + N) % N]; A[i] = v / (2 * r + 1); } } }; sm(S.y, 14, 3); sm(S.x, 5, 2); sm(S.z, 5, 2);
  S.ds = len / N; for (let i = 0; i < N; i++) { const a = (i - 1 + N) % N, b = (i + 1) % N, dx = S.x[b] - S.x[a], dz = S.z[b] - S.z[a], l = Math.hypot(dx, dz); S.tx[i] = dx / l; S.tz[i] = dz / l; S.sl[i] = (S.y[b] - S.y[a]) / l; }
  for (let i = 0; i < N; i++) { const a = (i - 1 + N) % N, b = (i + 1) % N; S.k[i] = (S.tx[a] * S.tz[b] - S.tz[a] * S.tx[b]) / (2 * S.ds); } sm(S.k, 4, 2); // k > 0: Rechtskurve
  // Ideallinie: ein Gummiband, das sich innerhalb der Fahrbahn strafft
  const st = 5, M = Math.floor(N / st), D = new Array(M).fill(0), lim = HW - 1.75; for (let it = 0; it < 900; it++) for (let i = 0; i < M; i++) { const q = o => { const h = (i + o + M) % M, g = h * st; return [S.x[g] - S.tz[g] * D[h], S.z[g] + S.tx[g] * D[h]]; }, a = q(-1), b = q(1), c = q(0), g = i * st, e = ((a[0] + b[0]) / 2 - c[0]) * -S.tz[g] + ((a[1] + b[1]) / 2 - c[1]) * S.tx[g]; D[i] = Math.max(-lim, Math.min(lim, D[i] + e * .9)); }
  S.line = Array.from({ length: N }, (_, i) => { const f = i / st % M, a = Math.floor(f), t = f - a; return D[a] * (1 - t) + D[(a + 1) % M] * t; }); sm(S.line, 6, 2);
  // Krümmung der Ideallinie und erreichbares Tempo (erst Kurven, dann rückwärts bremsen)
  S.kl = S.k.map((_, i) => { const q = o => { const g = (i + o + N) % N; return [S.x[g] - S.tz[g] * S.line[g], S.z[g] + S.tx[g] * S.line[g]]; }, a = q(-5), b = q(0), c = q(5), ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], l = Math.hypot(ux, uz), m = Math.hypot(vx, vz); return (ux * vz - uz * vx) / (l * m) / ((l + m) / 2); }); sm(S.kl, 5, 2);
  S.vm = S.kl.map(k => Math.min(96, Math.sqrt(15.2 / Math.max(1e-4, Math.abs(k) - .0011)))); for (let q = 0; q < 2; q++) for (let i = N - 1; i >= 0; i--) S.vm[i] = Math.min(S.vm[i], Math.sqrt(S.vm[(i + 1) % N] ** 2 + 2 * 13 * S.ds));
  // Gegend: 0 Strand, 1 Stadt, 2 Hügel
  S.city = S.x.map((x, i) => smooth(40, 120, x) * smooth(225, 330, S.z[i])); S.hill = S.x.map((x, i) => smooth(300, 230, S.z[i]) * smooth(60, 200, x)); S.beach = S.x.map((_, i) => Math.max(0, 1 - S.city[i] - S.hill[i]));
  return S;
}
export const T = strecke();
export const wrap = i => ((i % T.N) + T.N) % T.N;
export const at = (s, d = 0) => { const f = ((s / T.ds) % T.N + T.N) % T.N, a = Math.floor(f), b = (a + 1) % T.N, t = f - a, l = (A) => A[a] + (A[b] - A[a]) * t, tx = l(T.tx), tz = l(T.tz); return { x: l(T.x) - tz * d, z: l(T.z) + tx * d, y: l(T.y), tx, tz, k: l(T.k), sl: l(T.sl), line: l(T.line), i: a }; };
export const val = (A, s) => { const f = ((s / T.ds) % T.N + T.N) % T.N, a = Math.floor(f), t = f - a; return A[a] + (A[(a + 1) % T.N] - A[a]) * t; };
// nächster Streckenpunkt: grobes Raster für schnelle Suche
const G = 24, grid = new Map(); for (let i = 0; i < T.N; i += 2) { const k = Math.floor(T.x[i] / G) + ',' + Math.floor(T.z[i] / G); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
export function nearest(x, z, max = 5) { const cx = Math.floor(x / G), cz = Math.floor(z / G); let b = -1, bd = 1e18; for (let r = 0; r <= max; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) for (const q of grid.get((cx + i) + ',' + (cz + j)) || []) { const d = (T.x[q] - x) ** 2 + (T.z[q] - z) ** 2; if (d < bd) { bd = d; b = q; } } if (b >= 0 && r >= 1 && Math.sqrt(bd) < r * G) break; } return { i: b, d: Math.sqrt(bd) }; }

/* ---------- Abkürzungen: schmale Wege, die eine Kurve abschneiden ----------
   art 0 = Hinterhof (Ziegelmauern), 1 = Schlucht (Fels, Schotter), 2 = Feldweg (Böschung, Büsche). Der Weg zweigt mit einem Knick ab und mündet genauso wieder ein. */
export const ABK_HW = 4.2;
const dreh = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
export const ABK = [{ s0: 445, s1: 985, art: 0 }, { s0: 2040, s1: 2520, art: 1, a0: .2 }, { s0: 3252, s1: 3728, art: 2 }].map((A, nr) => {
  const sd = -1, p = at(A.s0, sd * 2.5), q = at(A.s1, sd * 2.5), L = Math.hypot(q.x - p.x, q.z - p.z), t0 = dreh(p.tx, p.tz, sd * (A.a0 || .22)), t1 = dreh(q.tx, q.tz, -sd * .30), f = [], M = 600; for (let i = 0; i <= M; i++) { const t = i / M, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t]; f.push([p.x * h[0] + t0[0] * L * h[1] + q.x * h[2] + t1[0] * L * h[3], p.z * h[0] + t0[1] * L * h[1] + q.z * h[2] + t1[1] * L * h[3]]); }
  const l = [0]; for (let i = 1; i <= M; i++) l.push(l[i - 1] + Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1])); const len = l[M], N = Math.round(len / DS), W = { ...A, nr: nr + 1, side: sd, len, N, ds: len / N, x: [], z: [], y: [], tx: [], tz: [], k: [], sl: [], md: [], innen: [], vm: [], lim: ABK_HW - 1.05 }; let j = 0; const h0 = p.sl * len, h1 = q.sl * len;
  for (let i = 0; i <= N; i++) { const s = i / N * len; while (j < M - 1 && l[j + 1] < s) j++; const t = (s - l[j]) / (l[j + 1] - l[j]), u = i / N, a = f[j], b = f[j + 1]; W.x.push(a[0] + (b[0] - a[0]) * t); W.z.push(a[1] + (b[1] - a[1]) * t); W.y.push(p.y * (2 * u ** 3 - 3 * u * u + 1) + h0 * (u ** 3 - 2 * u * u + u) + q.y * (-2 * u ** 3 + 3 * u * u) + h1 * (u ** 3 - u * u)); }
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1), b = Math.min(N, i + 1), dx = W.x[b] - W.x[a], dz = W.z[b] - W.z[a], m = Math.hypot(dx, dz); W.tx.push(dx / m); W.tz.push(dz / m); W.sl.push((W.y[b] - W.y[a]) / m); let n = nearest(W.x[i], W.z[i], 8), bi = n.i, bd = 1e18; for (let o = -3; o <= 3; o++) { const g = wrap(bi + o), d = (T.x[g] - W.x[i]) ** 2 + (T.z[g] - W.z[i]) ** 2; if (d < bd) { bd = d; bi = g; } } const dd = -(W.x[i] - T.x[bi]) * T.tz[bi] + (W.z[i] - T.z[bi]) * T.tx[bi]; W.md.push(Math.abs(dd)); W.innen.push(Math.abs(dd) < HW + 1.0); if (Math.abs(dd) < 24) W.y[i] = T.y[bi] + (W.y[i] - T.y[bi]) * smooth(9, 24, Math.abs(dd)); }
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 3), b = Math.min(N, i + 3); W.k.push((W.tx[a] * W.tz[b] - W.tz[a] * W.tx[b]) / ((b - a) * W.ds)); W.vm.push(Math.min(74, Math.sqrt(11.5 / Math.max(1e-4, Math.abs(W.k[i]) - .0006)))); } for (let i = N - 1; i >= 0; i--) W.vm[i] = Math.min(W.vm[i], Math.sqrt(W.vm[i + 1] ** 2 + 2 * 11 * W.ds)); return W;
});
// Punkt auf dem Schleichweg: u Meter ab Einfahrt, d seitlich
export const pfad = (A, u, d = 0) => { const f = Math.max(0, Math.min(A.N - 1e-4, u / A.ds)), a = Math.floor(f), t = f - a, l = X => X[a] + (X[a + 1] - X[a]) * t, tx = l(A.tx), tz = l(A.tz); return { x: l(A.x) - tz * d, z: l(A.z) + tx * d, y: l(A.y), tx, tz, k: l(A.k), sl: l(A.sl), i: a, vm: l(A.vm) }; };
// Nächster Schleichweg: Abstand zur Mittellinie. Ein Rechteck je Weg spart die Suche, wo keiner liegt
const kasten = ABK.map(A => [Math.min(...A.x), Math.max(...A.x), Math.min(...A.z), Math.max(...A.z)]);
export function anAbk(x, z, max = 80) { let b = null, bd = max * max; ABK.forEach((A, k) => { const q = kasten[k]; if (x < q[0] - max || x > q[1] + max || z < q[2] - max || z > q[3] + max) return; for (let i = 0; i <= A.N; i += 2) { const d = (A.x[i] - x) ** 2 + (A.z[i] - z) ** 2; if (d < bd) { bd = d; b = { A, i }; } } }); if (!b) return { A: null, i: -1, d: 1e9 }; const { A } = b; for (const o of [-1, 1]) { const i = Math.max(0, Math.min(A.N, b.i + o)), d = (A.x[i] - x) ** 2 + (A.z[i] - z) ** 2; if (d < bd) { bd = d; b.i = i; } } b.d = Math.sqrt(bd); return b; }
// Wo die Bande offen ist: Ein- und Ausfahrten auf der Innenseite
export const OFFEN = Array.from({ length: T.N }, (_, i) => { const p = at(i * T.ds, -(HW + 2.35)), n = anAbk(p.x, p.z, 8); return n.d < ABK_HW + .35; });

/* ---------- Gelände ---------- */
export const HANG = [716, 112]; // hier steht der große Schriftzug
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 3) * .17;
export function natur(x, z) { // Höhe ohne Straße
  const hills = smooth(260, 60, z) * smooth(230, 620, x) + smooth(900, 1500, x) * .8 + smooth(1000, 1500, z) * smooth(-150, 200, x) + smooth(-330, -700, z) * smooth(0, 300, x) * .7; const f = fbm(x * .0042, z * .0042), r = 1 - Math.abs(noise(x * .009, z * .009) * 2 - 1); let h = 3.4 + hills * (24 + f * 92 + r * 26) + 24 * Math.exp(-(((x - HANG[0]) / 190) ** 2) - ((z - HANG[1] + 45) / 62) ** 2);
  const sea = smooth(-34, -78, x + (noise(z * .01, 3) - .5) * 16); h = h * (1 - sea) + (.2 - 4.2 * smooth(-70, -150, x)) * sea; return h;
}
export function boden(x, z) { const h = boden0(x, z), n = anAbk(x, z, 78); if (!n.A) return h; const y = n.A.y[n.i] - 1.5, w = smooth(22, 74, n.d); return Math.min(h, y) * (1 - w) + h * w; }
function boden0(x, z) { const n = nearest(x, z, 6), h = natur(x, z); if (n.i < 0) return h; const y = T.y[n.i], w = smooth(24, 95, n.d); return n.d < 30 ? y - 1.3 + (h - y) * w : (y - 1.3) * (1 - w) + h * w; }

/* ---------- Bebauung ---------- */
export function stadt() {
  const R = rng(6464), C = { haus: [], palm: [], lamp: [], tafel: [], schild: [], bruecke: [], baum: [], schirm: [], tower: [] }, rr = (a, b) => a + R() * (b - a);
  const frei = (x, z, r) => { const n = nearest(x, z, 4); return n.i < 0 || n.d > r; }; const boxes = []; const kreuzt = (x, z, r) => boxes.some(b => (b[0] - x) ** 2 + (b[1] - z) ** 2 < (b[2] + r) ** 2);
  const haus = (s, side, off, w, dp, h, art, o = {}) => { const p = at(s, side * (HW + off + dp / 2)), a = Math.atan2(p.tx, p.tz), r = Math.max(w, dp) * .5; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const x = p.x + p.tx * i * w / 2 - p.tz * j * dp / 2, z = p.z + p.tz * i * w / 2 + p.tx * j * dp / 2; if (!frei(x, z, HW + off - 2)) return false; } if (kreuzt(p.x, p.z, r * .86)) return false; boxes.push([p.x, p.z, r]); C.haus.push({ x: p.x, z: p.z, y: p.y - 1, w, d: dp, h, a, art, side, s, c: R(), ...o }); return true; };
  // Häuserzeilen
  for (let side = -1; side <= 1; side += 2) { let s = 30; while (s < T.len - 40) { const c = val(T.city, s), hl = val(T.hill, s), b = val(T.beach, s); let w = rr(18, 30); if (c > .55) { const tall = R() < .5; haus(s + w / 2, side, rr(8.5, 10), w, rr(16, 24), tall ? rr(34, 74) : rr(15, 28), tall ? (R() < .65 ? 3 : 4) : R() < .3 ? 1 : R() < .75 ? 0 : 2, { neon: R() < .5 }); s += w + rr(1.5, 5); } else if (b > .5 && side < 0) { haus(s + w / 2, side, rr(10, 13), w, rr(14, 20), rr(10, 21), R() < .32 ? 1 : 0, { neon: R() < .75 }); s += w + rr(3, 11); } else if (hl > .5 && R() < .22) { w = rr(14, 22); haus(s + w / 2, side, rr(15, 24), w, rr(11, 15), rr(5, 8.5), 5, {}); s += w + 26; } else s += 24; } }
  // Skyline im Herzen der Runde
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, q = Math.sqrt(R()), x = 385 + Math.cos(a) * q * 215, z = 405 + Math.sin(a) * q * 235, w = rr(24, 44); if (!frei(x, z, 62) || kreuzt(x, z, w * .75)) continue; boxes.push([x, z, w * .6]); const h = 60 + 165 * (1 - q) ** 1.1 * rr(.75, 1.15) + rr(0, 25); C.tower.push({ x, z, y: 2, w, d: rr(22, 40), h, a: R() * .5, art: R() < .8 ? 3 : 4, c: R() }); }
  // Palmen: Boulevard in Reih und Glied, sonst locker
  for (let s = 6; s < T.len; s += 13) { const c = val(T.city, s), hl = val(T.hill, s), b = val(T.beach, s); for (const side of [-1, 1]) { const j = rr(-1, 1); if (b > .5) C.palm.push({ s: s + j, d: side * (HW + 4.6), h: rr(15, 22), t: 0, r: R() }); else if (c > .5 ? s % 26 < 13 : R() < .3) C.palm.push({ s: s + j, d: side * (HW + (hl > .5 ? rr(6, 13) : 4.8)), h: rr(11, 20), t: R() < .7 ? 0 : 1, r: R() }); if (hl > .4 && R() < .8) C.baum.push({ s: s + rr(-5, 5), d: side * (HW + rr(7, 17)), h: rr(2.4, 5.5), r: R() }); } if (b > .6) for (let q = 0; q < 2; q++) if (R() < .4) C.palm.push({ s: s + rr(0, 12), d: HW + rr(12, 30), h: rr(8, 14), t: 1, r: R() }); }
  for (const p of C.palm.concat(C.baum)) { const q = at(p.s, p.d); p.x = q.x; p.z = q.z; const n = nearest(q.x, q.z, 3); p.ok = n.d > HW + 3; p.y = Math.abs(p.d) < HW + 9 ? q.y : boden(q.x, q.z); } C.palm = C.palm.filter(p => p.ok); C.baum = C.baum.filter(p => p.ok && !kreuzt(p.x, p.z, 1));
  // Straßenlampen
  for (let s = 16; s < T.len; s += 32) { const side = Math.round(s / 32) % 2 ? 1 : -1; if (val(T.hill, s) > .6 && Math.round(s / 32) % 2) continue; C.lamp.push({ s, side, ...at(s, side * (HW + 2.6)) }); }
  // Werbetafeln: groß, plakativ, immer mit Blick auf die Fahrbahn
  const tafeln = [[95, -1, 0], [330, 1, 1], [560, -1, 2], [820, 1, 3], [985, -1, 4], [1180, 1, 5], [1390, -1, 6], [1560, 1, 7], [1780, -1, 0], [1985, 1, 3], [2200, -1, 5], [2420, 1, 1], [2650, -1, 7], [2870, 1, 2], [3080, -1, 6], [3290, 1, 4]];
  for (const [s, side, n] of tafeln) { if (s > T.len - 40) continue; let best = null; for (let o = 0; o < 8 && !best; o++) { const ss = s + o * 9, q = at(ss, side * (HW + 9.5)); if (frei(q.x, q.z, HW + 6)) best = { s: ss, side, n, x: q.x, z: q.z, y: q.y, a: Math.atan2(-q.tx, -q.tz) + side * .32 }; } if (best) { C.tafel.push(best); C.haus = C.haus.filter(h => (h.x - best.x) ** 2 + (h.z - best.z) ** 2 > (Math.max(h.w, h.d) * .5 + 8) ** 2); } }
  // Freeway-Schilderbrücken und Überführungen
  for (const [s, n] of [[250, 0], [1010, 1], [1660, 2], [2340, 3], [3010, 0]]) C.schild.push({ s, n, ...at(s) });
  for (const s of [1255, 1925]) C.bruecke.push({ s, ...at(s) });
  // Schleichwege freiräumen
  const platz = (o, r) => anAbk(o.x, o.z, r + 1).d > r; C.haus = C.haus.filter(h => { const ca = Math.cos(h.a), sa = Math.sin(h.a); for (let i = -1; i <= 1; i += .25) for (let j = -1; j <= 1; j += .5) { const lx = j * h.d / 2, lz = i * h.w / 2; if (!platz({ x: h.x + lx * ca + lz * sa, z: h.z - lx * sa + lz * ca }, ABK_HW + 2.4)) return false; } return true; }); C.tower = C.tower.filter(h => platz(h, Math.hypot(h.w, h.d) * .5 + 5)); for (const k of ['palm', 'baum', 'lamp']) C[k] = C[k].filter(o => platz(o, ABK_HW + 1.7)); C.tafel = C.tafel.filter(o => platz(o, 12));
  C.start = 0; return C;
}
