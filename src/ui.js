/* Menus, set-up sheet, results, party mix, settings and the ads switch. */
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CATS = [['cls', 'Arcade classics'], ['act', 'Action'], ['ref', 'Reflex'], ['brd', 'Board'], ['crd', 'Cards and dice'], ['spt', 'Sports'], ['puz', 'Puzzle'], ['wrd', 'Brain and words']];
const svg = (c, k = DB.set.pack in PACKS ? DB.set.pack : 'classic') => `<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${PACKS[k][1][c]}"/></svg>`;
const STAR = on => `<svg viewBox="0 0 24 24" width="22" height="22" fill="${on ? '#FFB400' : 'none'}" stroke="#1B1835" stroke-width="2" stroke-linejoin="round"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.500 9.500l6.600-.9z"/></svg>`;
const THUMBS = window.THUMBS || {};
const th = (q, x = '') => { const t = THUMBS[q.id]; return `<span class="th ${q.c} ${t ? 'pic' : ''}" style="${t ? `background-position:${t[0]}% ${t[1]}%` : `background-color:${PC[GAMES.indexOf(q) % 4]}`}">${x}</span>`; }; // pictures share one sprite sheet
const plr = q => q.p[0] === q.p[1] ? (q.p[0] === 1 ? 'Solo' : q.p[0] + ' players') : q.p[0] + '–' + q.p[1] + ' players';
let cat = 'all', query = '', picked = null, party = null, sinceAd = 0;
const seated = () => DB.seats.filter(s => s !== '-').length;
const fits = q => { const n = seated(); return n >= q.p[0] && n <= q.p[1]; };
const cycle = c => { const o = DB.seats[c]; DB.seats[c] = c === 0 ? 'h' : o === 'h' ? 'b' : o === 'b' ? '-' : 'h'; if (c === 0) say('You are always in. Tap the other corners.'); save(); };
let toastT; const say = s => { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.style.cssText = 'position:absolute;left:50%;bottom:calc(var(--sb) + 90px);transform:translateX(-50%);background:var(--ink);color:#fff;font-weight:700;padding:12px 18px;border-radius:16px;z-index:12;max-width:86%;text-align:center'; document.body.append(t); } t.textContent = s; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 1900); };

