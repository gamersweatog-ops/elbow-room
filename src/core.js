'use strict';
/* Elbow Room core: helpers, drawing, sound, saving, seats, input, match loop. */

/* ---------- helpers ---------- */
const TAU = Math.PI * 2, { sin, cos, atan2, hypot, abs, min, max, floor, ceil, round, sqrt, PI, sign } = Math;
let rng = Math.random;
const R = (a = 1, b) => b === undefined ? rng() * a : a + rng() * (b - a);
const RI = (a, b) => b === undefined ? floor(rng() * a) : a + floor(rng() * (b - a + 1));
const pick = a => a[RI(a.length)];
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = RI(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
const angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
const sum = a => a.reduce((x, y) => x + y, 0);
const now = () => performance.now();
// Seeded generator, so every player in a race gets the same course.
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- colors ---------- */
const INK = '#1B1835', PAPER = '#F1EFFA', HAZE = '#D9D5F0', PLUM = '#6B5FA8', WHITE = '#FFFFFF', NIGHT = '#2A2652', DUSK = '#3A3570';
const PC = ['#FF4B3E', '#2F6BFF', '#FFB400', '#10B26C'], PD = ['#B3261C', '#1A43B4', '#B57D00', '#087347'], PL = ['#FFD9D4', '#D3E0FF', '#FFEBBD', '#C6F2DD'];
const CN = ['Red', 'Blue', 'Gold', 'Green'], BOTN = ['Rusty', 'Blip', 'Goldie', 'Moss'];
const C = i => PC[M.P[i].c], D = i => PD[M.P[i].c], L = i => PL[M.P[i].c];
const onC = i => M.P[i].c === 2 ? INK : WHITE;

/* ---------- drawing (g is the current 2D context) ---------- */
let cv, g, VW = 400, VH = 800, ST = 0, SB = 0, SC = 1, OX = 0, OY = 0, DPR = 1;
const rrp = (x, y, w, h, r) => {
  r = min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const paint = (f, s, lw) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } };
