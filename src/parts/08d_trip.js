
/* =============================================================================
   TRIP EXTRAS for clan members (the paid part of the app):
   • Steps    — pedometer from the phone's motion sensor while the app is open.
   • Stories  — history of nearby monuments, forts, lakes… from Wikipedia, with
                photos, 13 languages and read-aloud (phone's text-to-speech).
   ============================================================================= */

/* ---------- STEPS ---------- */
const Steps = {
  on: false, avg: 9.8, sm: 9.8, armed: true, last: 0, pending: 0, GOAL: 8000,
  key(uid) { return 'envelora.v1.steps.' + uid; },
  data(uid) { return Store.get(this.key(uid), {}) || {}; },
  today(uid) { return this.data(uid)[Util.ymd(new Date())] || 0; },
  tripTotal(uid, t) { const d = this.data(uid); let n = 0; for (let x = t.start; x <= t.end; x = Util.addDays(x, 1)) n += d[x] || 0; return n; },
  async start() {
    if (this.on) return true;
    if (!('DeviceMotionEvent' in window)) { UI.toast('This phone/browser has no motion sensor access.', 'err'); return false; }
    // iPhone asks for motion access; on Android this may not exist or may resolve without a prompt.
    let denied = false;
    if (typeof DeviceMotionEvent.requestPermission === 'function') { try { denied = (await DeviceMotionEvent.requestPermission()) === 'denied'; } catch (e) { } }
    if (denied) { UI.toast('Motion access was not allowed. Turn on Motion & Orientation access in your browser settings.', 'err'); return false; }
    this.got = false;
    this.h = this.h || (e => { this.got = true; this.sample(e); });
    setTimeout(() => { if (this.on && !this.got) UI.toast('No motion data from this phone yet. Walk a few steps; if it stays at 0, allow Motion sensors for this site.', 'info'); }, 4000);
    addEventListener('devicemotion', this.h); this.on = true; Store.set('envelora.v1.stepsOn', 1);
    return true;
  },
  stop() { if (this.h) removeEventListener('devicemotion', this.h); this.on = false; this.flush(); Store.set('envelora.v1.stepsOn', 0); },
  /** Simple peak detector on smoothed acceleration magnitude (with hysteresis). */
  sample(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    const m = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z), now = Date.now();
    this.sm = this.sm * .75 + m * .25; this.avg = this.avg * .98 + m * .02;
    const d = this.sm - this.avg;
    if (this.armed && d > 1.15 && now - this.last > 280) { this.armed = false; this.last = now; this.step(); }
    else if (d < .35) this.armed = true;
  },
  step(n = 1) {
    if (!Auth.user) return;
    this.pending += n; if (this.pending >= 5) this.flush();
    const el = $('#stpToday'); if (el) this.paint();
  },
  flush() {
    if (!this.pending || !Auth.user) return;
    const d = this.data(Auth.user.id), k = Util.ymd(new Date()); d[k] = (d[k] || 0) + this.pending; this.pending = 0; Store.set(this.key(Auth.user.id), d);
  },
  fmt(n) { return Math.round(n).toLocaleString('en-IN'); },
  paint() {
    const u = Auth.user; if (!u || !$('#stpToday')) return;
    const today = this.today(u.id) + this.pending, pct = Math.min(1, today / this.GOAL);
    $('#stpToday').textContent = this.fmt(today);
    $('#stpRing').style.setProperty('--p', pct);
    $('#stpKm').textContent = (today * .00075).toFixed(2) + ' km';
    $('#stpKcal').textContent = this.fmt(today * .04) + ' kcal';
    $('#stpState').textContent = this.on ? 'Counting · keep the app open' : 'Paused';
    $('#stpBtn').textContent = this.on ? '❚❚ Pause counting' : '▶ Start counting';
  },
  open(c) {
    const u = Auth.user, t = c.trip; this.flush();
    const days = []; for (let x = t.start; x <= t.end; x = Util.addDays(x, 1)) days.push(x);
    const mine = this.data(u.id), max = Math.max(1, ...days.map(x => mine[x] || 0));
    const board = c.members.map(m => ({ name: m.name, me: m.accountId === u.id, n: m.accountId ? this.tripTotal(m.accountId, t) : 0 })).sort((a, b) => b.n - a.n);
    UI.sheet('🚶 Trip steps', `
      <div class="stp-hero"><div class="stp-ring" id="stpRing"><div><b id="stpToday">0</b><span>steps today</span></div></div>
        <div class="stp-side"><div><small>Distance</small><b id="stpKm"></b></div><div><small>Burned</small><b id="stpKcal"></b></div><div><small>Goal</small><b>${this.fmt(this.GOAL)}</b></div></div></div>
      <p class="hint" id="stpState" style="text-align:center;margin:6px 0"></p>
      <button class="btn gold block" id="stpBtn"></button>
      <div class="stp-total"><span>Whole trip so far</span><b>${this.fmt(this.tripTotal(u.id, t))} steps · ${(this.tripTotal(u.id, t) * .00075).toFixed(1)} km</b></div>
      <h3 class="stp-h">Day by day</h3>
      <div class="stp-days">${days.map((x, i) => `<div class="${x === Util.ymd(new Date()) ? 'on' : ''}"><i style="height:${Math.max(3, (mine[x] || 0) / max * 100)}%"></i><b>${mine[x] ? (mine[x] >= 1000 ? (mine[x] / 1000).toFixed(1) + 'k' : mine[x]) : '–'}</b><span>D${i + 1}</span></div>`).join('')}</div>
      <h3 class="stp-h">Clan leaderboard</h3>
      <ol class="stp-board">${board.map((b, i) => `<li class="${b.me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span><b>${Util.esc(b.name)}${b.me ? ' (you)' : ''}</b><em>${this.fmt(b.n)}</em></li>`).join('')}</ol>
      <form class="stp-sync" id="stpSync" autocomplete="off"><label for="stpIn">Walked with the app closed? Enter today's total from your phone's health app (Google Fit, Samsung Health, Apple Health):</label>
        <div class="row" style="gap:8px"><input class="input" id="stpIn" type="number" inputmode="numeric" min="0" max="100000" placeholder="e.g. 9500"/><button class="btn soft" style="flex:none">Update</button></div></form>
      <button class="btn soft block" id="stpPost">${icon('send', 'sm')}Share today's steps in the chat</button>
      <p class="hint" style="font-size:.78rem;margin-top:10px">Steps are counted by your phone's motion sensor while Envelora is open (screen can be dimmed, phone in your pocket). When the app is closed your browser can't count, so use your phone's health app numbers above. Automatic background counting will come with the installable app (Google Health Connect / Apple Health). The leaderboard shows members who use this device; it syncs across phones once the online backend is connected.</p>`, body => {
      $('#stpBtn', body).onclick = async () => { if (this.on) this.stop(); else if (await this.start()) UI.toast('Step counting on. Keep the app open while you walk.'); this.paint(); };
      $('#stpSync', body).onsubmit = e => {
        e.preventDefault(); const n = Math.round(+$('#stpIn', body).value);
        if (!(n > 0) || n > 100000) return UI.toast('Enter a step count between 1 and 1,00,000.', 'err');
        this.flush(); const d = this.data(u.id), k = Util.ymd(new Date());
        if (n <= (d[k] || 0)) return UI.toast(`Today already has ${this.fmt(d[k])} steps. Enter a bigger number from your health app.`, 'info');
        d[k] = n; Store.set(this.key(u.id), d); UI.toast(`Today set to ${this.fmt(n)} steps.`); this.open(Clans.get(c.id));
      };
      $('#stpPost', body).onclick = () => { this.flush(); const n = this.today(u.id); Clans.post(c.id, { type: 'text', text: `🚶 Walked ${this.fmt(n)} steps today (${(n * .00075).toFixed(1)} km)` }); UI.toast('Posted to the clan chat.'); Chat.renderMessages && Chat.renderMessages(); };
      this.paint();
    });
  }
};
// Resume counting after a reload when the browser allows it without a tap (Android).
if (Store.get('envelora.v1.stepsOn') && typeof (window.DeviceMotionEvent || {}).requestPermission !== 'function') setTimeout(() => Steps.start(), 1500);
addEventListener('pagehide', () => Steps.flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) Steps.flush(); });

