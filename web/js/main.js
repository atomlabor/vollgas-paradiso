// Einstieg: Ablauf der Tour, Eingabe (Touch, Maus, Tastatur, Gamepad), Leistung, Speicherstand, Brücke zur Android-App.
import { Gfx } from './gl.js';
import { Welt } from './welt.js';
import { Autos, FARBEN } from './auto.js';
import { Ton, SONGS } from './ton.js';
import { UI, store, lang } from './ui.js';
import { Rennen, NAMEN } from './rennen.js';
import { modelle } from './koerper.js';
import { ETAPPEN } from './orte.js';
import { T as S, HW, at, val, rng, anAbk } from './plan.js';
const $ = i => document.getElementById(i), cv = $('c'), test = new URLSearchParams(location.search).has('test');
await Promise.race([Promise.all(['60px Anton', '60px Yellowtail', '700 60px "Barlow Condensed"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]);
let g; const ui = new UI(); try { g = new Gfx(cv); } catch (e) { $('nogl').hidden = false; throw e; }
const size = () => { const w = innerWidth || 1, h = innerHeight || 1; g.resize(w, h, Math.min(devicePixelRatio || 1, 2)); document.documentElement.style.setProperty('--u', Math.max(.46, Math.min(1.8, Math.min(w > h ? w / 1080 : w / 560, h / (w > h ? 600 : 940)))) + 'px'); };
await modelle(); size(); const ton = new Ton(ui), welt = new Welt(g), autos = new Autos(g), G = new Rennen(g, welt, autos, ton, ui), sv = store.get(); ton.musik = sv.musik !== false; ton.sfx = sv.sfx !== false; ton.rede = sv.rede !== false; ton.stapel = sv.stapel || {}; ton.zuletzt = sv.zuletzt || {}; ton.merken = (stapel, zuletzt) => store.set({ stapel, zuletzt }); addEventListener('resize', size);
const cfg = { steer: sv.steer ?? 1, side: sv.side || 'r' }; G.hilfe = sv.hilfe ?? 1;
await welt.laden(k => { $('ladeb').style.transform = `scaleX(${k * .9})`; }); await autos.laden(); $('ladeb').style.transform = 'scaleX(1)';

/* ---------- Ablauf: Etappe, Rennen, Bonusrunde, nächste Etappe ---------- */
let tour = null, still = true, frei = false; // tour = { e, summe, art }; still = Menü deckt das Bild, 3D ruht
const native = (k, v) => { try { window.AndroidHost?.[k]?.(v); } catch { /* nur in der App vorhanden */ } };
if (window.AndroidHost?.quit) for (const b of document.querySelectorAll('[data-a=ende]')) b.hidden = false;
const an = () => { still = false; ui.show(null); ton.pause(false); G.in.st = G.in.br = 0; native('playing', true); };
const parken = () => { const L = [], R = rng(41); for (const side of [-1, 1]) for (let s = 24 + 9 * (side > 0); s < S.len - 30; s += 7.5 + (R() < .35 ? 8 + R() * 40 : R() * 1.5)) { if (!(val(S.city, s) > .55 || (side < 0 && val(S.beach, s) > .5))) continue; const p = at(s, side * (HW + 5.4 + (side < 0 ? .8 : 0))); if (anAbk(p.x, p.z, 12).d < 8) continue; L.push({ x: p.x, y: p.y + .14, z: p.z, s, a: Math.atan2(p.tx, p.tz) + (side < 0 ? Math.PI : 0) + (R() - .5) * .05, v: welt.licht(s, side * (HW + 5.4))[0] }); } autos.parken(L); };
async function titel() { sichern(); tour = null; ton.still(); await G.etappe(0); G.titel(); g.exp = ETAPPEN[0].exp; still = false; ui.show('titel'); const r = store.get(); $('cont').hidden = !r.lauf; $('best').textContent = r.best2 ? ui.tx('best') + ': ' + ui.fmt(r.best2) + ' ' + ui.tx('groschen') : ''; native('playing', false); }
async function etappe(e, lauf) { tour.e = e; tour.phase = 'rennen'; still = true; frei = false; ton.still(); ui.zwischen(ETAPPEN[e], e, false); native('playing', false); if (!lauf) { store.set({ lauf: { ...tour } }); const s = e % SONGS.length; if (ton.c && ton.i !== s) ton.song(s); else if (!ton.c) { ton.i = s; ui.radio(SONGS[s].n); } } await new Promise(r => setTimeout(r, 60)); await G.etappe(e); if (lauf?.P) G.laden(lauf); else G.start(); G.update(.001); G.zeichne(.001); frei = true; ui.bereit(); }
function bonus(k) { tour.phase = 'bonus'; store.set({ lauf: tour.nur ? null : { ...tour } }); G.bonus(k); ui.fotoL = []; ui.bonusAn(k); if (SONGS.length > 3) ton.song((3 + k) % SONGS.length); still = true; ton.still(); ton.sag('b' + (k + 1), 9); }
const nachher = () => { // Ergebnis zeigen, sobald der Wagen ausgerollt ist
  still = true; ton.still(); native('playing', false); tour.summe += G.punkte; if (G.art === 'rennen') { ui.ergebnis(G, NAMEN, tour.nur ? ui.tx('titel') : ui.tx('wbonus')); if (!tour.nur) { tour.phase = 'bonus'; store.set({ lauf: { ...tour } }); } } else { ui.bonusErg(G, tour.nur ? ui.tx('titel') : tour.e < 2 ? ui.tx('wetappe') : ui.tx('wende')); if (!tour.nur) store.set({ lauf: tour.e < 2 ? { e: tour.e + 1, summe: tour.summe, phase: 'rennen' } : null }); } };
const sichern = () => { if (!tour || tour.nur || tour.phase !== 'rennen') return; const s = G.mode === 'pause' ? (G.mode = G.vor, G.stand()) : G.stand(); if (G.vorP) G.mode = 'pause'; if (s) store.set({ lauf: { ...tour, ...s, summe: tour.summe, phase: 'rennen' } }); };
const pause = () => { if (!['ampel', 'rennen', 'bonus'].includes(G.mode)) return; sichern(); G.vor = G.mode; G.vorP = true; G.mode = 'pause'; still = true; ui.show('pause'); ton.pause(true); native('playing', false); };
const weiter = () => { if (G.mode !== 'pause') return; G.vorP = false; G.mode = G.vor; an(); };
const tog = () => { const T = (a, v) => { for (const b of document.querySelectorAll(`[data-a=${a}]`)) if (typeof v === 'boolean') b.setAttribute('aria-pressed', v); else b.textContent = v; }; T('musik', ton.musik); T('rede', ton.rede); T('sfx', ton.sfx); T('steer', ui.tx('steer') + ': ' + ui.tx('st' + cfg.steer)); T('hilfe', ui.tx('hilfe') + ': ' + ui.tx('h' + G.hilfe)); T('eco', ui.tx('gfx') + ': ' + ui.tx(sv.eco ? 'eco' : 'auto')); T('side', ui.tx('side') + ': ' + ui.tx(cfg.side)); $('hud').classList.toggle('links', cfg.side === 'l'); };
const act = {
  start() { tour = { e: 0, summe: 0 }; etappe(0); }, cont() { const l = store.get().lauf; if (!l) return act.start(); tour = { e: l.e, summe: l.summe || 0 }; if (l.phase === 'bonus') { G.etappe(l.e).then(() => bonus(l.e)); } else etappe(l.e, l.P ? l : null); },
  los() { if (!frei) return; an(); if (G.e === 0 || Math.random() < .5) ton.sag(G.e === 0 ? 'start1' : 'id' + (G.e + 1), 2); }, blos() { an(); }, resume: weiter, titel, pause,
  ewei() { if (tour.nur) titel(); else bonus(tour.e); }, enoch() { tour.summe -= G.punkte; etappe(tour.e); }, bwei() { if (tour.nur) return titel(); if (tour.e < 2) { still = true; ton.still(); ui.szene(tour.e, G.zahl); return; } const b = store.get().best2 || 0, neu = tour.summe > b; if (neu) store.set({ best2: tour.summe }); store.set({ lauf: null }); still = true; ui.finale(tour.summe, neu); ton.jingle(true); }, bnoch() { tour.summe -= G.punkte; bonus(G.bk); },
  szene() { if (!ui.szeneW()) etappe(tour.e + 1); },
  ende() { sichern(); ton.hold(true); native('quit'); }, // gibt es nur in der App: Spielstand sichern, dann schließt sich das Spiel
  optionen() { ui.show('opt'); }, titelauf() { ui.show('titel'); },
  strom() { G.in.boost = true; }, song() { ton.weiter(); }, e0: () => nur(0), e1: () => nur(1), e2: () => nur(2), b0: () => nurB(0), b1: () => nurB(1), b2: () => nurB(2),
  musik() { ton.setMusik(!ton.musik); store.set({ musik: ton.musik }); tog(); native('music', ton.musik || ton.rede); }, rede() { ton.setRede(!ton.rede); store.set({ rede: ton.rede }); tog(); }, sfx() { ton.setSfx(!ton.sfx); store.set({ sfx: ton.sfx }); tog(); },
  steer() { cfg.steer = (cfg.steer + 1) % 3; store.set({ steer: cfg.steer }); tog(); }, hilfe() { G.hilfe = (G.hilfe + 1) % 3; store.set({ hilfe: G.hilfe }); tog(); }, side() { cfg.side = cfg.side === 'r' ? 'l' : 'r'; store.set({ side: cfg.side }); tog(); }, eco() { sv.eco = !sv.eco; store.set({ eco: sv.eco }); tog(); level(); },
};
const nur = e => { tour = { e, summe: 0, nur: true }; etappe(e); }, nurB = async k => { tour = { e: k, summe: 0, nur: true }; await G.etappe(k); bonus(k); };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; ton.start(); if (b.dataset.a !== 'strom') ton.tipp(); act[b.dataset.a](); });
$('waffe').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.in.feuer = true; });
$('strom').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.in.boost = true; });

