/* Turn-based boards. A game gives rules (start, moves, play, over); this file gives touch, animation and AI. */
let AIT = 1; // time multiplier for AI thinking (tests turn it down)
const cl = s => { const o = {}; for (const k in s) { const v = s[k]; o[k] = Array.isArray(v) ? (Array.isArray(v[0]) ? v.map(a => a.slice()) : v.slice()) : v; } return o; };
const grid = (c, r, o = {}) => { const z = min((o.w || 372) / c, (o.h || M.H - 18) / r, o.z || 110); return { c, r, z, w: z * c, h: z * r, pts: range(c * r, i => ({ x: (i % c + .5) * z, y: (floor(i / c) + .5) * z, r: z / 2 })) }; };
const nx = s => { s.t = (s.t + 1) % s.n; };
const empt = s => { const a = []; for (let i = 0; i < s.b.length; i++) if (!s.b[i]) a.push({ t: i }); return a; };
const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], DD = [[1, 1], [-1, 1], [-1, -1], [1, -1]], D8 = [...D4, ...DD];
const lineAt = (b, c, r, i, k) => { const v = b[i]; if (!v) return null; const x = i % c, y = floor(i / c); for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const L = [i]; for (const s of [1, -1]) for (let q = 1; ; q++) { const X = x + dx * q * s, Y = y + dy * q * s; if (X < 0 || Y < 0 || X >= c || Y >= r || b[Y * c + X] !== v) break; L.push(Y * c + X); } if (L.length >= k) return L; } return null; };
const TH = { lilac: ['#FAF8FF', '#B9AFE8', '#8E82CC'], mint: ['#EFFAF4', '#A5D9C1', '#5FA98A'], sand: ['#FDF4E0', '#E4C88F', '#B08A45'], sky: ['#EFF5FF', '#AFCBF5', '#6A93D6'], rose: ['#FFF1EF', '#F2B9B2', '#CC7A70'], night: ['#3F3A78', '#322D63', '#1B1835'] };
const slab = (G_, c, p = 8) => { rr(-p, -p + 5, G_.w + p * 2, G_.h + p * 2, 14, c); rr(-p, -p, G_.w + p * 2, G_.h + p * 2, 14, c); };
// style: 'check' two-tone, 'cells' separate tiles
function backGrid(G_, th, style) {
  const [a, b, e] = TH[th]; rr(-8, -3, G_.w + 16, G_.h + 16, 14, e); rr(-8, -8, G_.w + 16, G_.h + 16, 14, style === 'check' ? b : b);
  G_.pts.forEach((p, i) => { const x = i % G_.c, y = floor(i / G_.c), q = G_.z / 2; if (style === 'check') box(p.x - q, p.y - q, G_.z + .3, G_.z + .3, (x + y) % 2 ? b : a); else rr(p.x - q + 1.5, p.y - q + 1.5, G_.z - 3, G_.z - 3, min(9, G_.z * .2), a); });
}

