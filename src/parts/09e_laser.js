/* =============================================================================
   CAMERA LASER TAG — each player scans the colour of their shirt. The shooter
   aims the phone's crosshair at someone and fires; the colour under the
   crosshair says who was hit. Pass the phone for turns.
   ============================================================================= */
Games.LIST.push({ id: 'laser', name: 'Camera Laser Tag', emoji: '🔫', desc: 'Battle royale with your camera: scan shirt colours, 100 HP each, shrinking zone, last one standing wins.', min: 2 });

GAME_IMPL.laser = function (api) {
  const P = api.players, N = P.length;
  const cols = new Array(N).fill(null);
  let stream = null, turnSec = 45, ammoMax = 8;
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
  api.onCleanup(stopCam);
  const hsv = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]; };
  const dist = (a, b) => { const A = hsv(a), B = hsv(b), dh = Math.min(Math.abs(A[0] - B[0]), 360 - Math.abs(A[0] - B[0])) / 180;
    const sat = Math.min(A[1], B[1]); return dh * 2.2 * sat + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]) * .6; };
  const rgbCss = c => `rgb(${c.map(Math.round).join(',')})`;
  /** average colour in the middle of the camera picture */
  const sample = v => {
    const s = Math.min(v.videoWidth, v.videoHeight) * .09;
    ctx.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4; return [r / n, g / n, b / n];
  };
  const cam = async () => {
    if (stream) return stream;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 } }, audio: false });
    return stream;
  };
  const view = async (host) => {
    const v = host.querySelector('video');
    try { v.srcObject = await cam(); await v.play(); return v; }
    catch (e) {
      host.innerHTML = `<div class="lt-nocam">📷<b>Camera not available</b><small>Allow camera access for this site in your browser settings, then tap Try again.</small><button class="btn gold" id="ltRetry">Try again</button></div>`;
      $('#ltRetry').onclick = () => intro(); return null;
    }
  };
  const scope = `<div class="lt-cam"><video playsinline muted autoplay></video><div class="lt-x"><i></i><i></i><b></b></div><div class="lt-flash"></div><div class="lt-hud" id="ltHud"></div></div>`;
  const intro = () => {
    api.area.innerHTML = `<div class="g-panel lt-wrap" style="text-align:center"><div class="big-letter" style="font-size:3rem">🔫</div>
      <h3 style="color:var(--cream);margin:4px 0">Camera Laser Tag</h3>
      <p class="hint" style="color:rgba(241,230,204,.8)">1. Everyone wears a <b style="color:var(--gold)">different bright colour</b> (red, blue, green, yellow…).<br>2. Scan each player’s shirt.<br>3. Battle royale: everyone has 100 HP. A hit does 25 (critical 40). Zone time shrinks every round. Last one standing wins.</p>
      <h3 style="color:var(--cream);margin:12px 0 6px;font-size:1rem">First zone time</h3>
      <div class="share-chips" id="ltT" style="justify-content:center">${[30, 45, 60, 90].map(n => `<button class="chip ${n === turnSec ? 'on' : ''}" data-t="${n}">${n}s</button>`).join('')}</div>
      <h3 style="color:var(--cream);margin:12px 0 6px;font-size:1rem">Magazine</h3>
      <div class="share-chips" id="ltA" style="justify-content:center">${[5, 8, 12].map(n => `<button class="chip ${n === ammoMax ? 'on' : ''}" data-a="${n}">${n}</button>`).join('')}</div>
      <div class="lt-team">${P.map((p, i) => `<span><i style="background:${cols[i] ? rgbCss(cols[i]) : 'transparent'}"></i>${Util.esc(p)}</span>`).join('')}</div>
      <button class="btn gold xl" id="ltScan" style="margin-top:12px">${cols.every(Boolean) ? 'Rescan colours' : 'Scan shirt colours'}</button>
      ${cols.every(Boolean) ? '<button class="btn gold xl" id="ltGo" style="margin-top:8px">Start the match</button>' : ''}
      <p class="hint" style="color:rgba(241,230,204,.55);font-size:.75rem;margin-top:10px">Play outdoors or in good light. Never aim at eyes, roads or strangers. The camera picture stays on this phone.</p></div>`;
    $('#ltT').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { turnSec = +b.dataset.t; intro(); } };
    $('#ltA').onclick = e => { const b = e.target.closest('[data-a]'); if (b) { ammoMax = +b.dataset.a; intro(); } };
    $('#ltScan').onclick = () => scan(0);
    const g = $('#ltGo'); if (g) g.onclick = start;
  };
  /* ---- scan every player's colour ---- */
  const scan = async i => {
    if (i >= N) { stopCam(); return clash() ; }
    api.turn(i);
    api.area.innerHTML = `<div class="g-panel lt-wrap" style="text-align:center"><p class="lt-msg">Point the circle at <b>${Util.esc(P[i])}</b>’s shirt</p>${scope}
      <div class="lt-live"><i id="ltSw"></i><span id="ltSwT">Hold steady…</span></div>
      <button class="btn gold xl" id="ltCap">Scan ${Util.esc(P[i])}</button></div>`;
    const v = await view(api.area.querySelector('.lt-cam')); if (!v) return;
    const tick = () => { const sw = $('#ltSw'); if (!sw || !v.videoWidth) return; sw.style.background = rgbCss(sample(v)); };
    const iv = api.interval(tick, 200);
    $('#ltCap').onclick = () => { if (!v.videoWidth) return; clearInterval(iv); cols[i] = sample(v); if (navigator.vibrate) navigator.vibrate(30); scan(i + 1); };
  };
  /* warn when two shirts look alike */
  const clash = () => {
    const pairs = [];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (dist(cols[a], cols[b]) < .32) pairs.push(`${P[a]} & ${P[b]}`);
    intro();
    if (pairs.length) UI.toast && UI.toast(`Colours look alike: ${pairs.join(', ')}. Change shirts or rescan.`);
  };
  /* ---- battle royale: HP, eliminations, shrinking zone ---- */
  let hp, kills, dmg, out, round, feed;
  const alive = () => P.map((_, i) => i).filter(i => hp[i] > 0);
  const start = () => { hp = P.map(() => 100); kills = P.map(() => 0); dmg = P.map(() => 0); out = []; round = 1; feed = []; turn(0); };
  const zoneSec = () => Math.max(15, turnSec - (round - 1) * 10);
  const next = k => { const a = alive(); if (a.length <= 1) return finish();
    let n = k + 1; while (n < N && hp[n] <= 0) n++;
    if (n >= N) { round++; n = a[0]; } turn(n); };
  const turn = k => {
    stopCam(); api.turn(k);
    api.area.innerHTML = `<div class="g-panel lt-wrap lt-lobby" style="text-align:center">
      <div class="lt-rnd">ROUND ${round} · ${alive().length} ALIVE</div>
      ${round > 1 ? `<div class="lt-zone">⚠ Zone shrinking — ${zoneSec()}s to fight</div>` : ''}
      <div class="lt-squad">${P.map((p, i) => `<div class="${hp[i] > 0 ? '' : 'ko'}${i === k ? ' me' : ''}"><i style="background:${rgbCss(cols[i])}"></i><span>${Util.esc(p)}</span><b class="lt-hp"><em style="width:${hp[i]}%"></em></b><small>${hp[i] > 0 ? hp[i] + ' HP' : 'ELIMINATED'}</small></div>`).join('')}</div>
      <h3 style="color:var(--cream);margin:14px 0 4px">Pass the phone to <b style="color:#ffb22c">${Util.esc(P[k])}</b></h3>
      <p class="hint" style="color:rgba(241,230,204,.7)">Everyone else — take cover!</p>
      <button class="btn gold xl" id="ltReady">DROP IN</button></div>`;
    $('#ltReady').onclick = () => fight(k);
  };
  const fight = async k => {
    let left = zoneSec(), mag = ammoMax, busy = false, reloading = false;
    const total = left;
    api.area.innerHTML = `<div class="g-panel lt-wrap lt-play" style="text-align:center">
      <div class="lt-cam">${scope.slice(scope.indexOf('<video'), scope.lastIndexOf('</div>'))}
        <div class="lt-top"><span class="lt-pill" id="ltAlive">👥 ${alive().length}</span><div class="lt-comp" id="ltComp"></div><span class="lt-pill" id="ltKills">☠ ${kills[k]}</span></div>
        <div class="lt-feed" id="ltFeed">${feed.slice(-3).map(f => `<div>${f}</div>`).join('')}</div>
        <div class="lt-zbar"><em id="ltZone" style="width:100%"></em></div>
      </div>
      <div class="lt-hudb">
        <div class="lt-me"><span>${Util.esc(P[k])}</span><b class="lt-hp"><em style="width:${hp[k]}%"></em></b></div>
        <div class="lt-ammo"><b id="ltMag">${mag}</b><small>/ ${ammoMax}</small><span id="ltTime">${left}s</span></div>
      </div>
      <div class="lt-ctl"><button class="lt-rl" id="ltRl">RELOAD</button><button class="lt-fire" id="ltFire" aria-label="Fire">FIRE</button><span class="lt-sp"></span></div></div>`;
    const v = await view(api.area.querySelector('.lt-cam')); if (!v) return;
    const hud = $('#ltHud'), fl = api.area.querySelector('.lt-flash');
    // compass strip (turns with the phone where supported)
    const comp = $('#ltComp'), dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    let hd = 0; const drawC = () => { if (!comp) return; let o = ''; for (let d = -60; d <= 60; d += 15) { const a = ((Math.round((hd + d) / 15) * 15) % 360 + 360) % 360; o += `<span>${a % 45 ? '|' : dirs[a / 45]}</span>`; } comp.innerHTML = o + `<i>${Math.round((hd % 360 + 360) % 360)}°</i>`; };
    const ori = e => { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.alpha != null ? 360 - e.alpha : null; if (h != null) { hd = h; drawC(); } };
    window.addEventListener('deviceorientation', ori); drawC();
    const prevClean = () => window.removeEventListener('deviceorientation', ori);
    api.onCleanup(() => { prevClean(); stopCam(); });
    const say = (html, cls) => { hud.innerHTML = html; hud.className = 'lt-hud show ' + cls; };
    let over = false;
    const end = why => { if (over) return; over = true; clearInterval(iv); prevClean(); $('#ltFire').disabled = true; say(`<b>${why}</b>`, 'miss'); api.timeout(() => next(k), 1300); };
    const iv = api.interval(() => { left--; const t = $('#ltTime'); if (t) t.textContent = left + 's'; const z = $('#ltZone'); if (z) z.style.width = (left / total * 100) + '%'; if (left <= 5 && left > 0 && navigator.vibrate) navigator.vibrate(20); if (left <= 0) end('ZONE CLOSED'); }, 1000);
    const reload = () => { if (reloading || mag === ammoMax || over) return; reloading = true; $('#ltMag').textContent = '…'; $('#ltRl').classList.add('on');
      api.timeout(() => { mag = ammoMax; reloading = false; const m = $('#ltMag'); if (m) m.textContent = mag; $('#ltRl').classList.remove('on'); }, 1500); };
    const fire = () => {
      if (busy || over || !v.videoWidth) return;
      if (reloading) return;
      if (mag <= 0) { say('<b>EMPTY</b>Tap reload', 'miss'); return; }
      busy = true; mag--; $('#ltMag').textContent = mag;
      const c = sample(v); let best = -1, bd = 9;
      cols.forEach((cc, i) => { if (i === k || hp[i] <= 0) return; const d = dist(c, cc); if (d < bd) { bd = d; best = i; } });
      const hit = best >= 0 && bd < .3 && hsv(c)[2] > .12;
      fl.className = 'lt-flash ' + (hit ? 'hit' : 'miss');
      if (hit) {
        const crit = Math.random() < .2, d = Math.min(hp[best], crit ? 40 : 25);
        hp[best] -= d; dmg[k] += d; api.add(k, d);
        if (navigator.vibrate) navigator.vibrate(crit ? [60, 30, 120] : [40, 30, 60]);
        if (hp[best] <= 0) {
          kills[k]++; api.add(k, 50); out.unshift(best);
          feed.push(`<b>${Util.esc(P[k])}</b> 🔫 <s>${Util.esc(P[best])}</s>`);
          $('#ltAlive').textContent = '👥 ' + alive().length; $('#ltKills').textContent = '☠ ' + kills[k];
          const f = $('#ltFeed'); if (f) f.innerHTML = feed.slice(-3).map(x => `<div>${x}</div>`).join('');
          say(`<b>ELIMINATED</b>${Util.esc(P[best])} · +50`, 'hit ko');
          if (alive().length <= 1) { busy = false; return end('LAST ONE STANDING'); }
        } else say(`<b>${crit ? 'CRITICAL −' : '−'}${d}</b>${Util.esc(P[best])} · ${hp[best]} HP left`, 'hit');
      } else say('<b>MISS</b>', 'miss');
      api.timeout(() => { fl.className = 'lt-flash'; if (!over) hud.className = 'lt-hud'; busy = false; if (!mag && !over) reload(); }, 600);
    };
    $('#ltFire').onclick = fire; $('#ltRl').onclick = reload;
    api.area.querySelector('.lt-cam').onclick = fire;
  };
  const finish = () => {
    stopCam();
    const a = alive(), order = a.concat(out); // winner first, then last eliminated…
    if (!a.length || a.length > 1) order.sort((x, y) => hp[y] - hp[x] || dmg[y] - dmg[x]);
    const w = order[0];
    api.area.innerHTML = `<div class="g-panel lt-wrap lt-win" style="text-align:center">
      <div class="lt-vic">#1</div><h3>VICTORY</h3><p class="lt-vsub">${Util.esc(P[w])} is the last one standing</p>
      <div class="lt-table"><div class="h"><span>#</span><span>Player</span><span>☠</span><span>DMG</span></div>
      ${order.map((i, n) => `<div class="${n ? '' : 'w'}"><span>${n + 1}</span><span>${Util.esc(P[i])}</span><span>${kills[i]}</span><span>${dmg[i]}</span></div>`).join('')}</div>
      <div class="row" style="justify-content:center;gap:8px;margin-top:14px"><button class="btn gold" id="ltAgain">New match</button><button class="btn ghost-light" id="ltSet">Settings</button></div></div>`;
    $('#ltAgain').onclick = start; $('#ltSet').onclick = intro;
  };
  intro();
};