function tableHTML() {
  const n = seated(), hm = DB.seats.filter(s => s === 'h').length;
  return DB.seats.map((s, c) => `<button class="seat s${c} ${s === '-' ? 'none' : 'c' + c}" data-seat="${c}" aria-label="Seat ${c + 1}">${svg(c)}<b>${s === '-' ? 'Empty' : esc(nameOf(c, s))}</b><span>${s === '-' ? 'Tap to add' : s === 'b' ? 'AI bot' : c === 0 ? 'You' : 'Friend'}</span></button>`).join('') + `<div class="mid-t"><span class="big">${n} player${n > 1 ? 's' : ''}</span><span>${hm === n ? (n > 1 ? 'no bots' : 'solo') : (n - hm) + ' of them AI'}</span></div>`;
}
function listHTML() {
  const f = GAMES.filter(q => (cat === 'all' || cat === 'fav' && DB.fav.includes(q.id) || cat === 'fit' && fits(q) || q.c === cat) && (!query || (q.n + ' ' + q.t).toLowerCase().includes(query)));
  if (!f.length) return `<div class="none-msg">${cat === 'fav' && !query ? 'No favorites yet. Open a game and tap its star to keep it here.' : 'No game matches that. Try a shorter word or another group.'}</div>`;
  return CATS.map(([k, n]) => { const a = f.filter(q => q.c === k); if (!a.length) return ''; return `<div class="sec"><h2>${n}</h2><span>${a.length}</span></div><div class="grid">${a.map(q => `<button class="tile ${fits(q) ? '' : 'dim'}" data-game="${q.id}">${th(q, DB.fav.includes(q.id) ? `<span class="st">${STAR(1)}</span>` : '')}<b>${q.n}</b><i>${plr(q)}</i></button>`).join('')}</div>`; }).join('');
}
function drawHome(full) {
  const h = $('#home'); h.classList.toggle('ads', !!DB.set.ads);
  if (full || !h.firstChild) {
    h.innerHTML = `<div class="wrap"><div class="top"><h1>Elbow Room</h1><div style="display:flex;gap:8px"><button class="ico" data-do="styles" aria-label="Piece styles"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><circle cx="6.500" cy="6.500" r="4.500"/><path d="M17.500 1.500l5 9h-10zM2 13.500h9v9H2zM17.500 12.500l5.500 5.500-5.500 5.500-5.500-5.500z"/></svg></button><button class="ico" data-do="settings" aria-label="Settings"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.800"/><circle cx="8" cy="17" r="2.800"/></svg></button></div></div>
    <div class="tbl"></div><div class="row"><button class="go red" data-do="party">Party mix</button><input class="find" type="search" placeholder="Search ${GAMES.length} games" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Search games"></div>
    <div class="chips"></div><div class="list"></div></div>`;
    h.querySelector('.find').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); h.querySelector('.list').innerHTML = listHTML(); });
  }
  h.querySelector('.tbl').innerHTML = tableHTML();
  h.querySelector('.chips').innerHTML = [['all', 'All'], ['fit', 'Fits ' + seated()], ['fav', 'Favorites'], ...CATS].map(([k, n]) => `<button class="chip ${cat === k ? 'on' : ''}" data-cat="${k}">${n}</button>`).join('');
  h.querySelector('.list').innerHTML = listHTML(); Ads.bar();
}

/* ---------- ads ----------
   With AdMob built in (the iPhone app from Xcode), the banner and rewarded ads are real and drawn by the app over this page.
   Offline, or without AdMob, in-app promos for other games take their place. The Ads switch in Settings controls all of it. */