/* ---------- AI: Monte Carlo tree search ---------- */
function mcts(o, s, lv) {
  const mv = o.amoves || o.moves, N = [30, 220, 1500, 6000][lv] * (o.eff || 1), T = [60, 200, 600, 1300][lv] * AIT, maxd = o.maxd || 200, np = s.n;
  const root = { par: null, kids: [], un: shuf(mv(s)), n: 0, w: 0, s: cl(s), who: -1 }; let it = 0, used = 0; const only = root.un.length === 1 ? root.un[0] : null;
  const rate = (st, ov) => {
    if (ov === undefined) { if (o.ev) { const e = range(np, i => 1 / (1 + Math.exp(-o.ev(st, i) / (o.evs || 8)))), z = np > 2 ? sum(e) || 1 : 1; return e.map(v => v / z); } return range(np, () => 1 / np); }
    if (Array.isArray(ov)) { const b = max(...ov), k = ov.filter(v => v === b).length; return ov.map(v => v === b ? (k === np ? .5 : 1 / k) : 0); } return range(np, i => ov === -1 ? .5 : ov === i ? 1 : 0);
  };
  const iter = () => {
    let q = root; while (!q.un.length && q.kids.length) { let b = null, bv = -1; const L = Math.log(q.n + 1); for (const k of q.kids) { const v = k.w / k.n + 1.05 * sqrt(L / k.n); if (v > bv) { bv = v; b = k; } } q = b; }
    if (q.un.length) { const m = q.un.pop(), c = cl(q.s), who = c.t; o.play(c, m); const ov = o.over(c), k = { mv: m, par: q, who, s: c, kids: [], un: ov === undefined ? shuf(mv(c)) : [], n: 0, w: 0, ov }; q.kids.push(k); q = k; }
    let ov = q.ov, st = q.s; if (ov === undefined && q !== root) { st = cl(q.s); let d = 0; while (ov === undefined && d++ < maxd) { const ms = mv(st); if (!ms.length) break; o.play(st, o.roll ? o.roll(st, ms) : pick(ms)); ov = o.over(st); } }
    const r = rate(st, ov); while (q) { q.n++; if (q.who >= 0) q.w += r[q.who]; q = q.par; }
  };
  return { run(ms) { if (only) return true; const a = now(); do { iter(); it++; } while (now() - a < ms && it < N); used += now() - a; return it >= N || used > T; }, get mv() { if (only) return only; if (R() < [.3, .06, 0, 0][lv]) return pick(mv(s)); return root.kids.reduce((a, b) => b.n > a.n ? b : a).mv; } };
}
/* ---------- AI: alpha-beta with a time limit ---------- */
function abeta(o, s0, lv) {
  const mv = o.amoves || o.moves, me = s0.t, T = [40, 90, 260, 620][lv] * AIT * (o.tm || 1), maxD = (o.dep || [1, 2, 5, 12])[lv], fuzz = [.9, .3, 0, 0][lv] * (o.fz || 6); let t0, N = 0;
  const end = (ov, d) => Array.isArray(ov) ? ((x) => (x > 0 ? 1e4 : x < 0 ? -1e4 : 0) + x * 10)(ov[me] - max(...ov.filter((_, i) => i !== me))) : ov === -1 ? 0 : ov === me ? 1e5 + d : -1e5 - d;
  const srt = a => a.sort((x, y) => (y.v || 0) - (x.v || 0));
  const val = (s, d, a, b) => {
    const ov = o.over(s); if (ov !== undefined) return end(ov, d); if (d <= 0) return o.ev(s, me); if ((++N & 31) === 0 && now() - t0 > T) throw TIMEUP; const up = s.t === me; let v = up ? -1e9 : 1e9;
    for (const m of srt(mv(s))) { const c = cl(s); o.play(c, m); const x = val(c, d - 1, a, b); if (up) { if (x > v) v = x; if (v > a) a = v; } else { if (x < v) v = x; if (v < b) b = v; } if (a >= b) break; } return v;
  };
  return {
    run() {
      t0 = now(); let ms = srt(shuf(mv(s0).slice())); this.mv = ms[0]; if (ms.length < 2) return true;
      for (let d = 1; d <= maxD; d++) { try { let a = -1e9, best = null; const sc = new Map(); for (const m of ms) { const c = cl(s0); o.play(c, m); const x = val(c, d - 1, fuzz ? -1e9 : a, 1e9) + (fuzz ? R(-fuzz, fuzz) : 0); sc.set(m, x); if (x > a) { a = x; best = m; } } this.mv = best; ms = ms.slice().sort((x, y) => sc.get(y) - sc.get(x)); if (a > 9e4) break; } catch (e) { if (e !== TIMEUP) throw e; break; } if (now() - t0 > T * .45) break; } return true;
    }, mv: null
  };
}
const TIMEUP = { timeup: 1 };