/* ---------- Touch und Maus ----------
   Der Finger darf überall liegen. Seitlich ziehen lenkt, der Nullpunkt wandert mit, damit Gegenlenken sofort greift. Nach unten ziehen bremst.
   Voller Einschlag nach rund 3 cm auf dem Autodisplay. Nur der erste Finger zählt, ein aufliegender Handballen stört nicht. */
const RW = () => Math.max(105, innerWidth * .135) * [1.4, 1, .72][cfg.steer]; let id = null, ax = 0, ay = 0, x0 = 0, y0 = 0, tD = 0, tapT = 0, tapX = 0, tapY = 0, weg = 0, tst = 0, tbr = 0, wy = 0, wx = 0, wt = 0; const pad = $('pad'), kn = $('knopf');
pad.addEventListener('pointerdown', e => { e.preventDefault(); ton.start(); if (id !== null) return; const now = performance.now(); if (now - tapT < 340 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < Math.max(70, innerHeight * .2)) { G.in.boost = true; tapT = 0; } id = e.pointerId; ax = x0 = e.clientX; ay = y0 = e.clientY; weg = 0; tD = now; tst = tbr = 0; wx = e.clientX; wy = e.clientY; wt = now; try { pad.setPointerCapture(id); } catch { /* egal */ } kn.style.transform = `translate(${ax}px,${ay}px)`; kn.classList.add('on'); });
pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const R = RW(), x = e.clientX, y = e.clientY; weg += Math.hypot(x - x0, y - y0); x0 = x; y0 = y; { const now = performance.now(), dy = wy - y; if (dy < 0 || now - wt > 230) { wx = x; wy = y; wt = now; } else if (dy > Math.max(44, innerHeight * .105) && dy > Math.abs(x - wx) * 1.1) { G.in.feuer = true; wx = x; wy = y; wt = now; weg = 99; } } if (x - ax > R) ax = x - R; if (x - ax < -R) ax = x + R; if (y < ay) ay = y; const u = (x - ax) / R; tst = Math.sign(u) * Math.pow(Math.abs(u), 1.2); { const h0 = Math.max(46, innerHeight * .125) * (1 + .35 * Math.min(1, Math.abs(u))), h1 = Math.max(48, innerHeight * .12); tbr = Math.max(0, Math.min(1, (y - ay - h0) / h1)); } kn.style.transform = `translate(${x}px,${y}px)`; });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (e.pointerId !== id) return; const now = performance.now(); if (n === 'pointerup' && now - tD < 260 && weg < 26) { tapT = now; tapX = e.clientX; tapY = e.clientY; } id = null; tst = tbr = 0; kn.classList.remove('on'); });
addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Tastatur und Gamepad ---------- */
const keys = {}, pd = { x: 0, b: 0, gas: 0, br: 0, an: 0 }, MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u' }; let ks = 0; const spielt = () => ['ampel', 'rennen', 'bonus', 'ziel'].includes(G.mode) && !still;
const nav = d => { const o = document.querySelector('.ovl.on'); if (!o) return; const L = [...o.querySelectorAll('button:not([hidden]):not([disabled])')]; let i = L.indexOf(document.activeElement); i = i < 0 ? 0 : (i + d + L.length) % L.length; L[i]?.focus(); }, ok = () => { const o = document.querySelector('.ovl.on'); if (!o) return; const b = o.contains(document.activeElement) ? document.activeElement : o.querySelector('button:not([hidden]):not([disabled])'); b?.click(); };
addEventListener('keydown', e => { const m = MAP[e.code]; if (m) { e.preventDefault(); if (!spielt()) { if (!e.repeat) nav(m === 'l' || m === 'u' ? -1 : 1); return; } keys[m] = 1; } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyB') { if (e.repeat) return; if (spielt()) { e.preventDefault(); G.in.boost = true; } else if (e.code !== 'KeyB') { e.preventDefault(); ton.start(); ok(); } } else if (e.code === 'KeyF' || e.code === 'ControlLeft' || e.code === 'KeyX') { if (!e.repeat && spielt()) { e.preventDefault(); G.in.feuer = true; } } else if (e.code === 'KeyN') ton.weiter(); else if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'pause') weiter(); else pause(); } });
addEventListener('keyup', e => { const m = MAP[e.code]; if (m) keys[m] = 0; });
const buttons = b => { const down = b & ~pd.b; pd.b = b; if (!down) return; if (spielt()) { if (down & 4) pause(); else if (down & 8) G.in.feuer = true; else if (down & 3) G.in.boost = true; } else if (down & 1) { ton.start(); ok(); } else if (down & 4) { if (G.mode === 'pause') weiter(); else { ton.start(); ok(); } } }; let navT = 0;
const stick = (x, y, gas, br) => { pd.x = Math.abs(x) < .1 ? 0 : x; if (gas > .1 || br > .1) pd.an = 1; pd.gas = gas; pd.br = br; const now = performance.now(); if (!spielt() && now - navT > 260 && Math.hypot(x, y) > .6) { navT = now; nav(x + y > 0 ? 1 : -1); } };
const poll = () => { if (window.AndroidHost) return; let p = null; try { p = [...navigator.getGamepads()].find(q => q?.connected); } catch { return; } if (!p) return; const b = i => p.buttons[i]?.value || 0; stick(p.axes[0] + b(15) - b(14), p.axes[1] + b(13) - b(12), b(7), b(6)); buttons((b(0) ? 1 : 0) | (b(1) || b(4) ? 2 : 0) | (b(2) || b(3) || b(5) ? 8 : 0) | (b(9) ? 4 : 0)); };
const eingabe = dt => { const z = (keys.r || 0) - (keys.l || 0); ks += Math.max(-dt * 5, Math.min(dt * 5, z - ks)); const I = G.in; I.st = id !== null ? tst : z || Math.abs(ks) > .01 ? ks : Math.sign(pd.x) * Math.pow(Math.abs(pd.x), 1.4); I.br = Math.max(id !== null ? tbr : 0, keys.d || 0, pd.br); I.gas = pd.an && id === null ? Math.max(pd.gas, keys.u || 0) : 1; };

/* ---------- Leistung ---------- */
let last = 0, next = 0, seen = true, hidden = false; new IntersectionObserver(e => { seen = e[0].isIntersecting; if (!seen) pause(); }).observe(cv);
const perf = { heat: 0, slow: 0, n: 0, t: 0, bad: 0, good: 0 }, level = () => { const l = Math.min(3, Math.max(perf.heat, perf.slow, sv.eco ? 1 : 0)); autos.sparsam = l > 1; autos.edel = l === 0; if (l !== g.level) { g.level = l; size(); } };
const measure = ms => { if (ms > 900 || !spielt()) { perf.n = perf.t = 0; return; } perf.t += ms; if (++perf.n < 40 && perf.t < 3500) return; const avg = perf.t / perf.n, want = 1000 / g.fps; perf.n = perf.t = 0; if (avg > want * 1.28) { perf.good = 0; if (++perf.bad >= 2 && perf.slow < 3) { perf.slow = Math.max(perf.slow, g.level) + 1; perf.bad = 0; perf.wait = (perf.wait || 40) * 1.6; level(); } } else { perf.bad = 0; if (perf.slow && ++perf.good > perf.wait) { perf.slow--; perf.good = 0; level(); } } };
const step = dt => { G.fxk = g.fxk; eingabe(dt); G.update(dt); ui.hud(G); if (G.mode === 'ziel' && G.ende > 4.6) { G.mode = 'fertig'; nachher(); } };
const frame = t => { requestAnimationFrame(frame); if (hidden || !seen || still) { last = t; return; } const ms = t - last, fps = G.mode === 'titel' ? Math.min(30, g.fps) : g.fps; if (t < next - 2) return; next = Math.abs(t - next) > 150 ? t + 1000 / fps : Math.max(next + 1000 / fps, t - 8); last = t; const dt = Math.min(.05, Math.max(.001, ms / 1000)); poll(); step(dt); if (!still) G.zeichne(dt); measure(ms); };
setInterval(() => { if (G.mode === 'rennen') sichern(); if (still && !hidden) poll(); }, 3000); setInterval(() => { if (still && !hidden) poll(); }, 90);
const hide = v => { hidden = v; if (v) { pause(); ton.hold(true); } else { last = performance.now(); ton.hold(false); } };
document.addEventListener('visibilitychange', () => hide(document.hidden)); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

/* ---------- Schnittstelle für die Android-App ---------- */
window.VOLLGAS = {
  hide, pause, heat(l) { if (l !== perf.heat) { perf.heat = l; level(); } }, car(v) { if (g.car !== v) { g.car = v; size(); } }, pad(x, y, b, gas = 0, br = 0) { stick(x, y, gas, br); buttons(b); }, insets(t, r, b, l) { const s = document.documentElement.style; s.setProperty('--it', t + 'px'); s.setProperty('--ir', r + 'px'); s.setProperty('--ib', b + 'px'); s.setProperty('--il', l + 'px'); },
  back() { if (['ampel', 'rennen', 'bonus'].includes(G.mode)) { pause(); return true; } if (G.mode !== 'titel') { titel(); return true; } return false; },
  _: { G, g, ui, ton, welt, autos, perf, level, measure, act, step, get still() { return still; }, get tour() { return tour; } },
};
for (let i = 0; i < 3; i++) $('w' + i).textContent = ETAPPEN[i].titel[lang]; tog(); level(); await titel(); parken(); if (!test) requestAnimationFrame(t => { last = t; frame(t); }); document.body.classList.add('ready'); native('ready', ton.musik);