const AM = { on: window.__ADMOB || 0, h: 0, cb: null, st: [0, 0, 0, 0] };
const liveAds = () => AM.on === 2 ? 1 : 0; // Google sends no real ads until the app is in the App Store, so every other copy shows Google's test ads
const adWhy = c => ({ 1: 'Google has no ad right now', 2: 'Google’s ads can’t be reached. Check the internet, a VPN or an ad blocker', 5: 'Google’s ads took too long to answer' }[c] || 'Google said no (code ' + c + ')');
const adStatus = () => { const [b, bc, r, rc] = AM.st, w = (n, s, c) => n + ': ' + ['off', 'loading', 'ready', adWhy(c), 'waiting for a privacy choice'][s] + '.'; return !DB.set.ads ? '' : b === r && bc === rc ? w('Banner and video', b, bc) : w('Banner', b, bc) + ' ' + w('Video', r, rc); };
window.ElbowNative = o => {
  if (o.banner !== undefined) { AM.h = o.banner; Ads.lay(); }
  if (o.st) { AM.st = o.st; const e = $('#adst'); if (e) e.textContent = adStatus(); }
  if (o.reward) {
    const f = AM.cb; AM.cb = null; $('#toast') && ($('#toast').hidden = true); if (!f) return;
    if (o.reward === 'none') return Ads.full(() => f(true), true, (o.code === 2 || o.code === 5 ? 'Google’s ads can’t be reached' : 'Google has no ad') + ' right now, so here is one of ours. It counts just the same.');
    o.reward === 'earned' ? f(true) : (f(false), say('Watch it to the end to get the reward.'));
  }
};
const Ads = {
  promo() { const a = GAMES.filter(q => q.id !== (picked && picked.id)); return a[floor(Math.random() * a.length)]; },
  covered: () => ['#sheet', '#modal', '#inter'].some(k => !$(k).hidden), // a real banner is drawn over the page, so it steps aside for sheets and dialogs
  bar() { if (AM.on) { if (!DB.set.ads) { native('a0'); AM.h = 0; } else native(M || Ads.covered() ? 'ah' : 'a1'); } Ads.lay(); },
  lay() {
    const b = $('#adbar'), on = !!DB.set.ads && !M, real = on && AM.h > 0; b.hidden = !on; b.classList.toggle('real', real); b.style.height = real ? `calc(var(--sb) + ${AM.h + 10}px)` : ''; if (real) { b.innerHTML = ''; return; } if (b.hidden || b.firstChild) return; // a real banner sits on a plain strip
    const q = Ads.promo(); b.dataset.id = q.id; b.innerHTML = `${th(q)}<div class="t"><span class="adl">Ad</span>${q.n}<small>${q.t}</small></div><button class="off" data-do="adsoff">Ads off</button><button class="sm" data-game="${q.id}">Play</button>`;
  },
  full(done, prize, note) {
    if (!prize && (!DB.set.ads || ++sinceAd < 2)) return done(); sinceAd = 0;
    const q = Ads.promo(), d = $('#inter'); let s = prize ? 5 : 3; d.hidden = false; const shut_ = () => { clearInterval(iv); d.hidden = true; d.innerHTML = ''; };
    d.innerHTML = `<span class="adl">Ad</span><button class="x" disabled>${s}</button>${th(q)}<h2>${q.n}</h2><p>${q.t}</p>${note ? `<p class="why">${note}</p>` : ''}${prize || party ? '' : '<button class="go">Play it now</button>'}${prize ? '' : '<button class="off">Turn ads off</button>'}`;
    const x = d.querySelector('.x'), iv = setInterval(() => { if (--s > 0) x.textContent = s; else { clearInterval(iv); x.textContent = 'Close'; x.disabled = false; x.onclick = () => { shut_(); done(true); }; } }, 1000);
    if (prize) return; if (!party) d.querySelector('.go').onclick = () => { shut_(); toHome(); openSheet(q); }; d.querySelector('.off').onclick = () => { DB.set.ads = 0; save(); shut_(); say('Ads are off. Settings turns them back on.'); done(); };
  },
  reward(f) { if (AM.on) { AM.cb = f; say('Getting an ad…'); native('ar'); } else Ads.full(f, true); },
};

/* ---------- piece styles: earned by playing, or straight away with a rewarded ad ---------- */
const packAt = { classic: 0, sky: 15, garden: 30, arcade: 45 }, owned = k => !packAt[k] || DB.plays >= packAt[k] || DB.own.includes(k);
function styles() {
  modal(`<div class="res" style="text-align:left"><h2>Piece styles</h2><p>Changes the shape on everyone’s pieces in every game.</p></div>${Object.keys(PACKS).map(k => { const on = DB.set.pack === k, o = owned(k); return `<div class="li"><div class="pk">${[0, 1, 2, 3].map(c => `<span class="c${c}">${svg(c, k)}</span>`).join('')}<div>${PACKS[k][0]}<small>${o ? (on ? 'In use' : 'Unlocked') : (packAt[k] - DB.plays) + ' more games or one ad'}</small></div></div>${on ? '' : `<button class="sm" data-pack="${k}">${o ? 'Use' : 'Watch ad'}</button>`}</div>`; }).join('')}<div class="stack"><button class="go red" data-do="shut">Done</button></div>`);
}
function choosePack(k) { if (owned(k)) { DB.set.pack = k; save(); styles(); return; } Ads.reward(ok => { if (!ok) return; if (!DB.own.includes(k)) DB.own.push(k); DB.set.pack = k; save(); styles(); say(PACKS[k][0] + ' unlocked!'); }); }

