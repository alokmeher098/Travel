
/* =============================================================================
   GAMES — six playable prototypes with player selection, scores, restart,
   and "post score to clan chat".
   ============================================================================= */
const GAME_CONTENT = {
  truths: ["What's the most embarrassing thing you've packed for a trip?", "Which trip moment would you relive forever?", "Who in this clan is most likely to miss the train?", "What's your worst travel food experience?", "Which song do you secretly love but never admit?", "What's the silliest thing you've bought on a holiday?", "Have you ever got completely lost on a trip? What happened?", "Which person here would you trust to plan your whole holiday?", "What's one place in India you've lied about visiting?", "What's the longest you've gone without a bath on a trip?", "Who in this group snores the loudest?", "What's your most used excuse to skip a plan?", "Which celebrity would you want as a travel buddy?", "What's the weirdest food you've ever tried?", "Have you ever cried at the end of a trip?", "What's one thing you'd never share on a trip — even food?", "Who here takes the longest to get ready?", "What's the most money you've wasted on a trip?", "Have you ever pretended to know the way when you didn't?", "What's your guilty pleasure snack on long journeys?", "Which childhood holiday do you remember most?", "What's the scariest thing that's happened to you while travelling?", "Who here would survive longest on a deserted island?", "What's one habit of yours that annoys your family?", "What's your most embarrassing photo from a trip?", "If you could live in any Indian city, which would it be and why?", "Have you ever fallen asleep somewhere really odd?", "What's one rule you broke as a kid that your parents still don't know about?", "Who in this clan would make the worst tour guide?", "What's the most touristy thing you secretly enjoyed?", "Have you ever missed a flight, train or bus? Whose fault was it?", "What's your biggest fear when travelling?", "Which hill station is overrated, in your opinion?", "What's the best street food you've ever had, and where?", "Have you ever eaten something you dropped on the floor?", "Who here would you swap phones with for a day?", "What's the strangest thing in your bag right now?", "What's a trip you planned but never went on?", "Which family member do you avoid sitting next to at weddings?", "What's the worst gift you've ever received?", "Have you ever bargained too hard and felt bad afterwards?", "What's one thing you pretend to like for others?", "Which app do you open first in the morning?", "What's your most-played song on this trip?", "Who in this group gives the best advice?", "What's one thing you're really bad at but enjoy anyway?", "Have you ever sung loudly thinking no one could hear?", "What's the most adventurous thing you've done on holiday?", "Which movie always makes you cry?", "What's the last lie you told?", "Who here is most likely to become famous?", "What's one travel item you can't live without?", "What's your worst sunburn or mosquito story?", "Have you ever been scared of a monkey, cow or dog on a trip?", "What would your dream road trip look like?", "What's the most childish thing you still do?", "Who here would you call first in an emergency?", "What's the funniest thing you've overheard on a train?", "Have you ever stalked an ex on social media?", "What's something you've never told anyone in this group?", "Which festival do you enjoy most and why?", "What's your most irrational fear?", "Who in this clan spends the most on shopping?", "What's one thing you'd change about yourself?", "Have you ever laughed at a completely wrong moment?", "What's the oddest job you'd secretly love to try?", "Which beach, mountain or city would you go back to tomorrow?", "What's your worst habit on long drives?", "Who here is the worst at taking photos?", "What's the most trouble you've ever been in at school?", "What's a compliment you still remember?", "If you had to eat one dish for a whole year, what would it be?", "Have you ever forgotten someone's name right after meeting them?", "What's your most embarrassing autocorrect or wrong-chat message?", "Who in this group would you want on your quiz team?", "What's one thing on your bucket list you haven't told anyone?", "What's the longest you've stayed awake?", "Which language would you love to speak fluently?", "What's the worst haircut you've ever had?", "Have you ever pretended to be sick to skip something?"],
  dares: ["Do your best tour-guide intro for this place in 20 seconds.", "Speak only in rhymes until your next turn.", "Do 10 squats while naming 10 Indian states.", "Mimic a railway announcement.", "Sing the first line of any Bollywood song in a classical style.", "Talk like a news anchor about what you ate today.", "Do your best impression of someone in this clan.", "Walk like a model across the room.", "Say the alphabet backwards as fast as you can.", "Speak in a different accent for the next two rounds.", "Do a dramatic slow-motion replay of your last trip photo.", "Dance to a song the group chooses for 20 seconds.", "Hold a plank for 30 seconds.", "Name 10 Indian sweets in 20 seconds.", "Act like an auto-rickshaw driver bargaining a fare.", "Let the group pick a funny pose for your next photo.", "Do your best monkey impression.", "Say a tongue twister three times fast: \"Kacha papad, pakka papad\".", "Give a 30-second speech on why chai is better than coffee.", "Pretend to be a tour guide at the Taj Mahal.", "Do 15 jumping jacks.", "Talk without closing your mouth for the next minute.", "Act out your morning routine without words.", "Sing \"Happy Birthday\" like an opera singer.", "Call out three compliments to the person on your left.", "Balance a book or phone on your head for 30 seconds.", "Speak only in questions until your next turn.", "Do your best villain laugh.", "Name 8 hill stations in 20 seconds.", "Pretend you're stuck in a lift and narrate it.", "Do an advertisement for the snack nearest to you.", "Imitate a famous Bollywood dialogue.", "Walk backwards around the group.", "Make up a short poem about this trip.", "Show the group the last photo in your gallery (skip if private).", "Hum a song and let others guess it.", "Do a cooking-show demo of how to make Maggi.", "Act like a cricket commentator describing someone tying their shoes.", "Speak like a robot for the next two minutes.", "Name 10 rivers of India in 30 seconds.", "Do your best impression of a train horn.", "Pretend to be a waiter and take everyone's order.", "Do a 20-second victory dance.", "Tell a joke — if nobody laughs, tell another.", "Act out a scene from your favourite movie.", "Give someone in the group a 30-second head massage.", "Say \"I love this clan\" in five different languages.", "Pretend to be a weather reporter for today.", "Do a yoga pose and hold it for 20 seconds.", "Name 10 famous forts in India in 30 seconds.", "Act like you've just won an award and give a speech.", "Draw a quick portrait of the person on your right.", "Imitate a street vendor selling bhutta.", "Sing a song using only \"la la la\".", "Do a superhero landing.", "Narrate what everyone is doing like a wildlife documentary.", "Act out how you'd react to seeing snow for the first time.", "Pretend to be a GPS giving everyone directions.", "Do your best impression of a parrot.", "Name 10 Indian dishes that start with \"P\" in 30 seconds.", "Hold a straight face while everyone tries to make you laugh for 30 seconds.", "Act like a cat for the next round.", "Recite a nursery rhyme dramatically.", "Do your best impression of a strict school teacher.", "Spin around five times and walk in a straight line.", "Pretend to sell a souvenir to the group in 20 seconds.", "Speak only in Hindi (or your second language) until your next turn.", "Do a fake TV interview with the person next to you.", "Mime eating the spiciest chilli ever.", "Name every state capital you can in 30 seconds.", "Laugh for 20 seconds without stopping.", "Act out a \"lost luggage\" moment at the airport.", "Whistle a song of the group's choice.", "Pretend to be a statue until someone makes you move.", "Do a dramatic reading of the last message you received (skip if private).", "Make the group laugh within 30 seconds.", "Do an impression of a famous cricketer celebrating.", "Act like you're on a boat in rough water.", "Name 8 animals found in Indian national parks in 20 seconds.", "Give everyone a funny nickname for the rest of the trip."],
  charades: {
    'Movies': ['Sholay', 'Lagaan', '3 Idiots', 'Dangal', 'Queen', 'Zindagi Na Milegi Dobara', 'Dil Chahta Hai', 'Swades', 'Taare Zameen Par', 'Piku', 'Barfi', 'Chak De India', 'Andhadhun', 'Kahaani', 'Bajrangi Bhaijaan', 'Yeh Jawaani Hai Deewani', 'Munna Bhai MBBS', 'Jab We Met', 'Gully Boy', 'English Vinglish'],
    'Places': ['Taj Mahal', 'Gateway of India', 'Hawa Mahal', 'Golden Temple', 'Qutub Minar', 'Marine Drive', 'Charminar', 'India Gate', 'Victoria Memorial', 'Mysore Palace', 'Rann of Kutch', 'Dal Lake'],
    'Actions': ['Bargaining at a market', 'Catching a running bus', 'Paragliding', 'Drinking cutting chai', 'Taking a selfie with a camel', 'River rafting', 'Folding a map', 'Hailing an auto-rickshaw', 'Packing a suitcase', 'Dancing at a baraat']
  },
  antLetters: 'ABCDEGHJKLMNPRSTTYZ'.split('')
};