const rr = (x, y, w, h, r, f, s, lw = 2) => { rrp(x, y, w, h, r); paint(f, s, lw); };
const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
const cir = (x, y, r, f, s, lw = 2) => { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); paint(f, s, lw); };
const arc = (x, y, r, a, b, s, lw = 2, cap = 'round') => { g.beginPath(); g.arc(x, y, max(0, r), a, b); g.lineCap = cap; paint(0, s, lw); };
const pie = (x, y, r, a, b, f) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, max(0, r), a, b); g.closePath(); paint(f); };
const ln = (x1, y1, x2, y2, s, lw = 2, cap = 'round') => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineCap = cap; paint(0, s, lw); };
const poly = (pts, f, s, lw = 2, open) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (!open) g.closePath(); g.lineJoin = 'round'; g.lineCap = 'round'; paint(f, s, lw); };
const ngon = (x, y, r, n, a = 0) => range(n, i => [x + cos(a + i * TAU / n) * r, y + sin(a + i * TAU / n) * r]);
const star = (x, y, r, f, n = 5, k = .48, a = -PI / 2) => poly(range(n * 2, i => { const q = i % 2 ? r * k : r, t = a + i * PI / n; return [x + cos(t) * q, y + sin(t) * q]; }), f);
const alpha = (a, f) => { const o = g.globalAlpha; g.globalAlpha = o * a; f(); g.globalAlpha = o; };
const at = (x, y, a, f, s = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (s !== 1) g.scale(s, s); f(); g.restore(); };
const FONT = 'Gabarito,ui-rounded,system-ui,sans-serif', BIG = 'Bagel,' + FONT;
const txt = (s, x, y, z = 16, c = INK, al = 'center', w = 800, fam = FONT) => { g.font = `${w} ${z}px ${fam}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y + z * .04); };
const big = (s, x, y, z = 32, c = INK, al = 'center') => txt(s, x, y, z, c, al, 400, BIG);
const tw = (s, z = 16, w = 800, fam = FONT) => { g.font = `${w} ${z}px ${fam}`; return g.measureText(s).width; };
const txf = (s, x, y, z, mw, c = INK, al = 'center', w = 800, fam = FONT) => { const q = tw(s, z, w, fam); if (q > mw) z = z * mw / q; txt(s, x, y, z, c, al, w, fam); };
const wrapLines = (s, z, mw, w = 700) => { const out = []; let l = ''; for (const k of String(s).split(' ')) { const t = l ? l + ' ' + k : k; if (l && tw(t, z, w) > mw) { out.push(l); l = k; } else l = t; } if (l) out.push(l); return out; };
const para = (s, x, y, z, mw, c = INK, w = 700, lh = 1.18) => { const a = wrapLines(s, z, mw, w); a.forEach((l, i) => txt(l, x, y + (i - (a.length - 1) / 2) * z * lh, z, c, 'center', w)); return a.length; };
// Every seat has a color and a shape, so color is never the only cue. Shapes come in packs (24 x 24 paths).
const PACKS = {
  classic: ['Classic', ['M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z', 'M12 1.500 23 21H1z', 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M12 0l12 12-12 12L0 12z']],
  sky: ['Night sky', ['M12 .8l3.300 7.300 7.900.9-5.900 5.300 1.600 7.800L12 18.200l-6.900 3.900 1.600-7.800L.8 9l7.900-.9z', 'M15.500 1.500A10.800 10.800 0 1 0 22.500 17.500 8.800 8.800 0 0 1 15.500 1.500z', 'M14.500 0 3 14h7L8 24 21 9.500h-7.500z', 'M12 4.500a7.500 7.500 0 0 0-7.300 9.200L17.800 6.900A7.500 7.500 0 0 0 12 4.500zM6 16.500a7.500 7.500 0 0 0 13.300-7.300zM.5 18.500C0 16.500 2 14 3 13l1 1.800c-.8.8-1.200 1.500-1 1.700 1.500 1 19-8.500 18.500-10-.2-.5-1.300-.4-2.300-.1l-1.300-1.700c2.500-1 5.100-1 5.600.8C24.500 9.500 2.500 22 .5 18.500z']],
  garden: ['Garden', ['M12 22C4 16 .8 12 .8 7.600A5.700 5.700 0 0 1 12 5.200 5.700 5.700 0 0 1 23.200 7.600C23.200 12 20 16 12 22z', 'M22 2C9 1.500 3 8 4 17l-2.500 4L4 22.500 6.500 19C16 20 22.500 13.500 22 2z', 'M12 .5c5.500 6.800 8.500 11 8.500 14.700a8.500 8.500 0 0 1-17 0C3.500 11.500 6.500 7.300 12 .5z', 'M12 1a5.200 5.200 0 0 1 5.100 6A5.200 5.200 0 1 1 17 17 5.200 5.200 0 1 1 7 17 5.200 5.200 0 1 1 6.900 7 5.200 5.200 0 0 1 12 1z']],
  arcade: ['Arcade', ['M8 1h8v7h7v8h-7v7H8v-7H1V8h7z', 'M12 .5l10.500 5.800v11.400L12 23.500 1.500 17.700V6.300z', 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 6.200a4.800 4.800 0 1 1 0 9.600 4.800 4.800 0 0 1 0-9.600z', 'M12 2.500 23.500 14l-5.200 5.200L12 12.900l-6.300 6.300L.5 14z']],
};
const P2D = {}, mark = (c, x, y, r, f = WHITE) => { const k = DB.set.pack in PACKS ? DB.set.pack : 'classic', a = P2D[k] || (P2D[k] = PACKS[k][1].map(d => new Path2D(d))); g.save(); g.translate(x, y); g.scale(r / 10.5, r / 10.5); g.translate(-12, -12); g.fillStyle = f; g.fill(a[c], 'evenodd'); g.restore(); };
const tokC = (c, x, y, r) => { cir(x, y + r * .16, r, PD[c]); cir(x, y, r, PC[c]); mark(c, x, y, r * .4, c === 2 ? INK : WHITE); };
const tok = (i, x, y, r) => tokC(M.P[i].c, x, y, r);
const shade = (a, c = '27,24,53') => `rgba(${c},${a})`;
const lite = a => `rgba(255,255,255,${a})`;

/* ---------- sound and touch feedback ---------- */
let AC = null, noiseBuf = null; const lastSnd = {};
const SND = {
  tap: [['sine', 520, 660, .05, .25]], tick: [['square', 1100, 1000, .02, .1]], pop: [['sine', 320, 980, .08, .3]], move: [['triangle', 260, 200, .06, .5], ['n', 2400, 900, .03, .25]],
  hit: [['n', 1200, 200, .09, .6], ['triangle', 190, 70, .12, .6]], boom: [['n', 900, 60, .45, .9], ['sawtooth', 110, 30, .35, .4]], coin: [['square', 988, 988, .06, .16], ['square', 1319, 1319, .13, .16, .06]],
  good: [['triangle', 660, 660, .08, .4], ['triangle', 990, 990, .14, .4, .08]], bad: [['sawtooth', 210, 120, .2, .25]], go: [['square', 880, 880, .22, .2]], beep: [['square', 440, 440, .1, .18]],
  win: [['triangle', 523, 523, .12, .4], ['triangle', 659, 659, .12, .4, .11], ['triangle', 784, 784, .12, .4, .22], ['triangle', 1047, 1047, .34, .45, .33]],
  lose: [['triangle', 392, 392, .16, .35], ['triangle', 330, 330, .16, .35, .15], ['triangle', 262, 262, .32, .35, .3]], whoosh: [['n', 3000, 500, .16, .35]], roll: [['n', 2600, 1400, .05, .35], ['n', 2200, 1200, .05, .35, .07], ['n', 1800, 900, .06, .35, .15]],
  jump: [['square', 260, 540, .1, .14]], shoot: [['sawtooth', 760, 160, .1, .16]], bounce: [['triangle', 420, 300, .05, .4]], n0: [['sine', 330, 330, .28, .5]], n1: [['sine', 440, 440, .28, .5]], n2: [['sine', 554, 554, .28, .5]], n3: [['sine', 659, 659, .28, .5]],
};
const wake = () => {
  if (!AC) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { AC = new K(); } catch (e) { return; } noiseBuf = AC.createBuffer(1, AC.sampleRate / 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (AC.state !== 'running') AC.resume && AC.resume().catch(() => { });
};
const snd = (k, vol = 1) => {
  if (!DB.set.snd || !AC || AC.state !== 'running' || QUIET) return;
  const t = AC.currentTime; if (t - (lastSnd[k] || -1) < .035) return; lastSnd[k] = t;
  for (const [ty, f0, f1, d, v, dl = 0] of SND[k] || SND.tap) {
    const a = AC.createGain(), s = t + dl; a.gain.setValueAtTime(v * vol * .5, s); a.gain.exponentialRampToValueAtTime(.0008, s + d); a.connect(AC.destination);
    if (ty === 'n') { const n = AC.createBufferSource(), q = AC.createBiquadFilter(); n.buffer = noiseBuf; q.type = 'lowpass'; q.frequency.setValueAtTime(f0, s); q.frequency.exponentialRampToValueAtTime(f1, s + d); n.connect(q); q.connect(a); n.start(s); n.stop(s + d); }
    else { const o = AC.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + d); o.connect(a); o.start(s); o.stop(s + d); }
  }
};
let QUIET = false;
const native = s => { try { window.webkit.messageHandlers.native.postMessage(s); return true; } catch (e) { return false; } };
const hap = (k = 0) => { if (!DB.set.hap || QUIET) return; if (window.__IOS) native('h' + k); else if (navigator.vibrate) try { navigator.vibrate(k === 'w' ? 60 : [8, 16, 30][k]); } catch (e) { } };

/* ---------- saved data ---------- */
const DB = { set: { snd: 1, hap: 1, ads: 1, pack: 'classic' }, own: [], seats: ['h', 'b', '-', '-'], names: ['', '', '', ''], fav: [], cfg: {}, st: {}, best: {}, plays: 0, wins: 0, lv: 1 };
(() => {
  let s = null; try { s = window.__SAVE ? atob(window.__SAVE) : localStorage.getItem('elbowroom'); } catch (e) { }
  try { if (s) { const o = JSON.parse(s); for (const k in DB) if (o[k] !== undefined) DB[k] = k === 'set' ? { ...DB.set, ...o.set } : o[k]; } } catch (e) { }
})();
let saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
const saveNow = () => { const s = JSON.stringify(DB).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); if (window.__IOS) native('s' + s); try { localStorage.setItem('elbowroom', s); } catch (e) { } };

/* ---------- game list ---------- */
const GAMES = [], BY = {};
const G = o => { if (BY[o.id]) throw Error('duplicate id ' + o.id); o.k = o.k || 'arena'; o.o = o.o || {}; GAMES.push(o); BY[o.id] = o; return o; };
const LV = ['Easy', 'Normal', 'Hard', 'Brutal'], SPD = ['Slow', 'Normal', 'Fast', 'Frantic'], SPDV = [.75, 1, 1.3, 1.65], SK = [.22, .5, .77, .96];
const realtime = q => q.k === 'arena' || q.k === 'split';

/* ---------- match ---------- */
let M = null, paused = false, HIT = [], onMatchEnd = () => { };
// seats: ['h','b','-','-'] -> the players who will actually sit down for this game
function lineup(game, seats) {
  let s = seats.map((v, c) => ({ c, v })).filter(x => x.v !== '-');
  const [lo, hi] = game.p;
  while (s.length > hi) { let k = s.length - 1; for (let i = s.length - 1; i >= 0; i--) if (s[i].v === 'b') { k = i; break; } s.splice(k, 1); }
  for (let c = 0; s.length < lo && c < 4; c++) if (!s.some(x => x.c === c)) s.push({ c, v: 'b' });
  return s.sort((a, b) => a.c - b.c);
}
const nameOf = (c, v) => (v === 'b' ? BOTN[c] : DB.names[c] || CN[c]);
function startMatch(game, seats, cfg) {
  const who = lineup(game, seats); let h = 0;
  M = { game, n: who.length, hum: who.filter(x => x.v === 'h').length, lv: cfg.lv, sk: SK[cfg.lv], spd: realtime(game) ? SPDV[cfg.spd] : 1, o: cfg.o || {}, rounds: cfg.rounds, round: 0, cfg, seats, timers: [], parts: [] };
  M.P = who.map((x, i) => ({ i, c: x.c, bot: x.v === 'b', h: x.v === 'h' ? h++ : -1, name: nameOf(x.c, x.v), wins: 0, pts: 0 }));
  for (const p of M.P) for (const k of ['i', 'c', 'h']) Object.defineProperty(p, k, { value: p[k], writable: false, configurable: true }); // games may not overwrite who a player is
  Object.assign(M, API); layout(true); paused = false; newRound();
}
const API = {
  // w: player index, list of indexes, or -1 for a draw
  end(w) {
    if (M.over) return; M.over = true; M.ot = 0; const a = Array.isArray(w) ? w : w < 0 ? [] : [w]; M.won = a.length === M.n && M.n > 1 ? [] : a;
    for (const i of M.won) M.P[i].wins++;
    const hw = M.won.some(i => !M.P[i].bot); snd(M.won.length && (hw || !M.hum) ? 'win' : M.won.length ? 'lose' : 'good'); hap(hw ? 'w' : 1);
  },
  finish(low) { const v = M.P.map(p => p.pts), b = low ? min(...v) : max(...v); if (M.n === 1) return M.end(0); M.end(M.P.filter(p => p.pts === b).map(p => p.i)); },
  out(p, quiet) { if (!p.alive || M.over) return; p.alive = false; p.outAt = M.t; M.elim = true; p.hold = false; p.sx = p.sy = 0; if (!quiet) snd('boom'); if (!p.bot) hap(2); },
  after(s, f) { M.timers.push({ s, f }); },
  boom(x, y, c, n = 14, v = 130, p) { if (QUIET) return; for (let i = 0; i < n; i++) { const a = R(TAU), q = R(.3, 1) * v; M.parts.push({ x, y, vx: cos(a) * q, vy: sin(a) * q, l: R(.35, .8), m: .8, c, r: R(1.5, 4.5), p }); } },
  pop(s, x, y, c, p, z = 18) { if (QUIET) return; M.parts.push({ x, y, vx: 0, vy: -34, l: .9, m: .9, c, s, p, z }); },
  shake(k) { if (!QUIET) M.shk = max(M.shk, k); },
  say(s, t = 1.6) { M.msg = s; M.msgT = t; },
  next(k = 1) { HIT = []; M.turn = (M.turn + k + M.n) % M.n; M.bw = 0; M.veil = M.game.hid && M.hum > 1 && !M.P[M.turn].bot && M.seen !== M.turn; },
  busy(s) { M.bz = max(M.bz, s); },
  live() { return M.P.filter(p => p.alive); },
};
function newRound() {
  Object.assign(M, { t: 0, over: false, won: [], tl: null, timers: [], parts: [], shk: 0, msg: '', msgT: 0, elim: false, turn: 0, bz: 0, bw: 0, veil: false, seen: -1, solo: null });
  for (const p of M.P) Object.assign(p, { pts: 0, alive: true, hold: false, sx: 0, sy: 0, dir: 0, bt: undefined, outAt: 0, ptr: null, pad: null });
  HIT = []; const rt = realtime(M.game); M.cd = rt ? (M.round ? 1.3 : 3) : .35; M.lastBeep = 9;
  M.act = M.game.f(M) || {}; if (M.game.k === 'table') { M.turn = M.act.first !== undefined ? M.act.first : M.round % M.n; M.turn = (M.turn - 1 + M.n) % M.n; M.next(); }
}
function step(dt) {
  if (!M) return; const h = M.act;
  for (const q of M.parts) { q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.s) { q.vx *= 1 - 2.2 * dt; q.vy *= 1 - 2.2 * dt; } } if (M.parts.length) M.parts = M.parts.filter(q => q.l > 0);
  M.shk = max(0, M.shk - dt * 30); if (M.msgT > 0) M.msgT -= dt;
  if (M.cd > 0) { M.cd -= dt; if (realtime(M.game)) { const b = ceil(M.cd); if (b !== M.lastBeep) { M.lastBeep = b; snd(b > 0 ? 'beep' : 'go'); } } return; }
  if (M.over) { M.ot += dt; if (M.ot > (realtime(M.game) ? 1.7 : 2.1) && !M.left) { M.round++; const lead = max(...M.P.map(p => p.wins)); if (M.round >= M.rounds || (M.n > 1 && lead > M.rounds / 2)) { M.left = true; onMatchEnd(); } else newRound(); } return; }
  const d = dt * M.spd; M.t += d;
  if (M.tl !== null) { const a = ceil(M.tl); M.tl -= d; if (a <= 4 && a !== ceil(M.tl) && M.tl > 0) snd('tick'); if (M.tl <= 0) { M.tl = 0; h.time ? h.time() : M.finish(); if (M.over) return; } }
  if (M.timers.length) { const due = []; M.timers = M.timers.filter(q => (q.s -= d) > 0 || (due.push(q), false)); for (const q of due) if (!M.over) q.f(); if (M.over) return; }
  if (M.game.k === 'table') {
    if (M.bz > 0) M.bz -= d; h.upd && h.upd(d); if (M.over) return;
    const p = M.P[M.turn]; if (h.bot && p.bot && M.bz <= 0) { M.bw += d; if (M.bw > (h.think || .55)) { M.bw = 0; h.bot(p); } }
  } else if (M.game.k === 'split') { h.all && h.all(d); for (const p of M.P) { if (M.over) return; if (p.alive) { p.bot && h.bot && h.bot(p, d); !M.over && p.alive && h.upd && h.upd(p, d); } } }
  else { for (const p of M.P) if (p.bot && p.alive && h.bot) h.bot(p, d); h.upd && h.upd(d); }
  if (M.elim && !M.over && !h.keep) { const a = M.live(); if (a.length <= (M.n > 1 ? 1 : 0)) { if (a.length) M.end(a[0].i); else { if (M.n === 1) { if (!M.P[0].pts) M.P[0].pts = floor(M.t); return M.end(0); } const l = max(...M.P.map(p => p.outAt)); M.end(M.P.filter(p => l - p.outAt < .02).map(p => p.i)); } } }
}
// Bots act at human-like, slightly uneven intervals.
const every = (p, dt, t) => { if (p.bt === undefined) p.bt = R(t); p.bt -= dt; if (p.bt <= 0) { p.bt = t * R(.7, 1.3); return true; } return false; };

/* ---------- layout ---------- */
function layout(fresh) {
  const w = innerWidth, h = innerHeight; DPR = min(window.devicePixelRatio || 1, 2.6);
  if (!M || fresh) { VH = clamp(VW * h / w, 540, 900); }
  SC = min(w / VW, h / VH); OX = (w - VW * SC) / 2; OY = (h - VH * SC) / 2;
  if (cv) { cv.width = round(w * DPR); cv.height = round(h * DPR); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  if (!M || !fresh) return;
  const pr = document.getElementById('safe'), cs = pr && getComputedStyle(pr); ST = cs ? (parseFloat(cs.paddingTop) || 0) / SC : 0; SB = cs ? (parseFloat(cs.paddingBottom) || 0) / SC : 0; ST = max(ST, 8); SB = max(SB, 8);
  const k = M.game.k, av = VH - ST - SB;
  if (k === 'arena') { const sd = M.game.side, ah = sd ? clamp(av - 172, 330, 600) : clamp(av - 2 * 88, 330, 600); M.strip = sd ? av - ah - 46 : (av - ah) / 2; M.W = 384; M.H = ah; M.ax = 8; M.ay = ST + (sd ? 46 : M.strip); }
  else if (k === 'split') { M.W = VW; M.H = VH; M.ax = M.ay = 0; panels(); }
  else { M.W = 400; M.ax = 0; M.ay = ST + 62; M.H = av - 62 - 34; }
}
// Split-screen panels. People get equal panels facing their own edge; bots get small ones.
function panels() {
  const [dw, dh] = M.game.size || [200, 240], HD = 26, hm = M.P.filter(p => !p.bot), bt = M.P.filter(p => p.bot), nh = hm.length, nb = bt.length, e = max(ST, SB);
  const put = (p, cx, cy, w, h, rot, cap = 9) => { const s = min(w / (dw + 8), h / (dh + HD + 8), cap); p.pan = { s, rot, cx, cy, dw, dh, HD }; };
  if (nh <= 1) {
    const top = ST + (nh ? 34 : 0), bot = VH - SB - 4, sh = nb ? clamp((bot - top) * .27, 110, 190) : 0;
    if (nh) { const h = bot - top - sh - (nb ? 6 : 0); put(hm[0], 200, bot - h / 2, 392, h, 0); bt.forEach((p, i) => put(p, 400 / nb * (i + .5), top + sh / 2, 400 / nb - 6, sh, 0)); }
    else bt.forEach((p, i) => { const two = nb > 2, r = nb === 1 ? 0 : two ? floor(i / 2) : i, rows = nb === 1 ? 1 : 2, h = (bot - top) / rows; put(p, two ? 100 + i % 2 * 200 : 200, top + h * (r + .5), two ? 194 : 392, h - 6, 0); });
  } else if (nh === 2 && nb) {
    const sh = 116, h = (VH - sh) / 2 - e - 8; put(hm[0], 200, VH / 2 + sh / 2 + 4 + h / 2, 392, h, 0); put(hm[1], 200, VH / 2 - sh / 2 - 4 - h / 2, 392, h, PI); bt.forEach((p, i) => put(p, nb === 1 ? 110 : i ? 310 : 90, VH / 2, 150, sh, 0));
  } else {
    const h = VH / 2 - e - 6; if (nh === 2) { put(hm[0], 200, VH / 2 + 4 + h / 2, 392, h, 0); put(hm[1], 200, VH / 2 - 4 - h / 2, 392, h, PI); }
    else { const q = [[100, 1], [300, 1], [nh === 3 && !nb ? 200 : 100, -1], [300, -1]]; hm.concat(bt).forEach((p, i) => put(p, q[i][0], VH / 2 + q[i][1] * (4 + h / 2), 194, h, q[i][1] < 0 && !p.bot ? PI : 0)); }
  }
}
const inPan = (p, f) => { const a = p.pan; g.save(); g.translate(a.cx, a.cy); g.rotate(a.rot); g.scale(a.s, a.s); g.translate(-a.dw / 2, -(a.dh - a.HD) / 2); f(); g.restore(); };
const toPan = (p, x, y) => { const a = p.pan; let u = (x - a.cx) / a.s, v = (y - a.cy) / a.s; if (a.rot) { u = -u; v = -v; } return [u + a.dw / 2, v + (a.dh - a.HD) / 2]; };
// Which human owns this spot on a shared screen
function zone(x, y) { const H = M.P.filter(p => !p.bot), n = H.length; if (n <= 1) return H[0]; if (M.game.side) return H[clamp(floor(x / (400 / n)), 0, n - 1)]; if (n === 2) return y > VH / 2 ? H[0] : H[1]; if (y > VH / 2) return x < 200 ? H[0] : H[1]; return n === 3 ? H[2] : x < 200 ? H[2] : H[3]; }
const flipSeat = p => M.hum > 1 && !M.game.side && (M.hum === 2 ? p.h === 1 : p.h >= 2);

/* ---------- touch input ---------- */
const PT = {};
const toV = e => [(e.clientX - OX) / SC, (e.clientY - OY) / SC];
function pDown(id, x, y) {
  if (!M || paused || M.cd > 0 || M.over) return; const k = M.game.k, h = M.act, ctl = M.game.ctl;
  if (k === 'arena') {
    if (ctl === 'touch') return h.touch(x - M.ax, y - M.ay);
    const p = zone(x, y); if (!p || !p.alive && !h.ghost) return; PT[id] = { p, ox: x, oy: y, x, y, t: now() };
    p.ptr = id; p.hold = true; p.pad = [x, y]; const f = flipSeat(p), H = M.hum, cx = M.game.side ? 400 / H * (p.h + .5) : H <= 2 ? 200 : H === 3 && p.h === 2 ? 200 : x < 200 ? 100 : 300; p.dir = (x < cx ? -1 : 1) * (f ? -1 : 1);
    h.tap && h.tap(p, x - M.ax, y - M.ay);
  } else if (k === 'split') { for (const p of M.P) if (!p.bot && p.alive) { const [u, v] = toPan(p, x, y), a = p.pan; if (u > -12 && u < a.dw + 12 && v > -HDPAD && v < a.dh + 14) { PT[id] = { p, ox: u, oy: v, x: u, y: v, t: now() }; p.hold = true; h.tap && h.tap(p, u, v); return; } } }
  else {
    const u = x - M.ax, v = y - M.ay; if (M.veil) { M.veil = false; M.seen = M.turn; snd('tap'); return; }
    if (M.bz <= 0) for (let i = HIT.length - 1; i >= 0; i--) { const q = HIT[i]; if (u >= q.x && u <= q.x + q.w && v >= q.y && v <= q.y + q.h) { snd('tap'); HIT = []; q.f(u, v); return; } } // regions die with the tap, until the next frame redraws them
    if (M.game.k === 'board') h.tap(u, v); else if (h.pd && !M.P[M.turn].bot && M.bz <= 0) { PT[id] = { x: u, y: v, ox: u, oy: v }; h.pd(u, v); }
  }
}
const HDPAD = 26;
function pMove(id, x, y) {
  const q = PT[id]; if (!q || !M || paused) return; const h = M.act, k = M.game.k;
  if (k === 'arena') {
    const p = q.p, dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; let vx = x - q.ox, vy = y - q.oy; const d = hypot(vx, vy), mx = 38; if (d > mx) { q.ox = x - vx / d * mx; q.oy = y - vy / d * mx; vx *= mx / d; vy *= mx / d; }
    p.pad = [q.ox, q.oy]; const u = d < 5 ? 0 : 1 / mx; p.sx = vx * u; p.sy = vy * u; h.drag && p.alive && h.drag(p, dx, dy);
    if (h.swipe && d > 20) { q.ox = x; q.oy = y; abs(vx) > abs(vy) ? h.swipe(p, sign(vx), 0) : h.swipe(p, 0, sign(vy)); }
  } else if (k === 'split') { const [u, v] = toPan(q.p, x, y); if (q.p.alive && h.move) h.move(q.p, u, v, u - q.x, v - q.y); q.x = u; q.y = v; if (h.swipe && q.p.alive && !q.sw) { const a = u - q.ox, b = v - q.oy; if (hypot(a, b) > 16) { q.sw = !h.multi; q.ox = u; q.oy = v; abs(a) > abs(b) ? h.swipe(q.p, sign(a), 0) : h.swipe(q.p, 0, sign(b)); } } }
  else { q.x = x - M.ax; q.y = y - M.ay; h.pm && h.pm(q.x, q.y); }
}
function pUp(id) {
  const q = PT[id]; delete PT[id]; if (!q || !M) return; const h = M.act, k = M.game.k;
  if (k === 'arena') { const p = q.p; if (p.ptr === id) { p.hold = false; p.sx = p.sy = p.dir = 0; p.ptr = null; p.pad = null; h.rel && p.alive && h.rel(p, now() - q.t, hypot(q.x - q.ox, q.y - q.oy)); } }
  else if (k === 'split') { q.p.hold = false; h.rel && q.p.alive && h.rel(q.p, q.x, q.y, now() - q.t); }
  else h.pu && !M.over && h.pu(q.x, q.y);
}

/* ---------- on-canvas buttons for table games ---------- */
const hot = (x, y, w, h, f) => HIT.push({ x, y, w, h, f });
function btn(s, x, y, w, h, f, o = {}) {
  const c = o.c || INK, on = !!f; alpha(on ? 1 : .35, () => { rr(x, y + 3, w, h, o.r || 12, o.d || shade(.35)); rr(x, y, w, h, o.r || 12, c); txf(s, x + w / 2, y + h / 2, o.z || 18, w - 12, o.tc || (c === PC[2] || c === WHITE || c === HAZE ? INK : WHITE)); if (o.sub) txf(o.sub, x + w / 2, y + h - 11, 11, w - 8, o.tc || WHITE, 'center', 600); });
  if (on && !M.P[M.turn].bot) hot(x, y, w, h, f);
}
const human = () => !M.P[M.turn].bot;

/* ---------- render ---------- */
function render() {
  if (!g) return; g.setTransform(1, 0, 0, 1, 0, 0); const game = M && M.game;
  if (!M) { g.fillStyle = PAPER; g.fillRect(0, 0, cv.width, cv.height); return; }
  const bg = game.bg || (realtime(game) ? INK : PAPER); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  const z = SC * DPR; g.setTransform(z, 0, 0, z, OX * DPR, OY * DPR); if (M.shk > 0) g.translate(R(-1, 1) * M.shk, R(-1, 1) * M.shk);
  HIT = []; const k = game.k;
  if (k === 'arena') {
    const H = M.P.filter(p => !p.bot); g.save(); g.translate(M.ax, M.ay); g.beginPath(); g.rect(-M.ax, -4, 400, M.H + 8); g.clip(); M.act.draw(); drawParts(); g.restore();
    strips(H); if (M.tl !== null) { const s = ceil(M.tl); pill(s, 200, M.ay + 18, 0); if (M.hum > 1 && !game.side) pill(s, 200, M.ay + M.H - 18, 0); }
  } else if (k === 'split') { for (const p of M.P) inPan(p, () => panel(p)); if (M.act.over2) M.act.over2(); }
  else { g.save(); g.translate(M.ax, M.ay); M.act.draw(); drawParts(); g.restore(); chips(); if (M.veil) veil(); }
  if (M.msgT > 0 && M.msg) { const a = min(1, M.msgT * 3); alpha(a, () => { const w = min(380, tw(M.msg, 18) + 36), y = realtime(game) ? VH / 2 : VH - SB - 18; rr(200 - w / 2, y - 17, w, 34, 17, INK, lite(.25), 1.5); txf(M.msg, 200, y, 18, 350, WHITE); }); }
  if (M.cd > 0 && realtime(game)) countdown(); if (M.over) banner();
}
const pill = (s, x, y) => { const lo = s <= 5; rr(x - 23, y - 13, 46, 26, 13, lo ? PC[0] : shade(.72)); big(s, x, y, 18, WHITE); };
function drawParts(pi) { for (const q of M.parts) if (q.p === pi) alpha(clamp(q.l / q.m * 1.6, 0, 1), () => q.s !== undefined ? big(q.s, q.x, q.y, q.z, q.c) : cir(q.x, q.y, q.r * clamp(q.l / q.m + .3, 0, 1), q.c)); }
const pips = (p, x, y) => { if (M.rounds > 1) for (let i = 0; i < min(p.wins, 7); i++) star(x + i * 9, y, 4.5, PC[2]); };
function badge(p, x, y, rot, s = 1) {
  at(x, y, rot, () => { alpha(p.alive ? 1 : .38, () => { const v = M.act.hud ? M.act.hud(p) : p.pts, show = v !== undefined && v !== null && v !== 0 || M.act.score, w = tw(p.name, 14); const T = (show ? max(w, tw(v, 24, 400, BIG)) : w) + 44; rr(-T / 2, -21, T, 42, 21, PC[p.c]); cir(-T / 2 + 21, 0, 14, WHITE); mark(p.c, -T / 2 + 21, 0, 6.5, PC[p.c]); const tc = p.c === 2 ? INK : WHITE, tx = -T / 2 + 40; if (show) { txt(p.name, tx, -10, 12, tc, 'left', 700); big(v, tx, 8, 20, tc, 'left'); } else txt(p.name, tx, 0, 15, tc, 'left'); }); pips(p, -20, 30); }, s);
}
function strips(H) {
  const top = ST + M.strip / 2, bot = VH - SB - M.strip / 2, n = H.length, ctl = M.game.ctl;
  if (M.game.side) { const w = 400 / max(1, n); for (const p of H) { const x = w * (p.h + .5); hint(p, x, bot, false, n, w - 8); badge(p, x, bot, 0, n > 2 ? .74 : .92); } const B = M.P.filter(p => p.bot); B.forEach((p, i) => badge(p, 36 + 364 / B.length * (i + .5), ST + 23, 0, .7)); }
  else for (const p of H) { const x = n <= 2 ? 200 : n === 3 && p.h === 2 ? 200 : p.h % 2 ? 300 : 100, f = flipSeat(p); hint(p, x, f ? top : bot, f, n); badge(p, x, f ? top : bot, f ? PI : 0, .92); }
  const B = M.game.side ? [] : M.P.filter(p => p.bot), bx = ctl === 'lr' ? 88 : 52; if (n <= 1) B.forEach((p, i) => badge(p, 400 / B.length * (i + .5), n ? top : i % 2 ? top : bot, 0, .8)); else B.forEach((p, i) => badge(p, i ? bx : 400 - bx, n === 2 ? (i ? bot : top) : top, 0, .62));
  for (const p of H) if (p.pad && p.alive && ctl === 'stick') { cir(p.pad[0], p.pad[1], 34, lite(.1), lite(.5), 2); cir(p.pad[0] + p.sx * 30, p.pad[1] + p.sy * 30, 14, PC[p.c], WHITE, 2); }
}
function hint(p, x, y, f, n, w0) {
  const w = w0 || (n <= 2 ? 392 : n === 3 && p.h === 2 ? 392 : 194), h = M.strip - 8; if (h < 20) return; alpha(p.hold ? .5 : .22, () => rr(x - w / 2, y - h / 2, w, h, 20, PC[p.c]));
  if (M.game.ctl === 'lr') { const o = w / 2 - 22; for (const s of [-1, 1]) { const on = p.hold && p.dir === s * (f ? -1 : 1), q = x + s * o; poly([[q + s * 9, y], [q - s * 6, y - 10], [q - s * 6, y + 10]], on ? WHITE : lite(.55)); } }
}
function panel(p) {
  const a = p.pan, dark = !M.game.light, bw = 3 / a.s; rr(-4, -a.HD - 4, a.dw + 8, a.dh + a.HD + 8, 9, PC[p.c]); rr(-4 + bw, -1, a.dw + 8 - bw * 2, a.dh + 5 - bw, 7, dark ? NIGHT : WHITE);
  const tc = p.c === 2 ? INK : WHITE; cir(10, -a.HD / 2 - 1, 8, WHITE); mark(p.c, 10, -a.HD / 2 - 1, 3.8, PC[p.c]); const v = M.act.hud ? M.act.hud(p) : p.pts; txt(p.name, 22, -a.HD / 2 - 1, 13, tc, 'left', 800); if (v !== undefined && v !== '') big(v, a.dw - (M.tl !== null ? 46 : 5), -a.HD / 2 - 1, 17, tc, 'right');
  if (M.tl !== null) { rr(a.dw - 38, -a.HD + 3, 36, 18, 9, M.tl < 5 ? INK : shade(.3)); txt(ceil(M.tl), a.dw - 20, -a.HD / 2 - 1, 13, WHITE); } const nw = tw(p.name, 13); pips(p, 32 + nw, -a.HD / 2 - 1);
  g.save(); g.beginPath(); g.rect(0, 0, a.dw, a.dh); g.clip(); M.act.draw(p); drawParts(p.i); if (!p.alive && !M.over) { box(0, 0, a.dw, a.dh, shade(.62)); big(p.note || 'Out', a.dw / 2, a.dh / 2, 30, WHITE); } g.restore();
}
function chips() {
  const n = M.n, w = 362 / n, act = M.act; M.P.forEach((p, i) => { // the pause button has the first 38 units to itself
    const on = M.turn === i && !M.over, x = 38 + i * w + 2, W = w - 5, y = ST + 4 + (M.n === 1 ? 0 : 0); rr(x, y, W, 46, 14, on ? PC[p.c] : (M.game.dark ? lite(.12) : WHITE)); if (!on) rr(x, y, W, 46, 14, 0, PC[p.c], 2); const tc = on ? (p.c === 2 ? INK : WHITE) : M.game.dark ? WHITE : INK, px = n > 3 ? 3 : 6;
    alpha(p.alive ? 1 : .4, () => { tokC(p.c, x + px + 13, y + 22, 11); if (on) cir(x + px + 13, y + 22, 13, 0, WHITE, 2); const v = act.hud ? act.hud(p) : undefined, tx = x + px + 29, mw = W - px - 33; if (v !== undefined && v !== '') { txf(p.name, tx, y + 14, 12, mw, tc, 'left', 700); txf(v, tx, y + 31, 17, mw, tc, 'left', 800); } else txf(p.name, tx, y + 23, 15, mw, tc, 'left'); });
    pips(p, x + 14, y + 52);
  });
}
function veil() { const p = M.P[M.turn]; box(0, 0, VW, VH, PC[p.c]); const c = p.c === 2 ? INK : WHITE; mark(p.c, 200, VH / 2 - 90, 40, c); big('Pass to ' + p.name, 200, VH / 2, 34, c); txt('No peeking. Tap when you have the phone.', 200, VH / 2 + 40, 16, c, 'center', 600); }
function countdown() {
  const s = ceil(M.cd), f = 1 - (s - M.cd); box(0, 0, VW, VH, shade(.35)); const t = M.round && M.cd > 1 ? 'Round ' + (M.round + 1) : s; const z = typeof t === 'number' ? 110 + 40 * f : 44;
  for (const q of M.hum > 1 && !M.game.side ? [[VH * .7, 0], [VH * .3, PI]] : [[VH / 2, 0]]) at(200, q[0], q[1], () => { cir(0, 0, 78, WHITE); big(t, 0, 0, typeof t === 'number' ? z * .72 : 28, INK); if (M.round === 0) para(M.game.t, 0, 118, 16, 340, WHITE, 700); });
}
function banner() {
  const k = min(1, M.ot * 5), solo = M.n === 1, w = M.won, c = w.length ? PC[M.P[w[0]].c] : PLUM; let s = w.length ? w.map(i => M.P[i].name).join(' & ') + (w.length > 1 ? ' tie it!' : M.rounds > 1 ? ' takes it!' : ' wins!') : 'Draw!'; if (solo) s = w.length ? (M.game.s1 === 'win' ? 'Solved!' : 'Nice run!') : 'Out of luck!'; if (M.solo) s = M.solo;
  const both = M.hum > 1 && realtime(M.game) && !M.game.side; for (const q of both ? [[VH * .72, 0], [VH * .28, PI]] : [[VH / 2, 0]]) at(200, q[0], q[1], () => { rr(-200, -36, 400, 72, 0, c); txf(s, 0, 1, 34, 370, c === PC[2] ? INK : WHITE, 'center', 400, BIG); }, k);
}
let last = 0;
function frame(ts) { const dt = clamp((ts - last) / 1000, 0, .034); last = ts; if (M && !paused) step(dt); if (M) render(); requestAnimationFrame(frame); }