/* ---------- set-up sheet ---------- */
const cfgOf = q => { const d = DB.cfg[q.id] || {}, o = {}; for (const k in q.o) o[k] = clamp(d.o && d.o[k] !== undefined ? d.o[k] : (q.d && q.d[k]) || 0, 0, q.o[k].length - 1); const rs = q.r || [1, 3, 5, 7]; return { lv: d.lv === undefined ? DB.lv : d.lv, spd: d.spd === undefined ? 1 : d.spd, rounds: rs.includes(d.rounds) ? d.rounds : (q.dr || (realtime(q) ? rs[min(1, rs.length - 1)] : rs[0])), o }; };
const seg = (k, labels, on, vals) => `<div class="seg">${labels.map((l, i) => `<button data-set="${esc(k)}" data-v="${vals ? vals[i] : i}" class="${(vals ? vals[i] : i) === on ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function openSheet(q) { picked = q; const s = $('#sheet'); s.hidden = false; drawSheet(); s.querySelector('.card').scrollTop = 0; }
function drawSheet() {
  const q = picked, c = cfgOf(q), who = lineup(q, DB.seats), solo = who.length === 1, bots = who.some(x => x.v === 'b'), s = $('#sheet'), y = s.firstChild ? s.firstChild.scrollTop : 0; DB.cfg[q.id] = c;
  const minis = DB.seats.map((v, i) => { const w = who.find(x => x.c === i), t = w ? w.v : v; return `<button class="mini ${t === '-' ? 'none' : 'c' + i} ${!w && v !== '-' ? 'sit' : ''}" data-seat="${i}">${t === '-' ? 'Add' : esc(nameOf(i, t))}<small>${t === '-' ? 'player' : !w ? 'sits out' : t === 'b' ? 'AI bot' : i ? 'friend' : 'you'}</small></button>`; }).join('');
  const cut = seated() > q.p[1] ? `This one seats ${q.p[1]}, so someone sits out.` : seated() < q.p[0] ? `Needs ${q.p[0]} players, so a bot joins in.` : '';
  s.innerHTML = `<div class="card" role="dialog" aria-label="${q.n}"><div class="hd">${th(q)}<div class="sp"><h2>${q.n}</h2><p>${q.t}</p></div><button class="ico" data-do="fav" aria-label="Favorite">${STAR(DB.fav.includes(q.id))}</button></div>
  <div class="opt"><label>Who is playing</label><div class="minis">${minis}</div>${cut ? `<p class="note">${cut}</p>` : ''}</div>
  ${Object.keys(q.o).map(k => `<div class="opt"><label>${k}</label>${seg('o:' + k, q.o[k], c.o[k])}</div>`).join('')}
  ${bots && !q.noai ? `<div class="opt"><label>AI level</label>${seg('lv', LV, c.lv)}</div>` : ''}${realtime(q) && !q.nospd ? `<div class="opt"><label>Speed</label>${seg('spd', SPD, c.spd)}</div>` : ''}
  ${!solo && (q.r || [1, 3, 5, 7]).length > 1 ? `<div class="opt"><label>Rounds</label>${seg('rounds', (q.r || [1, 3, 5, 7]).map(r => r === 1 ? 'Just 1' : 'Best of ' + r), c.rounds, q.r || [1, 3, 5, 7])}</div>` : ''}
  <div class="acts"><button class="go lite" data-do="close">Back</button><button class="go red" data-do="play">Play</button></div></div>`; s.firstChild.scrollTop = y;
  s.firstChild.style.animation = y || s.dataset.o ? 'none' : ''; s.dataset.o = 1;
}
const closeSheet = () => { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; delete s.dataset.o; };