/* ---------- shared board behaviour ---------- */
function board(o) {
  o.c = o.c || 'brd'; o.k = 'board'; o.r = o.r || [1, 3, 5];
  o.f = m => {
    let s = { t: m.round % m.n, n: m.n, ...o.start(m) }, geo, ov, ox = 0, oy = 0, sel = null, legal = [], an = null, think = null, wait = 0, ch = {}, tm = 0; const ui = { mode: 0 };
    const fresh = () => { m.turn = s.t; sel = s.sel !== undefined ? s.sel : null; ov = o.over(s); legal = ov === undefined ? o.moves(s) : []; think = null; wait = 0; }; fresh();
    const ptsOf = () => { geo = o.geo ? o.geo(s, m) : grid(s.c, s.r); const x0 = geo.x0 || 0, y0 = geo.y0 || 0; ox = (400 - geo.w) / 2 - x0; oy = (m.H - geo.h) / 2 - y0; }; ptsOf();
    const go = mv => {
      const b0 = s.b ? s.b.slice() : [], t = s.t; s = cl(s); o.play(s, mv); s.last = mv; if (s.b) s.b.forEach((v, i) => { if (v !== b0[i]) ch[i] = tm; }); if (mv.f != null && o.slide !== 0 && geo.pts[mv.f] && geo.pts[mv.t]) an = { f: mv.f, t: mv.t, k: 0 };
      snd(o.sfx ? o.sfx(s, b0) : 'move'); if (!m.P[t].bot) hap(0); ptsOf(); o.fx && o.fx(s, mv, t, (i, c, n) => geo.pts[i] && m.boom(ox + geo.pts[i].x, oy + geo.pts[i].y, c, n)); fresh();
    };
    const A = {
      get s() { return s; }, get legal() { return legal; }, go, ui,
      hud: p => o.hud ? o.hud(s, p.i) : '',
      upd(dt) {
        tm += dt; if (an) { an.k += dt / .2; if (an.k >= 1) an = null; return; } if (ov !== undefined) { if (!wait) { wait = 1e-6; } wait += dt; if (wait > .55) m.end(Array.isArray(ov) ? (b => ov.map((v, i) => v === b ? i : -1).filter(i => i >= 0))(max(...ov)) : ov); return; }
        for (const p of m.P) if (o.dead) p.alive = !o.dead(s, p.i);
        if (m.P[s.t].bot) { wait += dt; if (!think) { if (wait < .12) return; think = o.ai ? { run() { this.mv = o.ai(s, m.lv, legal); return true; } } : o.ev && !o.mc ? abeta(o, s, m.lv) : mcts(o, s, m.lv); } if (!think.done) think.done = think.run(11); if (think.done && wait > (o.pace || .5)) go(think.mv); }
      },
      tap(x, y) {
        if (an || m.P[s.t].bot || m.over) return; const u = x - ox, v = y - oy; let i = -1; if (o.pick) i = o.pick(s, u, v, geo, ui); else { let bd = 1e9; geo.pts.forEach((p, k) => { const d = hypot(p.x - u, p.y - v); if (d < bd && d < (p.r || 20) * 1.42) { bd = d; i = k; } }); }
        if (i < 0) { sel = null; return; } if (sel != null) { const mv = legal.find(q => q.f === sel && q.t === i); if (mv) return go(mv); } if (legal.some(q => q.f === i)) { sel = sel === i ? null : i; snd('tap'); return; } const mv = legal.find(q => q.f == null && q.t === i); if (mv) return go(mv); if (sel != null) sel = null; else if (o.nope) m.say(o.nope(s, i) || '');
      },
      draw() {
        ptsOf(); g.save(); g.translate(ox, oy); const st = o.look || 'cells'; o.back ? o.back(s, geo, ui) : backGrid(geo, o.th || 'lilac', st); const P = geo.pts, last = s.last;
        if (last && o.hl !== 0) for (const i of [last.f, last.t]) if (i != null && P[i]) { const p = P[i]; alpha(.55, () => o.ring ? cir(p.x, p.y, p.r * .98, 0, '#FFC940', 3) : box(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, '#FFE08A')); }
        if (sel != null && P[sel]) { const p = P[sel]; cir(p.x, p.y, p.r * .96, lite(.7), C(s.t), 3); }
        const pc = o.pc || ((q, i, x, y, r) => { const v = q.b[i]; if (v) tok(v - 1, x, y, r * .74); });
        P.forEach((p, i) => { if (an && an.t === i) return; const a = ch[i] !== undefined ? min(1, (tm - ch[i]) / .16) : 1; if (a < 1) at(p.x, p.y, 0, () => pc(s, i, 0, 0, p.r), .55 + .45 * a); else pc(s, i, p.x, p.y, p.r); });
        if (an) { const a = P[an.f], b = P[an.t], k = an.k * (2 - an.k); pc(s, an.t, lerp(a.x, b.x, k), lerp(a.y, b.y, k), b.r); }
        if (human() && !m.over && o.dots !== 0) for (const q of legal) if (q.f == null ? o.dots : q.f === sel) { const p = P[q.t]; if (p) s.b && s.b[q.t] && q.f != null ? cir(p.x, p.y, p.r * .86, 0, C(s.t), 3) : cir(p.x, p.y, max(3.5, p.r * .17), D(s.t)); }
        if (s.win && s.win.length) for (const i of s.win) { const p = P[i]; cir(p.x, p.y, p.r * .84, 0, WHITE, 4); cir(p.x, p.y, p.r * .84, 0, INK, 1.5); }
        o.top && o.top(s, geo, ui, sel); g.restore(); o.extra && !m.over && o.extra(s, geo, ui, ox, oy);
        if (!m.over) { const n = m.P[s.t].name, t = m.P[s.t].bot ? n + ' is thinking' : (o.say && o.say(s, ui)) || (m.hum > 1 ? n + ', your move' : 'Your move'); txf(t, 200, m.H + 14, 16, 380, o.dark ? WHITE : INK); }
      },
    }; return A;
  };
  return G(o);
}
const ovw = s => s.w !== undefined ? s.w : s.left ? undefined : -1;
const put = (s, i) => { s.b[i] = s.t + 1; s.left--; const L = lineAt(s.b, s.c, s.r, i, s.k); if (L) { s.w = s.t; s.win = L; } nx(s); };

board({ id: 'ttt', n: 'Tic-Tac-Toe', p: [2, 2], t: 'Get your marks in a line before the other side does.', o: { Board: ['3 × 3', '4 × 4', '5 × 5, four wins'] }, th: 'lilac', dr: 3, start: m => { const z = 3 + m.o.Board; return { b: Array(z * z).fill(0), c: z, r: z, k: z === 5 ? 4 : z, left: z * z }; }, moves: empt, play: (s, v) => put(s, v.t), over: ovw });

