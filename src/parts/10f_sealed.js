
/* =============================================================================
   SEALED TRIPS — a mystery trip. You choose mood, budget and dates; Envelora
   picks the place and seals it in an envelope that opens on the day you choose.
   Kept on this phone only.
   ============================================================================= */
const Sealed = {
  KEY: 'envelora.v1.sealedTrips',
  MOODS: [['mountains', 'Mountains', 'mountain'], ['beach', 'Beaches', 'beach'], ['heritage', 'Heritage', 'palace'], ['spiritual', 'Spiritual', 'temple'], ['nature', 'Nature', 'compass'], ['any', 'Surprise me', 'sparkle']],
  BUDGETS: [['low', 'Under ₹10k'], ['mid', '₹10k – 20k'], ['high', '₹20k +']],
  // [place, mood, budget tier, region hint]
  PLACES: [
    ['Manali', 'mountains', 'low', 'the north'], ['Rishikesh', 'mountains', 'low', 'the north'], ['Shimla', 'mountains', 'mid', 'the north'], ['Darjeeling', 'mountains', 'mid', 'the east'],
    ['Gangtok', 'mountains', 'high', 'the north-east'], ['Leh', 'mountains', 'high', 'the far north'], ['Munnar', 'nature', 'mid', 'the south'],
    ['Goa', 'beach', 'mid', 'the west coast'], ['Gokarna', 'beach', 'low', 'the west coast'], ['Pondicherry', 'beach', 'low', 'the east coast'], ['Varkala', 'beach', 'mid', 'the south'], ['Havelock Island', 'beach', 'high', 'the islands'],
    ['Jaipur', 'heritage', 'mid', 'the west'], ['Udaipur', 'heritage', 'mid', 'the west'], ['Hampi', 'heritage', 'low', 'the south'], ['Jodhpur', 'heritage', 'mid', 'the west'], ['Agra', 'heritage', 'mid', 'the north'],
    ['Varanasi', 'spiritual', 'low', 'the north'], ['Amritsar', 'spiritual', 'low', 'the north'], ['Pushkar', 'spiritual', 'low', 'the west'], ['Bodh Gaya', 'spiritual', 'mid', 'the east'],
    ['Alleppey', 'nature', 'mid', 'the south'], ['Coorg', 'nature', 'mid', 'the south'], ['Shillong', 'nature', 'mid', 'the north-east'], ['Spiti Valley', 'nature', 'high', 'the far north'],
  ],
  sheet(title, html, mount) {
    UI.sheet(title, html, body => { this._dk = 0; $('#sheet').classList.add('sl-dark'); mount && mount(body); }, () => { const sh = $('#sheet'), t = this._dk = Date.now(); setTimeout(() => { if (this._dk === t && !sh.classList.contains('open')) sh.classList.remove('sl-dark'); }, 600); });   // stay dark while it slides away
  },
  all() { const l = Store.get(this.KEY, []); return Array.isArray(l) ? l : []; },
  save(l) { Store.set(this.KEY, l); },
  // the place is stored lightly scrambled so it is not shown by accident before the day
  hide(s) { try { return btoa(unescape(encodeURIComponent(s))).split('').reverse().join(''); } catch (e) { return s; } },
  show(s) { try { return decodeURIComponent(escape(atob(String(s).split('').reverse().join('')))); } catch (e) { return ''; } },
  ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  today() { return this.ymd(new Date()); },
  addDays(s, n) { const d = Util.parseYmd(s); d.setDate(d.getDate() + n); return this.ymd(d); },
  daysTo(s) { return Math.round((Util.parseYmd(s) - Util.parseYmd(this.today())) / 864e5); },
  ready(t) { return this.daysTo(t.reveal) <= 0; },
  mood(k) { return this.MOODS.find(m => m[0] === k) || this.MOODS[5]; },
  pick(mood, budget) {
    const P = this.PLACES, byM = mood === 'any' ? P : P.filter(p => p[1] === mood);
    const pool = byM.filter(p => p[2] === budget).length ? byM.filter(p => p[2] === budget) : byM;
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    return pool[a[0] % pool.length];
  },
  when(t) {
    const n = this.daysTo(t.reveal);
    return n <= 0 ? 'Ready to open' : n === 1 ? 'Opens tomorrow' : `Opens in ${n} days`;
  },
  renderHome() {
    const host = $('#sealedHome'); if (!host) return;
    const list = this.all().sort((a, b) => a.reveal.localeCompare(b.reveal));
    host.innerHTML = `
      <article class="sl-hero">
        <div class="sl-band t"></div><div class="sl-band b"></div>
        <div class="sl-env" aria-hidden="true"><span class="sl-flap"></span><span class="seal sl-seal" data-vmark></span></div>
        <h2>A trip you won't see coming</h2>
        <p>Pick your mood, budget and dates. We choose the place and seal it in an envelope. It opens on the day you choose.</p>
        <button class="btn sl-btn" id="slNew">${icon('sparkle', 'sm')} Seal a new trip</button>
      </article>
      ${list.length ? `<div class="section-t sl-st"><h2>Your sealed envelopes</h2></div>
      <div class="sl-list">${list.map(t => {
        const m = this.mood(t.mood), rd = this.ready(t), open = t.opened && rd;
        return `<button class="sl-card${rd ? ' ready' : ''}${open ? ' opened' : ''}" data-sl="${Util.esc(t.id)}">
          <span class="sl-mini" aria-hidden="true"><span class="seal" data-vmark></span></span>
          <span class="sl-info"><b>${open ? Util.esc(this.show(t.dest)) : `A ${({ mountains: 'mountain', beach: 'beach', heritage: 'heritage', spiritual: 'spiritual', nature: 'nature', any: 'surprise' })[t.mood] || 'surprise'} escape`}</b>
            <small>${t.days} days · from ${Util.fmtDate(t.start, { day: 'numeric', month: 'short' })} · ${t.people} traveller${t.people > 1 ? 's' : ''}</small>
            <em>${open ? 'Opened' : this.when(t)}${rd || open ? '' : ` · ${Util.fmtDate(t.reveal, { day: 'numeric', month: 'short' })}`}</em></span>
          ${icon('arrowR', 'sm')}</button>`;
      }).join('')}</div>` : ''}
      <div class="section-t sl-st"><h2>How sealed trips work</h2></div>
      <div class="sl-steps">
        <div><span>1</span><b>Choose</b><p>Your mood, budget, dates and how many are going.</p></div>
        <div><span>2</span><b>We seal it</b><p>Envelora picks a place that fits and seals it. No peeking.</p></div>
        <div><span>3</span><b>Open on the day</b><p>On your reveal date, break the seal and start planning.</p></div>
      </div>`;
    Brand.mount(host);
    $('#slNew', host).onclick = () => this.form();
    const l = $('.sl-list', host); if (l) l.onclick = e => { const b = e.target.closest('[data-sl]'); if (b) this.view(b.dataset.sl); };
  },
  form() {
    const t0 = this.today(), start0 = this.addDays(t0, 14);
    let mood = 'any', budget = 'mid', days = 4, people = 2;
    this.sheet('Seal a trip', `
      <div class="sl-f">
        <label class="sl-lbl">Mood</label>
        <div class="sl-chips" id="slMood">${this.MOODS.map(([k, l, ic]) => `<button type="button" class="chip${k === mood ? ' on' : ''}" data-v="${k}">${icon(ic, 'sm')} ${l}</button>`).join('')}</div>
        <label class="sl-lbl">Budget per person</label>
        <div class="sl-chips" id="slBud">${this.BUDGETS.map(([k, l]) => `<button type="button" class="chip${k === budget ? ' on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>
        <div class="sl-row">
          <div><label class="sl-lbl" for="slStart">Trip starts</label><input class="input" type="date" id="slStart" min="${t0}" value="${start0}"/></div>
          <div><label class="sl-lbl" for="slRev">Open the envelope on</label><input class="input" type="date" id="slRev" min="${t0}" value="${this.addDays(start0, -3)}" max="${start0}"/></div>
        </div>
        <div class="sl-row">
          <div><label class="sl-lbl">Days</label><div class="sl-stp"><button type="button" data-st="d-">−</button><b id="slDays">${days}</b><button type="button" data-st="d+">+</button></div></div>
          <div><label class="sl-lbl">Travellers</label><div class="sl-stp"><button type="button" data-st="p-">−</button><b id="slPpl">${people}</b><button type="button" data-st="p+">+</button></div></div>
        </div>
        <p class="hint">The place stays hidden until your reveal date, even from you.</p>
        <button class="btn sl-red block" id="slGo">Seal it</button>
      </div>`, body => {
      const one = (id, set) => $(id, body).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; $$('.chip', $(id, body)).forEach(c => c.classList.toggle('on', c === b)); set(b.dataset.v); };
      one('#slMood', v => mood = v); one('#slBud', v => budget = v);
      const st = $('#slStart', body), rv = $('#slRev', body);
      st.onchange = () => { rv.max = st.value; if (!rv.value || rv.value > st.value) rv.value = this.addDays(st.value, -3) < t0 ? t0 : this.addDays(st.value, -3); };
      body.querySelector('.sl-f').addEventListener('click', e => {
        const b = e.target.closest('[data-st]'); if (!b) return;
        const k = b.dataset.st;
        if (k[0] === 'd') days = Math.max(2, Math.min(15, days + (k[1] === '+' ? 1 : -1)));
        else people = Math.max(1, Math.min(30, people + (k[1] === '+' ? 1 : -1)));
        $('#slDays', body).textContent = days; $('#slPpl', body).textContent = people;
      });
      $('#slGo', body).onclick = () => {
        const s = st.value, r = rv.value;
        if (!s || s < t0) return UI.toast('Pick a start date from today onwards.', 'err');
        if (!r || r < t0 || r > s) return UI.toast('The open date must be between today and the start date.', 'err');
        const p = this.pick(mood, budget);
        const l = this.all(); l.push({ id: Util.uid('seal'), mood, budget, start: s, reveal: r, days, people, dest: this.hide(p[0]), hint: p[3], at: Date.now() });
        this.save(l);
        UI.closeSheet(() => { this.renderHome(); UI.toast(`Sealed! Your envelope opens on ${Util.fmtDate(r, { day: 'numeric', month: 'long' })}.`); });
      };
    });
  },
  view(id) {
    const t = this.all().find(x => x.id === id); if (!t) return;
    const m = this.mood(t.mood), bud = (this.BUDGETS.find(b => b[0] === t.budget) || [, ''])[1];
    const facts = `<div class="sl-facts"><div>Mood<b>${Util.esc(m[1])}</b></div><div>Budget<b>${Util.esc(bud)}</b></div><div>Dates<b>${Util.fmtDate(t.start)} · ${t.days} days</b></div><div>Travellers<b>${t.people}</b></div></div>`;
    if (!this.ready(t)) {
      return this.sheet('Sealed envelope', `
        <div class="sl-view"><div class="sl-env big" aria-hidden="true"><span class="sl-flap"></span><span class="seal sl-seal" data-vmark></span></div>
        <h3>${Util.esc(this.when(t))}</h3><p class="muted">On ${Util.fmtDate(t.reveal, { weekday: 'long', day: 'numeric', month: 'long' })} you can break the seal.</p>
        <p class="sl-hintline">Hint: it's somewhere in ${Util.esc(t.hint || 'India')}.</p>${facts}
        <button class="btn ghost block" id="slDel">Delete this envelope</button></div>`, body => {
        Brand.mount(body); $('#slDel', body).onclick = e => UI.armed(e.currentTarget, () => { this.save(this.all().filter(x => x.id !== id)); UI.closeSheet(() => { this.renderHome(); UI.toast('Envelope deleted.'); }); }, 'Tap again to delete');
      });
    }
    const dest = this.show(t.dest);
    this.sheet(t.opened ? dest : 'Break the seal', `
      <div class="sl-view">
        <div class="sl-open${t.opened ? ' done' : ''}" id="slOpen">
          <div class="sl-env big" aria-hidden="true"><span class="sl-flap"></span><span class="seal sl-seal" data-vmark></span></div>
          ${t.opened ? '' : '<p class="muted" id="slTap">Tap the seal to open your envelope</p>'}
        </div>
        <div class="sl-reveal" id="slRevealBox"${t.opened ? '' : ' hidden'}>
          <div class="ot-hero" data-otimg="${Util.esc(dest)}" style="background:linear-gradient(135deg,#2a2b30,#111214)"><span class="ot-emoji">${icon(m[2])}</span><b class="ot-hero-t">${Util.esc(dest)}</b></div>
          <p class="sl-you">You're going to <b>${Util.esc(dest)}</b>!</p>${facts}
          <button class="btn sl-red block" id="slPlan">Plan this trip</button>
          <button class="btn ghost block" id="slDel">Delete this envelope</button>
        </div>
      </div>`, body => {
      Brand.mount(body);
      const reveal = () => {
        $('#slRevealBox', body).hidden = false; OpenTrips.photos(body);
        if (!t.opened) { const l = this.all(); const x = l.find(y => y.id === id); if (x) { x.opened = true; this.save(l); } this.renderHome(); $('#sheetTitle').textContent = dest; }
      };
      if (t.opened) reveal();
      else $('#slOpen', body).onclick = () => { const o = $('#slOpen', body); if (o.classList.contains('breaking')) return; o.classList.add('breaking'); setTimeout(() => { o.classList.add('done'); reveal(); }, 900); };
      $('#slPlan', body).onclick = () => UI.closeSheet(() => Planner.open({ fresh: true, dest, kind: 'sealed' }));
      $('#slDel', body).onclick = e => UI.armed(e.currentTarget, () => { this.save(this.all().filter(x => x.id !== id)); UI.closeSheet(() => { this.renderHome(); UI.toast('Envelope deleted.'); }); }, 'Tap again to delete');
    });
  },
};

HomeMode.init();