/* ---------- playing ---------- */
function play(q, cfg) {
  wake(); closeSheet(); shut(); picked = q; const c = cfg || cfgOf(q); if (lineup(q, DB.seats).length === 1) c.rounds = 1; save();
  $('#home').hidden = true; startMatch(q, DB.seats, c); Ads.bar(); $('#pz').hidden = false; placePause(); native('k1');
}
function placePause() {
  if (!M) return; const p = $('#pz'), k = M.game.k; let x = 25, y = ST + 20; if (k === 'arena') { y = M.hum > 1 && !M.game.side ? VH / 2 : ST + 24; } else if (k === 'split' && M.hum > 1) { x = 200; y = VH / 2; if (M.hum === 2 && M.n > 2) x = M.n === 4 ? 200 : 370; } else if (k !== 'split') y = ST + 27;
  p.style.left = OX + x * SC + 'px'; p.style.top = OY + y * SC + 'px'; p.style.transform = `translate(-50%,-50%) scale(${clamp(SC * .98, .85, 1.6)})`;
}
function toHome() { M = null; paused = false; closeSheet(); for (const k in PT) delete PT[k]; $('#pz').hidden = true; $('#home').hidden = false; shut(); native('k0'); const b = $('#adbar'); b.innerHTML = ''; drawHome(); }
const modal = h => { const d = $('#modal'); d.innerHTML = `<div class="card" role="dialog">${h}</div>`; d.hidden = false; };
const shut = () => { const d = $('#modal'); d.hidden = true; d.innerHTML = ''; };
function pause() { if (!M || M.left || paused) return; paused = true; for (const k in PT) delete PT[k]; for (const p of M.P) { p.hold = false; p.sx = p.sy = p.dir = 0; p.pad = null; } modal(`<div class="res"><h2>Paused</h2><p>${M.game.t}</p></div><div class="stack"><button class="go red" data-do="resume">Keep playing</button><div class="two"><button class="go lite" data-do="restart">Restart</button><button class="go lite" data-do="quit">Quit</button></div></div>${sw('snd', 'Sound', '')}${sw('hap', 'Vibration', '')}`); }
const fmt = s => s >= 60 ? floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0') : s.toFixed(1) + ' s';
onMatchEnd = () => {
  const q = M.game, P = [...M.P].sort((a, b) => b.wins - a.wins || b.pts - a.pts), topw = P[0].wins, win = P.filter(p => p.wins === topw && topw > 0), st = DB.st[q.id] = DB.st[q.id] || { p: 0, w: 0 };
  st.p++; DB.plays++; const hw = M.n > 1 && win.length === 1 && !win[0].bot; if (hw) { st.w++; DB.wins++; } $('#pz').hidden = true; let h = '';
  if (M.n === 1) {
    const ok = M.won.length > 0, kind = q.s1 || 'pts', key = q.id + JSON.stringify(M.o); let v = kind === 'pts' ? P[0].pts : M.t, best = DB.best[key], nb = false;
    if (ok && (best === undefined || (kind === 'pts' ? v > best : v < best))) { nb = best !== undefined; DB.best[key] = best = v; } if (ok) { st.w++; }
    h = `<div class="res"><h2>${ok ? (nb ? 'New best!' : kind === 'pts' ? 'Finished' : 'Solved!') : 'Not this time'}</h2>${ok ? `<div class="num">${kind === 'pts' ? v : fmt(v)}</div>` : ''}<p>${best === undefined ? 'Give it another go.' : 'Best so far: ' + (kind === 'pts' ? best : fmt(best))}</p></div>`;
  } else {
    if (party) for (const p of win) party.score[p.c] = (party.score[p.c] || 0) + (win.length > 1 ? 1 : 2);
    const list = P.map(p => `<div class="rank c${p.c}">${svg(p.c)}${esc(p.name)}${p.bot ? '<small>AI</small>' : ''}<span>${M.rounds > 1 ? p.wins + (p.wins === 1 ? ' win' : ' wins') : win.includes(p) ? 'Winner' : ''}</span></div>`).join('');
    h = `<div class="res"><h2>${win.length === 1 ? esc(win[0].name) + ' wins!' : win.length ? 'It is a tie' : 'A draw'}</h2><p>${q.n}</p></div>${list}`;
  }
  save();
  if (party) {
    party.i++; const done = party.i >= party.list.length, sc = Object.entries(party.score).sort((a, b) => b[1] - a[1]), tot = sc.map(([c, v]) => `<div class="rank c${c}">${svg(c)}${esc(nameOf(+c, DB.seats[c] === '-' ? 'b' : DB.seats[c]))}<span>${v}</span></div>`).join('');
    h = done ? `<div class="res"><h2>${sc.length ? esc(nameOf(+sc[0][0], DB.seats[sc[0][0]] === '-' ? 'b' : DB.seats[sc[0][0]])) + ' takes the party!' : 'Party over'}</h2><p>${party.list.length} games played</p></div>${tot}<div class="stack"><button class="go red" data-do="party">New party</button><button class="go lite" data-do="leave">Home</button></div>` : h + `<div class="sec"><h2>Party score</h2><span>${party.i} of ${party.list.length}</span></div>${tot}<div class="stack"><button class="go red" data-do="nextparty">Next: ${party.list[party.i].n}</button><button class="go lite" data-do="leave">Leave party</button></div>`;
    if (done) party = null;
  } else h += `<div class="stack"><button class="go red" data-do="again">Play again</button><div class="two"><button class="go lite" data-do="tweak">Options</button><button class="go lite" data-do="leave">All games</button></div></div>`;
  modal(h);
};