board({ // nine small boards; your cell sends the rival to that board
  id: 'mega', n: 'Mega Tic-Tac-Toe', p: [2, 2], long: 1, t: 'Nine boards in one. The square you pick sends your rival to that board.', start: () => ({ b: Array(81).fill(0), x: Array(9).fill(0), z: -1 }),
  geo: () => { const w = min(372, M.H - 20), q = w / 9.8; return { w, h: w, q, pts: range(81, i => { const c = i % 9, r = floor(i / 9); return { x: q * (c + .5 + floor(c / 3) * .4), y: q * (r + .5 + floor(r / 3) * .4), r: q / 2 }; }) }; },
  moves: s => { const a = []; for (let i = 0; i < 81; i++) { const B = floor(floor(i / 9) / 3) * 3 + floor(i % 9 / 3); if (!s.b[i] && !s.x[B] && (s.z < 0 || s.z === B)) a.push({ t: i }); } return a; },
  play(s, v) { const i = v.t, x = i % 9, y = floor(i / 9), B = floor(y / 3) * 3 + floor(x / 3), S = range(9, k => (floor(B / 3) * 3 + floor(k / 3)) * 9 + B % 3 * 3 + k % 3); s.b[i] = s.t + 1; const sm = S.map(k => s.b[k]), k = y % 3 * 3 + x % 3; if (lineAt(sm, 3, 3, k, 3)) { s.x[B] = s.t + 1; if (lineAt(s.x, 3, 3, B, 3)) s.w = s.t; } else if (sm.every(q => q)) s.x[B] = 9; s.z = s.x[k] ? -1 : k; nx(s); },
  over: s => s.w !== undefined ? s.w : s.x.every(v => v) ? -1 : undefined,
  back(s, G_) { const q = G_.q; for (let B = 0; B < 9; B++) { const x = q * 3.4 * (B % 3), y = q * 3.4 * floor(B / 3), on = !s.x[B] && (s.z < 0 || s.z === B) && !M.over; rr(x - 4, y - 4, q * 3 + 8, q * 3 + 8, 10, on ? PL[M.P[s.t].c] : HAZE, on ? C(s.t) : 0, 3); for (let k = 0; k < 9; k++) rr(x + k % 3 * q + 1, y + floor(k / 3) * q + 1, q - 2, q - 2, 5, WHITE); } },
  top(s, G_) { const q = G_.q; s.x.forEach((v, B) => { if (!v) return; const x = q * (3.4 * (B % 3) + 1.5), y = q * (3.4 * floor(B / 3) + 1.5); alpha(.82, () => rr(x - q * 1.5 - 4, y - q * 1.5 - 4, q * 3 + 8, q * 3 + 8, 10, v === 9 ? HAZE : PL[M.P[v - 1].c])); if (v < 9) tok(v - 1, x, y, q * 1.1); }); },
});

board({ // gravity four in a row, up to four colors
  id: 'four', n: 'Four in a Row', p: [2, 4], t: 'Drop a disc down a column. First to line up four wins.', o: { Board: ['7 × 6', '8 × 7', '9 × 8'] }, start: m => { const q = max(m.o.Board, m.n - 2), c = 7 + q, r = 6 + q; return { b: Array(c * r).fill(0), c, r, k: 4, left: c * r }; },
  moves: s => { const a = []; for (let x = 0; x < s.c; x++) for (let y = s.r - 1; y >= 0; y--) if (!s.b[y * s.c + x]) { a.push({ t: y * s.c + x }); break; } return a; }, play: (s, v) => put(s, v.t), over: ovw, hl: 0,
  pick: (s, u, v, G_) => { const x = floor(u / G_.z); if (x < 0 || x >= s.c) return -1; for (let y = s.r - 1; y >= 0; y--) if (!s.b[y * s.c + x]) return y * s.c + x; return -1; },
  back(s, G_) { rr(-9, -4, G_.w + 18, G_.h + 18, 16, '#4A3FA0'); rr(-9, -9, G_.w + 18, G_.h + 18, 16, '#6C5FD0'); G_.pts.forEach(p => cir(p.x, p.y, p.r * .8, '#4A3FA0')); }, pc: (s, i, x, y, r) => { const v = s.b[i]; if (v) { cir(x, y, r * .8, C(v - 1)); cir(x, y, r * .56, 0, D(v - 1), 2.5); mark(M.P[v - 1].c, x, y, r * .28, onC(v - 1)); } },
  top(s, G_) { if (s.last) { const p = G_.pts[s.last.t]; cir(p.x, p.y, 3.5, WHITE); } },
});

