
/* =============================================================================
   TICKETS — clan ticket wallet (bus, train, flight, parking, entry, hotel …)
   - Leader / co-leader upload tickets (photo or PDF) for the clan or chosen members.
   - Everyone sees them; "Show ticket" opens a bright full-screen view for scanning.
   - Reminder 2 h before and a banner in the chat on the day; members mark used.
   Stored per clan under envelora.v1.tickets.{clanId} (prototype: this browser).
   >>> SUPABASE INTEGRATION POINT — table clan_tickets + Storage bucket for files.
   ============================================================================= */
const Tickets = {
  TYPES: [
    ['train', '🚆', 'Train'], ['bus', '🚌', 'Bus'], ['flight', '✈️', 'Flight'], ['cab', '🚕', 'Cab'],
    ['parking', '🅿️', 'Parking'], ['entry', '🎟️', 'Entry ticket'], ['hotel', '🏨', 'Hotel'], ['event', '🎫', 'Event / activity'], ['other', '📄', 'Other']
  ],
  ROUTE: ['train', 'bus', 'flight', 'cab'],
  MAX_IMG: 120 * 1024, MAX_TOTAL: 3 * 1048576, // one small screenshot per ticket · all tickets of a clan (synced via the free database)
  key(cid) { return 'envelora.v1.tickets.' + cid; },
  list(cid) { return Store.get(this.key(cid), []) || []; },
  saveList(cid, l) { return Store.set(this.key(cid), l); },
  type(id) { return this.TYPES.find(x => x[0] === id) || this.TYPES[this.TYPES.length - 1]; },
  canManage(c) { return Perm.can(c, Auth.user && Auth.user.id, 'tickets'); },
  when(t) { return t.date ? new Date(t.date + 'T' + (t.time || '23:59')).getTime() : Infinity; },
  forMe(t, uid) { return !Array.isArray(t.forWho) || t.forWho.includes(uid); },
  usedBy(t, uid) { return !!(t.used && t.used[uid]); },
  label(t) { const ty = this.type(t.type); return t.title || (t.from || t.to ? `${t.from || '…'} → ${t.to || '…'}` : t.place || ty[2]); },
  whenText(t) { return t.date ? Util.fmtDate(t.date, { weekday: 'short', day: 'numeric', month: 'short' }) + (t.time ? ' · ' + Util.fmtTime(t.time) : '') : 'No date'; },
  fsize(f) { return +f.size || (f.blob ? f.blob.size : f.data ? f.data.length * .75 : 0); },
  size(files) { return files.reduce((a, f) => a + this.fsize(f), 0); },
  clanUsed(cid, exceptId) { return this.list(cid).filter(t => t.id !== exceptId).reduce((a, t) => a + this.size(t.files || []), 0); },
  mb(n) { return n >= 1048576 ? +(n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; },
  /** Shrink a ticket photo/screenshot to about 120 KB (readable, small enough to sync for free). */
  async small(file) {
    let max = 1400, q = .8, d = await Util.imageToDataUrl(file, max, q);
    for (let i = 0; i < 8 && d.length * .75 > this.MAX_IMG; i++) { if (q > .5) q -= .1; else max = Math.round(max * .8); d = await Util.imageToDataUrl(file, max, q); }
    if (d.length * .75 > this.MAX_IMG) throw new Error('too big');
    return d;
  },
  /** the file's bytes: kept on this phone (downloaded once) */
  async fileBlob(f) { if (f.blob) return f.blob; if (f.path) return ClanPhotos.blob(f.path); return this.dataBlob(f); },
  /** download every ticket file meant for me, so tickets open offline at the station */
  prefetch(cid) { const uid = Auth.user && Auth.user.id; this.list(cid).filter(t => this.forMe(t, uid)).forEach(t => (t.files || []).forEach(f => f.path && ClanPhotos.blob(f.path))); },

  open(c, view = 'up') {
    this.cid = c.id; this.view = view;
    UI.sheet('🎟️ Tickets', '<div id="tkHost"></div>', body => { this.body = body; this.renderList(); });
  },
  clan() { return Clans.get(this.cid); },
  renderList() {
    const c = this.clan(), host = $('#tkHost', this.body); if (!c || !host) return;
    this.prefetch(c.id);
    const uid = Auth.user.id, all = this.list(c.id).slice().sort((a, b) => this.when(a) - this.when(b));
    const now = Date.now(), done = t => this.usedBy(t, uid) || this.when(t) < now - 6 * 3600e3;
    const shown = this.view === 'up' ? all.filter(t => !done(t)) : this.view === 'mine' ? all.filter(t => this.forMe(t, uid)) : all.filter(done);
    const mg = this.canManage(c), name = id => { const m = Clans.member(c, id); return m ? m.name.split(' ')[0] : 'Someone'; };
    host.innerHTML = `
      ${mg ? `<button class="btn gold block" id="tkAdd">${icon('plus', 'sm')}Add a ticket</button>` : `<div class="notice">${icon('info', 'sm')}<span>Only the clan leader or co-leaders can add tickets. Your tickets show up here when they add them.</span></div>`}
      <div class="tk-tabs">${[['up', 'Upcoming'], ['mine', 'For me'], ['used', 'Used / past']].map(([k, l]) => `<button class="${this.view === k ? 'on' : ''}" data-tkv="${k}">${l}</button>`).join('')}</div>
      ${shown.length ? shown.map(t => {
        const ty = this.type(t.type), mine = this.forMe(t, uid), used = this.usedBy(t, uid);
        return `<div class="tk-card ${used ? 'used' : ''}" data-tk="${t.id}">
          <div class="tk-ic">${ty[1]}</div>
          <div class="tk-main"><small>${ty[2]}${t.ref ? ' · ' + Util.esc(t.ref) : ''}</small><b>${Util.esc(this.label(t))}</b>
            <span>${this.whenText(t)}${t.place && t.place !== this.label(t) ? ' · ' + Util.esc(t.place) : ''}</span>
            <em>${Array.isArray(t.forWho) ? 'For ' + t.forWho.map(name).join(', ') : 'For everyone'}${t.seats ? ' · Seats ' + Util.esc(t.seats) : ''}${used ? ' · ✓ used' : ''}${!mine ? ' · not for you' : ''}</em></div>
          <button class="btn soft sm" data-tks="${t.id}">Show</button></div>`;
      }).join('') : `<div class="tk-empty"><span>🎟️</span><b>${this.view === 'used' ? 'No used tickets yet' : 'No tickets yet'}</b><small>${mg ? 'Add bus, train or flight tickets, parking slips, entry passes and hotel bookings, so everyone has them ready.' : 'Tickets added by the leader will appear here.'}</small></div>`}
      <p class="hint" style="font-size:.76rem;margin-top:10px">You get a reminder 2 hours before each ticket. Tickets are shared with everyone in the clan.</p>`;
    $('#tkAdd', host) && ($('#tkAdd', host).onclick = () => this.renderForm());
    host.onclick = e => {
      const v = e.target.closest('[data-tkv]'); if (v) { this.view = v.dataset.tkv; return this.renderList(); }
      const s = e.target.closest('[data-tks]') || e.target.closest('[data-tk]'); if (s) this.show(s.dataset.tks || s.dataset.tk);
    };
  },
  renderForm(id) {
    const c = this.clan(), host = $('#tkHost', this.body), old = id ? this.list(c.id).find(x => x.id === id) : null;
    const t = old ? Util.clone(old) : { type: 'train', forWho: 'all', files: [] };
    let files = (t.files || []).slice();
    host.innerHTML = `<form id="tkForm" autocomplete="off">
      <h3 style="margin:0 0 8px">${old ? 'Edit ticket' : 'Add a ticket'}</h3>
      <div class="tk-types">${this.TYPES.map(([k, e, l]) => `<button type="button" class="${t.type === k ? 'on' : ''}" data-ty="${k}"><span>${e}</span>${l}</button>`).join('')}</div>
      <div class="tk-route"><div class="field"><label for="tkFrom">From</label><input class="input" id="tkFrom" value="${Util.esc(t.from || '')}" placeholder="e.g. Delhi"/></div>
        <div class="field"><label for="tkTo">To</label><input class="input" id="tkTo" value="${Util.esc(t.to || '')}" placeholder="e.g. Manali"/></div></div>
      <div class="field tk-place"><label for="tkPlace">Place</label><input class="input" id="tkPlace" value="${Util.esc(t.place || '')}" placeholder="e.g. Hadimba Temple / Mall Road parking"/></div>
      <div class="field"><label for="tkTitle">Name (optional)</label><input class="input" id="tkTitle" value="${Util.esc(t.title || '')}" placeholder="e.g. Volvo AC sleeper, 12345 Rajdhani"/></div>
      <div class="row" style="gap:8px"><div class="field" style="flex:1"><label for="tkDate">Date</label><input class="input" type="date" id="tkDate" value="${t.date || c.trip.start}"/></div>
        <div class="field" style="flex:1"><label for="tkTime">Time</label><input class="input" type="time" id="tkTime" value="${t.time || ''}"/></div></div>
      <div class="row" style="gap:8px"><div class="field" style="flex:1"><label for="tkRef">PNR / booking no.</label><input class="input" id="tkRef" value="${Util.esc(t.ref || '')}" placeholder="e.g. 4521367890"/></div>
        <div class="field" style="flex:1"><label for="tkSeats">Seats</label><input class="input" id="tkSeats" value="${Util.esc(t.seats || '')}" placeholder="e.g. B2 31-34"/></div></div>
      <div class="field"><label>Who is this ticket for?</label><div class="tk-who">
        <label><input type="checkbox" id="tkAll" ${t.forWho === 'all' ? 'checked' : ''}/> Everyone</label>
        ${c.members.map(m => `<label><input type="checkbox" data-who="${m.accountId}" ${t.forWho === 'all' || (t.forWho || []).includes(m.accountId) ? 'checked' : ''}/> ${Util.esc(m.name.split(' ')[0])}</label>`).join('')}</div></div>
      <div class="field"><label for="tkNotes">Notes</label><input class="input" id="tkNotes" value="${Util.esc(t.notes || '')}" placeholder="e.g. Board from gate 2, carry ID"/></div>
      <div class="field" hidden><label>Ticket screenshot</label>
        <label class="btn soft block" for="tkFile">${icon('camera', 'sm')}Add ticket screenshot</label><input type="file" id="tkFile" class="vh-file" accept="image/*"/>
        <p class="hint" style="margin:6px 0 0;font-size:.76rem">One photo or screenshot per ticket, shared with the clan. Got a PDF? Take a screenshot of it.</p>
        <div id="tkFiles" class="tk-files"></div></div>
      <p id="tkErr" class="err-msg" role="alert"></p>
      <div class="row" style="gap:8px"><button type="button" class="btn ghost" id="tkCancel">Cancel</button><button class="btn gold" style="flex:1" id="tkSave">${old ? 'Save changes' : 'Add ticket'}</button></div>
    </form>`;
    const f = $('#tkForm', host);
    const syncType = () => { const r = this.ROUTE.includes(t.type); $('.tk-route', f).hidden = !r; $('.tk-place', f).hidden = r; $$('[data-ty]', f).forEach(b => b.classList.toggle('on', b.dataset.ty === t.type)); };
    const thumb = x => x.blob ? `<img src="${x.url || (x.url = URL.createObjectURL(x.blob))}" alt=""/>` : x.path ? `<img src="${ClanPhotos.BLANK}" data-sp="${Util.esc(x.path)}" alt=""/>` : `<img src="${Util.url(x.data)}" alt=""/>`;
    const drawFiles = () => { setTimeout(() => ClanPhotos.hydrate($('#tkFiles', f)), 0); $('#tkFiles', f).innerHTML = files.map((x, i) => `<div>${/^image/.test(x.mime) ? thumb(x) : '<span class="pdf">PDF</span>'}<small>${Util.esc(x.name)}</small><button type="button" data-rf="${i}" aria-label="Remove file">${icon('close', 'sm')}</button></div>`).join('') + (files.length ? `<p class="hint">${this.mb(this.size(files))} · clan tickets use ${this.mb(this.clanUsed(this.clan().id, old && old.id) + this.size(files))} of ${this.mb(this.MAX_TOTAL)}</p>` : ''); };
    syncType(); drawFiles();
    f.onclick = e => {
      const b = e.target.closest('[data-ty]'); if (b) { t.type = b.dataset.ty; syncType(); }
      const r = e.target.closest('[data-rf]'); if (r) { files.splice(+r.dataset.rf, 1); drawFiles(); }
    };
    $('#tkAll', f).onchange = e => $$('[data-who]', f).forEach(x => x.checked = e.target.checked);
    $$('[data-who]', f).forEach(x => x.onchange = () => { $('#tkAll', f).checked = $$('[data-who]', f).every(y => y.checked); });
    $('#tkFile', f).onchange = async e => {
      const err = $('#tkErr', f); err.textContent = '';
      const file = e.target.files[0];
      if (file) {
        if (!/^image\//.test(file.type)) err.textContent = 'Please choose a photo or screenshot of the ticket. For a PDF, take a screenshot of it.';
        else {
          try { const data = await this.small(file); files = [{ name: file.name, mime: 'image/jpeg', data, size: Math.round(data.length * .75) }]; }
          catch (x) { err.textContent = `Couldn't use "${file.name}". Try a cropped screenshot of just the ticket.`; }
          if (files.length && this.clanUsed(this.clan().id, old && old.id) + this.size(files) > this.MAX_TOTAL) { files = []; err.textContent = `This clan's tickets are full (${this.mb(this.MAX_TOTAL)}). Delete an old ticket first.`; }
        }
      }
      e.target.value = ''; drawFiles();
    };
    $('#tkCancel', f).onclick = () => this.renderList();
    f.onsubmit = e => {
      e.preventDefault(); const err = $('#tkErr', f);
      const who = $('#tkAll', f).checked ? 'all' : $$('[data-who]', f).filter(x => x.checked).map(x => x.dataset.who);
      Object.assign(t, { from: $('#tkFrom', f).value.trim(), to: $('#tkTo', f).value.trim(), place: $('#tkPlace', f).value.trim(), title: $('#tkTitle', f).value.trim(), date: $('#tkDate', f).value, time: $('#tkTime', f).value, ref: $('#tkRef', f).value.trim(), seats: $('#tkSeats', f).value.trim(), notes: $('#tkNotes', f).value.trim(), forWho: who, files });
      if (this.ROUTE.includes(t.type)) t.place = ''; else { t.from = ''; t.to = ''; }
      if (!files.length && !t.ref && !t.title && !t.from && !t.to && !t.place) { err.textContent = 'Add a PNR/booking number or a name.'; return; }
      if (who !== 'all' && !who.length) { err.textContent = 'Choose at least one member.'; return; }
      if (!t.date) { err.textContent = 'Pick the date of travel or visit.'; return; }
      const cur = this.clan(); if (!this.canManage(cur)) { err.textContent = 'Only the leader or co-leaders can add tickets.'; return; }
      t.files = files.filter(x => x.data).map(x => ({ name: x.name, mime: x.mime, size: this.fsize(x), data: x.data }));
      const l = this.list(cur.id);
      if (old) { const i = l.findIndex(x => x.id === old.id); l[i] = Object.assign(t, { editedAt: Date.now() }); }
      else l.push(Object.assign(t, { id: Util.uid('tk'), by: Auth.user.id, byName: Auth.user.name, at: Date.now(), used: {} }));
      if (!this.saveList(cur.id, l)) { err.textContent = 'Phone storage for this app is full. Remove an old ticket or use a smaller screenshot.'; return; }
      if (!old) { Clans.post(cur.id, { type: 'text', text: `${this.type(t.type)[1]} New ticket · ${this.type(t.type)[2]}: ${this.label(t)} · ${this.whenText(t)}. Open 🎟️ Tickets to see it.` }); Chat.renderMessages && Chat.renderMessages(); }
      UI.toast(old ? 'Ticket updated.' : 'Ticket added for the clan.'); this.view = 'up'; this.renderList(); this.banner();
    };
  },
  dataBlob(f) { const [h, b] = f.data.split(','), bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: f.mime }); },
  show(id) {
    const c = this.clan(), t = this.list(c.id).find(x => x.id === id); if (!t) return;
    const uid = Auth.user.id, ty = this.type(t.type), mg = this.canManage(c), used = this.usedBy(t, uid);
    const el = document.createElement('div'); el.className = 'tk-view'; el.id = 'tkView'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ticket');
    el.innerHTML = `<div class="tk-vh"><button class="icon-btn" id="tkvClose" aria-label="Close">${icon('back')}</button><div><small>${ty[1]} ${ty[2]}</small><b>${Util.esc(this.label(t))}</b></div></div>
      <div class="tk-vb">
        <div class="tk-facts"><div><span>When</span><b>${this.whenText(t)}</b></div>
          ${t.ref ? `<div><span>PNR / booking</span><b class="tk-ref">${Util.esc(t.ref)}</b><button class="btn soft sm" id="tkvCopy">${icon('copy', 'sm')}Copy</button></div>` : ''}
          ${t.seats ? `<div><span>Seats</span><b>${Util.esc(t.seats)}</b></div>` : ''}
          ${t.place ? `<div><span>Place</span><b>${Util.esc(t.place)}</b></div>` : ''}
          ${t.notes ? `<div><span>Notes</span><b>${Util.esc(t.notes)}</b></div>` : ''}</div>
        ${(t.files || []).map((f, i) => /^image/.test(f.mime) ? (f.path ? `<img class="tk-img" src="${ClanPhotos.BLANK}" data-sp="${Util.esc(f.path)}" alt="Ticket ${i + 1}"/>` : `<img class="tk-img" src="${Util.url(f.data)}" alt="Ticket ${i + 1}"/>`) : `<div class="tk-pdf"><span>PDF</span><b>${Util.esc(f.name)}</b><div class="row" style="gap:8px"><button class="btn gold sm" data-pdf="${i}">Open PDF</button><button class="btn soft sm" data-dl="${i}">Download</button></div></div>`).join('') || '<p class="hint" style="text-align:center">No file attached — show the PNR / booking number above.</p>'}
        <p class="hint" style="text-align:center;font-size:.76rem">Added by ${Util.esc(t.byName || 'the leader')}. Turn your screen brightness up when you show this at the gate.</p>
        <div class="tk-vact"><button class="btn ${used ? 'soft' : 'gold'}" id="tkvUsed">${used ? '↺ Mark as not used' : '✓ Mark as used'}</button>
          ${mg ? `<button class="btn soft" id="tkvEdit">${icon('edit', 'sm')}Edit</button><button class="btn soft" id="tkvDel" style="color:var(--danger)">${icon('trash', 'sm')}Delete</button>` : ''}</div>
      </div>`;
    document.body.appendChild(el); ClanPhotos.hydrate(el);
    let lock = null; try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => lock = l).catch(() => { }); } catch (e) { }
    Nav.open('tkView', () => { el.remove(); try { lock && lock.release(); } catch (e) { } });
    $('#tkvClose', el).onclick = () => Nav.back();
    $('#tkvCopy', el) && ($('#tkvCopy', el).onclick = () => { try { navigator.clipboard.writeText(t.ref).then(() => UI.toast('Copied ' + t.ref)); } catch (e) { UI.toast(t.ref, 'info'); } });
    el.addEventListener('click', e => {
      const p = e.target.closest('[data-pdf]'), d = e.target.closest('[data-dl]');
      if (p) { const f = t.files[+p.dataset.pdf], w = window.open('', '_blank'); this.fileBlob(f).then(b => { if (!b) { w && w.close(); return UI.toast('Could not download the ticket. Check your internet.', 'err'); } const u = URL.createObjectURL(b); if (w) w.location = u; else Studio.save(b, f.name || 'ticket.pdf'); setTimeout(() => URL.revokeObjectURL(u), 60000); }); }
      if (d) { const f = t.files[+d.dataset.dl]; this.fileBlob(f).then(b => b ? Studio.save(b, f.name || 'ticket') : UI.toast('Could not download the ticket. Check your internet.', 'err')); }
    });
    $('#tkvUsed', el).onclick = () => {
      const l = this.list(c.id), x = l.find(y => y.id === id); if (!x) return; x.used = x.used || {};
      if (x.used[uid]) delete x.used[uid]; else x.used[uid] = Date.now();
      this.saveList(c.id, l); UI.toast(x.used[uid] ? 'Marked as used.' : 'Marked as not used.');
      Nav.back(() => { this.renderList(); this.banner(); });
    };
    $('#tkvEdit', el) && ($('#tkvEdit', el).onclick = () => Nav.back(() => this.renderForm(id)));
    $('#tkvDel', el) && ($('#tkvDel', el).onclick = async () => {
      if (!(await UI.confirm('Delete this ticket?', `"${this.label(t)}" will be removed for everyone in the clan.`, { ok: 'Delete' }))) return;
      this.saveList(c.id, this.list(c.id).filter(x => x.id !== id)); UI.toast('Ticket deleted.');
      const paths = (t.files || []).filter(f => f.path).map(f => f.path);
      if (paths.length) { paths.forEach(p => DeviceFiles.del(p)); Cloud.on() && Cloud.sb.storage.from(ClanPhotos.BUCKET).remove(paths).catch(() => { }); }
      Nav.back(() => { this.renderList(); this.banner(); });
    });
  },
  /** Next ticket for me within 12 h — banner above the chat. */
  next(c, uid, now = Date.now()) {
    return this.list(c.id).filter(t => this.forMe(t, uid) && !this.usedBy(t, uid) && this.when(t) !== Infinity && this.when(t) > now - 3600e3 && this.when(t) - now < 12 * 3600e3).sort((a, b) => this.when(a) - this.when(b))[0];
  },
  banner() {
    const c = Chat.clanId && Clans.get(Chat.clanId), sc = $('#chScroll'); let b = $('#tkBanner');
    const t = c && Auth.user && this.next(c, Auth.user.id);
    if (!t || !sc) { b && b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'tkBanner'; b.className = 'tk-banner'; sc.parentNode.insertBefore(b, sc); }
    const ty = this.type(t.type), mins = Math.round((this.when(t) - Date.now()) / 60000);
    b.innerHTML = `<span>${ty[1]}</span><div><b>${Util.esc(this.label(t))}</b><small>${mins > 0 ? (mins >= 60 ? `in ${Math.floor(mins / 60)} h ${mins % 60} min` : `in ${mins} min`) : 'now'} · ${t.time ? Util.fmtTime(t.time) : 'today'}${t.ref ? ' · ' + Util.esc(t.ref) : ''}</small></div><em>Show ticket</em>`;
    b.onclick = () => { this.cid = c.id; this.show(t.id); };
  },
  /** Reminder 2 h before each of my tickets (while the app is open). */
  tick(now = Date.now()) {
    if (!Auth.user) return;
    const uid = Auth.user.id, k = KEYS.acct(uid, 'tkNotified'), sent = Store.get(k, {}) || {}; let ch = false;
    Clans.listFor(uid).forEach(c => this.list(c.id).forEach(t => {
      const w = this.when(t); if (w === Infinity || sent[t.id] || !this.forMe(t, uid) || this.usedBy(t, uid)) return;
      if (w - now <= 2 * 3600e3 && w > now - 15 * 60e3) {
        sent[t.id] = now; ch = true; const ty = this.type(t.type);
        UI.toast(`${ty[1]} ${ty[2]} ${this.label(t)} at ${t.time ? Util.fmtTime(t.time) : 'today'}. Your ticket is in Tickets.`, 'info', 7000);
        Alerts.notify(`${ty[1]} ${ty[2]} at ${t.time ? Util.fmtTime(t.time) : 'today'}`, `${this.label(t)}${t.ref ? ' · PNR ' + t.ref : ''} · open Envelora to show your ticket`);
      }
    }));
    if (ch) Store.set(k, sent);
    if ($('#chat.open')) this.banner();
  }
};
setTimeout(() => Tickets.tick(), 3000);
setInterval(() => Tickets.tick(), 30000);