/* ---------- party mix ---------- */
let pset = { n: 5, k: ['cls', 'act', 'ref', 'spt'] };
function openParty() { modal(`<div class="res" style="text-align:left"><h2>Party mix</h2><p>Random games back to back with one running score.</p></div><div class="opt"><label>How many games</label>${seg('pn', ['3', '5', '10', '20'], pset.n, [3, 5, 10, 20])}</div><div class="opt"><label>What kinds</label><div class="seg">${CATS.map(([k, n]) => `<button data-kind="${k}" class="${pset.k.includes(k) ? 'on' : ''}">${n}</button>`).join('')}</div></div><p class="note">Playing with ${seated() < 2 ? 'you and a bot' : seated() + ' players'}. Change that on the table first.</p><div class="stack"><button class="go red" data-do="startparty">Start the party</button><button class="go lite" data-do="shut">Back</button></div>`); }
function startParty() { if (seated() < 2) DB.seats[1] = 'b'; const n = seated(); let a = GAMES.filter(q => pset.k.includes(q.c) && !q.long && n >= q.p[0] && n <= q.p[1] && q.p[1] > 1); if (!a.length) return say('No games fit that mix. Pick another kind.'); const l = []; while (l.length < pset.n) l.push(...shuf([...a])); party = { list: l.slice(0, pset.n), i: 0, score: {} }; DB.seats.forEach((s, c) => { if (s !== '-') party.score[c] = 0; }); nextParty(); }
const nextParty = () => { const q = party.list[party.i], c = cfgOf(q); play(q, { ...c, rounds: 1 }); };

