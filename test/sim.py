import sys, json, time
from playwright.sync_api import sync_playwright
ids = [a for a in sys.argv[1:] if not a.startswith('-')]
fuzz = '-fuzz' in sys.argv; reps = 3 if '-x3' in sys.argv else 1
JS = r"""
async ([id, n, hum, fuzz, maxSec, lv]) => {
  QUIET = true; AIT = .04; onMatchEnd = () => {}; const q = BY[id], o = {}; for (const k in q.o) o[k] = RI(q.o[k].length);
  const seats = range(4, i => i < hum ? 'h' : i < n ? 'b' : '-'); document.getElementById('home').hidden = true;
  let f = 0, err = null; const t0 = performance.now();
  try {
    startMatch(q, seats, { lv, spd: 1, rounds: 1, o }); if (M.n !== n) return { id, n, err: 'player count ' + M.n };
    while (!M.over && f < maxSec * 60) {
      step(1 / 60); f++; if (f % 45 === 0) render();
      if (fuzz) { if (M.veil && R() < .2) { pDown(9, 200, 300); pUp(9); }
        for (const id2 of [1, 2, 3, 4]) { const r = R(); if (!PT[id2]) { if (r < .12) pDown(id2, R(400), R(VH)); } else if (r < .1) pUp(id2); else if (r < .7) pMove(id2, PT[id2].vx = clamp((PT[id2].vx ?? R(400)) + R(-40, 40), 0, 400), PT[id2].vy = clamp((PT[id2].vy ?? R(VH)) + R(-40, 40), 0, VH)); }
        if (M.game.k === 'board' || M.game.k === 'table') { render(); if (HIT.length && R() < .25) { const h = pick(HIT); pDown(7, h.x + h.w / 2 + M.ax, h.y + h.h / 2 + M.ay); pUp(7); } if (M.game.k === 'board' && M.act.legal && M.act.legal.length && human() && R() < .2) M.act.go(pick(M.act.legal)); } }
      if (f % 400 === 0) { render(); if (performance.now() - t0 > 40000) break; await new Promise(r => setTimeout(r, 0)); }
    }
    render(); if (M.over) for (let i = 0; i < 30; i++) { step(1 / 60); render(); }
  } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); }
  for (const k in PT) delete PT[k];
  return { id, n, hum, o, err, over: M.over, sec: +(f / 60).toFixed(1), won: M.won, pts: M.P.map(p => +(+p.pts).toFixed(1)), ms: Math.round(performance.now() - t0) };
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox']); pg = b.new_page(viewport={'width': 393, 'height': 852}, device_scale_factor=1)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.goto('file:///root/elbow/dist/index.html'); pg.wait_for_timeout(500)
    if errs: print('PAGE ERRORS', errs)
    allg = pg.evaluate("GAMES.map(q=>[q.id,q.p,q.k,q.c])"); todo = [x for x in allg if not ids or x[0] in ids or x[3] in ids or x[2] in ids]
    bad = 0
    for gid, (lo, hi), k, c in todo:
        for n in range(lo, hi + 1):
            for r in range(reps):
                hum = 0 if not fuzz else min(n, r % 4 + 1) if reps > 1 else n
                res = pg.evaluate(JS, [gid, n, hum, fuzz, (120 if fuzz else 900) if k in ("board", "table") else (75 if fuzz else 200), r % 4 if reps > 1 else 2])
                flag = res.get("err") or (not res["over"] and not fuzz)
                if flag: bad += 1
                print(('!! ' if flag else 'ok ') + f"{gid:10} n={n} h={hum} sec={res.get('sec')} won={res.get('won')} pts={res.get('pts')} {res.get('ms')}ms {res.get('err') or ''} {res.get('o') if flag else ''}", flush=True)
    print('games', len(todo), 'bad', bad); b.close()