const lineScore = (s, i, who) => { let sc = 0; const x = i % s.c, y = floor(i / s.c); for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1, op = 0; for (const q of [1, -1]) { let k = 1; for (; k < 5; k++) { const X = x + dx * k * q, Y = y + dy * k * q; if (X < 0 || Y < 0 || X >= s.c || Y >= s.r) break; const v = s.b[Y * s.c + X]; if (v === who + 1) n++; else { if (!v) op++; break; } } } sc += n >= 5 ? 1e5 : n === 4 ? (op === 2 ? 9e3 : op ? 1e3 : 0) : n === 3 ? (op === 2 ? 800 : op ? 70 : 0) : n === 2 ? (op === 2 ? 40 : 8) : op; } return sc; };
board({ // open five in a row
  id: 'five', n: 'Five in a Row', p: [2, 4], long: 1, t: 'Place a stone anywhere. Five in an unbroken line wins.', o: { Board: ['9 × 9', '11 × 11', '13 × 13'] }, d: { Board: 1 }, start: m => { const z = 9 + m.o.Board * 2; return { b: Array(z * z).fill(0), c: z, r: z, k: 5, left: z * z }; }, moves: empt, play: (s, v) => put(s, v.t), over: ovw, ring: 1,
  back(s, G_) { slab(G_, '#E8CD96'); const z = G_.z; for (let i = 0; i < s.c; i++) { ln(z / 2, z * (i + .5), G_.w - z / 2, z * (i + .5), '#B08A45', 1.4); ln(z * (i + .5), z / 2, z * (i + .5), G_.h - z / 2, '#B08A45', 1.4); } }, pc: (s, i, x, y, r) => { const v = s.b[i]; if (v) tok(v - 1, x, y, r * .84); },
  // Score every empty cell near a stone (what it builds plus what it blocks), then look a few moves ahead at the best ones.
  top5(s, k, block = .95) { const o = []; for (let i = 0; i < s.b.length; i++) { if (s.b[i]) continue; const x = i % s.c, y = floor(i / s.c); let near_ = false; for (let dx = -2; dx <= 2 && !near_; dx++) for (let dy = -2; dy <= 2; dy++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < s.c && Y < s.r && s.b[Y * s.c + X]) { near_ = true; break; } } if (!near_) continue; const own = lineScore(s, i, s.t); let v = own * 1.15; for (let p = 0; p < s.n; p++) if (p !== s.t) v += lineScore(s, i, p) * block; o.push({ t: i, own, v: v - hypot(x - s.c / 2, y - s.r / 2) * .5 }); } return o.sort((a, b) => b.v - a.v).slice(0, k); },
  deep(s, d, k) { let b = -1e9, bm = null; for (const m of BY.five.top5(s, k)) { if (m.own >= 1e5) return [1e6 + d, m]; let v = m.v; if (d > 1) { const c = cl(s); put(c, m.t); v -= .92 * BY.five.deep(c, d - 1, k)[0]; } if (v > b) { b = v; bm = m; } } return [bm ? b : 0, bm]; },
  ai(s, lv, L) { const F = BY.five; if (s.left === s.b.length) return { t: floor(s.b.length / 2) }; let m = null; if (lv === 0) { const o = F.top5(s, 14, .35); m = R() < .4 ? pick(o) : o[RI(min(3, o.length))]; } else if (lv === 1 || s.n > 2) { const o = F.top5(s, 6); m = o.map(q => [q.v * R(lv > 1 ? .97 : .75, 1), q]).reduce((a, b) => b[0] > a[0] ? b : a)[1]; } else m = F.deep(s, lv === 2 ? 2 : 4, lv === 2 ? 7 : 6)[1]; return m ? { t: m.t } : pick(L); },
});

const flips = (s, i, p) => { const out = []; if (s.b[i]) return out; const x = i % s.c, y = floor(i / s.c); for (const [dx, dy] of D8) { const L = []; let X = x + dx, Y = y + dy; while (X >= 0 && Y >= 0 && X < s.c && Y < s.r) { const v = s.b[Y * s.c + X]; if (!v) break; if (v === p + 1) { out.push(...L); break; } L.push(Y * s.c + X); X += dx; Y += dy; } if (X < 0 || Y < 0 || X >= s.c || Y >= s.r) continue; } return out; };
board({ // reversi, also for 3 or 4 colors
  id: 'reversi', n: 'Reversi', p: [2, 4], long: 1, t: 'Trap rival discs between two of yours to flip them. Most discs at the end wins.', o: { Board: ['6 × 6', '8 × 8', '10 × 10'] }, d: { Board: 1 }, th: 'mint', dots: 1,
  start: m => { const z = 6 + m.o.Board * 2, b = Array(z * z).fill(0), h = z / 2, q = m.n === 2 ? [2, 1, 1, 2] : m.n === 3 ? [1, 2, 3, 1] : [1, 2, 3, 4];[[h - 1, h - 1], [h, h - 1], [h - 1, h], [h, h]].forEach(([x, y], i) => b[y * z + x] = q[i]); if (m.n === 3) b[(h - 2) * z + h] = 2, b[(h) * z + h - 2] = 3; return { b, c: z, r: z, done: false }; },
  moves: s => { const a = []; for (let i = 0; i < s.b.length; i++) if (!s.b[i] && flips(s, i, s.t).length) { const x = i % s.c, y = floor(i / s.c), ex = x === 0 || x === s.c - 1, ey = y === 0 || y === s.r - 1; a.push({ t: i, v: ex && ey ? 9 : ex || ey ? 3 : 0 }); } return a; },
  play(s, v) { for (const j of flips(s, v.t, s.t)) s.b[j] = s.t + 1; s.b[v.t] = s.t + 1; for (let k = 0; k < s.n; k++) { nx(s); for (let i = 0; i < s.b.length; i++) if (!s.b[i] && flips(s, i, s.t).length) return; } s.done = true; },
  over: s => s.done ? range(s.n, p => s.b.filter(v => v === p + 1).length) : undefined, hud: (s, i) => s.b.filter(v => v === i + 1).length,
  ev(s, p) { let v = 0; const z = s.c; for (let i = 0; i < s.b.length; i++) if (s.b[i]) { const x = i % z, y = floor(i / z), a = min(x, z - 1 - x), b = min(y, z - 1 - y); let w = a + b === 0 ? 40 : a + b === 1 ? -9 : a === 1 && b === 1 ? -16 : a === 0 || b === 0 ? 6 : 1; v += s.b[i] === p + 1 ? w : -w / (s.n - 1); } return v; }, fz: 12,
});

