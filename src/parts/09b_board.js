
/* =============================================================================
   BOARD GAMES — Chess and Ludo. Pass-and-play on one phone, or vs the computer.
   ============================================================================= */

/* ---------- Chess engine (full rules: castling, en passant, promotion, mate, stalemate) ---------- */
const ChessEngine = (() => {
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const RO = [[-1, 0], [1, 0], [0, -1], [0, 1]], BI = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const white = p => p && p === p.toUpperCase(), side = p => (p ? (white(p) ? 'w' : 'b') : null);
  const on = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
  const start = () => ({ b: 'rnbqkbnrpppppppp' .split('').concat(Array(32).fill(''), 'PPPPPPPPRNBQKBNR'.split('')), turn: 'w', castle: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1, half: 0 });
  function attacked(b, sq, by) {
    const r = sq >> 3, f = sq & 7, W = by === 'w';
    const pr = r + (W ? 1 : -1);
    for (const df of [-1, 1]) if (on(pr, f + df) && b[pr * 8 + f + df] === (W ? 'P' : 'p')) return true;
    for (const [dr, df] of KN) if (on(r + dr, f + df) && b[(r + dr) * 8 + f + df] === (W ? 'N' : 'n')) return true;
    for (const [dr, df] of KG) if (on(r + dr, f + df) && b[(r + dr) * 8 + f + df] === (W ? 'K' : 'k')) return true;
    const ray = (dirs, set) => dirs.some(([dr, df]) => { for (let rr = r + dr, ff = f + df; on(rr, ff); rr += dr, ff += df) { const p = b[rr * 8 + ff]; if (p) return side(p) === by && set.includes(p.toLowerCase()); } return false; });
    return ray(RO, 'rq') || ray(BI, 'bq');
  }
  const kingSq = (b, s) => b.indexOf(s === 'w' ? 'K' : 'k');
  const inCheck = (st, s = st.turn) => attacked(st.b, kingSq(st.b, s), s === 'w' ? 'b' : 'w');
  function pseudo(st) {
    const { b, turn: s } = st, out = [], opp = s === 'w' ? 'b' : 'w';
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p || side(p) !== s) continue;
      const t = p.toLowerCase(), r = sq >> 3, f = sq & 7;
      const add = (to, extra) => out.push(Object.assign({ from: sq, to, piece: p, cap: b[to] }, extra));
      if (t === 'p') {
        const d = s === 'w' ? -1 : 1, last = s === 'w' ? 0 : 7, first = s === 'w' ? 6 : 1;
        const push = to => { if ((to >> 3) === last) ['q', 'r', 'b', 'n'].forEach(pr => add(to, { promo: pr })); else add(to); };
        const one = (r + d) * 8 + f;
        if (on(r + d, f) && !b[one]) { push(one); if (r === first && !b[(r + 2 * d) * 8 + f]) add((r + 2 * d) * 8 + f, { dbl: 1 }); }
        for (const df of [-1, 1]) { if (!on(r + d, f + df)) continue; const to = (r + d) * 8 + f + df; if (b[to] && side(b[to]) === opp) push(to); else if (to === st.ep) add(to, { epCap: 1, cap: s === 'w' ? 'p' : 'P' }); }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, df] of (t === 'n' ? KN : KG)) { if (!on(r + dr, f + df)) continue; const to = (r + dr) * 8 + f + df; if (!b[to] || side(b[to]) === opp) add(to); }
        if (t === 'k') {
          const home = s === 'w' ? 60 : 4, K = s === 'w' ? 'K' : 'k', Q = s === 'w' ? 'Q' : 'q';
          if (sq === home && !attacked(b, home, opp)) {
            if (st.castle[K] && !b[home + 1] && !b[home + 2] && b[home + 3] === (s === 'w' ? 'R' : 'r') && !attacked(b, home + 1, opp) && !attacked(b, home + 2, opp)) add(home + 2, { castle: 'k' });
            if (st.castle[Q] && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (s === 'w' ? 'R' : 'r') && !attacked(b, home - 1, opp) && !attacked(b, home - 2, opp)) add(home - 2, { castle: 'q' });
          }
        }
      } else {
        const dirs = t === 'r' ? RO : t === 'b' ? BI : RO.concat(BI);
        for (const [dr, df] of dirs) for (let rr = r + dr, ff = f + df; on(rr, ff); rr += dr, ff += df) { const to = rr * 8 + ff; if (b[to]) { if (side(b[to]) === opp) add(to); break; } add(to); }
      }
    }
    return out;
  }
  function make(st, m) {
    const b = st.b.slice(), s = st.turn, castle = Object.assign({}, st.castle);
    b[m.to] = m.promo ? (s === 'w' ? m.promo.toUpperCase() : m.promo) : m.piece; b[m.from] = '';
    if (m.epCap) b[m.to + (s === 'w' ? 8 : -8)] = '';
    if (m.castle === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
    if (m.castle === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
    if (m.piece === 'K') castle.K = castle.Q = 0; if (m.piece === 'k') castle.k = castle.q = 0;
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(([sq, c]) => { if (m.from === sq || m.to === sq) castle[c] = 0; });
    return { b, turn: s === 'w' ? 'b' : 'w', castle, ep: m.dbl ? (m.from + m.to) / 2 : -1, half: (m.cap || m.piece.toLowerCase() === 'p') ? 0 : st.half + 1 };
  }
  const legal = st => pseudo(st).filter(m => !inCheck(make(st, m), st.turn));
  function insufficient(b) {
    const ps = b.filter(p => p && p.toLowerCase() !== 'k');
    return !ps.length || (ps.length === 1 && 'nb'.includes(ps[0].toLowerCase()));
  }
  function status(st) {
    const ms = legal(st);
    if (!ms.length) return inCheck(st) ? { over: true, winner: st.turn === 'w' ? 'b' : 'w', why: 'Checkmate' } : { over: true, winner: null, why: 'Stalemate' };
    if (insufficient(st.b)) return { over: true, winner: null, why: 'Not enough pieces to mate' };
    if (st.half >= 100) return { over: true, winner: null, why: '50-move rule' };
    return { over: false, check: inCheck(st), moves: ms };
  }
  // Evaluation from White's view: material + simple positional bonuses.
  function evaluate(b) {
    let sc = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p) continue;
      const t = p.toLowerCase(), W = white(p), r = sq >> 3, f = sq & 7, rank = W ? 7 - r : r;
      const centre = 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - f));
      let v = VAL[t];
      if (t === 'p') v += rank * 6 + (f >= 2 && f <= 5 ? rank * 3 : 0);
      else if (t === 'n' || t === 'b') v += centre * 10 - (rank === 0 ? 12 : 0);
      else if (t === 'q') v += centre * 3;
      else if (t === 'k') v += rank === 0 ? 10 : -rank * 8;
      else if (t === 'r' && rank === 6) v += 20;
      sc += W ? v : -v;
    }
    return sc;
  }
  function search(st, depth, alpha, beta, ply) {
    if (depth === 0) { const e = evaluate(st.b); return st.turn === 'w' ? e : -e; }
    const ms = legal(st);
    if (!ms.length) return inCheck(st) ? -100000 + ply : 0;
    ms.sort((a, b) => (b.cap ? VAL[b.cap.toLowerCase()] * 10 - VAL[b.piece.toLowerCase()] : 0) + (b.promo ? 800 : 0) - ((a.cap ? VAL[a.cap.toLowerCase()] * 10 - VAL[a.piece.toLowerCase()] : 0) + (a.promo ? 800 : 0)));
    for (const m of ms) { const v = -search(make(st, m), depth - 1, -beta, -alpha, ply + 1); if (v >= beta) return beta; if (v > alpha) alpha = v; }
    return alpha;
  }
  /** Best move for the side to move. level 1 = easy (random-ish), 2 = medium, 3 = hard (4-ply search). */
  function best(st, level) {
    const ms = legal(st), depth = level === 1 ? 1 : level === 2 ? 2 : 4, noise = level === 1 ? 120 : level === 2 ? 20 : 4;
    let top = null, topV = -Infinity;
    for (const m of ms) { const v = -search(make(st, m), depth - 1, -Infinity, Infinity, 1) + Math.random() * noise; if (v > topV) { topV = v; top = m; } }
    return top;
  }
  return { start, legal, make, status, best, inCheck };
})();

