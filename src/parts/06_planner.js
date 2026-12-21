
/* =============================================================================
   PLANNER — full-screen trip planner overlay
   ctx.clanId set → editing the clan's canonical trip; ctx.readOnly → view only
   ============================================================================= */
const Planner = {
  trip: null, tab: 0, day: 0, ctx: { clanId: null, readOnly: false }, editingSetup: false,
  TABS: [
    { id: 'guide', label: 'Place Guide', icon: 'book' },          // first: read about the place, then plan the days
    { id: 'day', label: 'Day Plan', icon: 'route' },
    { id: 'pack', label: 'Packing', icon: 'bag' },
    { id: 'exp', label: 'Expenses', icon: 'wallet' },
    { id: 'group', label: 'Group', icon: 'users' }
  ],

  /** Open planner. opts: { clanId, readOnly, tab } */
  open(opts = {}) {
    this.ctx = { clanId: opts.clanId || null, readOnly: !!opts.readOnly };
    if (opts.tripId) Trips.setActive(opts.tripId);
    this.prefill = opts.dest || ''; this.kind = opts.kind || 'plan';
    this.trip = this.ctx.clanId ? Util.clone(Clans.syncSeats(Clans.get(this.ctx.clanId)).trip) : opts.fresh ? null : this.loadOwn();
    // a trip that already has plans opens on Day Plan; a new one starts with the Place Guide
    const dayTab = this.TABS.findIndex(x => x.id === 'day'), planned = this.trip && (this.trip.days || []).some(d => (d.items || []).length);
    this.tab = opts.tab != null ? opts.tab : planned ? dayTab : 0; this.day = 0; this.editingSetup = false;
    UI.openOverlay('planner', () => Home.render());
    this.render();
  },
  loadOwn() { const t = Trips.loadOwn(); return t ? Util.clone(t) : null; },
  /** Called after login/logout while the planner is open. */
  reload() {
    if (!Nav.has('planner')) return;
    if (!this.ctx.clanId) this.trip = this.loadOwn();
    this.render();
  },
  /** Persist every change immediately — nothing is lost when switching tabs. */
  persist() {
    const t = this.trip; if (!t) return;
    t.updatedAt = Date.now();
    if (t.clanId && Clans.get(t.clanId)) {
      Clans.setTrip(t.clanId, t);
      if (Auth.user && t.ownerId === Auth.user.id) Trips.saveOwn(Util.clone(t));
    } else Trips.saveOwn(t);
    const s = $('#saveInd'); s.innerHTML = icon('check', 'sm') + 'Saved'; s.classList.add('show');
    clearTimeout(this._st); this._st = setTimeout(() => s.classList.remove('show'), 1400);
  },
  canEdit() {
    if (this.ctx.readOnly) return false;
    if (this.trip && this.trip.clanId) { const c = Clans.get(this.trip.clanId); return !!(c && Auth.user && Perm.can(c, Auth.user.id, 'editTrip')); }
    return true;
  },

  render() {
    const t = this.trip;
    $('#plEdit').innerHTML = icon('edit');
    if (!t || this.editingSetup) return this.renderSetup();
    if (this.canEdit() && this.syncPack(t, true)) this.persist();
    const days = Trips.dayCount(t);
    $('#plTitle').textContent = 'Trip to ' + t.destination;
    $('#plSub').textContent = `${Util.fmtDate(t.start)} – ${Util.fmtDate(t.end, { day: 'numeric', month: 'short', year: 'numeric' })} · ${days} day${days > 1 ? 's' : ''} · ${t.travellers.length} traveller${t.travellers.length > 1 ? 's' : ''}`;
    $('#plEdit').hidden = !this.canEdit();
    const tabs = $('#plTabs'); tabs.hidden = false;
    tabs.innerHTML = this.TABS.map((x, i) => {
      const n = x.id === 'day' ? t.days.reduce((a, d) => a + d.items.length, 0) : x.id === 'exp' ? t.expenses.length : x.id === 'group' ? t.travellers.length : x.id === 'pack' ? `${t.packing.filter(p => p.packed).length}/${t.packing.length}` : '';
      return `<button class="tab ${i === this.tab ? 'on' : ''}" data-i="${i}">${icon(x.icon, 'sm')}${x.label}${n !== '' && n !== 0 ? `<span class="n">${n}</span>` : ''}</button>`;
    }).join('');
    $$('.tab', tabs).forEach(b => b.onclick = () => this.go(+b.dataset.i));
    const on = tabs.querySelector('.tab.on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    $('#plFoot').hidden = false;
    $('#plPrev').innerHTML = this.tab === 0 ? icon('close', 'sm') + 'Close' : icon('back', 'sm') + 'Back';
    const last = this.tab === this.TABS.length - 1;
    const clan = t.clanId && Clans.get(t.clanId);
    $('#plNext').innerHTML = last ? (clan ? 'Open Clan Chat' : 'Next: Make Your Clan') + icon('arrowR', 'sm') : 'Next: ' + this.TABS[this.tab + 1].label + icon('arrowR', 'sm');
    $('#plPrev').onclick = () => this.tab === 0 ? Nav.back() : this.go(this.tab - 1);
    $('#plNext').onclick = () => last ? this.finish() : this.go(this.tab + 1);
    const body = $('#plBody');
    const ro = !this.canEdit() ? `<div class="notice">${icon('info', 'sm')}<span>${this.ctx.readOnly || (clan && !Perm.can(clan, Auth.user && Auth.user.id, 'editTrip')) ? 'View-only — only the clan leader can edit the itinerary.' : ''}</span></div>` : '';
    body.innerHTML = `<div class="tab-pane">${ro}<div id="paneHost"></div></div>`;
    const host = $('#paneHost');
    ({ day: () => this.renderDay(host), pack: () => this.renderPack(host), exp: () => ExpensesUI.render(host, this.trip, { onChange: () => { this.persist(); this.renderTabsOnly(); }, canAdd: !this.ctx.readOnly || !!clan }), group: () => this.renderGroup(host), guide: () => this.renderGuide(host) })[this.TABS[this.tab].id]();
    $('.ov-body', $('#planner')).scrollTop = 0;
  },
  renderTabsOnly() { const keep = this.tab; this.tab = keep; const sc = $('.ov-body', $('#planner')).scrollTop; this.render(); $('.ov-body', $('#planner')).scrollTop = sc; },
  go(i) { this.tab = Math.max(0, Math.min(this.TABS.length - 1, i)); this.render(); },
  finish() {
    const c = this.trip.clanId && Clans.get(this.trip.clanId);
    if (c && Auth.user && Clans.member(c, Auth.user.id)) {
      if (Nav.has('chat')) Nav.backTo('chat', () => Chat.render()); else Nav.back(() => Chat.open(c.id));
      return;
    }
    ClanPay.start();
  },

  /* ---------- Setup form (initial trip details) ---------- */
  renderSetup() {
    const t = this.trip; const editing = !!t;
    const lockDates = !!(editing && t && t.clanId && Clans.get(t.clanId)); // paid clan: start locked, end only later
    $('#plTitle').textContent = editing ? 'Edit trip details' : 'Plan your trip';
    $('#plSub').textContent = editing ? t.destination : 'Start with the envelope details';
    $('#plTabs').hidden = true; $('#plFoot').hidden = true; $('#plEdit').hidden = true;
    const today = Util.ymd(new Date());
    const start = t ? t.start : Util.addDays(today, 14), end = t ? t.end : Util.addDays(today, 17);
    const names = t ? t.travellers.map(x => x.name) : [Auth.user ? Auth.user.name : ''];
    const count = t ? t.travellers.length : 4;
    $('#plBody').innerHTML = `
      <form class="card paper setup-card tab-pane" id="setupForm" novalidate autocomplete="off">
        <div class="lt">${editing ? 'Amend your letter' : 'Dear traveller, where shall we go?'}</div>
        <h3>${editing ? 'Trip details' : 'Your journey'}</h3>
        <div class="field"><label class="f" for="sf-dest">Destination</label>
          <div class="ac"><input class="input" id="sf-dest" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-dest" autocomplete="off" placeholder="e.g. Goa, Manali, Jaipur" value="${Util.esc(t ? t.destination : (this.prefill || ''))}" required />
          <ul class="ac-list" id="ac-dest" role="listbox" hidden></ul></div>
          <div class="share-chips" style="margin-top:8px">${Object.values(DESTINATIONS).map(d => `<button type="button" class="chip" data-dest="${d.name}">${d.emoji} ${d.name}</button>`).join('')}</div>
        </div>
        <div class="field"><label class="f" for="sf-from">Starting from</label>
          <div class="ac"><input class="input" id="sf-from" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-from" autocomplete="off" placeholder="e.g. Delhi" value="${Util.esc(t ? t.from : '')}" />
          <ul class="ac-list" id="ac-from" role="listbox" hidden></ul></div></div>
        <div class="field sf-route"><label class="f">Route</label>
          <div class="rb" id="sfRoute"></div>
          <button type="button" class="btn soft sm" id="sfAddStop">${icon('plus', 'sm')}Add a stop on the way</button>
          <small class="hint">Exploring a city on the way? Add it as a stop.</small>
          <div class="rb-map" id="sfMapBox" hidden><div id="sfMap" class="rb-mapin" role="application" aria-label="Route preview"></div><div class="rb-sum" id="sfSum"></div></div>
        </div>
        <div class="grid2">
          <div class="field"><label class="f" for="sf-start">Trip start${lockDates ? ' 🔒' : ''}</label><input class="input" type="date" id="sf-start" min="${editing && t.start < today ? t.start : today}" value="${start}" ${lockDates ? 'readonly aria-readonly="true"' : ''}/><small class="hint">${lockDates ? 'The day you leave home · locked after payment' : 'The day you leave home'}</small></div>
          <div class="field"><label class="f" for="sf-end">Trip end</label><input class="input" type="date" id="sf-end" min="${lockDates ? t.end : start}" value="${end}" /><small class="hint">${lockDates ? 'The day you reach back home · can only be moved later (extra days are paid)' : 'The day you reach back home'}</small></div>
        </div>
        ${editing ? `<p class="hint">Travellers are managed in the <b>Group</b> tab.</p>` : `
        <div class="field"><label class="f" for="sf-count">Number of travellers</label>
          <div class="row" style="align-items:center"><button type="button" class="icon-btn" id="sf-minus" aria-label="Fewer">–</button>
          <input class="input" id="sf-count" type="number" min="1" max="30" value="${count}" style="text-align:center;flex:1" />
          <button type="button" class="icon-btn" id="sf-plus" aria-label="More">+</button></div></div>
        <div class="names-list" id="sf-names"></div>
        <p class="hint">The first name becomes the <b>trip leader</b>. Leave others blank to fill in later.</p>`}
        <div class="err-msg" id="sf-err"></div>
        <div class="row" style="margin-top:8px">
          ${editing ? '<button type="button" class="btn ghost" id="sf-cancel">Cancel</button>' : ''}
          <button class="btn gold" type="submit">${editing ? 'Save details' : 'Start Planning'} ${icon('arrowR', 'sm')}</button>
        </div>
      </form>`;
    const f = $('#setupForm');
    $$('[data-dest]', f).forEach(b => b.onclick = () => { $('#sf-dest').value = b.dataset.dest; });
    // End date can never be before the start date; move it along if needed.
    $('#sf-start').addEventListener('change', () => { if ($('#sf-start').readOnly) return; const s = $('#sf-start').value, e = $('#sf-end'); e.min = s; if (e.value && e.value < s) e.value = s; });
    const byName = n => PLACES.find(p => p.v === n);
    Autocomplete.attach($('#sf-dest'), $('#ac-dest'), PLACES, DEST_SUGGEST.map(byName).filter(Boolean));
    Autocomplete.attach($('#sf-from'), $('#ac-from'), PLACES.filter(p => p.meta !== 'Guide available' && p.meta !== 'State'), ORIGIN_SUGGEST.map(n => PLACES.find(p => p.v === n || p.alias === n)).filter(Boolean));
    this.routeBuilder(f, t ? (t.stops || []) : []);
    if (!editing) {
      const cur = names.slice();
      const drawNames = () => {
        const n = Math.max(1, Math.min(30, parseInt($('#sf-count').value) || 1));
        $$('#sf-names input').forEach((inp, i) => cur[i] = inp.value);
        $('#sf-names').innerHTML = Array.from({ length: n }, (_, i) => `<div class="field"><label class="f">Traveller ${i + 1}${i === 0 ? '<span class="lead-tag">LEADER</span>' : ''}</label><input class="input" data-n="${i}" maxlength="40" placeholder="${i === 0 ? 'Your name' : 'Name (optional)'}" value="${Util.esc(cur[i] || '')}" /></div>`).join('');
      };
      drawNames();
      $('#sf-count').addEventListener('input', drawNames);
      $('#sf-minus').onclick = () => { $('#sf-count').value = Math.max(1, (+$('#sf-count').value || 1) - 1); drawNames(); };
      $('#sf-plus').onclick = () => { $('#sf-count').value = Math.min(30, (+$('#sf-count').value || 1) + 1); drawNames(); };
    } else {
      $('#sf-cancel').onclick = () => { this.editingSetup = false; this.render(); };
    }
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#sf-err'); err.textContent = '';
      const dest = $('#sf-dest').value.trim(), from = $('#sf-from').value.trim(), s = $('#sf-start').value, en = $('#sf-end').value;
      if (!dest) { err.textContent = 'Please choose a destination.'; $('#sf-dest').focus(); return; }
      if (!s || !en) { err.textContent = 'Please pick both trip dates.'; return; }
      if (s < today && !(editing && s === t.start)) { err.textContent = 'Trip start can\'t be in the past. Pick today or a later date.'; return; }
      if (en < s) { err.textContent = 'End date must be on or after the start date.'; return; }
      if (Util.daysBetween(s, en) > 60) { err.textContent = 'Trips can be up to 60 days long.'; return; }
      if (editing) {
        const before = Trips.dayCount(t);
        // A paid clan covers a fixed number of days: adding days needs payment for the extra days.
        const clanRow = t.clanId && Clans.get(t.clanId), newDays = Trips.dayCount({ start: s, end: en });
        if (clanRow && s !== t.start) { err.textContent = `The start date is locked after payment (${Util.fmtDate(t.start)}). Cancel the trip instead if plans changed.`; $('#sf-start').value = t.start; return; }
        if (clanRow && en < t.end) { err.textContent = `The return date can only be moved later, not earlier than ${Util.fmtDate(t.end)}.`; $('#sf-end').value = t.end; return; }
        let shortenNote = '';
        if (clanRow) {
          const paidDays = clanRow.paidDays || before;
          // Moving the start to today (or earlier) starts the trip now and closes the refund window.
          const oldDeadline = Refunds.startTs(clanRow), newStartTs = new Date(s + 'T00:00:00').getTime();
          if (!CONFIG.beta && newStartTs < oldDeadline && Date.now() < oldDeadline && Date.now() >= newStartTs) {
            const go = await UI.confirm('Start the trip today?', `Moving the start date to ${Util.fmtDate(s)} means the trip has started. After this, cancelling gives NO refund (now: 80% back until ${Util.fmtDate(Util.ymd(new Date(oldDeadline)))}).`, { ok: 'Yes, change dates' });
            if (!go) { err.textContent = 'Dates not changed. Your 80% refund window stays open until the trip starts.'; return; }
          }
          if (newDays > paidDays) {
            const extra = newDays - paidDays, cost = CONFIG.pricePerPersonPerDay * clanRow.capacity * extra, dd = n => n + ' day' + (n === 1 ? '' : 's');
            const go = CONFIG.beta || await UI.confirm('Pay for the extra days?', `Your clan has paid for ${dd(paidDays)}. Making the trip ${dd(newDays)} adds ${dd(extra)}: ₹${CONFIG.pricePerPersonPerDay} × ${dd(extra)} × ${clanRow.capacity} spot${clanRow.capacity === 1 ? '' : 's'} = ${Util.inr(cost)}. The new dates are saved after payment.`, { ok: 'Pay ' + Util.inr(cost), danger: false });
            if (!go) { err.textContent = `Your clan is paid for ${dd(paidDays)}. Pay for the extra days, or keep the trip at ${dd(paidDays)} or fewer.`; return; }
            const res = await Payments.checkout({ amount: cost, title: `+${dd(extra)} · ${clanRow.name}`, purpose: 'clan_days', notes: { clanId: clanRow.id } });
            if (!res || res.status !== 'success') { err.textContent = 'Payment not completed, so the dates were not changed.'; return; }
            const cur = Clans.get(clanRow.id); cur.paidDays = newDays;
            cur.payments.push({ id: res.paymentId, amount: cost, mode: res.mode, status: res.status, purpose: `+${dd(extra)}`, ts: Date.now(), by: Auth.user.id });
            Clans.save(cur);
            Clans.post(cur.id, { type: 'system', text: `${Auth.user.name} extended the trip to ${dd(newDays)} (${CONFIG.beta ? 'free in beta' : `paid ${Util.inr(cost)} for ${dd(extra)}`}${res.mode === 'simulated' ? ', simulated preview payment' : ''}).` });
          }
          { const cur = Clans.get(clanRow.id); cur.refundBy = Date.now() < oldDeadline ? newStartTs : Math.min(oldDeadline, newStartTs); /* postponing before the start moves the deadline; once started it is locked */ Clans.save(cur); }
          if (newDays < before) shortenNote = `Trip shortened to ${newDays} day${newDays === 1 ? '' : 's'}. Paid days aren't refunded, but you can extend back up to ${paidDays} days at no extra cost.`;
        }
        const destChanged = t.destination.toLowerCase() !== dest.toLowerCase();
        const planned = t.days.reduce((a, d) => a + d.items.length, 0);
        if (destChanged && planned && !(await UI.confirm('Change destination?', `Your day plan has ${planned} activit${planned === 1 ? 'y' : 'ies'} for ${t.destination}. Changing to ${dest} will clear the day plan so you can plan the new place fresh. Packing, expenses and travellers stay.`, { ok: 'Clear & change' }))) return;
        if (destChanged) {
          t.days.forEach(d => { d.items = []; });
        }
        Object.assign(t, { destination: dest, from, start: s, end: en, stops: this.readStops(f) });
        Trips.syncDays(t);
        if (destChanged) this.syncPack(t);
        this.persist(); this.editingSetup = false; this.render();
        if (destChanged && planned) UI.toast(`Destination changed to ${dest}. Day plan cleared.`);
        if (shortenNote) UI.toast(shortenNote, 'info', 6000);
        else if (Trips.dayCount(t) > before && clanRow) UI.toast(`Trip extended to ${Trips.dayCount(t)} days. Extra days are paid.`);
        return;
      }
      const nm = $$('#sf-names input').map((i, k) => i.value.trim() || (k === 0 ? '' : 'Traveller ' + (k + 1)));
      if (!nm[0]) { err.textContent = 'Please enter the trip leader\'s name.'; $('#sf-names input').focus(); return; }
      this.trip = Trips.create({ destination: dest, from, start: s, end: en, names: nm });
      this.trip.stops = this.readStops(f);
      if (this.kind && this.kind !== 'plan') { this.trip.kind = this.kind; }
      this.persist(); this.tab = 0; this.day = 0; this.render();
      UI.toast('Your trip letter is drafted. Add your day plan!');
    });
    $('#plEdit').onclick = null;
  },

  /* ---------- A. DAY PLAN ---------- */
  CAB: ['driver', 'driverPhone', 'vehicleNo', 'vehicleName', 'vehicleType', 'vehicleColor'],
  cabText(c) { return c ? [c.driver && c.driver + (c.driverPhone ? ' · ' + c.driverPhone : ''), [c.vehicleColor, c.vehicleName].filter(Boolean).join(' ') + (c.vehicleNo ? ' · ' + c.vehicleNo : '')].filter(x => x && x.trim()).join('  ·  ') : ''; },
  hasCab(c) { return !!(c && (c.driver || c.vehicleNo || c.vehicleName)); },
  cabBar(ed) {
    const c = this.trip.cab, on = this.hasCab(c);
    if (!on && !ed) return '';
    return `<button class="cab-bar${on ? ' on' : ''}" id="dp-cab" ${ed ? '' : 'disabled'}>${icon('car', 'sm')}<span><b>${on ? 'Trip driver & vehicle' : 'Set a trip driver & vehicle'}</b><small>${on ? Util.esc(this.cabText(c)) : 'Fill once, used by every activity. You can still change it for one sightseeing.'}</small></span>${ed ? `<em>${on ? 'Edit' : 'Set'}</em>` : ''}</button>`;
  },
  /** copy the trip default into every activity that uses it */
  applyCab() {
    const t = this.trip, c = t.cab || {}; let n = 0;
    t.days.forEach(d => (d.items || []).forEach(x => { if (x.cabMode === 'default') { this.CAB.forEach(k => x[k] = c[k] || ''); n++; } }));
    return n;
  },
  cabForm() {
    const t = this.trip, c = Object.assign({ driver: '', driverPhone: '', vehicleNo: '', vehicleName: '', vehicleType: '', vehicleColor: '' }, t.cab || {});
    const loose = t.days.reduce((n, d) => n + (d.items || []).filter(x => !x.cabMode && !x.driver && !x.vehicleNo).length, 0);
    const inp = (k, label, type = 'text', ph = '') => `<div class="field"><label class="f" for="cf-${k}">${label}</label><input class="input" id="cf-${k}" type="${type}" placeholder="${ph}" value="${Util.esc(c[k])}" /></div>`;
    UI.sheet('Trip driver & vehicle', `
      <form id="cabForm" novalidate autocomplete="off">
        <p class="hint" style="margin-top:0">This is the default for the whole trip. For one sightseeing with a different cab, choose "Different" in that activity.</p>
        <div class="grid2">${inp('driver', 'Driver name', 'text', 'Ramesh')}${inp('driverPhone', 'Driver phone', 'tel', '98xxxxxxxx')}</div>
        <div class="grid2">${inp('vehicleNo', 'Vehicle number', 'text', 'GA 03 AB 1234')}${inp('vehicleName', 'Vehicle name', 'text', 'Innova Crysta')}</div>
        <div class="grid2">${inp('vehicleType', 'Vehicle type', 'text', 'SUV / Sedan')}${inp('vehicleColor', 'Vehicle colour', 'text', 'White')}</div>
        ${loose ? `<label class="same-cab"><input type="checkbox" id="cf-all" checked/><span><b>Also use it in ${loose} activit${loose > 1 ? 'ies' : 'y'} without a driver</b><small>Activities that already have their own driver are not changed.</small></span></label>` : ''}
        <div class="err-msg" id="cf-err"></div>
        <button class="btn gold block" type="submit">Save for the whole trip</button>
        ${this.hasCab(t.cab) ? '<button class="btn ghost block" type="button" id="cf-del" style="margin-top:8px">Remove trip driver</button>' : ''}
      </form>`, body => {
      $('#cabForm', body).addEventListener('submit', e => {
        e.preventDefault();
        const n = {}; this.CAB.forEach(k => n[k] = $('#cf-' + k, body).value.trim());
        if (!this.hasCab(n)) { $('#cf-err', body).textContent = 'Add at least the driver name or the vehicle.'; return; }
        if (n.driverPhone && !/^[+\d\s-]{8,15}$/.test(n.driverPhone)) { $('#cf-err', body).textContent = 'Driver phone looks invalid.'; return; }
        t.cab = n;
        t.days.forEach(d => (d.items || []).forEach(x => { if (x.cabMode !== 'none' && (x.driver || x.vehicleNo) && this.CAB.every(k => (x[k] || '').trim().toLowerCase() === (n[k] || '').trim().toLowerCase())) x.cabMode = 'default'; }));
        if ($('#cf-all', body) && $('#cf-all', body).checked) t.days.forEach(d => (d.items || []).forEach(x => { if (!x.cabMode && !x.driver && !x.vehicleNo) x.cabMode = 'default'; }));
        const cnt = this.applyCab(); this.persist();
        UI.closeSheet(() => { this.renderTabsOnly(); UI.toast(`Trip driver saved${cnt ? ` · used in ${cnt} activit${cnt > 1 ? 'ies' : 'y'}` : ''}.`); });
      });
      $('#cf-del', body) && ($('#cf-del', body).onclick = e => UI.armed(e.currentTarget, () => {
        t.days.forEach(d => (d.items || []).forEach(x => { if (x.cabMode === 'default') { this.CAB.forEach(k => x[k] = ''); x.cabMode = ''; } }));
        delete t.cab; this.persist(); UI.closeSheet(() => { this.renderTabsOnly(); UI.toast('Trip driver removed.'); });
      }, 'Tap again to remove'));
    });
  },
  /** move every tracker dot to where the clock is now (top = start, bottom = end) */
  trackTick(root = document) {
    const now = Date.now();
    $$('.trk', root).forEach(el => {
      const s = +el.dataset.s, e = +el.dataset.e; if (!s || !e || e <= s) return;
      const p = Math.max(0, Math.min(1, (now - s) / (e - s)));
      el.style.setProperty('--p', p.toFixed(4));
      el.classList.toggle('live', now >= s && now < e); el.classList.toggle('done', now >= e);
    });
  },
  renderDay(host) {
    const t = this.trip, ed = this.canEdit();
    if (this.day >= t.days.length) this.day = 0;
    const d = t.days[this.day];
    const g = guideFor(t.destination);
    host.innerHTML = `
      <div class="day-strip">${t.days.map((x, i) => `<button class="day-chip ${i === this.day ? 'on' : ''}" data-d="${i}"><b>Day ${i + 1}</b><span>${Util.fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><div class="ct">${x.items.length ? x.items.length + ' plan' + (x.items.length > 1 ? 's' : '') : '—'}</div></button>`).join('')}</div>
      ${this.cabBar(ed)}
      <div class="row" style="align-items:center;margin-bottom:10px;flex-wrap:wrap">
        <h3 style="margin:0;flex:2">Day ${this.day + 1} · ${Util.fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        ${ed && d.items.length > 1 ? `<button class="btn soft sm" id="dp-sort" style="flex:none">${icon('sort', 'sm')}Sort by time</button>` : ''}
      </div>
      <div id="dp-list">${d.items.length ? d.items.map((a, i) => this.actCard(a, i, d.items.length, ed)).join('') : `<div class="empty"><div class="em">✉️</div><h4>No plans for this day yet</h4><p>Add sightseeing, transfers, meals or your hotel check-in.</p></div>`}</div>
      ${ed ? `<button class="btn gold block" id="dp-add">${icon('plus', 'sm')}Add activity</button>
      ${g ? `<button class="btn ghost block" id="dp-sugg" style="margin-top:8px">${icon('sparkle', 'sm')}Suggest from ${g.name} guide</button>` : ''}` : ''}`;
    $$('.day-chip', host).forEach(b => b.onclick = () => { this.day = +b.dataset.d; this.renderDay(host); });
    const chip = $('.day-chip.on', host); chip && chip.scrollIntoView({ inline: 'center', block: 'nearest' });
    if (!ed) { $$('[data-remind]', host).forEach(b => b.onclick = () => Alerts.remindActivity(t, this.day, b.dataset.remind)); return; }
    $('#dp-add').onclick = () => this.activityForm(null);
    $('#dp-cab') && ($('#dp-cab').onclick = () => this.cabForm());
    $('#dp-sort') && ($('#dp-sort').onclick = () => { d.items.sort((a, b) => (a.time || '99').localeCompare(b.time || '99')); this.persist(); this.renderDay(host); });
    $('#dp-sugg') && ($('#dp-sugg').onclick = () => {
      const used = new Set(t.days.flatMap(x => x.items.map(a => a.title)));
      const pool = g.attractions.filter(a => !used.has(a[0]));
      if (!pool.length) return UI.toast('You have added every suggested attraction already!', 'info');
      const times = ['09:00', '12:30', '16:30'];
      pool.slice(0, 3).forEach((a, i) => d.items.push(this.blankAct({ time: times[i], title: a[0], place: g.name, notes: a[1], mode: 'Cab' })));
      this.persist(); this.renderDay(host); UI.toast('Added suggestions — edit times and details anytime.');
    });
    host.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const i = +b.dataset.i, items = d.items;
      const a = b.dataset.act;
      if (a === 'edit') this.activityForm(i);
      // Moving swaps the two activities but keeps the time slots in place, so times always run in order.
      const move = j => { const x = items[i], y = items[j]; if (x.time && y.time) [x.time, y.time] = [y.time, x.time]; items[i] = y; items[j] = x; this.persist(); this.renderDay(host); };
      if (a === 'up' && i > 0) move(i - 1);
      if (a === 'down' && i < items.length - 1) move(i + 1);
      if (a === 'del') UI.confirm('Delete this activity?', `"${items[i].title}" will be removed from Day ${this.day + 1}.`, { ok: 'Delete' }).then(ok => { if (ok) { items.splice(i, 1); this.persist(); this.renderDay(host); UI.toast('Activity deleted.'); } });
      if (a === 'remind') Alerts.remindActivity(t, this.day, items[i].id);
    };
    this.trackTick(host); clearInterval(this._trk); this._trk = setInterval(() => { if (!document.hidden && Nav.has('planner')) this.trackTick(host); }, 20000);
  },
  blankAct(o = {}) { return Object.assign({ id: Util.uid('act'), time: '', title: '', place: '', from: '', to: '', mode: '', timeEnd: '', pickup: '', cabTime: '', driver: '', driverPhone: '', vehicleNo: '', vehicleName: '', vehicleType: '', vehicleColor: '', notes: '', nightHalt: '', hotel: '', checkIn: '', checkOut: '' }, o); },
  actCard(a, i, n, ed) {
    const tags = [];
    if (a.mode) tags.push(icon('car', 'sm') + Util.esc(a.mode));
    if (a.from || a.to) tags.push(icon('route', 'sm') + Util.esc((a.from || '…') + ' → ' + (a.to || '…')));
    if (a.pickup) tags.push(icon('pin', 'sm') + 'Pickup: ' + Util.esc(a.pickup) + (a.cabTime ? ' @ ' + Util.fmtTime(a.cabTime) : ''));
    if (a.driver) tags.push(icon('user', 'sm') + Util.esc(a.driver) + (a.driverPhone ? ' · ' + Util.esc(a.driverPhone) : '') + (a.cabMode === 'own' && this.hasCab(this.trip.cab) ? ' <em class="tag-diff">different</em>' : ''));
    if (a.vehicleNo || a.vehicleName) tags.push(icon('car', 'sm') + Util.esc([a.vehicleColor, a.vehicleName, a.vehicleType].filter(Boolean).join(' ')) + (a.vehicleNo ? ' · ' + Util.esc(a.vehicleNo) : ''));
    if (a.nightHalt) tags.push(icon('bed', 'sm') + 'Night halt: ' + Util.esc(a.nightHalt));
    if (a.hotel || a.checkIn) tags.push(icon('bed', 'sm') + Util.esc(a.hotel || 'Hotel') + (a.checkIn ? ' · in ' + Util.fmtDT(a.checkIn) : '') + (a.checkOut ? ' · out ' + Util.fmtDT(a.checkOut) : ''));
    // from–to activities: start time on top, end time at the bottom, and a dot that travels down the line with the clock
    const date = (this.trip.days[this.day] || {}).date, at = hm => date && hm ? (() => { const d = Util.parseYmd(date); const [h, m] = hm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); })() : 0;
    const span = a.time && a.timeEnd;
    const tm = span
      ? `<div class="tm trk" data-s="${at(a.time)}" data-e="${at(a.timeEnd)}"><span class="trk-t">${Util.fmtTime(a.time).replace(' ', '<br/>')}</span><span class="trk-line"><i class="trk-fill"></i><i class="trk-dot"></i></span><span class="trk-t end">${Util.fmtTime(a.timeEnd).replace(' ', '<br/>')}</span></div>`
      : `<div class="tm">${a.time ? Util.fmtTime(a.time).replace(' ', '<br/>') : '—'}</div>`;
    return `<div class="act${span ? ' has-trk' : ''}">
      ${tm}
      <h4>${Util.esc(a.title)}</h4>
      ${a.place ? `<div class="pl">${icon('pin', 'sm')}${Util.esc(a.place)}</div>` : ''}
      ${tags.length ? `<div class="tags">${tags.map(x => `<span>${x}</span>`).join('')}</div>` : ''}
      ${a.notes ? `<p class="hint" style="margin:8px 0 0">${Util.esc(a.notes)}</p>` : ''}
      <div class="acts">
        <button class="icon-btn" data-act="remind" data-remind="${a.id}" data-i="${i}" aria-label="Remind me">${icon('bell', 'sm')}</button>
        ${ed ? `<button class="icon-btn" data-act="edit" data-i="${i}" aria-label="Edit">${icon('edit', 'sm')}</button>
        <button class="icon-btn" data-act="up" data-i="${i}" aria-label="Move up" ${i === 0 ? 'disabled style="opacity:.35"' : ''}>${icon('up', 'sm')}</button>
        <button class="icon-btn" data-act="down" data-i="${i}" aria-label="Move down" ${i === n - 1 ? 'disabled style="opacity:.35"' : ''}>${icon('down', 'sm')}</button>
        <button class="icon-btn" data-act="del" data-i="${i}" aria-label="Delete" style="color:var(--danger)">${icon('trash', 'sm')}</button>` : ''}
      </div></div>`;
  },
  activityForm(idx) {
    const t = this.trip, d = t.days[this.day];
    const a = idx == null ? this.blankAct() : this.blankAct(Util.clone(d.items[idx]));   // older activities get the newer fields too
    // driver & vehicle: the trip default, a different one just for this activity, or none
    const CAB = this.CAB, hasDef = this.hasCab(t.cab);
    if (a.sameCab && !a.cabMode) a.cabMode = 'default';                       // from the earlier version
    const sameAsDef = x => hasDef && CAB.every(k => (x[k] || '').trim().toLowerCase() === (t.cab[k] || '').trim().toLowerCase());
    if (hasDef && (!a.cabMode || a.cabMode === 'own') && (a.driver || a.vehicleNo) && sameAsDef(a)) a.cabMode = 'default';
    if (!a.cabMode) a.cabMode = idx == null ? (hasDef ? 'default' : 'none') : (a.driver || a.vehicleNo || a.vehicleName ? 'own' : (hasDef ? 'none' : 'none'));
    if (a.cabMode === 'default' && !hasDef) a.cabMode = 'own';
    const own = a.cabMode === 'own' && !sameAsDef(a) ? a : {};   // 'Different' always starts blank, never with the trip driver
    const inp = (k, label, type = 'text', ph = '') => `<div class="field"><label class="f" for="af-${k}">${label}</label><input class="input" id="af-${k}" type="${type}" placeholder="${ph}" value="${Util.esc(a[k])}" /></div>`;
    UI.sheet(idx == null ? `Add activity · Day ${this.day + 1}` : 'Edit activity', `
      <form id="actForm" novalidate autocomplete="off">
        <div class="grid2">${inp('time', 'From time', 'time')}${inp('timeEnd', 'To time', 'time')}</div>
        <div class="field"><label class="f" for="af-mode">Travel mode</label><select class="input" id="af-mode"><option value="">—</option>${TRAVEL_MODES.map(m => `<option ${a.mode === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div></div>
        ${inp('title', 'Activity title *', 'text', 'e.g. Sunset at Fort Aguada')}
        ${inp('place', 'Place / location', 'text', 'e.g. Mahanadi View Point, Sambalpur')}
        <p class="f-note">Where this activity happens: the spot you visit, eat or stay at. Not the trip destination.</p>
        <div class="grid2">${inp('from', 'Departure', 'text', 'From')}${inp('to', 'Arrival', 'text', 'To')}</div>
        <p class="f-note">Only for travel: where you start and where you reach. Leave empty for sightseeing.</p>
        <details class="grp" ${a.pickup || a.cabMode !== 'none' ? 'open' : ''}><summary>${icon('car', 'sm')}Cab, driver & vehicle</summary>
          <div class="cab-seg" role="radiogroup" aria-label="Driver for this activity">
            <button type="button" data-cm="default" ${hasDef ? '' : 'disabled'} class="${a.cabMode === 'default' ? 'on' : ''}">Trip driver</button>
            <button type="button" data-cm="own" class="${a.cabMode === 'own' ? 'on' : ''}">Different</button>
            <button type="button" data-cm="none" class="${a.cabMode === 'none' ? 'on' : ''}">None</button>
          </div>
          <div class="cab-def" id="af-cdef" ${a.cabMode === 'default' ? '' : 'hidden'}>${icon('car', 'sm')}<span>${hasDef ? Util.esc(this.cabText(t.cab)) : ''}</span></div>
          <div id="af-cown" ${a.cabMode === 'own' ? '' : 'hidden'}>
            <div class="grid2">${inp('driver', 'Driver name', 'text', 'Ramesh').replace(`value="${Util.esc(a.driver)}"`, `value="${Util.esc(own.driver || '')}"`)}${inp('driverPhone', 'Driver phone', 'tel', '98xxxxxxxx').replace(`value="${Util.esc(a.driverPhone)}"`, `value="${Util.esc(own.driverPhone || '')}"`)}</div>
            <div class="grid2">${inp('vehicleNo', 'Vehicle number', 'text', 'GA 03 AB 1234').replace(`value="${Util.esc(a.vehicleNo)}"`, `value="${Util.esc(own.vehicleNo || '')}"`)}${inp('vehicleName', 'Vehicle name', 'text', 'Innova Crysta').replace(`value="${Util.esc(a.vehicleName)}"`, `value="${Util.esc(own.vehicleName || '')}"`)}</div>
            <div class="grid2">${inp('vehicleType', 'Vehicle type', 'text', 'SUV / Sedan').replace(`value="${Util.esc(a.vehicleType)}"`, `value="${Util.esc(own.vehicleType || '')}"`)}${inp('vehicleColor', 'Vehicle colour', 'text', 'White').replace(`value="${Util.esc(a.vehicleColor)}"`, `value="${Util.esc(own.vehicleColor || '')}"`)}</div>
            ${hasDef ? '' : `<label class="same-cab"><input type="checkbox" id="af-mkdef" ${idx == null ? 'checked' : ''}/><span><b>Make this the trip driver</b><small>New activities will use it automatically.</small></span></label>`}
          </div>
          <div class="grid2">${inp('pickup', 'Pickup point', 'text', 'Hotel lobby')}${inp('cabTime', 'Cab arrival time', 'time')}</div>
        </details>
        <details class="grp" ${a.nightHalt || a.hotel || a.checkIn ? 'open' : ''}><summary>${icon('bed', 'sm')}Stay, night halt & hotel</summary>
          ${inp('nightHalt', 'Night halt', 'text', 'e.g. Panaji')}
          ${inp('hotel', 'Hotel name', 'text', 'e.g. Casa Lisboa')}
          <div class="grid2">${inp('checkIn', 'Check-in', 'datetime-local')}${inp('checkOut', 'Check-out', 'datetime-local')}</div>
        </details>
        <div class="field"><div class="f-row"><label class="f" for="af-notes">Notes about the place</label><button type="button" class="sya-write" id="af-siya"><span class="spz" aria-hidden="true"></span><span class="sw-t">Write with ENVI</span></button></div><textarea class="input" id="af-notes" placeholder="Entry fee, timings, what to carry…">${Util.esc(a.notes)}</textarea></div>
        <div class="err-msg" id="af-err"></div>
        <button class="btn gold block" type="submit">${idx == null ? 'Add to Day ' + (this.day + 1) : 'Save changes'}</button>
      </form>`, body => {
      $$('.spz', body).forEach(el => Siya.puzzle(el));
      $('#af-siya', body).onclick = async e => {
        const b = e.currentTarget, lab = $('.sw-t', b), title = $('#af-title', body).value.trim(), place = $('#af-place', body).value.trim(), from = $('#af-from', body).value.trim(), to = $('#af-to', body).value.trim();
        if (!title && !place && !to) { $('#af-err', body).textContent = 'Add a title or place first, then ENVI can write about it.'; return; }
        $('#af-err', body).textContent = ''; Siya.burst($('.spz', b)); b.disabled = true; lab.textContent = 'ENVI is writing…';
        try {
          const txt = await Siya.describe({ title, place, from, to, mode: $('#af-mode', body).value, time: $('#af-time', body).value, dest: t.destination });
          const n = $('#af-notes', body); n.value = n.value.trim() ? n.value.trim() + '\n\n' + txt : txt;
        } finally { b.disabled = false; lab.textContent = 'Write with ENVI'; }
      };
      let cm = a.cabMode;
      $('.cab-seg', body).onclick = e => { const b = e.target.closest('[data-cm]'); if (!b || b.disabled) return; cm = b.dataset.cm; $$('.cab-seg [data-cm]', body).forEach(x => x.classList.toggle('on', x === b)); $('#af-cdef', body).hidden = cm !== 'default'; $('#af-cown', body).hidden = cm !== 'own';
        if (cm === 'own' && hasDef && sameAsDef(Object.fromEntries(CAB.map(k => [k, $('#af-' + k, body).value])))) CAB.forEach(k => $('#af-' + k, body).value = ''); };
      const minDT = (t.start > Util.ymd(new Date()) ? t.start : Util.ymd(new Date())) + 'T00:00';
      ['#af-checkIn', '#af-checkOut'].forEach(id => $(id, body).min = minDT);
      $('#af-checkIn', body).addEventListener('change', e => { $('#af-checkOut', body).min = e.target.value || minDT; });
      $('#actForm', body).addEventListener('submit', e => {
        e.preventDefault();
        Object.keys(a).forEach(k => { const el = $('#af-' + k, body); if (el) a[k] = el.value.trim(); });
        if (!a.title) { $('#af-err', body).textContent = 'Please add an activity title.'; $('#af-title', body).classList.add('err'); return; }
        if (cm === 'own' && a.driverPhone && !/^[+\d\s-]{8,15}$/.test(a.driverPhone)) { $('#af-err', body).textContent = 'Driver phone looks invalid.'; return; }
        if (a.timeEnd && !a.time) { $('#af-err', body).textContent = 'Add the start time too.'; return; }
        if (a.time && a.timeEnd && a.timeEnd <= a.time) { $('#af-err', body).textContent = 'The "to" time must be after the "from" time.'; return; }
        if (a.checkIn && a.checkOut && a.checkOut < a.checkIn) { $('#af-err', body).textContent = 'Check-out must be after check-in.'; return; }
        delete a.sameCab; a.cabMode = cm; let msg = '';
        if (cm === 'own') {
          if (!this.hasCab(a)) { $('#af-err', body).textContent = 'Add the driver name or the vehicle, or choose None.'; return; }
          if ($('#af-mkdef', body) && $('#af-mkdef', body).checked) { t.cab = {}; CAB.forEach(k => t.cab[k] = a[k]); a.cabMode = 'default'; msg = ' Saved as the trip driver.'; }
        } else if (cm === 'none') CAB.forEach(k => a[k] = '');
        if (idx == null) d.items.push(a); else d.items[idx] = a;
        this.applyCab();                                    // 'default' activities always show the current trip driver
        this.persist();
        UI.closeSheet(() => { this.renderTabsOnly(); UI.toast((idx == null ? 'Activity added.' : 'Activity updated.') + msg); });
      });
    });
  },

  /* ---------- B. PACKING ---------- */
  // Keep destination packing tips only for the current destination: drop unticked tips left from earlier destinations.
  syncPack(t, cleanOnly) {
    const g = guideFor(t.destination), keep = g ? 'For ' + g.name : null, n = t.packing.length;
    t.packing = t.packing.filter(p => p.packed || !/^For /.test(p.cat) || p.cat === keep);
    let changed = t.packing.length !== n;
    if (g && !cleanOnly) g.packing.forEach(text => { if (!t.packing.some(p => p.text === text)) { t.packing.push({ id: Util.uid('pk'), cat: keep, text, packed: false }); changed = true; } });
    return changed;
  },
  renderPack(host) {
    const t = this.trip, ed = !this.ctx.readOnly;
    const done = t.packing.filter(p => p.packed).length, tot = t.packing.length;
    const cats = [...new Set(t.packing.map(p => p.cat))];
    host.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="row" style="align-items:center"><div><h3 style="margin:0">Packing checklist</h3><span class="hint">${done} of ${tot} packed</span></div>
        <b style="flex:none;font-family:var(--serif);font-size:1.4rem;color:var(--gold-d)">${tot ? Math.round(done / tot * 100) : 0}%</b></div>
        <div class="progress" style="margin-top:10px"><i style="width:${tot ? done / tot * 100 : 0}%"></i></div>
      </div>
      ${ed ? `<form class="card" id="pk-form" style="margin-bottom:14px" autocomplete="off">
        <label class="f">Add a custom item</label>
        <div class="row"><input class="input" id="pk-text" placeholder="e.g. Trekking poles" maxlength="60" style="flex:2" />
        <select class="input" id="pk-cat">${[...new Set([...cats, 'Other'])].map(c => `<option>${Util.esc(c)}</option>`).join('')}</select></div>
        <button class="btn block" style="margin-top:10px">${icon('plus', 'sm')}Add item</button></form>` : ''}
      ${cats.map(c => `<div class="pack-cat"><h4>${Util.esc(c)}</h4>${t.packing.filter(p => p.cat === c).map(p => `
        <div class="pack-item ${p.packed ? 'done' : ''}" data-id="${p.id}">
          <button class="check" data-tog aria-label="Toggle packed">${p.packed ? icon('check', 'sm') : ''}</button>
          <span class="tx">${Util.esc(p.text)}</span>
          ${ed ? `<button class="icon-btn plain" data-del aria-label="Remove item" style="width:32px;height:32px">${icon('close', 'sm')}</button>` : ''}
        </div>`).join('')}</div>`).join('') || '<div class="empty"><div class="em">🧳</div><h4>Your list is empty</h4></div>'}
      ${ed ? `<div class="row" style="margin-top:10px"><button class="btn ghost" id="pk-reset">${icon('restart', 'sm')}Untick all</button><button class="btn" id="pk-save">${icon('check', 'sm')}Save checklist</button></div>` : ''}`;
    if (!ed) return;
    $('#pk-form').onsubmit = e => {
      e.preventDefault(); const tx = $('#pk-text').value.trim(); if (!tx) return $('#pk-text').focus();
      t.packing.push({ id: Util.uid('pk'), cat: $('#pk-cat').value, text: tx, packed: false }); this.persist(); this.renderTabsOnly(); UI.toast('Item added.');
    };
    host.onclick = e => {
      const row = e.target.closest('.pack-item'); if (!row) return;
      const p = t.packing.find(x => x.id === row.dataset.id);
      if (e.target.closest('[data-tog]') || (e.target.closest('.tx'))) { p.packed = !p.packed; this.persist(); this.renderTabsOnly(); }
      if (e.target.closest('[data-del]')) { t.packing = t.packing.filter(x => x !== p); this.persist(); this.renderTabsOnly(); }
    };
    $('#pk-reset').onclick = () => UI.confirm('Untick every item?', 'All items will be marked as not packed.', { ok: 'Untick all' }).then(ok => { if (ok) { t.packing.forEach(p => p.packed = false); this.persist(); this.renderTabsOnly(); } });
    $('#pk-save').onclick = () => { this.persist(); UI.toast('Checklist saved.'); };
  },

  /* ---------- D. GROUP ---------- */
  renderGroup(host) {
    const t = this.trip, ed = this.canEdit();
    const clan = t.clanId && Clans.get(t.clanId);
    // In a paid clan every traveller needs a spot.
    const isOpen = p => !p.accountId && !p.phone && !p.email && /^Traveller \d+$/.test(p.name); // unfilled spot
    const real = t.travellers.filter(p => !isOpen(p)).length;
    const cap = clan ? clan.capacity : Infinity, full = clan && real >= cap, over = clan ? t.travellers.length - cap : 0;
    const canBuy = clan && Auth.user && Perm.can(clan, Auth.user.id, 'buyCapacity');
    host.innerHTML = `
      ${clan ? `<div class="notice">${icon('shield', 'sm')}<span>Clan <b>${Util.esc(clan.name)}</b> · <b>${Math.min(real, cap)}/${cap}</b> spots filled · ${clan.members.length} joined. Travellers who join via invite are linked automatically.</span></div>` : ''}
      ${over > 0 ? `<div class="notice warn">${icon('info', 'sm')}<span><b>${over} traveller${over > 1 ? 's' : ''} more than the spots.</b> Remove ${over > 1 ? 'them' : 'one'} or buy ${over > 1 ? over + ' more spots' : 'one more spot'} in Clan Settings.</span></div>` : ''}
      <h3>Travellers (${t.travellers.length})</h3>
      ${t.travellers.map((p, i) => {
        const m = clan && p.accountId ? Clans.member(clan, p.accountId) : null;
        return `<div class="member">${Util.avatar(p.name)}
          <div class="info"><b>${Util.esc(p.name)} ${i === 0 ? '<span class="badge gold">Leader</span>' : ''} ${m && m.role === 'co' ? '<span class="badge co">Co-leader</span>' : ''}</b>
          <span>${Util.esc([p.phone ? '+91 ' + p.phone : '', p.email].filter(Boolean).join(' · ') || 'No contact added')}</span>
          <span>${p.accountId ? (m ? '✓ Joined the clan' : '✓ Linked account') : clan && isOpen(p) ? 'Open spot · add a name or share the invite' : 'Not joined yet'}</span></div>
          ${ed ? `<div class="ma"><button class="icon-btn" data-ed="${p.id}" aria-label="Edit ${Util.esc(p.name)}">${icon('edit', 'sm')}</button>
          ${i > 0 && !m ? `<button class="icon-btn" data-rm="${p.id}" aria-label="Remove ${Util.esc(p.name)}" style="color:var(--danger)">${icon('trash', 'sm')}</button>` : ''}</div>` : ''}
        </div>`;
      }).join('')}
      ${ed && full ? `<div class="card gp-full" style="margin-top:14px"><b>${cap > 1 ? `All ${cap} spots are filled` : 'The only spot is filled'}</b><p class="hint" style="margin:6px 0 10px">To add another person, buy an extra spot first. During the trip you pay only for the days left.</p>
        ${canBuy ? `<button class="btn gold block" id="gp-buy">${icon('plus', 'sm')}Buy more spots</button>` : '<p class="hint">Ask the clan leader or a co-leader to buy more spots.</p>'}</div>` : ''}
      ${ed && !full ? `<form class="card" id="gp-form" style="margin-top:14px" autocomplete="off"><label class="f">Add a traveller${clan ? ` <span class="hint">(${cap - real} open spot${cap - real > 1 ? 's' : ''})</span>` : ''}</label>
        <div class="row"><input class="input" id="gp-name" placeholder="Name" maxlength="40" /><button class="btn" style="flex:none">${icon('plus', 'sm')}Add</button></div>
        <p class="hint" style="margin:8px 0 0">${clan ? 'Each traveller uses one spot. Need more? Buy spots in Clan Settings.' : 'Clan price is calculated from the number of travellers.'}</p></form>` : ''}`;
    if (!ed) return;
    $('#gp-buy') && ($('#gp-buy').onclick = () => ClanSettings.open(clan.id));
    $('#gp-form') && ($('#gp-form').onsubmit = e => {
      e.preventDefault(); const n = $('#gp-name').value.trim(); if (n.length < 2) return $('#gp-name').focus();
      const cur = t.clanId && Clans.get(t.clanId);
      if (cur) {
        const spot = t.travellers.find(isOpen); // fill an open spot first
        if (spot) { spot.name = n; this.persist(); this.renderTabsOnly(); return UI.toast(n + ' added to an open spot.'); }
        if (t.travellers.length >= cur.capacity) { UI.toast('All spots are filled. Buy more spots in Clan Settings first.', 'err'); return this.renderTabsOnly(); }
      }
      t.travellers.push({ id: Util.uid('tv'), name: n, phone: '', email: '', accountId: null }); this.persist(); this.renderTabsOnly(); UI.toast(n + ' added.');
    });
    host.onclick = e => {
      const rm = e.target.closest('[data-rm]'), edb = e.target.closest('[data-ed]');
      if (rm) {
        const p = t.travellers.find(x => x.id === rm.dataset.rm);
        const inExp = t.expenses.some(x => x.paidBy === p.id || x.shared.includes(p.id));
        UI.confirm('Remove ' + p.name + '?', inExp ? 'They appear in expenses; those splits will be recalculated without them.' : 'They will be removed from this trip.', { ok: 'Remove' }).then(ok => {
          if (!ok) return;
          t.travellers = t.travellers.filter(x => x !== p);
          t.expenses = t.expenses.filter(x => x.paidBy !== p.id).map(x => ({ ...x, shared: x.shared.filter(id => id !== p.id) })).filter(x => x.shared.length);
          this.persist(); this.renderTabsOnly(); UI.toast(p.name + ' removed.');
        });
      }
      if (edb) this.travellerForm(edb.dataset.ed);
    };
  },
  travellerForm(id) {
    const t = this.trip, p = t.travellers.find(x => x.id === id);
    UI.sheet('Traveller details', `<form id="tvForm" novalidate autocomplete="off">
      <div class="field"><label class="f">Name</label><input class="input" id="tv-n" value="${Util.esc(p.name)}" maxlength="40" /></div>
      <div class="field"><label class="f">Mobile (optional)</label><div class="phone-wrap"><span class="cc">+91</span><input class="input" id="tv-p" inputmode="numeric" maxlength="10" value="${Util.esc(p.phone)}" /></div></div>
      <div class="field"><label class="f">Email (optional)</label><input class="input" id="tv-e" type="email" value="${Util.esc(p.email)}" /></div>
      <div class="err-msg" id="tv-err"></div><button class="btn gold block">Save</button></form>`, body => {
      $('#tvForm', body).onsubmit = e => {
        e.preventDefault();
        const n = $('#tv-n', body).value.trim(), ph = $('#tv-p', body).value.trim(), em = $('#tv-e', body).value.trim();
        if (n.length < 2) return $('#tv-err', body).textContent = 'Enter a name.';
        if (ph && !Util.validPhone(ph)) return $('#tv-err', body).textContent = 'Enter a valid 10-digit mobile number.';
        if (em && !Util.validEmail(em)) return $('#tv-err', body).textContent = 'Enter a valid email.';
        Object.assign(p, { name: n, phone: ph ? Util.normPhone(ph) : '', email: em });
        this.persist(); UI.closeSheet(() => this.renderTabsOnly());
      };
    });
  },

  /* ---------- E. PLACE GUIDE ---------- */
  /** same real photo as the trip card (same cache), behind the guide header */
  heroPhoto(host, dest) {
    if (typeof Explore === 'undefined' || !dest) return;
    Explore.destPhoto(dest).then(p => {
      const h = host.querySelector('.guide-hero'); if (!p || !h || !h.isConnected) return;
      h.classList.add('has-photo'); h.style.backgroundImage = `linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.6)),url("${p.src.replace(/"/g, '%22')}")`;
    }).catch(() => { });
  },
  /** "Recommended for your trip": picks and tips from the guide, matched to your dates, days and group size */
  recos(t, g, ed) {
    const days = t._recDays || t.days.length, ppl = (t.travellers || []).length || 1, m = Util.parseYmd(t.start).getMonth();
    g = g || { name: t.destination, state: '', tagline: '', attractions: [], food: [] };
    const where = g.state + ' ' + g.name + ' ' + t.destination + ' ' + (g.tagline || '');
    const hills = /himachal|uttarakhand|sikkim|jammu|kashmir|ladakh|meghalaya|arunachal|darjeeling|manali|shimla|munnar|ooty|coorg|mussoorie|nainital|spiti|kasol|leh|gangtok|shillong/i.test(where);
    const beach = /goa|andaman|lakshadweep|beach|coast|pondicherry|puducherry|gokarna|varkala|havelock/i.test(where);
    const season = m >= 2 && m <= 5 ? (hills ? ['sun', 'Great time for the hills', 'Pleasant days and cool nights. Carry a light jacket.'] : ['sun', 'Hot months', 'See places early morning and after 4 PM. Keep water and sunscreen.'])
      : m >= 6 && m <= 8 ? ['cloud', 'Monsoon trip', hills ? 'Landslides can close hill roads. Keep a spare day and check road updates.' : beach ? 'Rough sea: water sports are usually closed. Enjoy the green views.' : 'Expect showers. Carry an umbrella and plan indoor stops.']
      : (hills ? ['cloud', 'Cold season', 'Very cold mornings, snow on high passes. Pack thermals and gloves.'] : ['sun', 'Best season', 'Pleasant weather. Book stays early, it is peak time.']);
    const pace = t._recDays ? (days <= 1 ? `A short stop: pick 2–3 places close to where you stay.` : `${days} nights here: about 3 places a day.`) : days <= 1 ? `One-day trip: pick 3–4 nearby places and start early.` : days <= 3 ? `${days} days: about 3 places a day, with a slow evening.` : `${days} days: keep one free half-day to rest or explore on your own.`;
    const ride = ppl >= 7 ? `Group of ${ppl}: a Tempo Traveller is cheaper per person than two cars.` : ppl >= 4 ? `Group of ${ppl}: an SUV (Innova / Ertiga) fits everyone with bags.` : ppl >= 2 ? `${ppl} travellers: a sedan or hatchback is enough.` : 'Solo: local buses, autos and shared cabs save money.';
    // a state-level guide lists other towns of the state, so only a city guide's own sights count as picks here
    const picks = g.auto ? [] : (g.attractions || []).slice(0, this.recN(t));
    const food = (g.food || []).slice(0, 2).map(x => x[0]).join(' and ');
    return `<div class="card guide-sec rec-card"><h3>${icon('sparkle')}Recommended for your trip</h3>
      <div class="rec-tips">
        <div><span>${icon(season[0], 'sm')}</span><p><b>${season[1]}</b>${Util.esc(season[2])}</p></div>
        <div><span>${icon('route', 'sm')}</span><p><b>Pace</b>${Util.esc(pace)}</p></div>
        <div><span>${icon('car', 'sm')}</span><p><b>Getting around</b>${Util.esc(ride)}</p></div>
        ${food ? `<div><span>${icon('star', 'sm')}</span><p><b>Don't miss</b>Try ${Util.esc(food)}.</p></div>` : ''}
      </div>
      <h4 class="rec-h">Top picks in ${Util.esc(t.destination)} for ${days} day${days > 1 ? 's' : ''}</h4>
      <ul id="recPicks">${picks.length ? this.recList(picks.map(([n, d]) => ({ n, d })), ed) : `<li class="hint">Finding the best places in and around ${Util.esc(t.destination)}…</li>`}</ul>
    </div>`;
  },
  recN(t) { return Math.min(8, Math.max(4, (t._recDays || t.days.length) * 3)); },
  recList(l, ed) { return l.map(x => `<li>${ed ? `<button class="btn soft sm add" data-add="${Util.esc(x.n)}" data-note="${Util.esc(x.d)}">${icon('plus', 'sm')}Add</button>` : ''}<b>${Util.esc(x.n)}</b><small>${Util.esc(x.d)}</small></li>`).join(''); },
  /** fill the picks with real places around the traveller's destination (nearest famous first), then the city guide's own sights */
  recFill(host, t, g, ed, near, failed) {
    const box = $('#recPicks', host); if (!box) return;
    const own = g && !g.auto ? (g.attractions || []).map(([n, d]) => ({ n, d })) : [];
    const nb = (near || []).map(x => ({ n: x.n, d: `${x.type} · ${x.km < 1 ? 'in ' + t.destination : x.km + ' km from ' + t.destination}` }));
    const seen = new Set(), out = [];
    [...own.slice(0, 3), ...nb.slice(0, 5), ...own.slice(3), ...nb.slice(5)].forEach(x => { const k = x.n.toLowerCase(); if (!seen.has(k) && out.length < this.recN(t)) { seen.add(k); out.push(x); } });
    if (out.length) box.innerHTML = this.recList(out, ed);
    else if (failed) { box.innerHTML = `<li class="hint">Could not load places right now. <button class="linkish" type="button" id="recRetry">Try again</button></li>`; $('#recRetry', box).onclick = () => { box.innerHTML = `<li class="hint">Finding the best places in and around ${Util.esc(t.destination)}…</li>`; Nearby.find(t.destination).then(l => this.recFill(host, t, g, ed, l)).catch(() => this.recFill(host, t, g, ed, [], true)); }; }
    else box.innerHTML = `<li class="hint">We couldn't find well-known sights around ${Util.esc(t.destination)}. Add your own places in the Day Plan.</li>`;
  },
  /** stops between start and destination: [{ name, nights }] */
  readStops(f) { return $$('.rb-stop', f).map(r => ({ name: $('input', r).value.trim().slice(0, 80), nights: +$('select', r).value || 0 })).filter(x => x.name).slice(0, 8); },
  routeBuilder(f, stops) {
    const box = $('#sfRoute', f), opts = n => [0, 1, 2, 3, 4, 5].map(k => `<option value="${k}" ${k === n ? 'selected' : ''}>${k === 0 ? 'Pass through' : k + ' night' + (k > 1 ? 's' : '')}</option>`).join('');
    const row = (s, i) => `<div class="rb-stop"><span class="rb-dot"></span><div class="ac"><input class="input" placeholder="Stop ${i + 1}, e.g. Delhi" value="${Util.esc(s.name || '')}" aria-label="Stop ${i + 1}"/><ul class="ac-list" hidden></ul></div><select class="input" aria-label="Stay at this stop">${opts(s.nights || 0)}</select><button type="button" class="icon-btn sm" data-rm aria-label="Remove stop">${icon('close', 'sm')}</button></div>`;
    const ends = () => ({ a: $('#sf-from').value.trim(), b: $('#sf-dest').value.trim() });
    const draw = list => {
      const e = ends();
      box.innerHTML = `<div class="rb-end"><span class="rb-dot a"></span><b>${Util.esc(e.a || 'Starting place')}</b></div>${list.map(row).join('')}<div class="rb-end"><span class="rb-dot b"></span><b>${Util.esc(e.b || 'Destination')}</b></div>`;
      $$('.rb-stop input', box).forEach(inp => Autocomplete.attach(inp, inp.nextElementSibling, PLACES.filter(p => p.meta !== 'State')));
      preview();
    };
    const cur = () => this.readStopsRaw(box);
    let tm;
    const preview = () => { clearTimeout(tm); tm = setTimeout(() => this.routePreview(f), 900); };
    $('#sfAddStop', f).onclick = () => { const l = cur(); if (l.length >= 8) return UI.toast('Up to 8 stops.'); l.push({ name: '', nights: 0 }); draw(l); const ins = $$('.rb-stop input', box); ins[ins.length - 1].focus(); };
    box.onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; const i = $$('.rb-stop', box).indexOf(b.closest('.rb-stop')), l = cur(); l.splice(i, 1); draw(l); };
    box.addEventListener('change', preview);
    ['#sf-from', '#sf-dest'].forEach(id => ['change', 'blur'].forEach(ev => $(id, f).addEventListener(ev, () => { const e = ends(), en = $$('.rb-end b', box); if (en[0]) en[0].textContent = e.a || 'Starting place'; if (en[1]) en[1].textContent = e.b || 'Destination'; preview(); })));
    draw(stops.map(s => ({ name: s.name, nights: s.nights || 0 })));
  },
  readStopsRaw(box) { return $$('.rb-stop', box).map(r => ({ name: $('input', r).value, nights: +$('select', r).value || 0 })); },
  /** small map of start → stops → destination (only when start and destination are filled) */
  async routePreview(f) {
    const a = $('#sf-from', f).value.trim(), b = $('#sf-dest', f).value.trim(), mb = $('#sfMapBox', f); if (!mb) return;
    const names = [a, ...this.readStops(f).map(s => s.name), b].filter(Boolean);
    if (!a || !b) { mb.hidden = true; return; }
    const seq = this._rpSeq = (this._rpSeq || 0) + 1;
    mb.hidden = false; $('#sfSum', f).textContent = 'Finding your route…';
    try { await LiveMap.load(); } catch (e) { $('#sfSum', f).textContent = 'Map could not load. Check your internet.'; return; }
    const pts = [];
    for (const n of names) { const p = await RouteMap.geocode(n, ''); if (seq !== this._rpSeq) return; if (p) pts.push({ n, p }); }
    if (!document.body.contains(mb)) return;
    if (!this._rpMap || !document.body.contains(this._rpMap.getContainer())) {
      this._rpMap = L.map($('#sfMap', f), { zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(this._rpMap);
    }
    const m = this._rpMap; if (this._rpLayer) this._rpLayer.remove();
    if (pts.length < 2) { $('#sfSum', f).textContent = 'Some places could not be found on the map. Check the spelling.'; m.setView([22.5, 79], 4); return; }
    const rd = await RouteMap.road(pts.map(x => x.p)); if (seq !== this._rpSeq) return;
    const g = L.layerGroup();
    if (rd) { L.polyline(rd.line, { color: '#0D1B2A', weight: 6, opacity: .25 }).addTo(g); L.polyline(rd.line, { color: '#b48f45', weight: 4 }).addTo(g); }
    else L.polyline(pts.map(x => x.p), { color: '#b48f45', weight: 3, dashArray: '6 8' }).addTo(g);
    pts.forEach((x, i) => L.marker(x.p, { icon: L.divIcon({ html: `<span class="rt-pin${i === 0 ? ' first' : i === pts.length - 1 ? ' last' : ''}">${i + 1}</span>`, className: 'rt-ic', iconSize: [26, 26], iconAnchor: [13, 13] }), title: x.n }).addTo(g));
    g.addTo(m); this._rpLayer = g;
    setTimeout(() => { m.invalidateSize(); m.fitBounds(L.latLngBounds(rd ? rd.line : pts.map(x => x.p)).pad(.15)); }, 60);
    $('#sfSum', f).innerHTML = `${pts.map(x => Util.esc(x.n)).join(' → ')}${rd ? ` · <b>${Math.round(rd.km)} km</b> · about <b>${rd.min >= 60 ? Math.floor(rd.min / 60) + ' h ' + Math.round(rd.min % 60) + ' min' : Math.round(rd.min) + ' min'}</b> driving` : ''}`;
  },
  /** Place Guide: with stops on the way, one guide per place (chips on top) */
  renderGuide(host) {
    const t = this.trip, stops = (t.stops || []).filter(s => s.name);
    if (!stops.length) return this.renderGuideCore(host, t);
    const places = [{ name: t.destination, label: 'Destination', n: null }].concat(stops.map(s => ({ name: s.name, label: s.nights ? s.nights + ' night' + (s.nights > 1 ? 's' : '') : 'On the way', n: s.nights || 0 })));
    if (!places.some(p => p.name === this.guidePlace)) this.guidePlace = t.destination;
    host.innerHTML = `<div class="pg-places" role="tablist" aria-label="Places on this trip">${places.map(p => `<button class="chip${p.name === this.guidePlace ? ' on' : ''}" role="tab" data-gp="${Util.esc(p.name)}"><b>${Util.esc(p.name)}</b><small>${p.label}</small></button>`).join('')}</div><div id="pgBody"></div>`;
    $('.pg-places', host).onclick = e => { const b = e.target.closest('[data-gp]'); if (!b || b.dataset.gp === this.guidePlace) return; this.guidePlace = b.dataset.gp; this.renderGuide(host); };
    const cur = places.find(p => p.name === this.guidePlace);
    // a stop gets its own recommendations, sized to the nights spent there; adding a pick still goes into the Day Plan
    const view = cur.n === null ? t : Object.assign(Object.create(t), { destination: cur.name, _recDays: Math.max(1, cur.n) });
    this.renderGuideCore($('#pgBody', host), view);
  },
  renderGuideCore(host, t) {
    const g = guideFor(t.destination), ed = this.canEdit();
    setTimeout(() => this.heroPhoto(host, t.destination), 0);
    if (!g) {
      host.innerHTML = `<div class="guide-hero" style="background:linear-gradient(135deg,var(--navy),var(--navy-3))"><span class="big">🧭</span><h2>${Util.esc(t.destination)}</h2><p>Detailed guide coming soon for this destination.</p></div>
        ${this.recos(t, null, ed)}
        <div class="card"><h3>General tips for India travel</h3><ul style="padding-left:18px;margin:0">
        <li>Keep digital + paper copies of ID for hotel check-ins.</li><li>UPI works almost everywhere; carry some cash for small towns.</li>
        <li>Save the local emergency number 112.</li><li>Book trains on IRCTC early during holidays.</li></ul></div>
        <div class="card"><h3>Explore our ready guides</h3><div class="share-chips">${Object.values(DESTINATIONS).map(d => `<span class="chip">${d.emoji} ${d.name}</span>`).join('')}</div></div>`;
      Nearby.find(t.destination).then(l => this.recFill(host, t, null, ed, l)).catch(() => this.recFill(host, t, null, ed, [], true));
      host.onclick = e => {
        const b = e.target.closest('[data-add]'); if (!b) return;
        t.days[this.day].items.push(this.blankAct({ title: b.dataset.add, place: t.destination, notes: b.dataset.note }));
        this.persist(); UI.toast(`Added to Day ${this.day + 1}.`); b.disabled = true; b.innerHTML = icon('check', 'sm') + 'Added';
      };
      return;
    }
    const sec = (k, title, ic) => `<div class="card guide-sec"><h3>${icon(ic)}${title}</h3><ul>${g[k].map(([n, d]) => `<li>${ed && k !== 'food' ? `<button class="btn soft sm add" data-add="${Util.esc(n)}" data-note="${Util.esc(d)}">${icon('plus', 'sm')}Day ${this.day + 1}</button>` : ''}<b>${Util.esc(n)}</b><br/><span class="hint">${Util.esc(d)}</span></li>`).join('')}</ul></div>`;
    host.innerHTML = `
      <div class="guide-hero" style="background:${g.grad}"><span class="big">${g.emoji}</span><p>${Util.esc(g.state)}</p><h2>${Util.esc(g.name)}</h2><p>${Util.esc(g.tagline)}</p></div>
      ${this.recos(t, g, ed)}
      ${g.maps ? `<div class="card"><h3>${icon('pin')}Open in Google Maps</h3><div class="share-chips"><a class="chip" target="_blank" rel="noopener" href="${g.maps.sights}">📍 Sights</a><a class="chip" target="_blank" rel="noopener" href="${g.maps.food}">🍽️ Restaurants</a><a class="chip" target="_blank" rel="noopener" href="${g.maps.stay}">🏨 Hotels</a></div><p class="hint" style="margin:8px 0 0">Quick guide based on ${Util.esc(g.state === 'India' ? g.name : g.state)}. Check timings and prices locally.</p></div>` : ''}
      <div class="card guide-sec" id="nearbySec"><h3>${icon('pin')}Famous places within 30 km</h3><p class="hint" style="margin:0">Finding forts, beaches, waterfalls, temples and more near ${Util.esc(g.name)}…</p></div>
      ${sec('attractions', 'Tourist attractions', 'pin')}${sec('food', 'Famous food', 'sun')}${sec('restaurants', 'Restaurants', 'star')}
      ${sec('shopping', 'Shopping', 'bag')}${sec('activities', 'Activities', 'sparkle')}
      <div class="card guide-sec"><h3>${icon('info')}Travel tips</h3><ul>${g.tips.map(x => `<li>${Util.esc(x)}</li>`).join('')}</ul></div>`;
    Nearby.find(t.destination).then(list => {
      this.recFill(host, t, g, ed, list);
      const box = $('#nearbySec', host); if (!box) return;
      box.innerHTML = `<h3>${icon('pin')}Famous places within 30 km</h3>` + (list.length ? `<ul>${list.map(x => `<li>${ed ? `<button class="btn soft sm add" data-add="${Util.esc(x.n)}" data-note="${Util.esc(x.type + ' · ' + x.km + ' km away')}">${icon('plus', 'sm')}Day ${this.day + 1}</button>` : ''}<b>${x.ic} ${Util.esc(x.n)}</b><br/><span class="hint">${Util.esc(x.type)} · ${x.km} km away</span></li>`).join('')}</ul>` : '<p class="hint" style="margin:0">No well-known places found within 30 km.</p>') + '<p class="hint" style="margin:8px 0 0">Live from OpenStreetMap. Distances are straight-line.</p>';
    }).catch(() => { this.recFill(host, t, g, ed, [], true); const box = $('#nearbySec', host); if (box) box.querySelector('.hint').textContent = 'Could not load nearby places right now (no internet, or blocked in this preview). The list below still works.'; });
    host.onclick = e => {
      const b = e.target.closest('[data-add]'); if (!b) return;
      t.days[this.day].items.push(this.blankAct({ title: b.dataset.add, place: g.name, notes: b.dataset.note }));
      this.persist(); UI.toast(`Added to Day ${this.day + 1}.`); b.disabled = true; b.innerHTML = icon('check', 'sm') + 'Added';
    };
  }
};
$('#plSiya').addEventListener('click', () => Siya.burst($('#plSiya .spz'), () => Siya.open({ popup: true })));
$('#plEdit').addEventListener('click', () => { Planner.editingSetup = true; Planner.render(); });

/* Expenses UI — used by the planner tab and the clan chat "Expenses" chip. */
const ExpensesUI = {
  render(host, t, { onChange, canAdd = true } = {}) {
    const r = Expenses.compute(t), me = Auth.user && Trips.travellerFor(t, Auth.user.id);
    const nm = id => Util.esc(Expenses.name(t, id));
    host.innerHTML = `
      <div class="stat-row"><div class="stat"><small>Total spent</small><b>${Util.inr(r.total)}</b></div><div class="stat"><small>Per person</small><b>${Util.inr(Math.round(r.perHead))}</b></div><div class="stat"><small>Expenses</small><b>${t.expenses.length}</b></div></div>
      ${me ? `<div class="exp-status" style="margin-bottom:14px">${this.myStatus(t, me.id, r)}</div>` : ''}
      ${canAdd ? `<form class="card" id="ex-form" novalidate autocomplete="off" style="margin-bottom:14px"><h3>Add expense</h3>
        <div class="grid2"><div class="field"><label class="f">Expense</label><input class="input" id="ex-t" placeholder="e.g. Dinner at Ritz" maxlength="50" /></div>
        <div class="field"><label class="f">Amount (₹)</label><input class="input" id="ex-a" type="number" inputmode="decimal" min="1" step="0.01" placeholder="2400" /></div></div>
        <div class="field"><label class="f">Paid by</label><select class="input" id="ex-p">${t.travellers.map(p => `<option value="${p.id}" ${me && me.id === p.id ? 'selected' : ''}>${Util.esc(p.name)}</option>`).join('')}</select></div>
        <div class="field"><label class="f">Shared by <button type="button" class="link-btn" id="ex-all">select all</button></label><div class="share-chips" id="ex-s">${t.travellers.map(p => `<button type="button" class="chip on" data-s="${p.id}">${Util.esc(p.name)}</button>`).join('')}</div></div>
        <div class="hint" id="ex-each"></div><div class="err-msg" id="ex-err"></div>
        <button class="btn gold block">${icon('plus', 'sm')}Add expense</button></form>` : ''}
      <div class="card" style="margin-bottom:14px"><h3>Who owes whom</h3>
        ${r.settlements.length ? r.settlements.map(s => `<div class="settle">${Util.avatar(Expenses.name(t, s.from), 'sm')}<b>${nm(s.from)}</b> owes <b>${nm(s.to)}</b><span style="margin-left:auto;font-weight:700">${Util.inr(s.amount)}</span></div>`).join('') : `<p class="hint" style="margin:0">All settled — no one owes anything. 🎉</p>`}
      </div>
      <div class="card" style="margin-bottom:14px"><h3>Balances</h3>${t.travellers.map(p => { const v = r.balances[p.id] || 0; return `<div class="bal">${Util.avatar(p.name, 'sm')}<span>${Util.esc(p.name)}</span><span class="v ${v > 0.004 ? 'pos' : v < -0.004 ? 'neg' : ''}">${v > 0.004 ? 'gets back ' + Util.inr(v) : v < -0.004 ? 'owes ' + Util.inr(-v) : 'settled'}</span></div>`; }).join('')}</div>
      <h3>All expenses</h3>
      ${t.expenses.length ? t.expenses.slice().reverse().map(e => `<div class="exp-item"><span class="fi" style="font-size:1.3rem">🧾</span>
        <div class="meta"><b>${Util.esc(e.title)}</b>Paid by ${nm(e.paidBy)} · split ${e.shared.length} way${e.shared.length > 1 ? 's' : ''} (${Util.inr(Math.round(e.amount / e.shared.length * 100) / 100)} each)</div>
        <span class="amt">${Util.inr(e.amount)}</span>${canAdd ? `<button class="icon-btn plain" data-del="${e.id}" aria-label="Delete expense" style="color:var(--danger)">${icon('trash', 'sm')}</button>` : ''}</div>`).join('') : `<div class="empty"><div class="em">🪙</div><h4>No expenses yet</h4><p>Add the first bill — Envelora splits it fairly.</p></div>`}`;
    host.onclick = e => {
      const d = e.target.closest('[data-del]');
      if (d) UI.confirm('Delete this expense?', 'Balances will be recalculated.', { ok: 'Delete' }).then(ok => { if (ok) { t.expenses = t.expenses.filter(x => x.id !== d.dataset.del); onChange && onChange(); } });
    };
    if (!canAdd) return;
    const chips = $$('#ex-s .chip', host);
    const each = () => { const a = +$('#ex-a', host).value || 0, n = chips.filter(c => c.classList.contains('on')).length; $('#ex-each', host).textContent = a && n ? `Each share: ${Util.inr(Math.round(a / n * 100) / 100)} × ${n}` : ''; };
    chips.forEach(c => c.onclick = () => { c.classList.toggle('on'); each(); });
    $('#ex-all', host).onclick = () => { const all = chips.every(c => c.classList.contains('on')); chips.forEach(c => c.classList.toggle('on', !all)); each(); };
    $('#ex-a', host).oninput = each;
    $('#ex-form', host).onsubmit = e => {
      e.preventDefault();
      const title = $('#ex-t', host).value.trim(), amt = Math.round((+$('#ex-a', host).value || 0) * 100) / 100, shared = chips.filter(c => c.classList.contains('on')).map(c => c.dataset.s);
      const err = $('#ex-err', host);
      if (!title) return err.textContent = 'Name the expense.';
      if (!(amt > 0) || amt > 10000000) return err.textContent = 'Enter a valid amount.';
      if (!shared.length) return err.textContent = 'Choose at least one person to share it.';
      t.expenses.push({ id: Util.uid('ex'), title, amount: amt, paidBy: $('#ex-p', host).value, shared, ts: Date.now(), by: Auth.user ? Auth.user.id : null });
      onChange && onChange({ added: true, title, amt });
      UI.toast('Expense added & split.');
    };
  },
  myStatus(t, myId, r) {
    r = r || Expenses.compute(t);
    const v = r.balances[myId] || 0;
    if (v < -0.004) { const to = r.settlements.filter(s => s.from === myId).map(s => Util.esc(Expenses.name(t, s.to))).join(', '); return `<span>You owe${to ? ' ' + to : ''}</span><b class="neg">${Util.inr(-v)}</b>`; }
    if (v > 0.004) { const fr = r.settlements.filter(s => s.to === myId).map(s => Util.esc(Expenses.name(t, s.from))).join(', '); return `<span>${fr || 'Others'} owe${fr.includes(',') ? '' : 's'} you</span><b class="pos">${Util.inr(v)}</b>`; }
    return `<span>Your expenses</span><b>All settled ✓</b>`;
  }
};