const KG = v => v > 2, OW = v => (v - 1) % 2;
function ckm(s, i) { const v = s.b[i], p = OW(v), out = [], cap = [], x = i & 7, y = i >> 3, k = KG(v), far = k && s.fly; for (const [dx, dy] of DD) { if (!k && dy !== (p ? 1 : -1)) { const X = x + dx * 2, Y = y + dy * 2; if (!s.bk || X < 0 || Y < 0 || X > 7 || Y > 7) continue; const m = s.b[(y + dy) * 8 + x + dx]; if (m && OW(m) !== p && !s.b[Y * 8 + X]) cap.push({ f: i, t: Y * 8 + X, x: (y + dy) * 8 + x + dx, v: 5 }); continue; } let X = x + dx, Y = y + dy, hit = -1; while (X >= 0 && Y >= 0 && X < 8 && Y < 8) { const j = Y * 8 + X, w = s.b[j]; if (w) { if (hit >= 0 || OW(w) === p) break; hit = j; } else if (hit >= 0) { cap.push({ f: i, t: j, x: hit, v: 5 + (KG(s.b[hit]) ? 3 : 0) }); if (!far) break; } else { out.push({ f: i, t: j }); if (!far) break; } X += dx; Y += dy; if (!far && hit < 0) break; } } return [out, cap]; }
board({
  id: 'checkers', n: 'Checkers', p: [2, 2], long: 1, t: 'Move diagonally and jump to capture. Reach the far row for a king.', o: { 'When you can jump': ['You must', 'It is up to you'], Kings: ['One step', 'Any distance'] }, look: 'check', th: 'lilac',
  start: m => ({ b: range(64, i => { const y = i >> 3; return ((i & 7) + y) % 2 ? (y < 3 ? 2 : y > 4 ? 1 : 0) : 0; }), c: 8, r: 8, mj: -1, free: m.o['When you can jump'], fly: m.o.Kings, bk: m.o.Kings, q: 0 }),
  moves(s) { const a = [], c = []; for (let i = 0; i < 64; i++) if (s.b[i] && OW(s.b[i]) === s.t && (s.mj < 0 || s.mj === i)) { const [o, k] = ckm(s, i); a.push(...o); c.push(...k); } return s.mj >= 0 ? c : c.length && !s.free ? c : c.concat(a); },
  play(s, v) { let p = s.b[v.f]; s.b[v.f] = 0; const y = v.t >> 3; let up = false; if (!KG(p) && y === (s.t ? 7 : 0)) { p += 2; up = true; } s.b[v.t] = p; s.mj = -1; s.q++; if (v.x !== undefined) { s.b[v.x] = 0; s.q = 0; if (!up && ckm(s, v.t)[1].length) { s.mj = v.t; return; } } nx(s); },
  over(s) { if (s.q > 60) return -1; for (let i = 0; i < 64; i++) if (s.b[i] && OW(s.b[i]) === s.t) { const [a, c] = ckm(s, i); if (a.length || c.length) return; } return 1 - s.t; }, hud: (s, i) => s.b.filter(v => v && OW(v) === i).length,
  ev(s, p) { let v = 0; for (let i = 0; i < 64; i++) { const w = s.b[i]; if (w) { const o = OW(w), y = i >> 3, x = i & 7, a = KG(w) ? 17 : 10 + (o ? y : 7 - y) * .35 + (y === (o ? 0 : 7) ? 1 : 0); v += (o === p ? 1 : -1) * (a - abs(x - 3.5) * .1); } } return v; }, fz: 3, dep: [1, 3, 6, 14],
  pc(s, i, x, y, r) { const v = s.b[i]; if (!v) return; const o = OW(v); tok(o, x, y, r * .74); if (KG(v)) { cir(x, y, r * .5, D(o)); star(x, y + 1, r * .42, '#FFE08A'); } }, sfx: (s, b0) => s.b.filter(v => v).length < b0.filter(v => v).length ? 'hit' : 'move', say: s => s.mj >= 0 ? 'Keep jumping' : 0,
});