/* Shuffled deck: never repeats a card until every card has been used (remembered on this device). */
const Deck = {
  KEY: 'envelora.v1.decks',
  draw(name, list) {
    const all = Store.get(this.KEY) || {}; let d = all[name];
    if (!d || !Array.isArray(d.left) || !d.left.length || d.size !== list.length) {
      const idx = list.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      if (d && d.last !== undefined && idx[idx.length - 1] === d.last) idx.unshift(idx.pop());
      d = { left: idx, size: list.length };
    }
    const i = d.left.pop(); d.last = i; all[name] = d; Store.set(this.KEY, all);
    return list[i];
  }
};

const Games = {
  cur: null, players: [], scores: [], entities: null, timers: [], turnIdx: 0, cleanup: null,
  LIST: [
    { id: 'bounce', name: 'Emoji Bounce', emoji: '🎈', desc: 'Tap the bouncing emoji before time runs out.', min: 1 },
    { id: 'arrows', name: 'Snake Arrows', emoji: '🐍', desc: 'Tap snakes to slither them off the board. 3 hearts, up to Nightmare.', min: 1 },
    { id: 'bottle', name: 'Truth or Dare', emoji: '🍾', desc: 'Spin the bottle, pick truth or dare.', min: 2 },
    { id: 'antakshari', name: 'Antakshari', emoji: '🎤', desc: 'Sing a song starting with the letter.', min: 2 },
    { id: 'charades', name: 'Dumb Charades', emoji: '🎭', desc: 'Act it out, team guesses — no talking!', min: 2 },
    { id: 'cards', name: 'Postmark Cards', emoji: '🃏', desc: 'Match colour or value. Empty your hand first. (UNO-inspired, original deck)', min: 1 }
  ],
  open() {
    UI.openOverlay('games', () => this.stop());
    this.renderList();
  },
  stop() { this.timers.forEach(t => { clearTimeout(t); clearInterval(t); cancelAnimationFrame(t); }); this.timers = []; if (this.cleanup) { try { this.cleanup(); } catch (e) { } } this.cleanup = null; },
  defaultPlayers() {
    const c = Chat.clan() || (Auth.user && Clans.listFor(Auth.user.id)[0]);
    if (c) return c.members.map(m => m.name);
    const t = Trips.loadOwn();
    if (t) return t.travellers.map(x => x.name);
    return [Auth.user ? Auth.user.name : 'You', 'Player 2'];
  },
  targetClan() { return Chat.clan() || (Auth.user && Clans.listFor(Auth.user.id)[0]) || null; },
  renderList() {
    this.stop();
    $('#gTitle').textContent = 'Clan Games'; $('#gSub').textContent = 'Nine games for the road';
    const c = this.targetClan();
    $('#gBody').innerHTML = `<div class="g-wrap" style="max-width:760px">
      <p style="color:rgba(241,230,204,.75);text-align:center;margin-bottom:16px">${c ? `Scores can be posted to <b style="color:var(--gold)">${Util.esc(c.name)}</b>` : 'Play now — create a clan to post scores to your group chat.'}</p>
      <div class="game-grid">${this.LIST.map(g => `<button class="game-tile" data-g="${g.id}"><span class="ge">${g.emoji}</span><b>${g.name}</b><span>${g.desc}</span></button>`).join('')}</div></div>`;
    $$('[data-g]', $('#gBody')).forEach(b => b.onclick = () => this.setup(b.dataset.g));
  },
  /* Player selection */
  setup(id) {
    const g = this.LIST.find(x => x.id === id); this.cur = g;
    if (!Nav.has('game')) Nav.open('game', () => { this.renderList(); });
    $('#gTitle').textContent = g.emoji + ' ' + g.name; $('#gSub').textContent = 'Choose players';
    const pool = [...new Set(this.players.length ? [...this.defaultPlayers(), ...this.players] : this.defaultPlayers())];
    const sel = new Set(this.players.length ? this.players : pool);
    const draw = () => {
      $('#gBody').innerHTML = `<div class="g-wrap"><div class="g-panel"><h3>Who's playing?</h3>
        <div class="share-chips" id="gpChips">${pool.map(p => `<button class="chip ${sel.has(p) ? 'on' : ''}" data-p="${Util.esc(p)}">${sel.has(p) ? '✓ ' : ''}${Util.esc(p)}</button>`).join('')}</div>
        <form class="row" id="gpAdd" style="margin-top:12px" autocomplete="off"><input class="input" id="gpName" maxlength="20" placeholder="Add a player"/><button class="btn ghost-light" style="flex:none">${icon('plus', 'sm')}Add</button></form>
        <p class="hint" style="margin:10px 0 0;color:rgba(241,230,204,.6)">${g.id === 'cards' ? 'The first selected player is you; others play as computer opponents.' : g.id === 'charades' ? 'Players are split into two teams.' : `Minimum ${g.min} player${g.min > 1 ? 's' : ''}.`}</p>
        <button class="btn gold block xl" id="gpGo" style="margin-top:14px">Start ${Util.esc(g.name)}</button></div></div>`;
      $$('#gpChips .chip').forEach(b => b.onclick = () => { const p = b.dataset.p; sel.has(p) ? sel.delete(p) : sel.add(p); draw(); });
      $('#gpAdd').onsubmit = e => { e.preventDefault(); const n = $('#gpName').value.trim(); if (!n) return; if (!pool.includes(n)) pool.push(n); sel.add(n); draw(); };
      $('#gpGo').onclick = () => {
        const ps = pool.filter(p => sel.has(p));
        if (ps.length < g.min) return UI.toast(`Select at least ${g.min} players.`, 'err');
        if (ps.length > 12) return UI.toast('Up to 12 players please.', 'err');
        this.players = ps; this.play();
      };
    };
    draw();
  },
  /* Shared game shell */
  play() {
    this.stop();
    const g = this.cur; this.entities = null; this.turnIdx = 0;
    this.scores = this.players.map(() => 0);
    $('#gSub').textContent = this.players.length + ' player' + (this.players.length > 1 ? 's' : '');
    $('#gBody').innerHTML = `<div class="g-wrap">
      <div class="g-panel"><div class="scoreboard" id="gScores"></div></div>
      <div id="gArea"></div>
      <div class="g-actions"><button class="btn ghost" id="gRestart">${icon('restart', 'sm')}Restart</button><button class="btn ghost" id="gPlayers">${icon('users', 'sm')}Players</button><button class="btn gold" id="gPost">${icon('send', 'sm')}Post score</button></div></div>`;
    $('#gRestart').onclick = () => UI.confirm('Restart game?', 'Scores will reset to zero.', { ok: 'Restart', danger: false }).then(ok => ok && this.play());
    $('#gPlayers').onclick = () => { this.stop(); this.setup(g.id); };
    $('#gPost').onclick = () => this.post();
    const api = {
      area: $('#gArea'), players: this.players,
      timeout: (fn, ms) => { const t = setTimeout(fn, ms); this.timers.push(t); return t; },
      interval: (fn, ms) => { const t = setInterval(fn, ms); this.timers.push(t); return t; },
      raf: fn => { const t = requestAnimationFrame(fn); this.timers.push(t); if (this.timers.length > 500) this.timers = this.timers.slice(-200); return t; },
      add: (i, n) => { this.scores[i] = (this.scores[i] || 0) + n; this.renderScores(); },
      turn: i => { this.turnIdx = i; this.renderScores(); },
      setEntities: names => { this.entities = names; this.scores = names.map(() => 0); this.renderScores(); },
      onCleanup: fn => this.cleanup = fn
    };
    this.renderScores();
    GAME_IMPL[g.id](api);
  },
  names() { return this.entities || this.players; },
  renderScores() {
    const el = $('#gScores'); if (!el) return;
    el.innerHTML = this.names().map((n, i) => `<div class="sc ${i === this.turnIdx ? 'turn' : ''}"><b>${this.scores[i] || 0}</b><span>${Util.esc(n)}</span></div>`).join('');
  },
  post() {
    const c = this.targetClan();
    if (!Auth.user) return UI.toast('Log in and create a clan to post scores.', 'info');
    if (!c) return UI.toast('Create a clan first to post scores to chat.', 'info');
    const scores = this.names().map((name, i) => ({ name, score: this.scores[i] || 0 })).sort((a, b) => b.score - a.score);
    Clans.post(c.id, { type: 'score', game: this.cur.name, scores, text: '' });
    UI.toast('Score posted to ' + c.name + '.');
  }
};

