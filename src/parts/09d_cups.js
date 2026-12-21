/* =============================================================================
   GOLD COIN CUPS — a coin is shown under one cup, the cups shuffle, then every
   player guesses the numbered cup. Easy / Hard / Nightmare.
   ============================================================================= */
Games.LIST.push({ id: 'cups', name: 'Gold Coin Cups', emoji: '🥇', desc: 'Watch the coin, follow the cup through the shuffle, guess the number. Easy, Hard, Nightmare.', min: 1 });

const CUP_DEFS = `<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="cuMet" x1="0" x2="1"><stop offset="0" stop-color="#3f464c"/><stop offset=".12" stop-color="#7d868d"/><stop offset=".3" stop-color="#e9edf0"/><stop offset=".38" stop-color="#ffffff"/><stop offset=".5" stop-color="#a9b2b9"/><stop offset=".66" stop-color="#d4dadf"/><stop offset=".8" stop-color="#8a939a"/><stop offset="1" stop-color="#2f3539"/></linearGradient>
<linearGradient id="cuShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
<radialGradient id="cuTop" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef1f3"/><stop offset=".9" stop-color="#b9c1c7"/><stop offset="1" stop-color="#8d969d"/></radialGradient>
<linearGradient id="cuLip" x1="0" x2="1"><stop offset="0" stop-color="#2c3236"/><stop offset=".35" stop-color="#c7ced3"/><stop offset=".5" stop-color="#f4f6f7"/><stop offset=".7" stop-color="#9aa3a9"/><stop offset="1" stop-color="#262b2f"/></linearGradient>
<symbol id="cuCup" viewBox="0 0 100 110">
<path d="M22 16 L5 90 A45 13 0 0 0 95 90 L78 16 Z" fill="url(#cuMet)"/>
<path d="M22 16 L5 90 A45 13 0 0 0 95 90 L78 16 Z" fill="url(#cuShade)"/>
<path d="M5 90 A45 13 0 0 0 95 90 L95 94 A45 13 0 0 1 5 94 Z" fill="url(#cuLip)"/>
<path d="M30 20 L21 88" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
<path d="M60 20 L66 90" stroke="#fff" stroke-opacity=".18" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="50" cy="16" rx="28" ry="8.5" fill="url(#cuTop)"/>
<ellipse cx="50" cy="16" rx="28" ry="8.5" fill="none" stroke="#7b848b" stroke-width="1.2"/>
<ellipse cx="46" cy="14.5" rx="14" ry="3" fill="#fff" opacity=".8"/>
</symbol></defs></svg>`;
GAME_IMPL.cups = function (api) {
  const P = api.players, N = P.length;
  const MODES = {
    easy: { name: 'Easy', cups: 3, swaps: 8, ms: 620, multi: 1, pts: 10 },
    hard: { name: 'Hard', cups: 6, swaps: 16, ms: 420, multi: 1, pts: 20 },
    nightmare: { name: 'Nightmare', cups: 9, swaps: 26, ms: 300, multi: 2, pts: 40 }
  };
  let mode = 'easy';
  const slots = n => {
    const cols = n <= 3 ? n : 3, rows = Math.ceil(n / cols), out = [];
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
      out.push({ x: (c + .5 + (cols - inRow) / 2) / cols * 100, y: (r + .5) / rows * 100 }); }
    return { out, rows };
  };
  const intro = () => {
    api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">🥇</div>
      <h3 style="color:var(--cream);margin:4px 0">Keep your eyes on the gold</h3>
      <p class="hint" style="color:rgba(241,230,204,.8)">The coin goes under one cup. The cups shuffle. When they stop, each cup gets a number — ${N > 1 ? 'everyone picks' : 'pick'} the cup with the coin.</p>
      <div class="share-chips" id="cuMode" style="justify-content:center;margin:12px 0">${Object.entries(MODES).map(([k, m]) => `<button class="chip ${k === mode ? 'on' : ''}" data-m="${k}">${m.name}</button>`).join('')}</div>
      <p class="hint" style="color:rgba(241,230,204,.65)">${MODES[mode].cups} cups · ${MODES[mode].swaps} swaps · +${MODES[mode].pts} for a right guess</p>
      <button class="btn gold xl" id="cuGo" style="margin-top:8px">Start</button></div>`;
    $('#cuMode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; intro(); } };
    $('#cuGo').onclick = play;
  };
  const play = () => {
    const M = MODES[mode], { out: S, rows } = slots(M.cups);
    const depth = s => (rows > 1 ? .8 + .2 * s.y / 100 : 1).toFixed(3), zOf = s => Math.round(s.y);
    const coin = Math.floor(Math.random() * M.cups);
    const pos = S.map((_, i) => i); // cup i sits in slot pos[i]
    api.area.innerHTML = `<div class="g-panel cu-wrap"><div class="cu-title">${M.name.toUpperCase()}</div><p class="cu-msg" id="cuMsg">Watch the coin…</p>
      <div class="cu-table"><div class="cu-stage cu-n${M.cups}" id="cuSt" style="aspect-ratio:${3 / rows * (M.cups <= 3 ? .9 : 1.25)}">${CUP_DEFS}
      ${S.map((s, i) => `<div class="cu${i === coin ? ' has' : ''}" data-i="${i}" style="left:${s.x}%;top:${s.y}%;--s:${depth(s)};z-index:${zOf(s)}"><div class="cu-in">${i === coin ? '<i class="cu-coin"></i>' : ''}<div class="cu-body"><svg viewBox="0 0 100 110"><use href="#cuCup"/></svg></div><b class="cu-no"></b><span class="cu-tags"></span></div></div>`).join('')}
      </div></div><div class="cu-foot" id="cuFoot"></div></div>`;
    const st = $('#cuSt'), cups = [...st.querySelectorAll('.cu')], msg = $('#cuMsg'), foot = $('#cuFoot');
    const place = i => { const s = S[pos[i]]; cups[i].style.left = s.x + '%'; cups[i].style.top = s.y + '%'; cups[i].style.zIndex = zOf(s); };
    const lift = (els, up) => els.forEach(c => c.classList.toggle('up', up));
    // 1. show the coin, 2. cover it, 3. shuffle
    api.timeout(() => lift([cups[coin]], true), 400);
    api.timeout(() => { lift([cups[coin]], false); msg.textContent = 'Shuffling…'; }, 2000);
    let k = 0;
    const swap = () => {
      if (k >= M.swaps) return guess();
      k++;
      const free = Util.shuffle(cups.map((_, i) => i)), moves = [];
      for (let m = 0; m < M.multi && free.length >= 2; m++) moves.push([free.pop(), free.pop()]);
      const W = st.clientWidth, H = st.clientHeight;
      moves.forEach(([a, b]) => {
        const A = S[pos[a]], B = S[pos[b]], dx = (B.x - A.x) / 100 * W, dy = (B.y - A.y) / 100 * H;
        const arc = Math.max(24, Math.hypot(dx, dy) * .28);
        const nx = -dy / (Math.hypot(dx, dy) || 1) * arc, ny = dx / (Math.hypot(dx, dy) || 1) * arc;
        const kf = (sx, sy, s) => [{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${sx / 2 + nx * s}px),calc(-50% + ${sy / 2 + ny * s}px)) scale(${1 + .06 * s})` }, { transform: `translate(calc(-50% + ${sx}px),calc(-50% + ${sy}px))` }];
        const opt = { duration: M.ms, easing: 'ease-in-out', fill: 'forwards' };
        cups[a].style.zIndex = 120; cups[b].style.zIndex = 110; [a, b].forEach(i => cups[i].style.setProperty('--d', M.ms + 'ms'));
        cups[a].style.setProperty('--s', depth(B)); cups[b].style.setProperty('--s', depth(A));
        cups[a].animate(kf(dx, dy, 1), opt); cups[b].animate(kf(-dx, -dy, -1), opt);
        [pos[a], pos[b]] = [pos[b], pos[a]];
      });
      api.timeout(() => { moves.flat().forEach(i => { place(i); cups[i].getAnimations().forEach(a => a.cancel()); }); swap(); }, M.ms + 20);
    };
    api.timeout(swap, 2700);
    // number cups by slot (reading order), then everyone guesses
    const guess = () => {
      const noOf = i => pos[i] + 1;
      cups.forEach((c, i) => { c.querySelector('.cu-no').textContent = noOf(i); c.classList.add('num'); });
      const picks = {}; let who = 0;
      const ask = () => {
        api.turn(who);
        msg.innerHTML = N > 1 ? `<b>${Util.esc(P[who])}</b>, which cup has the coin?` : 'Which cup has the coin?';
        foot.innerHTML = N > 1 && who > 0 ? `<button class="btn ghost-light" id="cuLift">Lift the cups now</button>` : '';
        const lb = $('#cuLift'); if (lb) lb.onclick = reveal;
      };
      st.onclick = e => {
        const c = e.target.closest('.cu'); if (!c || st.classList.contains('done')) return;
        const i = +c.dataset.i; picks[who] = i;
        c.querySelector('.cu-tags').insertAdjacentHTML('beforeend', `<em>${Util.esc((P[who] || 'You').slice(0, 6))}</em>`);
        c.classList.add('picked');
        who++; if (who >= N) reveal(); else ask();
      };
      const reveal = () => {
        st.classList.add('done'); foot.innerHTML = '';
        lift([cups[coin]], true); cups.forEach((c, i) => i !== coin && c.classList.add('dim'));
        const win = Object.keys(picks).filter(p => picks[p] === coin).map(Number);
        win.forEach(p => api.add(p, M.pts));
        cups[coin].classList.add('win');
        api.timeout(() => {
          msg.innerHTML = `The coin was under cup <b>${noOf(coin)}</b>`;
          foot.innerHTML = `<p class="hint" style="color:var(--cream);margin:6px 0">${win.length ? (N > 1 ? `✅ ${win.map(p => Util.esc(P[p])).join(', ')} +${M.pts}` : `✅ Sharp eyes! +${M.pts}`) : '😵 Nobody found it.'}</p>
            <div class="row" style="justify-content:center;gap:8px"><button class="btn gold" id="cuAgain">Play again</button><button class="btn ghost-light" id="cuSet">Change mode</button></div>`;
          $('#cuAgain').onclick = play; $('#cuSet').onclick = intro;
        }, 600);
      };
      ask();
    };
  };
  intro();
};