/* ---------- settings ---------- */
const sw = (k, n, d) => `<div class="li"><div>${n}${d ? `<small>${d}</small>` : ''}</div><button class="sw ${DB.set[k] ? 'on' : ''}" role="switch" aria-checked="${!!DB.set[k]}" aria-label="${n}" data-sw="${k}"></button></div>`;
function settings() {
  modal(`<div class="res" style="text-align:left"><h2>Settings</h2></div>${sw('ads', 'Ads', 'A strip on the home screen and one between matches. Switch off to hide both.')}${AM.on ? `<p class="note">${AM.on === 1 ? 'This copy shows Google’s test ads. Real ones start once the app is in the App Store. ' : ''}<span id="adst">${adStatus()}</span></p>` : ''}${sw('snd', 'Sound', '')}${sw('hap', 'Vibration', '')}
  <div class="opt"><label>Names</label><div class="nm">${[0, 1, 2, 3].map(c => `<input class="c${c}" data-name="${c}" maxlength="10" value="${esc(DB.names[c])}" placeholder="${CN[c]}" aria-label="Name for ${CN[c]}">`).join('')}</div></div>
  <div class="opt"><label>Button size in games</label>${seg('btn', ['Medium', 'Big', 'Huge'], DB.set.btn === undefined ? 1 : DB.set.btn)}</div>
  <div class="opt"><label>Usual AI level</label>${seg('dlv', LV, DB.lv)}</div>
  <p class="note">${DB.plays} matches played, ${DB.wins} won by people. ${GAMES.length} games, all offline. Version 1.1. Fonts: Bagel Fat One and Gabarito, SIL Open Font License.</p>
  <div class="stack"><button class="go red" data-do="shut">Done</button><button class="go lite" data-do="wipe">Clear scores and stats</button></div>`);
  if (AM.on) native('ac');
}
let wipeArm = 0;
const DO = {
  settings, styles, party: () => { M && toHome(); openParty(); }, close: closeSheet, shut: () => { shut(); drawHome(); }, play: () => { party = null; play(picked); }, resume: () => { shut(); paused = false; wake(); }, restart: () => { shut(); play(M.game, M.cfg); }, quit: () => { party = null; toHome(); },
  again: () => Ads.full(() => play(M.game, M.cfg)), tweak: () => { const q = M.game; Ads.full(() => { toHome(); openSheet(q); }); }, leave: () => Ads.full(() => { party = null; toHome(); }), nextparty: () => Ads.full(nextParty), startparty: startParty,
  fav: () => { const f = DB.fav, i = f.indexOf(picked.id); i < 0 ? f.push(picked.id) : f.splice(i, 1); save(); drawSheet(); drawHome(); }, adsoff: () => { DB.set.ads = 0; save(); drawHome(); say('Ads are off. Settings turns them back on.'); },
  wipe: () => { if (Date.now() - wipeArm > 4000) { wipeArm = Date.now(); return say('Tap again to clear every score.'); } DB.st = {}; DB.best = {}; DB.plays = DB.wins = 0; save(); settings(); say('Scores cleared.'); },
};
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) { if (e.target.id === 'sheet') closeSheet(); return; } const d = t.dataset; wake(); if (!t.disabled && t.id !== 'pz') snd('tap');
  if (t.id === 'pz') return pause(); if (d.do) return DO[d.do] && DO[d.do](); if (d.game) { closeSheet(); return openSheet(BY[d.game]); }
  if (d.seat !== undefined) { cycle(+d.seat); hap(0); drawHome(); if (!$('#sheet').hidden) drawSheet(); return; }
  if (d.cat) { cat = d.cat; return drawHome(); } if (d.kind) { const i = pset.k.indexOf(d.kind); i < 0 ? pset.k.push(d.kind) : pset.k.length > 1 && pset.k.splice(i, 1); return openParty(); }
  if (d.sw) { DB.set[d.sw] = DB.set[d.sw] ? 0 : 1; t.classList.toggle('on', !!DB.set[d.sw]); t.setAttribute('aria-checked', !!DB.set[d.sw]); save(); if (d.sw === 'ads' && !M) drawHome(); return; }
  if (d.pack) return choosePack(d.pack);
  if (d.set) { const v = +d.v, k = d.set; if (k === 'pn') { pset.n = v; return openParty(); } if (k === 'dlv') { DB.lv = v; save(); return settings(); } if (k === 'btn') { DB.set.btn = v; save(); return settings(); } const c = DB.cfg[picked.id]; if (k.startsWith('o:')) c.o[k.slice(2)] = v; else c[k] = v; if (k === 'lv') DB.lv = v; save(); drawSheet(); }
});
document.addEventListener('change', e => { const n = e.target.dataset && e.target.dataset.name; if (n !== undefined) { DB.names[n] = e.target.value.trim().slice(0, 10); save(); drawHome(); } });