/* Individual game implementations. Each receives the shell `api`. */
const GAME_IMPL = {
  /* 1. EMOJI BOUNCE */
  bounce(api) {
    const EMO = ['🎈', '🥥', '🛺', '🐘', '🌶️', '🪁', '☕', '🏝️', '🦚', '🥭'];
    const DUR = 15000; let turn = 0;
    const intro = () => {
      api.turn(turn);
      api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="g-status">${Util.esc(api.players[turn])}'s turn</div><p class="hint" style="color:rgba(241,230,204,.7)">Tap the bouncing emoji as many times as you can in 15 seconds. It speeds up every hit!</p><button class="btn gold xl" id="ebGo">Start</button></div>`;
      $('#ebGo').onclick = run;
    };
    const run = () => {
      api.area.innerHTML = `<div class="timer-bar"><i id="ebT" style="width:100%"></i></div><div class="arena" id="ebA"><button class="bouncer" id="ebB">${Util.pick(EMO)}</button></div>`;
      const A = $('#ebA'), B = $('#ebB'), W = () => A.clientWidth - 58, H = () => A.clientHeight - 58;
      let x = Math.random() * W(), y = Math.random() * H(), sp = 2.6, ang = Math.random() * Math.PI * 2, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp, hits = 0;
      const t0 = performance.now(); let alive = true;
      const step = now => {
        if (!alive || !B.isConnected) return;
        x += vx; y += vy;
        if (x < 0 || x > W()) { vx *= -1; x = Math.max(0, Math.min(W(), x)); }
        if (y < 0 || y > H()) { vy *= -1; y = Math.max(0, Math.min(H(), y)); }
        B.style.transform = `translate(${x}px,${y}px)`;
        const left = Math.max(0, DUR - (now - t0)); $('#ebT').style.width = (left / DUR * 100) + '%';
        if (left <= 0) { alive = false; return end(); }
        api.raf(step);
      };
      B.addEventListener('pointerdown', e => {
        e.preventDefault(); if (!alive) return;
        hits++; api.add(turn, 1);
        const p = document.createElement('span'); p.className = 'pop'; p.textContent = '+1'; p.style.left = x + 20 + 'px'; p.style.top = y + 'px'; A.appendChild(p); setTimeout(() => p.remove(), 700);
        B.textContent = Util.pick(EMO); sp *= 1.08; const a2 = Math.random() * Math.PI * 2; vx = Math.cos(a2) * sp; vy = Math.sin(a2) * sp;
        if (navigator.vibrate) navigator.vibrate(15);
      });
      const end = () => {
        api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="g-status">${Util.esc(api.players[turn])} scored ${hits}!</div></div>`;
        turn++;
        if (turn < api.players.length) api.timeout(intro, 1400);
        else api.timeout(() => { const best = Math.max(...Games.scores); const w = api.players.filter((_, i) => Games.scores[i] === best); api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">🏆</div><div class="g-status">${Util.esc(w.join(' & '))} win${w.length > 1 ? '' : 's'} with ${best}!</div><button class="btn gold" id="ebAgain">Play again</button></div>`; $('#ebAgain').onclick = () => Games.play(); }, 1200);
      };
      api.raf(step);
      api.onCleanup(() => alive = false);
    };
    intro();
  },

  /* 2. ARROW PUZZLE — snake arrows. Tap one: if the way ahead of its head is clear it
     slithers off the board, body following the head. Blocked = lose a heart (3 hearts).
     Solvable by construction: each new snake's exit path is clear of earlier snakes,
     so removing them newest-first always works. */
  arrows(api) {
    const LEVELS = { easy: [8, 'Easy'], hard: [12, 'Hard'], nightmare: [16, 'Nightmare'] };
    const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], NS = 'http://www.w3.org/2000/svg';
    let turn = 0, level = 'hard';
    const gen = N => {
      const occ = Array.from({ length: N }, () => Array(N).fill(-1)), snakes = [];
      let tries = 0, filled = 0;
      const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
      const rayOk = body => {
        const h = body[body.length - 1], p = body[body.length - 2], dx = h[0] - p[0], dy = h[1] - p[1];
        let n = 0;
        for (let x = h[0] + dx, y = h[1] + dy; inB(x, y); x += dx, y += dy, n++) if (occ[y][x] !== -1 || body.some(c => c[0] === x && c[1] === y)) return false;
        // Hard mode: mostly point snakes across the board, not straight off the edge.
        return n >= 3 || Math.random() < (filled > N * N * .7 ? .6 : .15);
      };
      while (filled < N * N * 0.97 && tries++ < N * N * 120) {
        const sx = Math.floor(Math.random() * N), sy = Math.floor(Math.random() * N); if (occ[sy][sx] !== -1) continue;
        const L = 2 + Math.floor(Math.random() ** 1.5 * (N + 2)), body = [[sx, sy]]; let dir = Math.floor(Math.random() * 4);
        while (body.length < L) {
          const [cx, cy] = body[body.length - 1];
          const opts = [dir, dir, dir, (dir + 1) % 4, (dir + 3) % 4].filter(d => { const x = cx + D[d][0], y = cy + D[d][1]; return inB(x, y) && occ[y][x] === -1 && !body.some(c => c[0] === x && c[1] === y); });
          if (!opts.length) break; dir = Util.pick(opts); body.push([cx + D[dir][0], cy + D[dir][1]]);
        }
        if (body.length < 2) continue;
        // Use the longest piece of the walk (either end as head) whose exit is clear.
        let pick = null;
        for (let k = body.length; k >= 2 && !pick; k--) { const a = body.slice(0, k), r = a.slice().reverse(); if (rayOk(a)) pick = a; else if (rayOk(r)) pick = r; }
        if (!pick) continue;
        pick.forEach(([x, y]) => { occ[y][x] = snakes.length; }); snakes.push({ id: snakes.length, body: pick }); filled += pick.length;
      }
      return { occ, snakes };
    };
    const intro = () => {
      api.turn(turn);
      api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="g-status">${Util.esc(api.players[turn])}'s board</div>
        <p class="hint" style="color:rgba(241,230,204,.75)">Tap a snake to send it slithering out the way its arrow points. If another snake is in the way you lose a ❤️. Clear the board before your 3 hearts run out.</p>
        <div class="share-chips" id="snLv" style="justify-content:center;margin:10px 0 14px">${Object.entries(LEVELS).map(([k, [n, l]]) => `<button class="chip ${k === level ? 'on' : ''}" data-lv="${k}">${l} · ${n}×${n}</button>`).join('')}</div>
        <button class="btn gold xl" id="snGo">Start</button></div>`;
      $('#snLv').onclick = e => { const b = e.target.closest('[data-lv]'); if (!b) return; level = b.dataset.lv; $$('#snLv .chip').forEach(c => c.classList.toggle('on', c === b)); };
      $('#snGo').onclick = run;
    };
    const run = () => {
      const N = LEVELS[level][0], { occ, snakes } = gen(N), t0 = Date.now();
      let hearts = 3, left = snakes.length, over = false;
      const mk = (id, c) => `<marker id="${id}" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`;
      api.area.innerHTML = `<div class="sn-top"><span class="g-status" id="snS" style="margin:0"></span><span id="snH" class="sn-hearts"></span></div>
        <div class="g-panel sn-wrap"><svg class="sn-svg" id="snG" viewBox="0 0 ${N} ${N}" role="img" aria-label="Snake arrow puzzle board"><defs>${mk('snC', '#F1E6CC')}${mk('snR', '#ff7a7a')}${mk('snY', '#D4B26A')}</defs></svg></div>
        <div class="row" style="justify-content:center;gap:8px;margin-top:10px"><button class="btn ghost sm sn-btn" id="snHint">💡 Hint (−5)</button><button class="btn ghost sm sn-btn" id="snNew">↻ New board</button></div>`;
      const svg = $('#snG');
      const status = () => { $('#snS').textContent = `${LEVELS[level][1]} · ${left} snake${left === 1 ? '' : 's'} left`; $('#snH').textContent = '❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(3 - Math.max(0, hearts)); };
      const look = (s, cls, m) => { s.el.setAttribute('class', 'sn' + (cls ? ' ' + cls : '')); s.el.setAttribute('marker-end', `url(#${m || 'snC'})`); };
      const draw = (s, pts) => s.el.setAttribute('points', pts.map(([x, y]) => (x + .5).toFixed(2) + ',' + (y + .5).toFixed(2)).join(' '));
      // Points of a snake of length L that has moved `off` cells along `path` (keeps exact corners).
      const along = (path, L, off) => {
        const at = f => { const a = Math.min(Math.floor(f), path.length - 2), t = f - a; return [path[a][0] + (path[a + 1][0] - path[a][0]) * t, path[a][1] + (path[a + 1][1] - path[a][1]) * t]; };
        const out = [at(off)]; for (let i = Math.floor(off) + 1; i < off + L - 1; i++) out.push(path[i]); out.push(at(off + L - 1)); return out;
      };
      const animate = (s, path, from, to, done) => {
        const L = s.body.length, ms = Math.max(220, Math.abs(to - from) * 45), t1 = performance.now();
        const step = now => {
          if (!s.el.isConnected) return;
          const k = Math.min(1, (now - t1) / ms), e = from < to ? k * k * (3 - 2 * k) : k;
          draw(s, along(path, L, from + (to - from) * e));
          if (k < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      };
      const exitInfo = s => {
        const h = s.body[s.body.length - 1], p = s.body[s.body.length - 2], dx = h[0] - p[0], dy = h[1] - p[1], ray = [];
        let x = h[0] + dx, y = h[1] + dy, block = -1;
        for (; x >= 0 && y >= 0 && x < N && y < N; x += dx, y += dy) { if (occ[y][x] !== -1 && occ[y][x] !== s.id) { block = occ[y][x]; break; } ray.push([x, y]); }
        return { ray, block, x, y, dx, dy };
      };
      snakes.forEach(s => { s.el = document.createElementNS(NS, 'polyline'); look(s); draw(s, s.body); svg.appendChild(s.el); });
      status();
      const finish = won => {
        over = true;
        const secs = Math.round((Date.now() - t0) / 1000), bonus = won ? Math.max(0, N * 8 - secs) + hearts * 15 : 0;
        if (bonus) api.add(turn, bonus);
        api.timeout(() => {
          api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">${won ? '🐍' : '💔'}</div><div class="g-status">${won ? `Cleared in ${secs}s · ${hearts} ❤️ left · +${bonus} bonus` : `Out of hearts · ${left} snake${left === 1 ? '' : 's'} left`}</div></div>`;
          turn++;
          if (turn < api.players.length) api.timeout(intro, 1800);
          else api.timeout(() => { const best = Math.max(...Games.scores); api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">🧭</div><div class="g-status">${Util.esc(api.players[Games.scores.indexOf(best)])} solves it best · ${best} pts</div><button class="btn gold" id="apAgain">Play again</button></div>`; $('#apAgain').onclick = () => Games.play(); }, 1600);
        }, 500);
      };
      svg.addEventListener('click', e => {
        if (over) return;
        const r = svg.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
        if (x < 0 || y < 0 || x >= N || y >= N || occ[y][x] === -1) return;
        const s = snakes[occ[y][x]]; if (s.moving) return;
        const { ray, block, x: ex, y: ey, dx, dy } = exitInfo(s), L = s.body.length;
        s.moving = true;
        if (block === -1) {
          s.body.forEach(([bx, by]) => { occ[by][bx] = -1; });
          const path = s.body.concat(ray); for (let i = 0; i <= L; i++) path.push([ex + dx * i, ey + dy * i]);
          left--; api.add(turn, 10); status(); look(s, 'go');
          animate(s, path, 0, path.length - L, () => { s.el.remove(); if (!left && !over) finish(true); });
        } else {
          hearts--; api.add(turn, -3); status(); look(s, 'bad', 'snR'); const b = snakes[block]; look(b, 'blocker', 'snY');
          if (navigator.vibrate) navigator.vibrate(60);
          const path = s.body.concat(ray, [ray.length ? ray[ray.length - 1] : s.body[L - 1]]);
          const back = () => { s.moving = false; look(s); if (b.el.isConnected && !b.moving) look(b); if (hearts <= 0 && !over) finish(false); };
          animate(s, path, 0, Math.max(0, ray.length - .35), () => animate(s, path, Math.max(0, ray.length - .35), 0, back));
        }
      });
      $('#snHint').onclick = () => {
        if (over) return;
        const s = snakes.find(x => x.el.isConnected && !x.moving && exitInfo(x).block === -1); if (!s) return;
        api.add(turn, -5); look(s, 'hint', 'snY'); api.timeout(() => { if (!s.moving) look(s); }, 1400);
      };
      $('#snNew').onclick = run;
    };
    intro();
  },

  /* 3. TRUTH OR DARE — spinning bottle */
  bottle(api) {
    const n = api.players.length; let rot = 0, spinning = false, sel = -1;
    api.area.innerHTML = `<div class="g-panel"><div class="bottle-ring" id="tdR">${api.players.map((p, i) => { const th = i / n * 2 * Math.PI; return `<span class="pn" data-i="${i}" style="left:${50 + 41 * Math.sin(th)}%;top:${50 - 41 * Math.cos(th)}%">${Util.esc(p)}</span>`; }).join('')}<div class="bottle" id="tdB"><div class="neck"></div><div class="body"></div></div></div>
      <div class="g-status" id="tdS">Tap spin — the bottle neck chooses!</div><div id="tdC"></div><button class="btn gold block xl" id="tdSpin" style="margin-top:10px">Spin the bottle</button></div>`;
    const B = $('#tdB');
    $('#tdSpin').onclick = () => {
      if (spinning) return; spinning = true; $('#tdC').innerHTML = ''; $$('.pn', api.area).forEach(x => x.classList.remove('sel'));
      rot += 1080 + Math.floor(Math.random() * 720);
      B.style.transform = `rotate(${rot}deg)`; $('#tdS').textContent = 'Spinning…'; $('#tdSpin').disabled = true;
      api.timeout(() => {
        spinning = false; $('#tdSpin').disabled = false;
        const a = ((rot % 360) + 360) % 360; sel = Math.round(a / (360 / n)) % n;
        $(`.pn[data-i="${sel}"]`, api.area).classList.add('sel'); api.turn(sel);
        $('#tdS').innerHTML = `<b style="color:var(--gold)">${Util.esc(api.players[sel])}</b> — truth or dare?`;
        $('#tdC').innerHTML = `<div class="row"><button class="btn ghost-light" id="tdT">Truth</button><button class="btn gold" id="tdD">Dare</button></div>`;
        const show = kind => {
          const q = Deck.draw(kind, kind === 'truth' ? GAME_CONTENT.truths : GAME_CONTENT.dares);
          $('#tdC').innerHTML = `<div class="td-card"><small style="font-family:var(--sans);letter-spacing:.15em;color:var(--gold-d)">${kind.toUpperCase()}</small><br/>${Util.esc(q)}</div><div class="row" style="margin-top:10px"><button class="btn ghost-light" id="tdNo">Chickened out</button><button class="btn gold" id="tdYes">Done! +1</button></div>`;
          $('#tdYes').onclick = () => { api.add(sel, 1); $('#tdC').innerHTML = ''; $('#tdS').textContent = 'Point scored! Spin again.'; };
          $('#tdNo').onclick = () => { $('#tdC').innerHTML = ''; $('#tdS').textContent = 'No point this time. Spin again!'; };
        };
        $('#tdT').onclick = () => show('truth'); $('#tdD').onclick = () => show('dare');
      }, 3500);
    };
  },

  /* 4. ANTAKSHARI */
  antakshari(api) {
    let turn = 0, letter = Util.pick(GAME_CONTENT.antLetters), left = 30, timer = null;
    const R = 36, C = 2 * Math.PI * R;
    const draw = (msg = '') => {
      api.turn(turn);
      api.area.innerHTML = `<div class="g-panel" style="text-align:center">
        <p style="margin:0;color:rgba(241,230,204,.7)">${Util.esc(api.players[turn])}, sing a song starting with</p>
        <div class="big-letter">${letter}</div>
        <div class="ring-timer"><svg width="84" height="84"><circle cx="42" cy="42" r="${R}" stroke="rgba(255,255,255,.12)" stroke-width="6" fill="none"/><circle id="anC" cx="42" cy="42" r="${R}" stroke="#D4B26A" stroke-width="6" fill="none" stroke-dasharray="${C}" stroke-dashoffset="0" stroke-linecap="round" style="transition:stroke-dashoffset 1s linear"/></svg><b id="anT">${left}</b></div>
        <div class="g-status" style="font-size:.95rem">${Util.esc(msg)}</div>
        <input class="input" id="anSong" placeholder="Song title you sang (optional)" maxlength="60" style="margin:8px 0"/>
        <div class="row"><button class="btn ghost-light" id="anPass">Pass ✗</button><button class="btn gold" id="anOk">Sang it! +1</button></div>
        <p class="hint" style="margin-top:10px;color:rgba(241,230,204,.55)">Next letter = last letter of the song title (if entered).</p></div>`;
      $('#anOk').onclick = () => next(true); $('#anPass').onclick = () => next(false);
    };
    const start = () => {
      left = 30; clearInterval(timer);
      timer = api.interval(() => {
        left--; const t = $('#anT'), c = $('#anC'); if (t) t.textContent = left; if (c) c.style.strokeDashoffset = C * (1 - left / 30);
        if (left <= 0) next(false, true);
      }, 1000);
    };
    const next = (ok, timeout) => {
      clearInterval(timer);
      const song = ($('#anSong') && $('#anSong').value.trim()) || '';
      let msg;
      if (ok) {
        api.add(turn, 1);
        const lastL = (song.match(/[A-Za-z](?=[^A-Za-z]*$)/) || [])[0];
        letter = lastL ? lastL.toUpperCase() : Util.pick(GAME_CONTENT.antLetters);
        msg = `${api.players[turn]} scored!${song ? ' “' + song + '”' : ''}`;
      } else msg = timeout ? `Time's up for ${api.players[turn]}!` : `${api.players[turn]} passed.`;
      turn = (turn + 1) % api.players.length;
      draw(msg); start();
    };
    draw('Tap “Sang it” after singing a line.'); start();
  },

  /* 5. DUMB CHARADES — two teams */
  charades(api) {
    const A = api.players.filter((_, i) => i % 2 === 0), B = api.players.filter((_, i) => i % 2 === 1);
    const teams = [{ name: 'Team ' + (A[0] || 'A').split(' ')[0], m: A, k: 0 }, { name: 'Team ' + (B[0] || 'B').split(' ')[0], m: B, k: 0 }];
    api.setEntities(teams.map(t => t.name));
    let cat = 'Movies', turn = 0, left = 60, timer = null, used = new Set();
    const word = () => { const pool = GAME_CONTENT.charades[cat].filter(w => !used.has(w)); if (!pool.length) used.clear(); const w = Util.pick(pool.length ? pool : GAME_CONTENT.charades[cat]); used.add(w); return w; };
    const ready = () => {
      clearInterval(timer); api.turn(turn);
      const tm = teams[turn], actor = tm.m[tm.k % tm.m.length];
      api.area.innerHTML = `<div class="g-panel" style="text-align:center">
        <div class="share-chips" style="justify-content:center;margin-bottom:10px">${Object.keys(GAME_CONTENT.charades).map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
        <div class="g-status">${Util.esc(tm.name)} — <b style="color:var(--gold)">${Util.esc(actor)}</b> acts</div>
        <p class="hint" style="color:rgba(241,230,204,.65)">Members: ${Util.esc(tm.m.join(', '))}. Hand the phone to the actor only.</p>
        <button class="btn gold xl block" id="chGo">I'm the actor — show my word</button></div>`;
      $$('[data-cat]', api.area).forEach(b => b.onclick = () => { cat = b.dataset.cat; ready(); });
      $('#chGo').onclick = () => act(word());
    };
    const act = w => {
      left = 60;
      api.area.innerHTML = `<div class="g-panel" style="text-align:center">
        <div class="word-card hidden" id="chW"><div><small class="hint">${cat} · tap to reveal / hide</small><div class="w">${Util.esc(w)}</div></div></div>
        <div class="big-letter" id="chT" style="font-size:3rem">${left}</div>
        <div class="row"><button class="btn ghost-light" id="chSkip">Skip / Time up</button><button class="btn gold" id="chOk">Guessed! +1</button></div></div>`;
      $('#chW').onclick = () => $('#chW').classList.toggle('hidden');
      timer = api.interval(() => { left--; const t = $('#chT'); if (t) t.textContent = left; if (left <= 0) { clearInterval(timer); if (navigator.vibrate) navigator.vibrate([80, 60, 80]); Alerts.chime(); $('#chT').textContent = '⏰'; } }, 1000);
      const end = got => { clearInterval(timer); if (got) api.add(turn, 1); teams[turn].k++; turn = 1 - turn; UI.toast(got ? 'Point!' : 'The word was: ' + w, got ? 'ok' : 'info'); ready(); };
      $('#chOk').onclick = () => end(true); $('#chSkip').onclick = () => end(false);
    };
    ready();
  },

  /* 6. POSTMARK CARDS — original UNO-inspired card game (you vs computer players) */
  cards(api) {
    const COLORS = [{ k: 'navy', n: 'Navy', c: '#24466e' }, { k: 'gold', n: 'Gold', c: '#b28a2e' }, { k: 'rose', n: 'Rose', c: '#b0524a' }, { k: 'sage', n: 'Sage', c: '#4b7a59' }];
    const col = k => COLORS.find(x => x.k === k);
    const SYM = { skip: '⦸', rev: '⇄', d2: '+2', wild: '✦' };
    const names = api.players.length > 1 ? api.players.slice() : [api.players[0], 'Envelora Bot'];
    if (api.players.length === 1) api.setEntities(names);
    let deck, pile, hands, top, color, dir, turn, drew, over, msg;
    const build = () => { const d = []; COLORS.forEach(c => { d.push({ c: c.k, v: '0' }); for (let i = 1; i <= 9; i++) d.push({ c: c.k, v: String(i) }, { c: c.k, v: String(i) }); ['skip', 'rev', 'd2'].forEach(v => d.push({ c: c.k, v }, { c: c.k, v })); }); for (let i = 0; i < 4; i++) d.push({ c: null, v: 'wild' }); return Util.shuffle(d).map((x, i) => ({ ...x, id: i })); };
    const draw1 = () => { if (!deck.length) { deck = Util.shuffle(pile); pile = []; if (!deck.length) return null; } return deck.pop(); };
    const playable = cd => cd.v === 'wild' || cd.c === color || cd.v === top.v;
    const nextIdx = (s = 1) => (turn + dir * s + names.length * 4) % names.length;
    const deal = () => {
      deck = build(); pile = []; hands = names.map(() => []); dir = 1; turn = 0; drew = false; over = false;
      for (let r = 0; r < 7; r++) hands.forEach(h => h.push(deck.pop()));
      do { top = deck.pop(); if (top.v === 'wild') { deck.unshift(top); top = null; } } while (!top);
      color = top.c; msg = 'Your turn — match colour or value.'; render();
    };
    const cardHtml = (cd, extra = '') => cd.v === 'wild'
      ? `<button class="pcard wild ${extra}" data-id="${cd.id}"><span class="in"><span class="c1">✦</span><span class="v">✦</span><span class="pm">WILD</span><span class="c2">✦</span></span></button>`
      : `<button class="pcard ${extra}" data-id="${cd.id}" style="--c:${col(cd.c).c}"><span class="in"><span class="c1">${SYM[cd.v] || cd.v}</span><span class="v">${SYM[cd.v] || cd.v}</span><span class="pm">${col(cd.c).n.toUpperCase()}</span><span class="c2">${SYM[cd.v] || cd.v}</span></span></button>`;
    const render = () => {
      api.turn(turn);
      const mine = hands[0], my = turn === 0 && !over;
      api.area.innerHTML = `<div class="g-panel pc-table">
        <div class="opp-row">${names.slice(1).map((n, i) => `<div class="opp ${turn === i + 1 ? 'turn' : ''}"><b>${hands[i + 1].length}</b>${Util.esc(n)}${hands[i + 1].length === 1 ? '<br/><span style="color:var(--gold)">LAST STAMP!</span>' : ''}</div>`).join('')}</div>
        <div class="pile-row"><button class="pcard back" id="pcDraw" aria-label="Draw a card" ${my && !drew ? '' : 'disabled'}><span class="in">${Brand.V}</span></button>${cardHtml(top)}</div>
        <div class="g-status" style="font-size:.98rem">Colour: <span class="cur-color" style="background:${col(color).c}"></span>${col(color).n} · ${dir === 1 ? '↻' : '↺'}<br/><span id="pcMsg">${Util.esc(msg)}</span></div>
        <div id="pcPick"></div>
        <div class="hand" id="pcHand">${mine.map(cd => cardHtml(cd, my && playable(cd) ? 'playable' : my ? 'dim' : '')).join('')}</div>
        ${my && drew ? '<button class="btn ghost-light block" id="pcPass">Pass turn</button>' : ''}
        ${over ? '<button class="btn gold block" id="pcNext">Deal next round</button>' : ''}</div>`;
      if (over) { $('#pcNext').onclick = deal; return; }
      if (!my) return;
      $('#pcDraw').onclick = () => { const cd = draw1(); if (!cd) { msg = 'Deck empty — pass.'; drew = true; return render(); } mine.push(cd); drew = true; msg = playable(cd) ? 'You drew a playable card — play it or pass.' : 'No match drawn. Passing…'; render(); if (!playable(cd)) api.timeout(() => advance(1), 800); };
      $('#pcPass') && ($('#pcPass').onclick = () => advance(1));
      $('#pcHand').onclick = e => {
        const b = e.target.closest('.pcard'); if (!b) return;
        const cd = mine.find(x => x.id === +b.dataset.id); if (!cd || !playable(cd)) { b.classList.add('ap-arrow', 'shake'); setTimeout(() => b.classList.remove('ap-arrow', 'shake'), 360); return; }
        if (cd.v === 'wild') {
          $('#pcPick').innerHTML = `<p class="hint" style="text-align:center;color:var(--cream)">Choose a colour</p><div class="color-pick">${COLORS.map(c => `<button style="background:${c.c}" data-col="${c.k}" aria-label="${c.n}"></button>`).join('')}</div>`;
          $$('[data-col]', api.area).forEach(x => x.onclick = () => play(0, cd, x.dataset.col));
        } else play(0, cd);
      };
    };
    const play = (pi, cd, chosen) => {
      const h = hands[pi]; h.splice(h.indexOf(cd), 1); pile.push(top); top = cd; color = cd.v === 'wild' ? chosen : cd.c;
      const who = pi === 0 ? 'You' : names[pi];
      msg = `${who} played ${cd.v === 'wild' ? 'Wild → ' + col(color).n : col(cd.c).n + ' ' + (SYM[cd.v] || cd.v)}.`;
      if (!h.length) { over = true; api.add(pi, 1); msg = `🏆 ${pi === 0 ? 'You win' : names[pi] + ' wins'} this round!`; Alerts.chime(); turn = pi; return render(); }
      if (h.length === 1) msg += ` ${who === 'You' ? 'You call' : who + ' calls'} LAST STAMP!`;
      let step = 1;
      if (cd.v === 'skip') { step = 2; msg += ` ${names[nextIdx()]} is skipped.`; }
      if (cd.v === 'rev') { if (names.length === 2) step = 2; else dir *= -1; msg += ' Direction reversed.'; }
      if (cd.v === 'd2') { const v = nextIdx(); for (let i = 0; i < 2; i++) { const x = draw1(); x && hands[v].push(x); } step = 2; msg += ` ${v === 0 ? 'You draw' : names[v] + ' draws'} 2 and is skipped.`; }
      advance(step);
    };
    const advance = step => { turn = nextIdx(step); drew = false; render(); if (turn !== 0 && !over) api.timeout(bot, 1000); };
    const bot = () => {
      if (over || turn === 0) return;
      const h = hands[turn];
      const opts = h.filter(playable).sort((a, b) => (a.v === 'wild') - (b.v === 'wild') || (isNaN(b.v) - isNaN(a.v)));
      const best = () => { const cnt = {}; h.forEach(x => x.c && (cnt[x.c] = (cnt[x.c] || 0) + 1)); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 'navy'; };
      if (opts.length) return play(turn, opts[0], best());
      const cd = draw1(); if (cd) h.push(cd);
      if (cd && playable(cd)) return play(turn, cd, best());
      msg = `${names[turn]} drew a card and passed.`; advance(1);
    };
    deal();
  }
};
