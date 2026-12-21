/* =============================================================================
   OPEN TRIPS — group packages posted by partner travel agencies.
   Home has a two-way switch: "Plan my trip" (your own trip) ↔ "Open trips".
   Until agencies join, SAMPLE packages are shown (clearly marked). Real listings
   will later come from the server (table `open_trips`, posted by agency accounts).
   Beta: no payment. "Request to join" records your interest and the seats you want.
   ============================================================================= */
const OpenTrips = {
  KEY: 'envelora.v1.openTripsInterest',
  filter: 'all', q: '',
  FILTERS: [['all', 'All'], ['mountains', '🏔️ Mountains'], ['beach', '🏖️ Beaches'], ['heritage', '🏰 Heritage'], ['spiritual', '🪔 Spiritual'], ['weekend', '⏱️ Weekend'], ['budget', '💸 Under ₹8k']],
  /** next departure dates: every 7 days starting from the next given weekday */
  dates(weekday, n = 4) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 3);
    while (d.getDay() !== weekday) d.setDate(d.getDate() + 1);
    return Array.from({ length: n }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i * 7); return Util.ymd(x); });
  },
  data() {
    if (this._d) return this._d;
    const P = (o) => ({ sample: true, ...o });
    return (this._d = [
      P({ id: 'ot_manali', dest: 'Manali', title: 'Manali & Kasol Backpacking', tags: ['mountains'], days: 5, from: 'Delhi', price: 8999, was: 10999, seats: 18, left: 7, rating: 4.7, reviews: 214,
        agency: 'Peak Trails Holidays', dep: this.dates(5), pickup: 'Majnu Ka Tilla, Delhi · 7:00 PM (Volvo)',
        inc: ['Volvo bus both ways', '4 nights stay (hotel + camps)', '8 meals', 'Trip captain', 'Solang Valley & Kasol sightseeing'], exc: ['Paragliding & snow activities', 'Lunch', 'Personal expenses'],
        plan: [['Delhi → Manali', 'Overnight Volvo from Delhi.'], ['Manali local', 'Hadimba Temple, Old Manali cafés, Mall Road.'], ['Solang Valley', 'Snow point, optional paragliding.'], ['Kasol & Manikaran', 'Riverside camps, Manikaran Sahib.'], ['Return', 'Overnight Volvo back to Delhi.']] }),
      P({ id: 'ot_goa', dest: 'Goa', title: 'Goa Beach Weekend', tags: ['beach', 'weekend'], days: 3, from: 'Goa (Madgaon)', price: 6499, was: 7999, seats: 20, left: 12, rating: 4.5, reviews: 168,
        agency: 'Coastline Getaways', dep: this.dates(5), pickup: 'Madgaon Railway Station · 9:00 AM',
        inc: ['2 nights beach stay', 'Breakfast', 'North & South Goa tour', 'Sunset cruise', 'Trip captain'], exc: ['Train / flight to Goa', 'Water sports', 'Lunch & dinner'],
        plan: [['North Goa', 'Fort Aguada, Baga & Anjuna beach, sunset at Chapora.'], ['South Goa', 'Old Goa churches, Colva beach, Mandovi sunset cruise.'], ['Departure', 'Morning at leisure, drop at Madgaon.']] }),
      P({ id: 'ot_rishikesh', dest: 'Rishikesh', title: 'Rishikesh Rafting & Camping', tags: ['mountains', 'weekend', 'budget'], days: 3, from: 'Delhi', price: 4999, was: 5999, seats: 24, left: 9, rating: 4.6, reviews: 302,
        agency: 'Ganga Adventures', dep: this.dates(5), pickup: 'Kashmere Gate, Delhi · 10:00 PM',
        inc: ['AC transport both ways', '1 night riverside camp', '16 km river rafting', 'Bonfire & music', '4 meals'], exc: ['Bungee jumping', 'Personal expenses'],
        plan: [['Delhi → Rishikesh', 'Overnight drive to the camp.'], ['Rafting day', '16 km rafting, Laxman Jhula, Ganga aarti at Triveni Ghat, bonfire.'], ['Return', 'Beatles Ashram, drive back to Delhi.']] }),
      P({ id: 'ot_rajasthan', dest: 'Jaipur', title: 'Jaipur & Udaipur Royal Trail', tags: ['heritage'], days: 5, from: 'Jaipur', price: 12499, was: 14999, seats: 16, left: 5, rating: 4.8, reviews: 97,
        agency: 'Rajputana Journeys', dep: this.dates(4), pickup: 'Jaipur Junction · 10:00 AM',
        inc: ['4 nights heritage hotels', 'Breakfast & 2 dinners', 'AC tempo traveller', 'Monument guide', 'Lake Pichola boat ride'], exc: ['Monument tickets', 'Lunch', 'Train to Jaipur'],
        plan: [['Pink City', 'Hawa Mahal, City Palace, Jantar Mantar.'], ['Amber & Nahargarh', 'Amber Fort, Nahargarh sunset.'], ['Drive to Udaipur', 'Stop at Chittorgarh Fort on the way.'], ['City of Lakes', 'City Palace, Lake Pichola boat ride.'], ['Departure', 'Drop at Udaipur station or airport.']] }),
      P({ id: 'ot_varanasi', dest: 'Varanasi', title: 'Varanasi Ghats & Aarti', tags: ['spiritual', 'heritage', 'weekend', 'budget'], days: 3, from: 'Varanasi', price: 5499, was: 6499, seats: 15, left: 11, rating: 4.6, reviews: 141,
        agency: 'Kashi Yatra Tours', dep: this.dates(6), pickup: 'Varanasi Junction · 11:00 AM',
        inc: ['2 nights stay near the ghats', 'Breakfast', 'Sunrise boat ride', 'Ganga aarti seats', 'Sarnath tour'], exc: ['Train to Varanasi', 'Lunch & dinner'],
        plan: [['Ghats walk', 'Dashashwamedh Ghat, evening Ganga aarti.'], ['Sunrise & Sarnath', 'Boat ride at dawn, Kashi Vishwanath, Sarnath.'], ['Departure', 'Banaras silk lanes, drop at the station.']] }),
      P({ id: 'ot_udaipur', dest: 'Udaipur', title: 'Udaipur Lakes Weekend', tags: ['heritage', 'weekend'], days: 3, from: 'Udaipur', price: 7299, was: 8499, seats: 14, left: 3, rating: 4.7, reviews: 76,
        agency: 'Lakeview Escapes', dep: this.dates(5), pickup: 'Udaipur City Station · 10:00 AM',
        inc: ['2 nights lake-view stay', 'Breakfast', 'Sunset boat ride', 'Sajjangarh visit', 'Trip captain'], exc: ['Travel to Udaipur', 'Lunch & dinner'],
        plan: [['Old City', 'City Palace, Jagdish Temple, sunset on Lake Pichola.'], ['Lakes & Monsoon Palace', 'Fateh Sagar, Saheliyon ki Bari, Sajjangarh at sunset.'], ['Departure', 'Bagore ki Haveli, drop at the station.']] })
    ]);
  },
  interest() { return Store.get(this.KEY, {}) || {}; },
  /** Put the real photo of each place's famous sight into every [data-otimg] box under root. */
  photos(root) {
    if (typeof Explore === 'undefined' || !Explore.destPhoto) return;
    try { Explore.defs && Explore.defs(); } catch (e) { }
    $$('[data-otimg]', root).forEach(el => {
      if (el.dataset.otDone) return; el.dataset.otDone = '1';
      Explore.destPhoto(el.dataset.otimg).then(p => {
        let src = p && String(p.src || ''); if (!src || !el.isConnected) return;
        if (src.startsWith('//')) src = 'https:' + src;
        if (!/^https:\/\//.test(src) && !/^data:image\//.test(src)) return;
        const im = new Image(); im.className = 'ot-photo'; im.alt = (p.place || el.dataset.otimg) + ''; im.decoding = 'async';
        im.onload = () => el.classList.add('has-photo'); im.src = src;
        el.prepend(im);
      }).catch(() => { });
    });
  },

  inr(n) { return '₹' + Number(n).toLocaleString('en-IN'); },
  match(p) {
    const f = this.filter, q = this.q.trim().toLowerCase();
    if (q && !(p.title + ' ' + p.dest + ' ' + p.from + ' ' + p.agency).toLowerCase().includes(q)) return false;
    if (f === 'all') return true;
    if (f === 'budget') return p.price < 8000;
    return p.tags.includes(f);
  },
  render() {
    const host = $('#openHost'); if (!host) return;
    const st = this.state && STATE_MAP.find(s => s[0] === this.state);
    const list = this.data().filter(p => this.match(p) && (!st || this.stateOf(p) === st[0])), mine = this.interest();
    $('#openBrowse .ov-head h2').textContent = st ? st[1] : 'Open trips'; $('#obSub').textContent = 'Group trips by travel agencies';
    host.innerHTML = `
      <button class="ot-city" id="otSt">${icon('pin', 'sm')}<span>${st ? `Trips in <b>${Util.esc(st[1])}</b>` : '<b>All states</b>'}</span><em>Change</em></button>
      <div class="ot-head"><p>Pick a package, choose a date, travel with new friends.</p></div>
      <div class="ot-sample">${icon('info', 'sm')}<span><b>Sample packages.</b> Partner agencies are joining soon. Requests are free during beta and nothing is charged.</span></div>
      <div class="ot-search"><input class="input" id="otQ" placeholder="Search place, agency or city" value="${Util.esc(this.q)}" autocomplete="off"/></div>
      <div class="ot-filters" role="tablist">${this.FILTERS.map(([k, l]) => `<button class="chip${k === this.filter ? ' on' : ''}" data-of="${k}">${l}</button>`).join('')}</div>
      <div class="ot-list">${list.map(p => {
        const g = guideFor(p.dest), off = Math.round((1 - p.price / p.was) * 100), req = mine[p.id];
        return `<article class="ot-card" data-ot="${p.id}" role="button" tabindex="0" aria-label="${Util.esc(p.title)}">
          <div class="ot-img" data-otimg="${Util.esc(p.dest)}" style="background:${g ? g.grad : 'linear-gradient(135deg,var(--navy),var(--navy-3))'}">
            <span class="ot-emoji">${g ? g.emoji : '🧭'}</span>
            <span class="ot-days">${p.days}D / ${p.days - 1}N</span>${p.sample ? '<span class="ot-tag">Sample</span>' : ''}
            ${p.left <= 5 ? `<span class="ot-hot">Only ${p.left} seats left</span>` : ''}
          </div>
          <div class="ot-body">
            <div class="ot-ag">${Util.esc(p.agency)} · ★ ${p.rating} <small>(${p.reviews})</small></div>
            <h3>${Util.esc(p.title)}</h3>
            <div class="ot-meta">${icon('pin', 'sm')} from ${Util.esc(p.from)} · next ${Util.fmtDate(p.dep[0], { day: 'numeric', month: 'short' })}</div>
            <div class="ot-row"><div class="ot-price"><b>${this.inr(p.price)}</b><s>${this.inr(p.was)}</s><span>${off}% off</span><small>per person</small></div>
              <span class="btn ${req ? 'soft' : 'gold'} sm">${req ? '✓ Requested' : 'View'}</span></div>
          </div></article>`;
      }).join('') || '<div class="card paper empty"><div class="em">🔎</div><h4>No trips match</h4><p>Try another place or filter.</p></div>'}</div>
      <div class="ot-agency"><b>Are you a travel agency?</b><p>List your group trips on Envelora and reach travellers planning together.</p><a class="btn soft sm" href="${LEGAL}#contact" target="_blank" rel="noopener">Partner with us</a></div>`;
    const qi = $('#otQ', host); qi.oninput = () => { this.q = qi.value; clearTimeout(this._qt); this._qt = setTimeout(() => { const pos = qi.selectionStart; this.render(); const n = $('#otQ'); n.focus(); n.setSelectionRange(pos, pos); }, 250); };
    host.querySelector('.ot-filters').onclick = e => { const b = e.target.closest('[data-of]'); if (b) { this.filter = b.dataset.of; this.render(); } };
    $('#otSt', host).onclick = () => { if (Nav.has('otState')) Nav.back(); else { $('#openBrowse .ov-body').scrollTop = 0; this.states(); } };
    host.querySelector('.ot-list').onclick = e => { const c = e.target.closest('[data-ot]'); if (c) this.open(c.dataset.ot); };
    host.querySelector('.ot-list').onkeydown = e => { const c = e.target.closest('[data-ot]'); if (c && e.key === 'Enter') this.open(c.dataset.ot); };
    this.photos(host);
  },
  /** Open trips home: hero card → Browse, your requests, popular this weekend, how it works. */
  renderHome() {
    const host = $('#openHome'); if (!host) return;
    const all = this.data(), mine = this.interest(), reqs = all.filter(p => mine[p.id]);
    const low = Math.min(...all.map(p => p.price)), weekend = all.filter(p => p.tags.includes('weekend'));
    host.innerHTML = `
      <article class="open-letter">
        <div class="ol-band t"></div>
        <div class="ol-stamp" aria-hidden="true">${icon('backpack')}</div>
        <div class="salute">Hey explorer,</div>
        <h1>Travel with a group,<br/>even if you go solo.</h1>
        <p>Pick a ready-made trip run by a travel agency: fixed price, a trip captain, and new friends to travel with. No planning needed.</p>
        <div class="cta-wrap"><button class="btn xl ol-cta" id="obBtn">${icon('compass')}Browse open trips</button>
          <span class="hint">${all.length} trips · from ${this.inr(low)} per person</span></div>
        <div class="ol-band b"></div>
      </article>
      <div class="section-t"><h2>Your open trips</h2></div>
      ${reqs.length ? `<div class="ol-reqs">${reqs.map(p => { const r = mine[p.id]; return `<div class="ol-req" data-ot="${p.id}" role="button" tabindex="0"><div class="ol-req-ic" data-otimg="${Util.esc(p.dest)}" style="background:${(guideFor(p.dest) || {}).grad || 'var(--navy)'}"><span class="ot-emoji">${icon('compass')}</span></div><div><b>${Util.esc(p.title)}</b><span>${Util.fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.seats} seat${r.seats > 1 ? 's' : ''} · ${Util.esc(p.agency)}</span><em>Requested · waiting for the agency</em></div>${icon('arrowR')}</div>`; }).join('')}</div>`
        : `<div class="card paper empty ol-empty"><div class="em">${icon('backpack')}</div><h4>No open trips yet</h4><p>Tap <b>Browse open trips</b> to find a group trip and request a seat.</p></div>`}
      <div class="section-t"><h2>Popular this weekend</h2><button class="link-btn" id="obAll">See all</button></div>
      <div class="ol-rail">${weekend.map(p => `<button class="ol-mini" data-ot="${p.id}"><span class="ol-mini-img" data-otimg="${Util.esc(p.dest)}" style="background:${(guideFor(p.dest) || {}).grad || 'var(--navy)'}"></span><b>${Util.esc(p.dest)}</b><small>${p.days}D · ${this.inr(p.price)}</small></button>`).join('')}</div>
      <div class="section-t"><h2>How open trips work</h2></div>
      <div class="features ol-how">
        ${[['compass', 'Pick a trip', 'Ready-made plans by travel agencies'], ['users', 'Join a group', 'Travel with like-minded people'], ['shield', 'Trip captain', 'Someone in charge on the road'], ['wallet', 'One fixed price', 'Stay, travel and plan included']].map(([ic, t, d]) => `<div class="feature"><div class="fi">${icon(ic)}</div><b>${t}</b><span>${d}</span></div>`).join('')}
      </div>`;
    $('#obBtn', host).onclick = () => this.browse();
    $('#obAll', host).onclick = () => { this.filter = 'weekend'; this.browse(); };
    host.onclick = e => { const c = e.target.closest('[data-ot]'); if (c) this.open(c.dataset.ot); };
    host.onkeydown = e => { const c = e.target.closest('[data-ot]'); if (c && e.key === 'Enter') this.open(c.dataset.ot); };
    this.photos(host);
  },
  /** Full-screen list of packages (opened from "Browse open trips"). */
  browse() {
    UI.openOverlay('openBrowse', () => { this.filter = 'all'; this.q = ''; this.renderHome(); });
    $('#openBrowse .ov-body').scrollTop = 0;
    this.states();
  },
  open(id) {
    const p = this.data().find(x => x.id === id); if (!p) return;
    const mine = this.interest(), req = mine[id];
    let dep = req ? req.date : p.dep[0], n = req ? req.seats : 1;
    const total = () => this.inr(p.price * n);
    UI.sheet(p.title, `
      <div class="ot-d">
        <div class="ot-hero" data-otimg="${Util.esc(p.dest)}" style="background:${(guideFor(p.dest) || {}).grad || 'linear-gradient(135deg,var(--navy),var(--navy-3))'}"><span class="ot-emoji">${icon('mountain')}</span><span class="ot-days">${p.days}D / ${p.days - 1}N</span><b class="ot-hero-t">${Util.esc(p.dest)}</b></div>
        <div class="ot-ag">${Util.esc(p.agency)} · ★ ${p.rating} (${p.reviews} reviews)${p.sample ? ' · <span class="ot-tag in">Sample</span>' : ''}</div>
        <div class="ot-facts"><div><span>Duration</span><b>${p.days} days</b></div><div><span>Starts from</span><b>${Util.esc(p.from)}</b></div><div><span>Group</span><b>${p.seats} seats · ${p.left} left</b></div></div>
        <h4>Pick a departure</h4>
        <div class="ot-dates">${p.dep.map(d => `<button class="chip${d === dep ? ' on' : ''}" data-dd="${d}">${Util.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}</button>`).join('')}</div>
        <p class="hint" style="margin:6px 0 0">${icon('pin', 'sm')} Pickup: ${Util.esc(p.pickup)}</p>
        <h4>Day by day</h4>
        <ol class="ot-plan">${p.plan.map(([t, d], i) => `<li><b>Day ${i + 1} · ${Util.esc(t)}</b><span>${Util.esc(d)}</span></li>`).join('')}</ol>
        <div class="ot-inc"><div><h4>Included</h4><ul>${p.inc.map(x => `<li>✓ ${Util.esc(x)}</li>`).join('')}</ul></div><div><h4>Not included</h4><ul>${p.exc.map(x => `<li>✗ ${Util.esc(x)}</li>`).join('')}</ul></div></div>
        <div class="ot-book">
          <div class="ot-step"><span>Travellers</span><div><button class="icon-btn sm" id="otMinus" aria-label="Fewer">−</button><b id="otN">${n}</b><button class="icon-btn sm" id="otPlus" aria-label="More">+</button></div></div>
          <div class="ot-total"><span>Total</span><b id="otTotal">${total()}</b><small>${this.inr(p.price)} × <span id="otN2">${n}</span></small></div>
          <button class="btn gold block" id="otReq">${req ? 'Update my request' : 'Request to join'}</button>
          ${req ? `<button class="btn ghost block" id="otCancel" style="margin-top:6px">Cancel my request</button>` : ''}
          <p class="hint" style="text-align:center;margin:8px 0 0;font-size:.76rem">Free beta: nothing is charged. The agency confirms seats before any payment.</p>
        </div>
      </div>`, body => {
      this.photos(body);
      const draw = () => { $('#otN', body).textContent = n; $('#otN2', body).textContent = n; $('#otTotal', body).textContent = total(); };
      body.querySelector('.ot-dates').onclick = e => { const b = e.target.closest('[data-dd]'); if (!b) return; dep = b.dataset.dd; $$('[data-dd]', body).forEach(x => x.classList.toggle('on', x === b)); };
      $('#otMinus', body).onclick = () => { n = Math.max(1, n - 1); draw(); };
      $('#otPlus', body).onclick = () => { n = Math.min(p.left, n + 1); draw(); if (n === p.left) UI.toast(`Only ${p.left} seats left on this trip.`, 'info'); };
      $('#otReq', body).onclick = () => {
        if (!Auth.user) return Nav.back(() => AuthUI.openSheet({ sheetTitle: 'Log in', title: 'Log in to request a seat', sub: 'We need your name and contact so the agency can reach you.', dark: false }));
        const m = this.interest(); m[id] = { date: dep, seats: n, at: Date.now(), title: p.title, agency: p.agency };
        Store.set(this.KEY, m);
        Nav.back(() => { this.render(); this.renderHome(); UI.toast(p.sample ? `Request saved: ${n} seat${n > 1 ? 's' : ''} on ${Util.fmtDate(dep, { day: 'numeric', month: 'short' })}. This is a sample trip, so we'll let you know when real agencies go live.` : 'Request sent. The agency will contact you to confirm.'); });
      };
      $('#otCancel', body) && ($('#otCancel', body).onclick = () => { const m = this.interest(); delete m[id]; Store.set(this.KEY, m); Nav.back(() => { this.render(); this.renderHome(); UI.toast('Request cancelled.'); }); });
    });
  }
};