/* ---------- start ---------- */
function boot() {
  cv = $('#cv'); g = cv.getContext('2d'); layout();
  const P = (n, f) => cv.addEventListener(n, e => { e.preventDefault(); f(e); }, { passive: false });
  P('pointerdown', e => { wake(); pDown(e.pointerId, ...toV(e)); }); P('pointermove', e => pMove(e.pointerId, ...toV(e))); P('pointerup', e => pUp(e.pointerId)); P('pointercancel', e => pUp(e.pointerId));
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) cv.addEventListener(n, e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
  addEventListener('resize', () => { layout(); placePause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); saveNow(); } });
  if (AM.on) { native('al' + liveAds()); const ob = new MutationObserver(() => DB.set.ads && Ads.bar()); for (const k of ['#sheet', '#modal', '#inter']) ob.observe($(k), { attributes: true, attributeFilter: ['hidden'] }); } drawHome(true); requestAnimationFrame(frame); if (window.__SELFTEST) selfTest();
}

/* Run on a simulated iPhone by the build: plays every game with bots, reports problems, then poses for photos. */
async function selfTest() {
  const log = s => native('z' + s), rest = ms => new Promise(r => setTimeout(r, ms)), shot = async (n, ms = 13000) => { log('SHOT ' + n); await rest(ms); }; window.onerror = (m, u, l) => log('ERROR ' + m + ' line ' + l); let bad = 0; await rest(2500); await shot('01-home', 6000);
  if (AM.on) { // ads first: Google's test units, one full video, then the app's own units (a simulator is a test device, so those are safe to ask for)
    const wait = async (n, once) => { for (let i = 0; i < n && (AM.st[0] < 2 || AM.st[2] < 2 || (!once && AM.st[2] === 3)); i++) { await rest(1500); native('ac'); } return 'banner=' + AM.st[0] + ' code=' + AM.st[1] + ' video=' + AM.st[2] + ' code=' + AM.st[3]; };
    log('TEST UNITS ' + await wait(90)); let got = 0; Ads.reward(ok => { got = 1; log('REWARD earned=' + ok); }); for (let i = 0; i < 50 && !got; i++) { await rest(1500); const x = $('#inter .x'); if (x && !x.disabled) { log('PROMO ' + $('#inter .why').textContent); x.click(); } } await shot('after-reward', 5000);
    AM.st = [0, 0, 0, 0]; native('al1'); log('OWN UNITS ' + await wait(60, 1)); native('al0'); // one request each, they belong to a real account
  }
  const end = onMatchEnd; onMatchEnd = () => { };
  for (const q of GAMES) for (const n of new Set([q.p[0], q.p[1]])) { try { QUIET = true; AIT = .05; startMatch(q, range(4, i => i < n ? 'b' : '-'), { lv: 2, spd: 1, rounds: 1, o: cfgOf(q).o }); paused = true; const t = now(); for (let f = 0; f < 60 * 240 && !M.over && now() - t < 600; f++) { step(1 / 60); if (f % 60 === 0) render(); } render(); } catch (e) { bad++; log('ERROR ' + q.id + ' ' + n + ' ' + (e && e.message)); } await rest(0); }
  log('SELFTEST games=' + GAMES.length + ' errors=' + bad); QUIET = false; AIT = 1; onMatchEnd = end; M = null; paused = false; toHome();
  const go = async (id, seats) => { DB.seats = seats; play(BY[id], { ...cfgOf(BY[id]), rounds: 1 }); await rest(4200); paused = true; await shot('g-' + id); shut(); paused = false; };
  await go('whoops', ['h', 'h', 'b', 'b']); await go('slope', ['h', 'h', 'h', 'h']); await go('lanes3', ['h', 'b', '-', '-']); DB.seats = ['h', 'b', '-', '-']; toHome(); log('BANNER height=' + AM.h); await shot('banner'); openSheet(BY.whoops); await shot('sheet'); closeSheet(); settings(); await shot('settings'); shut();
  log('SHOTS done');
}