/* ---- chess ---- */
const CV = [0, 100, 320, 330, 500, 900, 20000], KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const chAtt = (b, q, by) => { const x = q & 7, y = q >> 3, o = by * 8, pd = by ? -1 : 1; for (const dx of [-1, 1]) { const X = x + dx, Y = y + pd; if (X >= 0 && X < 8 && Y >= 0 && Y < 8 && b[Y * 8 + X] === o + 1) return true; } for (const [dx, dy] of KN) { const X = x + dx, Y = y + dy; if (X >= 0 && X < 8 && Y >= 0 && Y < 8 && b[Y * 8 + X] === o + 2) return true; } for (let k = 0; k < 8; k++) { const [dx, dy] = D8[k]; let X = x + dx, Y = y + dy, d = 1; while (X >= 0 && X < 8 && Y >= 0 && Y < 8) { const v = b[Y * 8 + X]; if (v) { if (v >> 3 === by) { const t = v & 7; if (t === 5 || t === (k < 4 ? 4 : 3) || t === 6 && d === 1) return true; } break; } X += dx; Y += dy; d++; } } return false; };
function chGen(s, caps) {
  const b = s.b, p = s.t, out = [], fw = p ? 1 : -1; for (let i = 0; i < 64; i++) {
    const v = b[i]; if (!v || v >> 3 !== p) continue; const t = v & 7, x = i & 7, y = i >> 3; if (t === 1) { const f = i + fw * 8, last = y + fw === (p ? 7 : 0); if (!b[f] && (!caps || last)) { out.push({ f: i, t: f, v: last ? 800 : 0 }); if (!caps && y === (p ? 1 : 6) && !b[f + fw * 8]) out.push({ f: i, t: f + fw * 8, d: 1, v: 0 }); } for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < 8) { const j = f + dx, w = b[j]; if (w && w >> 3 !== p) out.push({ f: i, t: j, v: CV[w & 7] + (last ? 900 : 99) }); else if (j === s.ep) out.push({ f: i, t: j, e: j - fw * 8, v: 199 }); } continue; }
    if (t === 2 || t === 6) { for (const [dx, dy] of t === 2 ? KN : D8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 7 || Y > 7) continue; const w = b[Y * 8 + X]; if (w ? w >> 3 !== p : !caps) out.push({ f: i, t: Y * 8 + X, v: w ? CV[w & 7] + 100 - t : 0 }); } if (t === 6 && !caps) for (const q of [0, 1]) if (s.cs[p * 2 + q]) { const e = q ? [1, 2, 3] : [5, 6], r = y * 8; if (e.every(X => !b[r + X]) && b[r + (q ? 0 : 7)] === p * 8 + 4 && ![4, q ? 3 : 5, q ? 2 : 6].some(X => chAtt(b, r + X, 1 - p))) out.push({ f: i, t: r + (q ? 2 : 6), k: q ? [r, r + 3] : [r + 7, r + 5], v: 30 }); } continue; }
    for (let k = t === 3 ? 4 : 0; k < (t === 4 ? 4 : 8); k++) { const [dx, dy] = D8[k]; let X = x + dx, Y = y + dy; while (X >= 0 && Y >= 0 && X < 8 && Y < 8) { const j = Y * 8 + X, w = b[j]; if (w) { if (w >> 3 !== p) out.push({ f: i, t: j, v: CV[w & 7] + 100 - t }); break; } if (!caps) out.push({ f: i, t: j, v: 0 }); X += dx; Y += dy; } }
  } return out;
}
function chDo(s, m) { const b = s.b, v = b[m.f], w = b[m.t], p = s.t; b[m.f] = 0; b[m.t] = v; if (m.e !== undefined) b[m.e] = 0; if (m.k) { b[m.k[1]] = b[m.k[0]]; b[m.k[0]] = 0; } if ((v & 7) === 1) { const y = m.t >> 3; if (y === 0 || y === 7) b[m.t] = p * 8 + 5; } if ((v & 7) === 6) s.cs[p * 2] = s.cs[p * 2 + 1] = 0; for (const [q, k] of [[63, 0], [56, 1], [7, 2], [0, 3]]) if (m.f === q || m.t === q) s.cs[k] = 0; s.ep = m.d ? (m.f + m.t) / 2 : -1; s.hm = (v & 7) === 1 || w ? 0 : s.hm + 1; s.t = 1 - p; }
const chLegal = s => chGen(s).filter(m => { const c = { ...s, b: s.b.slice(), cs: s.cs.slice() }; chDo(c, m); return !chAtt(c.b, c.b.indexOf(s.t * 8 + 6), 1 - s.t); });
const chEv = (b, p) => { let v = 0, q = 0; for (let i = 0; i < 64; i++) { const w = b[i]; if (!w) continue; const o = w >> 3, t = w & 7, x = i & 7, y = i >> 3, c = 3.5 - max(abs(x - 3.5), abs(y - 3.5)), ad = o ? y - 1 : 6 - y; let a = CV[t]; if (t > 1 && t < 6) q += a; a += t === 1 ? ad * ad * 2.2 + (x > 1 && x < 6 ? c * 7 : 0) : t === 2 ? c * 13 : t === 3 ? c * 8 : t === 4 ? (ad === 5 ? 22 : 0) + c : t === 5 ? c * 3 : 0; if (t === 6) a = (o ? y === 0 : y === 7) ? (x > 5 || x < 3 ? 38 : 8) : -28; v += o === p ? a : -a; } return v; };
function chThink(s0, lv) {
  const T = [25, 110, 420, 1100][lv] * AIT, mD = [1, 2, 4, 8][lv], t0 = now(); let N = 0; const mk = (s, m) => { const c = { b: s.b.slice(), cs: s.cs.slice(), ep: s.ep, hm: s.hm, t: s.t }; chDo(c, m); return c; };
  const qs = (s, a, b, d) => { const e = chEv(s.b, s.t); if (e >= b || !d) return e; if (e > a) a = e; if ((++N & 63) === 0 && now() - t0 > T) throw TIMEUP; for (const m of chGen(s, true).sort((x, y) => y.v - x.v)) { if ((s.b[m.t] & 7) === 6) return 15000; const v = -qs(mk(s, m), -b, -a, d - 1); if (v >= b) return v; if (v > a) a = v; } return a; };
  const nm = (s, d, a, b) => { if (d <= 0) return qs(s, a, b, 5); if ((++N & 63) === 0 && now() - t0 > T) throw TIMEUP; let best = -1e6; for (const m of chGen(s).sort((x, y) => y.v - x.v)) { if ((s.b[m.t] & 7) === 6) return 15000 + d; const v = -nm(mk(s, m), d - 1, -b, -a); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; } if (best < -14000 && !chAtt(s.b, s.b.indexOf(s.t * 8 + 6), 1 - s.t)) { if (!chLegal({ ...s }).length) return 0; } return best; };
  let ms = shuf(chLegal(s0)).sort((x, y) => y.v - x.v), best = ms[0]; const fz = [130, 38, 6, 1][lv];
  for (let d = 1; d <= mD; d++) { try { let a = -1e6, b = null; const sc = new Map(); for (const m of ms) { const v = -nm(mk(s0, m), d - 1, -1e6, -(a - fz * 2)) + R(-fz, fz); sc.set(m, v); if (v > a) { a = v; b = m; } } best = b; ms.sort((x, y) => sc.get(y) - sc.get(x)); if (a > 14000) break; } catch (e) { if (e !== TIMEUP) throw e; break; } if (now() - t0 > T * .4) break; } return best;
}
// Piece silhouettes drawn for this app, on a 100 x 100 box.
const CHP = ['', 'M50 16a15 15 0 0 1 10 26c7 3 9 7 9 11H58c2 13 7 20 15 25v10H27V78c8-5 13-12 15-25H31c0-4 2-8 9-11a15 15 0 0 1 10-26z', 'M30 88c-1-20 14-28 16-40-7 6-14 8-21 13l-9-9c5-11 12-20 21-27l3-13 11 9c20 2 30 18 29 40l-3 27z', 'M50 8a6 6 0 0 1 4 10c12 8 19 19 17 30-1 6-6 9-10 11 2 9 7 14 14 19v10H25V78c7-5 12-10 14-19-4-2-9-5-10-11-2-11 5-22 17-30a6 6 0 0 1 4-10zm-3 20v9h-8v6h8v11h6V43h8v-6h-8v-9z', 'M24 14h13v10h7V14h12v10h7V14h13v24l-9 7 3 30 8 5v8H22v-8l8-5 3-30-9-7z', 'M50 8a7 7 0 0 1 5 12l9 22 9-20a7 7 0 1 1 8 2l-7 40 3 14v10H23V78l3-14-7-40a7 7 0 1 1 8-2l9 20 9-22a7 7 0 0 1 5-12z', 'M46 4h8v8h8v8h-8v9c4-4 11-6 17-4 13 4 13 20 4 31l-6 10 3 13v9H28v-9l3-13-6-10c-9-11-9-27 4-31 6-2 13 0 17 4v-9h-8v-8h8z'];
let chP2 = null; const chPiece = (t, o, x, y, r) => { chP2 = chP2 || CHP.map(d => d ? new Path2D(d) : null); g.save(); g.translate(x - r, y - r * .98); g.scale(r / 50, r / 50); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = D(o); g.stroke(chP2[t]); g.lineWidth = 4; g.strokeStyle = WHITE; g.stroke(chP2[t]); g.fillStyle = C(o); g.fill(chP2[t], 'evenodd'); g.restore(); };
board({
  id: 'chess', n: 'Chess', p: [2, 2], long: 1, r: [1, 3], t: 'Trap the enemy king. Castling, en passant and queening are all in.', look: 'check', th: 'lilac', pace: .4, o: { 'Starting line-up': ['Classic', 'Shuffled back row', 'Pawns and kings'] },
  start(m) { let k = [4, 2, 3, 5, 6, 3, 2, 4], cs = [1, 1, 1, 1]; const v = m.o['Starting line-up']; if (v === 1) { do shuf(k); while (k.indexOf(3) % 2 === k.lastIndexOf(3) % 2 || !(k.indexOf(4) < k.indexOf(6) && k.indexOf(6) < k.lastIndexOf(4))); cs = [0, 0, 0, 0]; } if (v === 2) { k = [0, 0, 0, 0, 6, 0, 0, 0]; cs = [0, 0, 0, 0]; } return { b: range(64, i => { const y = i >> 3, x = i & 7; return y === 0 ? (k[x] ? k[x] + 8 : 0) : y === 1 ? 9 : y === 6 ? 1 : y === 7 ? k[x] : 0; }), c: 8, r: 8, cs, ep: -1, hm: 0 }; },
  moves: chLegal, play: chDo, ai: (s, lv) => chThink(s, lv), over(s) { if (s.hm >= 100) return -1; const q = s.b.filter(v => v && (v & 7) !== 6); if (!q.length || q.length === 1 && [2, 3].includes(q[0] & 7)) return -1; if (chLegal(s).length) return; return chAtt(s.b, s.b.indexOf(s.t * 8 + 6), 1 - s.t) ? 1 - s.t : -1; },
  pc(s, i, x, y, r) { const v = s.b[i]; if (v) chPiece(v & 7, v >> 3, x, y, r * .8); }, sfx: (s, b0) => s.b.filter(v => v).length < b0.filter(v => v).length ? 'hit' : 'move',
  top(s, G_) { const k = s.b.indexOf(s.t * 8 + 6); if (k >= 0 && chAtt(s.b, k, 1 - s.t)) { const p = G_.pts[k]; cir(p.x, p.y, p.r * .95, 0, PC[0], 4); } }, say: s => chAtt(s.b, s.b.indexOf(s.t * 8 + 6), 1 - s.t) ? 'Check! Protect your king' : 0,
});