Games.LIST.push(
  { id: 'chess', name: 'Chess', emoji: '♟️', desc: 'Two players on one phone, or play the computer (Easy, Medium, Hard).', min: 1 },
  { id: 'ludo', name: 'Ludo', emoji: '🎲', desc: 'Up to 4 on one phone. Fill any seat with the computer.', min: 1 }
);

Object.assign(GAME_IMPL, {
  /* 7. CHESS */
  chess(api) {
    const G = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, VS = '︎';
    let mode = api.players.length > 1 ? '2p' : 'cpu', level = 2, humanColor = 'w';
    const intro = () => {
      api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">♞</div>
        <div class="share-chips" id="chMode" style="justify-content:center;margin:6px 0 10px"><button class="chip" data-m="2p">👥 2 players, this phone</button><button class="chip" data-m="cpu">🤖 vs Computer</button></div>
        <div id="chCpu"><div class="share-chips" id="chLv" style="justify-content:center;margin-bottom:8px">${['Easy', 'Medium', 'Hard'].map((l, i) => `<button class="chip" data-l="${i + 1}">${l}</button>`).join('')}</div>
        <div class="share-chips" id="chCol" style="justify-content:center;margin-bottom:10px"><button class="chip" data-c="w">Play White</button><button class="chip" data-c="b">Play Black</button></div></div>
        <p class="hint" id="chWho" style="color:rgba(241,230,204,.75)"></p><button class="btn gold xl" id="chGo">Start</button></div>`;
      const sync = () => {
        $$('#chMode .chip').forEach(c => c.classList.toggle('on', c.dataset.m === mode)); $$('#chLv .chip').forEach(c => c.classList.toggle('on', +c.dataset.l === level)); $$('#chCol .chip').forEach(c => c.classList.toggle('on', c.dataset.c === humanColor));
        $('#chCpu').hidden = mode !== 'cpu';
        const [w, b] = names(); $('#chWho').textContent = `White: ${w} · Black: ${b}`;
      };
      $('#chMode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; sync(); } };
      $('#chLv').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { level = +b.dataset.l; sync(); } };
      $('#chCol').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { humanColor = b.dataset.c; sync(); } };
      $('#chGo').onclick = run; sync();
    };
    const cpuName = () => `🤖 Computer (${['Easy', 'Medium', 'Hard'][level - 1]})`;
    const names = () => mode === 'cpu' ? (humanColor === 'w' ? [api.players[0], cpuName()] : [cpuName(), api.players[0]]) : [api.players[0], api.players[1] || 'Player 2'];
    const run = () => {
      const nm = names(); api.setEntities(nm);
      let st = ChessEngine.start(), sel = -1, targets = [], last = null, hist = [], busy = false, info = ChessEngine.status(st), done = false;
      const isCpu = s => mode === 'cpu' && s !== humanColor;
      const flip = mode === 'cpu' && humanColor === 'b';
      api.area.innerHTML = `<div class="g-status" id="chS"></div><div class="ch-cap" id="chTop"></div><div class="ch-board" id="chB"></div><div class="ch-cap" id="chBot"></div>
        <div class="row" style="justify-content:center;gap:8px;margin-top:10px"><button class="btn ghost sm sn-btn" id="chUndo">↶ Undo</button><button class="btn ghost sm sn-btn" id="chNew">↻ New game</button></div>`;
      const caps = { w: [], b: [] };
      const draw = () => {
        const kIdx = info.check ? st.b.indexOf(st.turn === 'w' ? 'K' : 'k') : -1;
        let h = '';
        for (let i = 0; i < 64; i++) {
          const sq = flip ? 63 - i : i, r = sq >> 3, f = sq & 7, p = st.b[sq], tg = targets.find(m => m.to === sq);
          const cls = ['ch-sq', (r + f) % 2 ? 'd' : 'l', sq === sel ? 'sel' : '', tg ? (p || tg.epCap ? 'tgt cap' : 'tgt') : '', last && (last.from === sq || last.to === sq) ? 'last' : '', sq === kIdx ? 'chk' : ''].join(' ');
          h += `<button class="${cls}" data-sq="${sq}" aria-label="${'abcdefgh'[f]}${8 - r}${p ? ' ' + p : ''}">${p ? `<span class="${p === p.toUpperCase() ? 'pw' : 'pb'}">${G[p.toLowerCase()]}${VS}</span>` : ''}</button>`;
        }
        $('#chB').innerHTML = h;
        const capStr = s => caps[s].map(p => G[p.toLowerCase()] + VS).join('');
        $(flip ? '#chBot' : '#chTop').textContent = capStr('b') ? 'Black took: ' + capStr('b') : '';
        $(flip ? '#chTop' : '#chBot').textContent = capStr('w') ? 'White took: ' + capStr('w') : '';
        const who = st.turn === 'w' ? nm[0] : nm[1];
        api.turn(st.turn === 'w' ? 0 : 1);
        $('#chS').textContent = done ? $('#chS').textContent : busy ? `${who} is thinking…` : `${st.turn === 'w' ? 'White' : 'Black'} to move · ${who}${info.check ? ' · Check!' : ''}`;
      };
      const finish = () => {
        done = true;
        const w = info.winner, txt = w ? `${info.why}! ${w === 'w' ? nm[0] : nm[1]} wins` : `Draw · ${info.why}`;
        if (w) api.add(w === 'w' ? 0 : 1, 50); else { api.add(0, 20); api.add(1, 20); }
        draw(); $('#chS').textContent = '🏁 ' + txt;
        api.timeout(() => UI.toast(txt), 200);
      };
      const play = m => {
        hist.push({ st, last, caps: { w: caps.w.slice(), b: caps.b.slice() } });
        if (m.cap) caps[st.turn].push(m.cap);
        st = ChessEngine.make(st, m); last = m; sel = -1; targets = []; info = ChessEngine.status(st);
        if (info.over) return finish();
        draw(); if (isCpu(st.turn)) cpu();
      };
      const cpu = () => {
        busy = true; draw();
        api.timeout(() => { const m = ChessEngine.best(st, level); busy = false; if (m && !done) play(m); }, 350);
      };
      $('#chB').onclick = e => {
        const b = e.target.closest('[data-sq]'); if (!b || busy || done || isCpu(st.turn)) return;
        const sq = +b.dataset.sq, tg = targets.filter(m => m.to === sq);
        if (tg.length) return play(tg.find(m => !m.promo || m.promo === 'q'));
        const p = st.b[sq];
        if (p && (p === p.toUpperCase() ? 'w' : 'b') === st.turn && sq !== sel) { sel = sq; targets = info.moves.filter(m => m.from === sq); }
        else { sel = -1; targets = []; }
        draw();
      };
      $('#chUndo').onclick = () => {
        if (busy || !hist.length) return;
        let n = mode === 'cpu' ? (isCpu(st.turn) || done && isCpu(hist[hist.length - 1].st.turn) ? 1 : 2) : 1;
        n = Math.min(n, hist.length);
        let h; while (n-- > 0) h = hist.pop();
        st = h.st; last = h.last; caps.w = h.caps.w; caps.b = h.caps.b; sel = -1; targets = []; done = false; info = ChessEngine.status(st); draw();
        if (isCpu(st.turn)) cpu();
      };
      $('#chNew').onclick = () => UI.confirm('New game?', 'The current game will be lost.', { ok: 'New game', danger: false }).then(ok => ok && run());
      draw(); if (isCpu(st.turn)) cpu();
    };
    intro();
  },

  /* 8. LUDO */
  ludo(api) {
    const COLORS = [['r', 'Red', '🔴'], ['g', 'Green', '🟢'], ['y', 'Yellow', '🟡'], ['b', 'Blue', '🔵']];
    const START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
    // 52-cell track, clockwise from Red's start. [row, col] on a 15×15 board.
    const TRACK = [];
    const seg = (r0, c0, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r0 + dr * i, c0 + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); TRACK.push([0, 7]); seg(0, 8, 1, 0, 6); seg(6, 9, 0, 1, 6); TRACK.push([7, 14]);
    seg(8, 14, 0, -1, 6); seg(9, 8, 1, 0, 6); TRACK.push([14, 7]); seg(14, 6, -1, 0, 6); seg(8, 5, 0, -1, 6); TRACK.push([7, 0]); TRACK.push([6, 0]);
    const HOME = [[[7, 1], [0, 1]], [[1, 7], [1, 0]], [[7, 13], [0, -1]], [[13, 7], [-1, 0]]];
    const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]], FIN = [[7.5, 6.55], [6.55, 7.5], [7.5, 8.45], [8.45, 7.5]];
    const seats = COLORS.map(() => ({ who: 'off' }));
    const ps = api.players;
    const order = ps.length === 2 ? [0, 2] : [0, 1, 2, 3];
    if (ps.length === 1) { seats[0].who = 'p0'; seats[2].who = 'cpu'; } else order.forEach((s, i) => { if (ps[i] !== undefined) seats[s].who = 'p' + i; });
    const intro = () => {
      const opts = s => `<option value="off" ${s.who === 'off' ? 'selected' : ''}>Empty</option><option value="cpu" ${s.who === 'cpu' ? 'selected' : ''}>🤖 Computer</option>${ps.map((p, i) => `<option value="p${i}" ${s.who === 'p' + i ? 'selected' : ''}>${Util.esc(p)}</option>`).join('')}`;
      api.area.innerHTML = `<div class="g-panel"><div class="big-letter" style="font-size:3rem;text-align:center">🎲</div>
        <p class="hint" style="color:rgba(241,230,204,.75);text-align:center">Pick who sits at each colour. Any seat can be the computer. Pass the phone on your turn.</p>
        ${seats.map((s, i) => `<div class="ld-seat"><span class="ld-dot ${COLORS[i][0]}"></span><b>${COLORS[i][1]}</b><select class="input" data-seat="${i}">${opts(s)}</select></div>`).join('')}
        <div class="err-msg" id="ldErr"></div><button class="btn gold xl block" id="ldGo" style="margin-top:10px">Start</button></div>`;
      $$('[data-seat]').forEach(el => el.onchange = () => { seats[+el.dataset.seat].who = el.value; });
      $('#ldGo').onclick = () => { if (seats.filter(s => s.who !== 'off').length < 2) { $('#ldErr').textContent = 'At least two colours need a player or the computer.'; return; } run(); };
    };
    const run = () => {
      const act = seats.map((s, i) => i).filter(i => seats[i].who !== 'off');
      const label = i => COLORS[i][2] + ' ' + (seats[i].who === 'cpu' ? 'Computer' : ps[+seats[i].who.slice(1)]);
      api.setEntities(act.map(label));
      const pos = COLORS.map(() => [-1, -1, -1, -1]);
      let cur = act[0], dice = 0, sixes = 0, phase = 'roll', movable = [], done = false;
      const isCpu = i => seats[i].who === 'cpu';
      const abs = (i, p) => (START[i] + p) % 52;
      const cellOf = (i, t) => {
        const p = pos[i][t];
        if (p === -1) { const [r0, c0] = YARD[i]; return [r0 + 1.5 + (t >> 1) * 3, c0 + 1.5 + (t & 1) * 3]; }
        if (p === 56) return [FIN[i][0] + (t - 1.5) * .18 * (i % 2 ? 1 : 0), FIN[i][1] + (t - 1.5) * .18 * (i % 2 ? 0 : 1)];
        if (p > 50) { const [[r, c], [dr, dc]] = HOME[i], k = p - 51; return [r + dr * k + .5, c + dc * k + .5]; }
        const [r, c] = TRACK[abs(i, p)]; return [r + .5, c + .5];
      };
      // Board cells
      const kind = (r, c) => {
        for (let i = 0; i < 4; i++) { const [[hr, hc], [dr, dc]] = HOME[i]; for (let k = 0; k < 5; k++) if (hr + dr * k === r && hc + dc * k === c) return COLORS[i][0]; }
        const ti = TRACK.findIndex(([a, b]) => a === r && b === c);
        if (ti >= 0) { const si = START.indexOf(ti); if (si >= 0) return COLORS[si][0] + ' st'; if (SAFE.has(ti)) return 'star'; return ''; }
        return null;
      };
      let cells = '';
      for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) { if (r >= 6 && r <= 8 && c >= 6 && c <= 8) continue; const k = kind(r, c); if (k !== null) cells += `<div class="ld-c ${k}" style="grid-row:${r + 1};grid-column:${c + 1}"></div>`; }
      YARD.forEach(([r, c], i) => { cells += `<div class="ld-yard ${COLORS[i][0]}" style="grid-row:${r + 1}/span 6;grid-column:${c + 1}/span 6"><div></div></div>`; });
      cells += '<div class="ld-mid" style="grid-row:7/span 3;grid-column:7/span 3"></div>';
      api.area.innerHTML = `<div class="g-status" id="ldS"></div><div class="ld-board" id="ldB">${cells}<div id="ldT"></div></div>
        <div class="ld-bar"><button class="ld-die" id="ldDie" aria-label="Roll the dice">🎲</button><span id="ldMsg"></span></div>`;
      const tokensHtml = () => {
        let h = '';
        act.forEach(i => pos[i].forEach((p, t) => {
          let [y, x] = cellOf(i, t);
          if (p >= 0 && p < 56) { const same = []; act.forEach(j => pos[j].forEach((q, u) => { if (q >= 0 && q < 56 && cellOf(j, u).join() === [y, x].join()) same.push(j * 4 + u); })); const k = same.indexOf(i * 4 + t); if (same.length > 1) { x += (k - (same.length - 1) / 2) * .28; } }
          h += `<button class="ld-t ${COLORS[i][0]} ${movable.includes(t) && i === cur && phase === 'move' && !isCpu(i) ? 'can' : ''}" data-t="${i}-${t}" style="left:${x / 15 * 100}%;top:${y / 15 * 100}%" aria-label="${COLORS[i][1]} token ${t + 1}"></button>`;
        }));
        return h;
      };
      const draw = msg => {
        $('#ldT').innerHTML = tokensHtml();
        api.turn(act.indexOf(cur));
        $('#ldS').textContent = done ? $('#ldS').textContent : `Turn: ${label(cur)}`;
        const d = $('#ldDie'); d.className = 'ld-die ' + COLORS[cur][0] + (phase === 'roll' && !isCpu(cur) && !done ? ' ready' : '');
        d.textContent = dice ? '⚀⚁⚂⚃⚄⚅'[dice - 1] + '︎' : '🎲';
        if (msg !== undefined) $('#ldMsg').textContent = msg;
      };
      const canMove = (i, t, v) => { const p = pos[i][t]; return p === -1 ? v === 6 : p < 56 && p + v <= 56; };
      const next = () => { sixes = 0; const k = act.indexOf(cur); cur = act[(k + 1) % act.length]; turn(); };
      const turn = () => {
        if (done) return; phase = 'roll'; dice = 0; movable = [];
        draw(isCpu(cur) ? 'Computer is rolling…' : 'Tap the dice to roll');
        if (isCpu(cur)) api.timeout(roll, 700);
      };
      const roll = () => {
        if (done || phase !== 'roll') return;
        phase = 'rolling'; let n = 0; const d = $('#ldDie'); d.classList.add('spin');
        const tick = api.interval(() => { d.textContent = '⚀⚁⚂⚃⚄⚅'[Math.floor(Math.random() * 6)] + '︎'; if (++n >= 6) { clearInterval(tick); d.classList.remove('spin'); rolled(1 + Math.floor(Math.random() * 6)); } }, 70);
      };
      const rolled = v => {
        dice = v;
        if (v === 6 && ++sixes === 3) { phase = 'wait'; draw('Three sixes in a row! Turn lost.'); return api.timeout(next, 1200); }
        movable = [0, 1, 2, 3].filter(t => canMove(cur, t, v));
        if (!movable.length) { phase = 'wait'; draw(v === 6 ? 'No move possible.' : `Rolled ${v}. No move possible.`); return api.timeout(next, 1000); }
        phase = 'move';
        if (isCpu(cur)) { draw(`Rolled ${v}`); return api.timeout(() => move(cur, choose(cur, v), v), 600); }
        const uniq = new Set(movable.map(t => pos[cur][t]));
        draw(`Rolled ${v}. ${uniq.size === 1 ? '' : 'Tap a glowing token.'}`);
        if (uniq.size === 1) api.timeout(() => phase === 'move' && move(cur, movable[0], v), 450);
      };
      const occupants = (cell, except) => { const out = []; act.forEach(j => { if (j === except) return; pos[j].forEach((q, u) => { if (q >= 0 && q <= 50 && abs(j, q) === cell) out.push([j, u]); }); }); return out; };
      // Computer: prefer finishing, capturing, leaving the yard, safety; avoid danger.
      const choose = (i, v) => {
        let best = movable[0], bestS = -1e9;
        movable.forEach(t => {
          const p = pos[i][t], np = p === -1 ? 0 : p + v; let s = np;
          if (np === 56) s += 120;
          if (p === -1) s += 70;
          if (np > 50 && p <= 50) s += 50;
          if (np <= 50) {
            const cell = abs(i, np);
            if (!SAFE.has(cell) && occupants(cell, i).length) s += 100;
            if (SAFE.has(cell)) s += 25;
            const danger = c => act.some(j => j !== i && pos[j].some(q => q >= 0 && q <= 50 && (c - abs(j, q) + 52) % 52 >= 1 && (c - abs(j, q) + 52) % 52 <= 6));
            if (!SAFE.has(cell) && danger(cell)) s -= 40;
            if (p >= 0 && p <= 50 && !SAFE.has(abs(i, p)) && danger(abs(i, p))) s += 30;
          }
          s += Math.random() * 5;
          if (s > bestS) { bestS = s; best = t; }
        });
        return best;
      };
      const move = (i, t, v) => {
        if (phase !== 'move') return; phase = 'anim'; movable = [];
        const steps = pos[i][t] === -1 ? 1 : v; let k = 0;
        const hop = () => {
          pos[i][t] = pos[i][t] === -1 ? 0 : pos[i][t] + 1; draw();
          if (++k < steps) return api.timeout(hop, 150);
          let extra = v === 6, msg = '';
          const p = pos[i][t];
          if (p <= 50 && !SAFE.has(abs(i, p))) {
            const hit = occupants(abs(i, p), i);
            if (hit.length) { hit.forEach(([j, u]) => { pos[j][u] = -1; }); extra = true; msg = `${COLORS[i][1]} captured ${hit.map(([j]) => COLORS[j][1]).join(' & ')}! `; if (navigator.vibrate) navigator.vibrate(80); }
          }
          if (p === 56) { extra = true; msg += 'Token home! '; api.add(act.indexOf(i), 10); }
          if (pos[i].every(q => q === 56)) {
            done = true; api.add(act.indexOf(i), 50); draw(msg);
            $('#ldS').textContent = `🏆 ${label(i)} wins!`;
            return api.timeout(() => UI.toast(`${label(i)} wins Ludo!`), 200);
          }
          draw(msg + (extra ? 'Bonus roll!' : ''));
          api.timeout(() => { if (extra) turn(); else next(); }, extra ? 700 : 450);
        };
        hop();
      };
      $('#ldDie').onclick = () => { if (!isCpu(cur) && phase === 'roll') roll(); };
      $('#ldT').onclick = e => {
        const b = e.target.closest('[data-t]'); if (!b || phase !== 'move' || isCpu(cur)) return;
        const [i, t] = b.dataset.t.split('-').map(Number);
        if (i === cur && movable.includes(t)) move(i, t, dice);
      };
      turn();
    };
    intro();
  }
});