/* ---------- PLACE STORIES ---------- */
const Stories = {
  LANGS: [['en', 'English', 'en-IN'], ['hi', 'हिन्दी Hindi', 'hi-IN'], ['bn', 'বাংলা Bengali', 'bn-IN'], ['mr', 'मराठी Marathi', 'mr-IN'], ['te', 'తెలుగు Telugu', 'te-IN'], ['ta', 'தமிழ் Tamil', 'ta-IN'],
    ['gu', 'ગુજરાતી Gujarati', 'gu-IN'], ['kn', 'ಕನ್ನಡ Kannada', 'kn-IN'], ['ml', 'മലയാളം Malayalam', 'ml-IN'], ['pa', 'ਪੰਜਾਬੀ Punjabi', 'pa-IN'], ['or', 'ଓଡ଼ିଆ Odia', 'or-IN'], ['as', 'অসমীয়া Assamese', 'as-IN'], ['ur', 'اردو Urdu', 'ur-IN']],
  UI_TXT: { en: ['Listen', 'Pause', 'Stop', 'History & story'], hi: ['सुनें', 'रोकें', 'बंद करें', 'इतिहास और कहानी'], bn: ['শুনুন', 'থামান', 'বন্ধ', 'ইতিহাস ও কাহিনি'], mr: ['ऐका', 'थांबा', 'बंद', 'इतिहास आणि कथा'], te: ['వినండి', 'ఆపు', 'ముగించు', 'చరిత్ర'], ta: ['கேளுங்கள்', 'இடைநிறுத்து', 'நிறுத்து', 'வரலாறு'], gu: ['સાંભળો', 'થોભો', 'બંધ', 'ઇતિહાસ'], kn: ['ಕೇಳಿ', 'ವಿರಾಮ', 'ನಿಲ್ಲಿಸಿ', 'ಇತಿಹಾಸ'], ml: ['കേൾക്കൂ', 'നിർത്തൂ', 'അവസാനിപ്പിക്കൂ', 'ചരിത്രം'], pa: ['ਸੁਣੋ', 'ਰੋਕੋ', 'ਬੰਦ', 'ਇਤਿਹਾਸ'], or: ['ଶୁଣନ୍ତୁ', 'ଅଟକାନ୍ତୁ', 'ବନ୍ଦ', 'ଇତିହାସ'], as: ['শুনক', 'ৰখক', 'বন্ধ', 'ইতিহাস'], ur: ['سنیں', 'روکیں', 'بند', 'تاریخ'] },
  KEY: 'envelora.v1.storyLang', LANDMARK: /fort|palace|temple|mandir|masjid|mosque|church|cathedral|basilica|gurudwara|gurdwara|monastery|gompa|stupa|lake|beach|waterfall|falls|cave|museum|monument|memorial|tomb|mausoleum|minar|gate|garden|park|sanctuary|national park|dam|hill|peak|island|ghat|step ?well|baori|haveli|ruins|heritage|mahal|qila|darwaza|bridge|lighthouse|valley|river/i,
  lang() { return Store.get(this.KEY) || 'en'; },
  t(i) { return (this.UI_TXT[this.lang()] || this.UI_TXT.en)[i]; },
  // Wikipedia asks apps to identify themselves; browsers can't set User-Agent, so Api-User-Agent is used.
  UA: { 'Api-User-Agent': 'Envelora/1.0 (https://alokmeher098.github.io/Travel/envelora/)' },
  /** keep credits of the last stories read (shown on the Photo credits page) */
  remember(c) { const l = (Store.get('envelora.v2.storyCredits', []) || []).filter(x => x.url !== c.url); l.unshift(c); Store.set('envelora.v2.storyCredits', l.slice(0, 20)); },
  api(lang, params) { return fetch(`https://${lang}.wikipedia.org/w/api.php?format=json&origin=*&` + new URLSearchParams(params), { headers: this.UA }).then(r => r.json()); },
  /** Look up author + license for image files; drop non-free (fair-use) and unlicensed files. */
  async licensed(files, width = 900) {
    if (!files.length) return [];
    const j = await this.api('en', { action: 'query', titles: files.join('|'), prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: width, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|NonFree|Restrictions' }).catch(() => null);
    const pages = j && j.query ? Object.values(j.query.pages) : [], strip = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
    const norm = t => (t || '').replace(/_/g, ' ');
    return files.map(f => pages.find(p => norm(p.title) === norm(f) || (j.query.normalized || []).some(n => norm(n.from) === norm(f) && n.to === p.title))).filter(p => p && p.imageinfo && p.imageinfo[0]).map(p => {
      const ii = p.imageinfo[0], m = ii.extmetadata || {}, v = k => m[k] && m[k].value;
      const lic = strip(v('LicenseShortName')), nonfree = String(v('NonFree') || '').toLowerCase() === 'true';
      if (nonfree || !lic || /fair use|non-free/i.test(lic)) return null;
      return { src: ii.thumburl || ii.url, w: ii.width || 0, h: ii.height || 0, file: p.title, page: ii.descriptionurl, author: strip(v('Artist')).slice(0, 80) || 'Unknown author', lic, licUrl: v('LicenseUrl') || '' };
    }).filter(Boolean);
  },
  open(c) {
    this.c = c; this.stopSpeech();
    UI.openOverlay('story', () => this.stopSpeech());
    $('#syTitle').textContent = 'Place stories'; $('#sySub').textContent = 'History of the places around you';
    this.home();
  },
  langSelect() { return `<label class="sy-lang">🌐 <select id="syLang" aria-label="Language">${this.LANGS.map(([k, l]) => `<option value="${k}" ${k === this.lang() ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`; },
  bindLang(cb) { $('#syLang').onchange = e => { Store.set(this.KEY, e.target.value); this.stopSpeech(); cb(); }; },
  home() {
    this.stopSpeech();
    const g = guideFor(this.c.trip.destination), tops = g ? g.attractions.slice(0, 6).map(a => a[0]).filter(n => !/^Top sights in /.test(n)) : [];
    $('#syBody').innerHTML = `${this.langSelect()}
      <button class="btn gold block" id="syNear">📍 Find famous places near me</button>
      <label class="sy-watch"><input type="checkbox" id="syWatch" ${this.watchId != null ? 'checked' : ''}/> Tell me when I reach a monument, fort, lake or other famous place</label>
      <form class="row" id="sySearchF" style="gap:8px;margin:12px 0" autocomplete="off"><input class="input" id="sySearch" placeholder="Search any place, e.g. Hawa Mahal"/><button class="btn soft" style="flex:none">Search</button></form>
      ${tops.length ? `<h3 class="sy-h">On your ${Util.esc(this.c.trip.destination)} trip</h3><div class="share-chips" id="syTops">${tops.map(n => `<button class="chip" data-q="${Util.esc(n.replace(/\s*\(.*\)/, ''))}">${Util.esc(n)}</button>`).join('')}</div>` : ''}
      <div id="syList"></div>
      <p class="hint sy-credit">Read-aloud uses your phone's voices; add Indian-language voices in your phone's Text-to-speech settings.</p>`;
    this.bindLang(() => this.home());
    $('#syNear').onclick = () => this.near();
    $('#syWatch').onchange = e => e.target.checked ? this.watch() : this.unwatch();
    $('#sySearchF').onsubmit = e => { e.preventDefault(); const q = $('#sySearch').value.trim(); if (q) this.search(q); };
    const tp = $('#syTops'); if (tp) tp.onclick = e => { const b = e.target.closest('[data-q]'); if (b) this.search(b.dataset.q, true); };
  },
  pos() { return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('nogeo')); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); }); },
  dist(a, b, c, d) { const R = 6371e3, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); },
  async geo(lat, lon, radius = 10000) {
    const j = await this.api('en', { action: 'query', generator: 'geosearch', ggscoord: lat + '|' + lon, ggsradius: radius, ggslimit: 40, prop: 'pageimages|coordinates|description', piprop: 'thumbnail', pithumbsize: 160 });
    return Object.values((j.query && j.query.pages) || {}).filter(p => p.coordinates).map(p => ({ title: p.title, desc: p.description || '', thumb: p.thumbnail && p.thumbnail.source, m: this.dist(lat, lon, p.coordinates[0].lat, p.coordinates[0].lon) }))
      .filter(p => this.LANDMARK.test(p.title + ' ' + p.desc)).sort((a, b) => a.m - b.m);
  },
  async near() {
    const L = $('#syList'); L.innerHTML = '<p class="hint">Finding where you are…</p>';
    try {
      const c = await this.pos(); L.innerHTML = '<p class="hint">Looking for famous places within 10 km…</p>';
      this.list(await this.geo(c.latitude, c.longitude), 'Famous places near you');
    } catch (e) { L.innerHTML = `<p class="hint">${e && e.code === 1 ? 'Location is off. Allow location for Envelora, or search a place above.' : 'Could not load places right now (no internet, or blocked in this preview).'}</p>`; }
  },
  /** Search: exact title → titles starting with the words → full text (as typed, then + India). */
  async search(q, open) {
    const L = $('#syList'); L.innerHTML = '<p class="hint">Searching…</p>';
    try {
      const strip = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent; };
      const [ex, pre, ft, fti] = await Promise.all([
        this.api('en', { action: 'query', titles: q, redirects: 1 }).catch(() => null),
        this.api('en', { action: 'query', list: 'prefixsearch', pssearch: q, pslimit: 6 }).catch(() => null),
        this.api('en', { action: 'query', list: 'search', srsearch: q, srlimit: 10, srprop: 'snippet' }).catch(() => null),
        this.api('en', { action: 'query', list: 'search', srsearch: q + ' India', srlimit: 10, srprop: 'snippet' }).catch(() => null)
      ]);
      if (!ex && !pre && !ft && !fti) throw new Error('offline');
      const out = [], seen = new Set(), add = (title, snip) => { if (!title || seen.has(title)) return; seen.add(title); out.push({ title, snip: snip ? strip(snip) : '' }); };
      Object.values((ex && ex.query && ex.query.pages) || {}).forEach(p => { if (!('missing' in p) && !('invalid' in p)) add(p.title); });
      ((pre && pre.query && pre.query.prefixsearch) || []).forEach(p => add(p.title));
      const fts = [].concat((ft && ft.query && ft.query.search) || [], (fti && fti.query && fti.query.search) || []);
      const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 2);
      // full-text hits whose title or snippet mention every word come first
      fts.sort((a, b) => { const sc = x => words.filter(w => (x.title + ' ' + strip(x.snippet)).toLowerCase().includes(w)).length; return sc(b) - sc(a); }).forEach(p => add(p.title, p.snippet));
      const top = out.slice(0, 10);
      if (top.length) {
        const info = await this.api('en', { action: 'query', titles: top.map(x => x.title).join('|'), prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: 160, redirects: 1 }).catch(() => null);
        const pages = Object.values((info && info.query && info.query.pages) || {});
        top.forEach(x => { const p = pages.find(y => y.title === x.title); if (p) { x.desc = p.description || ''; x.thumb = p.thumbnail && p.thumbnail.source; } x.desc = x.desc || (x.snip ? x.snip.slice(0, 90) + '…' : ''); });
      }
      this.query = q;
      if (open && top.length) return this.story(top[0].title);
      this.list(top, `Results for “${Util.esc(q)}”`);
      if (!top.length) $('#syList').innerHTML = `<p class="hint">Nothing on Wikipedia matches “${Util.esc(q)}”. Check the spelling, or try the nearest village or town name.</p>`;
    } catch (e) { L.innerHTML = '<p class="hint">Could not search right now (no internet, or blocked in this preview).</p>'; }
  },
  list(ps, head) {
    const L = $('#syList');
    L.innerHTML = ps.length ? `<h3 class="sy-h">${head}</h3><div class="sy-list">${ps.map(p => `<button class="sy-item" data-t="${Util.esc(p.title)}">${p.thumb ? `<img src="${Util.url(p.thumb)}" alt="" loading="lazy"/>` : '<span class="sy-ph">🏛️</span>'}<span><b>${Util.esc(p.title)}</b><small>${Util.esc(p.desc)}${p.m != null ? ` · ${p.m < 1000 ? Math.round(p.m) + ' m' : (p.m / 1000).toFixed(1) + ' km'}` : ''}</small></span></button>`).join('')}</div>`
      : '<p class="hint">No famous places found here. Try searching by name.</p>';
    L.onclick = e => { const b = e.target.closest('[data-t]'); if (b) this.story(b.dataset.t, head.startsWith('Results') ? this.query : ''); };
  },
  /** Plain-text sections of the article; keeps intro + history-like sections. */
  pickText(raw) {
    const parts = raw.split(/\n(?===+[^=])/), skip = /see also|references|external links|notes|further reading|gallery|bibliography|sources|citations|संदर्भ|बाहरी कड़ियाँ|इन्हें भी देखें|மேற்கோள்கள்|তথ্যসূত্র/i;
    const out = []; let len = 0;
    for (const p of parts) {
      const m = p.match(/^==+\s*(.*?)\s*==+\s*\n?([\s\S]*)$/), head = m ? m[1] : '', body = (m ? m[2] : p).replace(/\n{2,}/g, '\n').trim();
      if (!body || (head && skip.test(head))) continue;
      out.push({ head, body: body.slice(0, 1800) }); len += body.length; if (len > 5000 || out.length >= 6) break;
    }
    return out;
  },
  async story(enTitle, q = '') {
    this.stopSpeech(); this.storyQ = q;
    const lang = this.lang(), L = this.LANGS.find(x => x[0] === lang);
    $('#syTitle').textContent = enTitle; $('#sySub').textContent = 'Loading story…';
    $('#syBody').innerHTML = '<p class="hint">Opening the story…</p>';
    try {
      let title = enTitle, used = 'en';
      if (lang !== 'en') {
        const ll = await this.api('en', { action: 'query', prop: 'langlinks', titles: enTitle, lllang: lang, redirects: 1 });
        const pg = Object.values(ll.query.pages)[0], link = pg.langlinks && pg.langlinks[0];
        if (link) { title = link['*']; used = lang; }
      }
      const [ex, media] = await Promise.all([
        this.api(used, { action: 'query', prop: 'extracts|description|pageimages', explaintext: 1, exsectionformat: 'wiki', titles: title, redirects: 1, piprop: 'name' }),
        fetch(`https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(enTitle.replace(/ /g, '_'))}`, { headers: this.UA }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] }))
      ]);
      const pg = Object.values(ex.query.pages)[0], secs = this.pickText(pg.extract || '');
      let about = '';
      if (q) {
        const ws = q.toLowerCase().split(/\s+/).filter(w => w.length > 2), tl = pg.title.toLowerCase();
        if (ws.length && !ws.every(w => tl.includes(w))) {
          const sents = (pg.extract || '').replace(/\n+/g, ' ').split(/(?<=[.!?।])\s+/);
          const score = s => ws.filter(w => s.toLowerCase().includes(w)).length;
          const best = Math.max(0, ...sents.map(score)), need = Math.min(ws.length, Math.max(1, best));
          const idx = new Set(); if (best) sents.forEach((s, i) => { if (score(s) >= need && s.length < 600) { idx.add(i); if (sents[i + 1] && sents[i + 1].length < 600) idx.add(i + 1); } });
          const hits = [...idx].sort((a, b) => a - b).slice(0, 5).map(i => sents[i]), nice = q.replace(/\b\p{L}/gu, ch => ch.toUpperCase());
          about = hits.length ? `<div class="sy-about"><b>📍 About ${Util.esc(nice)}</b><small>There's no separate Wikipedia article for it, so here's what the “${Util.esc(pg.title)}” article says:</small>${hits.map(h => `<p>${Util.esc(h)}</p>`).join('')}</div>`
            : `<div class="notice">${icon('info', 'sm')}<span>Wikipedia has no separate article for “${Util.esc(q)}”. This is the closest article: ${Util.esc(pg.title)}.</span></div>`;
        }
      }
      const files = [pg.pageimage && 'File:' + pg.pageimage].concat((media.items || []).filter(i => i.type === 'image' && !/\.svg/i.test(i.title)).map(i => i.title))
        .filter(Boolean).map(f => f.replace(/_/g, ' ')).filter((f, i, a) => a.indexOf(f) === i).slice(0, 14);
      const pics = (await this.licensed(files)).slice(0, 8);
      const src = `https://${used}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
      Wraps.log('story', enTitle);
      this.cur = { enTitle, title, used, text: [pg.title + '. ' + (pg.description || '')].concat(secs.map(s => (s.head ? s.head + '. ' : '') + s.body)).join('\n') };
      $('#syTitle').textContent = pg.title; $('#sySub').textContent = pg.description || (used === lang ? L[1] : 'English');
      $('#syBody').innerHTML = `${this.langSelect()}
        ${used !== lang ? `<div class="notice">${icon('info', 'sm')}<span>This story isn't written in ${Util.esc(L[1].split(' ').pop())} yet, so it's shown in English.</span></div>` : ''}
        ${pics.length ? `<div class="sy-gallery">${pics.map(x => `<figure><img src="${Util.esc(x.src)}" alt="${Util.esc(pg.title)}" loading="lazy"/></figure>`).join('')}</div>` : ''}
        <div class="sy-tts"><button class="btn gold" id="syPlay">🔊 ${this.t(0)}</button><button class="btn soft" id="syStop">■ ${this.t(2)}</button>
          <label class="sy-rate">🐢<input type="range" id="syRate" min="0.6" max="1.4" step="0.1" value="${Store.get('envelora.v1.ttsRate') || 1}" aria-label="Reading speed"/>🐇</label></div>
        ${about}
        <article class="sy-text" dir="${used === 'ur' ? 'rtl' : 'auto'}" lang="${used}"><h3>${this.t(3)}</h3>${secs.map(s => `${s.head ? `<h4>${Util.esc(s.head)}</h4>` : ''}${s.body.split('\n').map(p => `<p>${Util.esc(p)}</p>`).join('')}`).join('') || '<p class="hint">No story text found.</p>'}</article>
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost sm" id="syBack">← All places</button><a class="btn soft sm" target="_blank" rel="noopener" href="${Util.url(src)}">Read full article</a></div>
`;
      Stories.remember({ title: pg.title, url: src, pics: pics.map(x => ({ src: x.src, author: x.author, lic: x.lic, licUrl: x.licUrl, page: x.page })) });
      this.bindLang(() => this.story(enTitle, q));
      $('#syPlay').onclick = () => this.togglePlay();
      $('#syStop').onclick = () => this.stopSpeech();
      $('#syRate').onchange = e => { Store.set('envelora.v1.ttsRate', +e.target.value); if (this.speaking) { this.stopSpeech(); this.togglePlay(); } };
      $('#syBack').onclick = () => { $('#syTitle').textContent = 'Place stories'; $('#sySub').textContent = 'History of the places around you'; this.home(); };
    } catch (e) {
      $('#sySub').textContent = '';
      $('#syBody').innerHTML = `<p class="hint">Could not load this story right now (no internet, or blocked in this preview).</p><button class="btn ghost sm" id="syBack">← All places</button>`;
      $('#syBack').onclick = () => this.home();
    }
  },
  /* ---- read aloud ---- */
  voiceFor(code) { const vs = speechSynthesis.getVoices(), base = code.split('-')[0]; return vs.find(v => v.lang.replace('_', '-') === code) || vs.find(v => v.lang.toLowerCase().startsWith(base)); },
  togglePlay() {
    if (!('speechSynthesis' in window)) return UI.toast('Read-aloud is not supported on this browser.', 'err');
    const ss = speechSynthesis, btn = $('#syPlay');
    if (this.speaking && !ss.paused) { ss.pause(); btn.textContent = '🔊 ' + this.t(0); return; }
    if (this.speaking && ss.paused) { ss.resume(); btn.textContent = '❚❚ ' + this.t(1); return; }
    const L = this.LANGS.find(x => x[0] === this.cur.used), v = this.voiceFor(L[2]);
    if (!v && this.cur.used !== 'en') UI.toast(`No ${L[1].split(' ').pop()} voice found on this phone. Add it in Settings → Text-to-speech, or it may read with another voice.`, 'info');
    // Split into short sentences: long utterances get cut off on Android.
    const chunks = this.cur.text.split(/(?<=[.!?।॥\n])\s+/).flatMap(s => s.length > 220 ? s.match(/.{1,220}(\s|$)/g) : [s]).map(s => s.trim()).filter(Boolean);
    ss.cancel(); this.speaking = true; btn.textContent = '❚❚ ' + this.t(1);
    const rate = Store.get('envelora.v1.ttsRate') || 1;
    chunks.forEach((txt, i) => {
      const u = new SpeechSynthesisUtterance(txt); u.lang = L[2]; if (v) u.voice = v; u.rate = rate;
      if (i === chunks.length - 1) u.onend = () => { this.speaking = false; const b = $('#syPlay'); if (b) b.textContent = '🔊 ' + this.t(0); };
      ss.speak(u);
    });
  },
  stopSpeech() { if ('speechSynthesis' in window) speechSynthesis.cancel(); this.speaking = false; const b = $('#syPlay'); if (b) b.textContent = '🔊 ' + this.t(0); },
  /* ---- arrival alerts while the app is open ---- */
  /** Card shown anywhere in the app when you reach a famous place. */
  arrive(hit) {
    let el = $('#syArrive');
    if (!el) { el = document.createElement('div'); el.id = 'syArrive'; el.className = 'sy-arrive'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
    el.innerHTML = `${hit.thumb ? `<img src="${Util.url(hit.thumb)}" alt=""/>` : '<span class="sy-ph">🏛️</span>'}<div class="sy-ar-t"><small>📍 You've reached</small><b>${Util.esc(hit.title)}</b></div>
      <div class="sy-ar-b"><button class="btn soft sm" data-a="read">📖 Read story</button><button class="btn gold sm" data-a="listen">🔊 Listen</button></div><button class="sy-ar-x" data-a="x" aria-label="Dismiss">✕</button>`;
    el.hidden = false; if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
    el.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; el.hidden = true; if (a.dataset.a !== 'x') this.openFor(hit.title, a.dataset.a === 'listen'); };
  },
  /** open the Place story of any place (used by ENVI) */
  async openPlace(title) {
    if (!this.c) this.c = { trip: { destination: title } };
    if (!Nav.has('story')) UI.openOverlay('story', () => this.stopSpeech());
    $('#syTitle').textContent = 'Place stories'; $('#sySub').textContent = title;
    if (!$('#syList')) this.home();
    await this.story(title);
  },
  async openFor(title, listen) {
    const c = (Nav.has('story') && this.c) || (Chat.clan && Chat.clan()) || (Auth.user && Clans.listFor(Auth.user.id)[0]); if (!c) return;
    if (!Nav.has('story')) { this.c = c; UI.openOverlay('story', () => this.stopSpeech()); }
    await this.story(title);
    if (listen && this.cur && this.cur.enTitle === title) this.togglePlay();
  },
  watch(silent) {
    if (!navigator.geolocation) return UI.toast('Location is not available on this device.', 'err');
    if (this.watchId != null) return;
    Store.set('envelora.v1.arrivalOn', 1);
    this.seen = this.seen || new Set(); let lastQ = null;
    this.watchId = navigator.geolocation.watchPosition(async p => {
      const { latitude: la, longitude: lo } = p.coords;
      if (lastQ && this.dist(lastQ[0], lastQ[1], la, lo) < 120) return; lastQ = [la, lo];
      try {
        const hit = (await this.geo(la, lo, 400)).find(x => x.m < 300 && !this.seen.has(x.title)); if (!hit) return;
        this.seen.add(hit.title); Wraps.log('visit', hit.title); this.arrive(hit);
        if ((typeof Alerts !== 'undefined') && Alerts.notify) Alerts.notify('You’ve reached ' + hit.title, 'Open Envelora to read or listen to its story.');
      } catch (e) { }
    }, () => { this.unwatch(); UI.toast('Location is off, so arrival alerts can’t work.', 'err'); }, { enableHighAccuracy: true, maximumAge: 30000 });
    if (!silent) UI.toast('Arrival alerts on. You’ll get a card to read or listen when you reach a famous place.');
  },
  unwatch() { if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; Store.set('envelora.v1.arrivalOn', 0); }
};

// Keep arrival alerts running across app restarts for clan members who turned them on
// (only when location permission is already granted, so no surprise prompt).
setTimeout(async () => {
  try {
    if (!Store.get('envelora.v1.arrivalOn') || !Auth.user || !Clans.listFor(Auth.user.id).length || !navigator.permissions) return;
    if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') Stories.watch(true);
  } catch (e) { }
}, 3000);