/* ---------- home switch: Plan my trip ↔ Open trips ---------- */
const HomeMode = {
  KEY: 'envelora.homeMode',
  MODES: ['plan', 'open', 'sealed'],
  PANES: { plan: '#panePlan', open: '#paneOpen', sealed: '#paneSealed' },
  THEME: { plan: '#0D1B2A', open: '#0f4c45', sealed: '#1b1c1f' },
  get() { try { const m = localStorage.getItem(this.KEY); return this.MODES.includes(m) ? m : 'plan'; } catch (e) { return 'plan'; } },
  seq: 0,
  set(mode, animate = true) {
    if (!this.MODES.includes(mode)) mode = 'plan';
    const sw = $('#modeSwitch'); if (!sw) return;
    const prev = this.cur || sw.dataset.mode || 'plan'; this.cur = mode;
    try { localStorage.setItem(this.KEY, mode); } catch (e) { }
    sw.dataset.mode = mode;
    document.body.classList.toggle('mode-open', mode === 'open');
    document.body.classList.toggle('mode-sealed', mode === 'sealed');
    const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.content = this.THEME[mode];
    $$('[data-mode]', sw).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    if (mode === 'open') OpenTrips.renderHome();
    if (mode === 'sealed') Sealed.renderHome();
    try { $('#clanBtn').hidden = !Home.clansFor(mode).length; } catch (e) { }   // Home loads later on first start
    // every tap cancels the animation of the tap before it: only the latest tap wins
    const seq = ++this.seq; clearTimeout(this._t); clearTimeout(this._t2);
    const show = $(this.PANES[mode]), others = this.MODES.filter(m => m !== mode).map(m => $(this.PANES[m])).filter(Boolean);
    const dir = this.MODES.indexOf(mode) >= this.MODES.indexOf(prev) ? 1 : -1;
    const hide = others.find(p => !p.hidden);
    const settle = () => { others.forEach(p => { p.hidden = true; p.style.cssText = ''; }); show.hidden = false; show.style.cssText = ''; };
    if (!animate || !hide || matchMedia('(prefers-reduced-motion: reduce)').matches) return settle();
    others.forEach(p => { if (p !== hide) { p.hidden = true; p.style.cssText = ''; } });
    show.hidden = true; show.style.cssText = '';
    hide.style.transition = 'opacity .16s ease, transform .16s ease'; hide.style.opacity = '0'; hide.style.transform = `translateX(${-dir * 28}px)`;
    this._t = setTimeout(() => {
      if (seq !== this.seq) return;
      hide.hidden = true; hide.style.cssText = '';
      show.style.transition = 'none'; show.style.opacity = '0'; show.style.transform = `translateX(${dir * 28}px)`; show.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (seq !== this.seq) return; show.style.transition = 'opacity .26s ease, transform .3s cubic-bezier(.2,.8,.2,1)'; show.style.opacity = '1'; show.style.transform = 'none'; }));
      this._t2 = setTimeout(() => { if (seq === this.seq) settle(); }, 380);
      if (scrollY > 200) scrollTo({ top: 0, behavior: 'smooth' });
    }, 160);
  },
  init() {
    const sw = $('#modeSwitch'); if (!sw) return;
    const n = this.MODES.length;
    $$('[data-ic]', sw).forEach(s => s.innerHTML = icon(s.dataset.ic));
    // tap a side to go there
    sw.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) this.set(b.dataset.mode); });
    sw.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault();
      const i = Math.max(0, Math.min(n - 1, this.MODES.indexOf(this.get()) + (e.key === 'ArrowRight' ? 1 : -1))), m = this.MODES[i];
      this.set(m); $(`[data-mode="${m}"]`, sw).focus();
    });
    // swipe on the switch itself: the slider follows your finger, then snaps to the nearest page
    const th = $('.ms-thumb', sw); let d = null, noClick = 0;
    sw.addEventListener('touchstart', e => { const r = sw.getBoundingClientRect(); d = { x: e.touches[0].clientX, y: e.touches[0].clientY, w: (r.width - 10) / n, start: this.MODES.indexOf(sw.dataset.mode), moved: false }; }, { passive: true });
    sw.addEventListener('touchmove', e => {
      if (!d) return; const dx = e.touches[0].clientX - d.x, dy = e.touches[0].clientY - d.y;
      if (!d.moved && Math.abs(dx) < 18) return;
      if (!d.moved && Math.abs(dy) > Math.abs(dx)) { d = null; return; }   // vertical scroll, not a swipe
      d.moved = true; const pos = Math.max(0, Math.min(n - 1, d.start + dx / d.w)); d.pos = pos;
      th.style.transition = 'none'; th.style.transform = `translateX(${pos * 100}%)`;
    }, { passive: true });
    const end = () => {
      if (!d) return; const was = d; d = null;
      th.style.transition = ''; th.style.transform = '';
      if (!was.moved) return;                                          // a plain tap: the click handler does it
      noClick = Date.now() + 500;                                      // ignore the tap the phone sends after a swipe
      this.set(this.MODES[Math.round(was.pos)]);
    };
    sw.addEventListener('touchend', end, { passive: true }); sw.addEventListener('touchcancel', end, { passive: true });
    sw.addEventListener('click', e => { if (Date.now() < noClick) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    this.set(this.get(), false);
  }
};
// keep the switch just below the top bar while scrolling
(() => { const tb = document.querySelector('.topbar'); if (!tb) return; const f = () => { const h = tb.getBoundingClientRect().height; if (h) document.documentElement.style.setProperty('--topbar-h', Math.round(h) + 'px'); }; f(); addEventListener('resize', f); addEventListener('scroll', f, { passive: true, once: true }); if (window.ResizeObserver) new ResizeObserver(f).observe(tb); })();

