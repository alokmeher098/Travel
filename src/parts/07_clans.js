
/* =============================================================================
   PAYMENTS — Razorpay placeholder + clearly-labelled simulated checkout
   ============================================================================= */
const Payments = {
  isLive() { return !!(CONFIG.razorpay.keyId); },
  /** Returns { status:'success'|'failed', mode:'simulated'|'live', paymentId, amount } or null (dismissed). */
  async checkout({ amount, title, purpose, notes = {} }) {
    if (CONFIG.beta || amount <= 0) return { status: 'success', mode: 'beta', paymentId: 'beta_' + Date.now().toString(36), amount: 0 };
    if (this.isLive()) {
      try { return await this.live({ amount, title, purpose, notes }); }
      catch (e) { UI.toast('Live payment unavailable: ' + e.message, 'err'); return null; }
    }
    return this.simulate({ amount, title, purpose });
  },

  /* >>> RAZORPAY INTEGRATION POINT
     Flow: 1) server creates an order with the SECRET key  →  2) Razorpay Checkout opens with the PUBLIC key id
           3) server verifies razorpay_signature (HMAC SHA256 of order_id|payment_id with secret)  →  4) server marks clan paid.
     The client NEVER decides that a payment succeeded on its own. */
  async live({ amount, title, purpose, notes }) {
    await this.loadScript('https://checkout.razorpay.com/v1/checkout.js');
    const orderRes = await fetch(CONFIG.razorpay.createOrderUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount_paise: Math.round(amount * 100), purpose, notes }) });
    if (!orderRes.ok) throw new Error('could not create order');
    const order = await orderRes.json();
    return new Promise(resolve => {
      const rzp = new window.Razorpay({
        key: CONFIG.razorpay.keyId, amount: order.amount, currency: 'INR', name: 'Envelora', description: title, order_id: order.id,
        prefill: { name: Auth.user && Auth.user.name, email: Auth.user && Auth.user.email, contact: Auth.user && Auth.user.phone },
        theme: { color: '#0D1B2A' },
        handler: async resp => {
          const v = await fetch(CONFIG.razorpay.verifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) }).then(r => r.json()).catch(() => ({ verified: false }));
          resolve({ status: v.verified ? 'success' : 'failed', mode: 'live', paymentId: resp.razorpay_payment_id, amount });
        },
        modal: { ondismiss: () => resolve(null) }
      });
      rzp.open();
    });
  },
  loadScript(src) { return new Promise((res, rej) => { if ($(`script[src="${Util.url(src)}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script blocked')); document.head.appendChild(s); }); },

  /** PREVIEW MODE — no API key configured. Nothing is charged. */
  simulate({ amount, title }) {
    return new Promise(resolve => {
      let settled = false; const finish = v => { if (!settled) { settled = true; resolve(v); } };
      UI.sheet('Checkout · Preview mode', `
        <div class="notice">${icon('info', 'sm')}<span><b>SIMULATED PAYMENT.</b> No Razorpay key is configured, so no money will be charged and this is <u>not</u> a real transaction.</span></div>
        <div class="rzp">
          <div class="rz-h">${Brand.seal(0, true)}<div><b>Envelora</b><br/><small style="opacity:.75">${Util.esc(title)}</small></div><b style="margin-left:auto;font-size:1.3rem">${Util.inr(amount)}</b></div>
          <div style="padding:14px">
            <label class="f">Payment method (preview)</label>
            <div class="pay-methods">${['UPI', 'Debit / Credit card', 'Netbanking', 'Wallet'].map((m, i) => `<button type="button" class="pay-m ${i === 0 ? 'on' : ''}">${icon(i === 0 ? 'phone' : 'wallet', 'sm')}${m}</button>`).join('')}</div>
            <div id="sim-state"></div>
            <button class="btn gold block" id="sim-ok">Simulate successful payment · ${Util.inr(amount)}</button>
            <button class="btn ghost block" id="sim-fail" style="margin-top:8px">Simulate failed payment</button>
          </div>
        </div>`, body => {
        $$('.pay-m', body).forEach(b => b.onclick = () => $$('.pay-m', body).forEach(x => x.classList.toggle('on', x === b)));
        const run = ok => {
          $('#sim-ok', body).disabled = $('#sim-fail', body).disabled = true;
          $('#sim-state', body).innerHTML = `<div class="row" style="align-items:center;margin-bottom:12px;gap:10px;flex:none"><span class="spinner" style="flex:none"></span><span>Processing simulated payment…</span></div>`;
          setTimeout(() => {
            const res = ok ? { status: 'success', mode: 'simulated', paymentId: 'sim_pay_' + Util.token(12), amount } : { status: 'failed', mode: 'simulated' };
            UI._sheetClose = null;                 // don't treat this close as a dismissal
            UI.closeSheet(() => finish(res));
          }, 1200);
        };
        $('#sim-ok', body).onclick = () => run(true);
        $('#sim-fail', body).onclick = () => run(false);
      }, () => finish(null));
    });
  }
};

/* =============================================================================
   CLANS — data, roles & permissions, invites, capacity
   Each clan is stored under KEYS.clan(id) to simulate a shared backend row.
   >>> SUPABASE INTEGRATION POINT — replace Store calls with `clans`, `clan_members`, `messages` tables.
   ============================================================================= */
const ROLE_LABEL = { leader: 'Leader', co: 'Co-leader', member: 'Member' };
const Clans = {
  get(id) { return id ? Store.get(KEYS.clan(id)) : null; },
  save(c) { c.updatedAt = Date.now(); return Store.set(KEYS.clan(c.id), c); },
  member(c, accId) { return c && accId ? c.members.find(m => m.accountId === accId) : null; },
  idsFor(accId) { return Store.get(KEYS.acct(accId, 'clans'), []); },
  listFor(accId) {
    if (!accId) return [];
    return this.idsFor(accId).map(id => this.get(id)).filter(c => c && this.member(c, accId)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  },
  linkAccount(accId, clanId) { const ids = this.idsFor(accId).filter(x => x !== clanId); ids.unshift(clanId); Store.set(KEYS.acct(accId, 'clans'), ids); },
  unlinkAccount(accId, clanId) { Store.set(KEYS.acct(accId, 'clans'), this.idsFor(accId).filter(x => x !== clanId)); },
  inviteUrl(c) { return location.href.split('#')[0] + '#join=' + c.id + '.' + c.token; },
  days(c) { return Trips.dayCount(c.trip); },
  /** Every spot is a traveller seat in the clan trip ("Traveller 5"…); joining members fill free seats. */
  syncSeats(c) {
    if (!c || !c.trip) return c; let added = 0;
    while (c.trip.travellers.length < c.capacity) { c.trip.travellers.push({ id: Util.uid('tv'), name: 'Traveller ' + (c.trip.travellers.length + 1), phone: '', email: '' }); added++; }
    if (added) this.save(c);
    return c;
  },
  /** Days a new spot must cover: the paid days, or the trip length if longer. Stops 'shorten → buy cheap spots → extend free'. */
  billDays(c) { return Math.max(c.paidDays || 0, Trips.dayCount(c.trip)); },
  /** Days an extra spot is charged for: the whole trip before it starts, only the days left (today → last day) during it, 0 after it ends. */
  spotDays(c) {
    const today = Util.ymd(new Date());
    if (today > c.trip.end) return 0;
    if (today >= c.trip.start) return Util.daysBetween(today, c.trip.end) + 1;
    return this.billDays(c);
  },

  create({ trip, name, desc, payment }) {
    const u = Auth.user;
    const c = {
      id: Util.uid('clan'), kind: trip.kind || 'plan', token: Util.token(12), name, desc: desc || `Our ${trip.destination} trip, made with love.`, photo: null,
      createdAt: Date.now(), createdBy: u.id, capacity: trip.travellers.length, paidTravellers: trip.travellers.length, paidDays: Trips.dayCount(trip),
      members: [{ accountId: u.id, name: u.name, contact: Auth.contactOf(u), role: 'leader', joinedAt: Date.now() }],
      messages: [], photos: [], payments: [{ ...payment, purpose: 'Clan creation', ts: Date.now(), by: u.id }], trip: null
    };
    trip.clanId = c.id; trip.ownerId = u.id;
    if (trip.travellers[0]) { trip.travellers[0].accountId = u.id; }
    c.trip = Util.clone(trip);
    this.save(c); this.linkAccount(u.id, c.id);
    Trips.saveOwn(Util.clone(trip));
    this.post(c, { type: 'system', text: `${u.name} created the clan "${name}" · ${c.capacity} spot${c.capacity > 1 ? 's' : ''}${payment.mode === 'simulated' ? ' (simulated preview payment)' : ''}.` });
    this.post(c, { type: 'system', text: `Trip to ${trip.destination}: ${Util.fmtDate(trip.start)} – ${Util.fmtDate(trip.end)}. Share the invite link to bring everyone in.` });
    return c;
  },
  setTrip(id, trip) { const c = this.get(id); if (!c) return; c.trip = Util.clone(trip); this.save(c); },

  /** Append a message (system / text / score / alert / photo). */
  post(cOrId, msg) {
    const c = typeof cOrId === 'string' ? this.get(cOrId) : this.get(cOrId.id) || cOrId;
    if (!c) return;
    const u = Auth.user;
    const m = Object.assign({ id: Util.uid('m'), ts: Date.now(), by: msg.type === 'system' ? null : u && u.id, name: msg.type === 'system' ? null : u && u.name }, msg);
    c.messages.push(m);
    if (c.messages.length > 500) c.messages = c.messages.slice(-500);
    this.save(c);
    // >>> SUPABASE INTEGRATION POINT — supabase.from('messages').insert({...}); Realtime broadcasts to members.
    if (Chat.clanId === c.id) Chat.renderMessages(true);
    return m;
  },

  /** Invite join. Returns { ok, reason } */
  join(clanId, user) {
    const c = this.get(clanId);
    if (!c) return { ok: false, reason: 'missing' };
    if (this.member(c, user.id)) { this.linkAccount(user.id, c.id); return { ok: true, reason: 'already', clan: c }; }
    if (c.members.length >= c.capacity) return { ok: false, reason: 'full', clan: c };
    c.removed = (c.removed || []).filter(x => x !== user.id);
    c.members.push({ accountId: user.id, name: user.name, contact: Auth.contactOf(user), role: 'member', joinedAt: Date.now() });
    // Link to a matching traveller (same name or contact), else a placeholder, else add new.
    const t = c.trip, lc = s => String(s || '').toLowerCase().trim();
    let tv = t.travellers.find(x => !x.accountId && ((x.phone && x.phone === user.phone) || (x.email && lc(x.email) === user.email) || lc(x.name) === lc(user.name)));
    if (!tv) tv = t.travellers.find(x => !x.accountId && /^traveller \d+$/i.test(x.name));
    if (tv) Object.assign(tv, { accountId: user.id, name: user.name, phone: user.phone || tv.phone, email: user.email || tv.email });
    else t.travellers.push({ id: Util.uid('tv'), name: user.name, phone: user.phone, email: user.email, accountId: user.id });
    this.save(c); this.linkAccount(user.id, c.id);
    this.post(c, { type: 'system', text: `${user.name} joined using this group's invite link.` });
    return { ok: true, reason: 'joined', clan: this.get(c.id) };
  },
  removeMember(c, accId) {
    const m = this.member(c, accId); if (!m) return;
    c.members = c.members.filter(x => x !== m);
    c.removed = [...new Set((c.removed || []).concat(accId))]; // tells the server this member left on purpose
    const tv = Trips.travellerFor(c.trip, accId); if (tv) tv.accountId = null;
    this.save(c); this.unlinkAccount(accId, c.id);
  },
  coCount(c) { return c.members.filter(m => m.role === 'co').length; },
  transferLeader(c, toId) {
    const oldL = c.members.find(m => m.role === 'leader'), nl = this.member(c, toId);
    nl.role = 'leader';
    oldL.role = this.coCount(c) < CONFIG.maxCoLeaders ? 'co' : 'member';
    // New leader becomes the trip's lead traveller.
    const t = c.trip, i = t.travellers.findIndex(x => x.accountId === toId);
    if (i > 0) { const [tv] = t.travellers.splice(i, 1); t.travellers.unshift(tv); }
    this.save(c);
    return oldL.role;
  },
  /** Keep the member's display name in sync after Edit Details. */
  syncMemberProfile(acc) {
    this.idsFor(acc.id).forEach(id => {
      const c = this.get(id); if (!c) return;
      const m = this.member(c, acc.id); if (!m) return;
      if (m.name === acc.name && m.contact === Auth.contactOf(acc)) return;
      m.name = acc.name; m.contact = Auth.contactOf(acc);
      const tv = Trips.travellerFor(c.trip, acc.id); if (tv) Object.assign(tv, { name: acc.name, phone: acc.phone || tv.phone, email: acc.email || tv.email });
      this.save(c);
    });
  }
};

/* Role permissions — the single source of truth for what each role may do.
   >>> SUPABASE INTEGRATION POINT — mirror these rules in RLS policies / Edge Functions. */
const Perm = {
  role(c, uid) { const m = Clans.member(c, uid); return m ? m.role : null; },
  can(c, uid, action, targetId) {
    const r = this.role(c, uid); if (!r) return false;
    const t = targetId ? Clans.member(c, targetId) : null;
    switch (action) {
      case 'invite': case 'editInfo': case 'buyCapacity': case 'tickets': return r === 'leader' || r === 'co';
      case 'editTrip': case 'transferLeader': return r === 'leader' && (!targetId || (t && targetId !== uid));
      case 'promote': return r === 'leader' && t && t.role === 'member' && Clans.coCount(c) < CONFIG.maxCoLeaders;
      case 'demote': return r === 'leader' && t && t.role === 'co';
      case 'remove': return !!t && targetId !== uid && (r === 'leader' || (r === 'co' && t.role === 'member'));
      default: return false; // view, chat, games, expenses are allowed to all members (checked by membership)
    }
  }
};

/* =============================================================================
   CLAN CREATION OVERLAY (payment summary → pay → create → invite)
   ============================================================================= */
const ClanPay = {
  async start() {
    if (!Auth.user) {
      UI.toast('Please log in to make your clan.', 'info');
      const r = await AuthUI.openSheet({ sheetTitle: 'Log in to continue', title: 'One quick step', sub: 'Log in so your clan, trip and payments are saved to your account.', dark: false });
      if (!r) return;
    }
    const t = Planner.trip || Trips.loadOwn();
    if (!t) { UI.toast('Plan a trip first.', 'err'); return; }
    if (t.clanId && Clans.get(t.clanId)) { Chat.open(t.clanId); return; }
    this.trip = t;
    UI.openOverlay('clanPay');
    this.renderSummary();
  },
  renderSummary() {
    const t = this.trip, n = t.travellers.length, d = Trips.dayCount(t), total = Trips.amount(t);
    $('#payBody').innerHTML = `
      <div class="ticket tab-pane">
        <div class="tk-top"><small>CLAN PASS · ${Util.esc(t.from || 'India')} → ${Util.esc(t.destination)}</small><h2>${Util.esc(t.destination)} Clan</h2><small>${Util.fmtDate(t.start)} – ${Util.fmtDate(t.end, { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
        <div class="tk-cut"></div>
        <div class="tk-line"><span>Number of travellers</span><b>${n}</b></div>
        <div class="tk-line"><span>Number of days</span><b>${d}</b></div>
        ${CONFIG.beta ? `<div class="tk-line"><span>Price</span><b>Free during beta</b></div>
        <div class="tk-total"><span>Total</span><b>₹0</b></div>
        <div class="formula">Envelora is in free beta, so clans cost nothing while we test.</div>` : `<div class="tk-line"><span>Per person, per day</span><b>${Util.inr(CONFIG.pricePerPersonPerDay)}</b></div>
        <div class="tk-total"><span>Total</span><b>${Util.inr(total)}</b></div>
        <div class="formula">${n} traveller${n > 1 ? 's' : ''} × ${d} day${d > 1 ? 's' : ''} × ${Util.inr(CONFIG.pricePerPersonPerDay)} = ${Util.inr(total)}</div>`}
      </div>
      <form class="card" id="cp-form" style="margin-top:16px" autocomplete="off" novalidate>
        <div class="field"><label class="f">Clan name</label><input class="input" id="cp-name" maxlength="32" value="${Util.esc(t.destination + ' Clan')}" /></div>
        <div class="field"><label class="f">Description (optional)</label><input class="input" id="cp-desc" maxlength="90" placeholder="Our ${Util.esc(t.destination)} trip, made with love." /></div>
        <ul class="hint" style="padding-left:18px;margin:0 0 12px"><li>You become the clan <b>leader</b>; others join through your invite link.</li><li>Clan capacity = <b>${n}</b> ${CONFIG.beta ? '' : 'paid '}traveller spot${n > 1 ? 's' : ''} (${CONFIG.beta ? 'add more any time' : 'you can buy more later'}).</li></ul>
        ${CONFIG.beta ? `<div class="notice">${icon('info', 'sm')}<span><b>Free beta:</b> no payment needed. You can add more spots later for free too.</span></div>` : Payments.isLive() ? '' : `<div class="notice">${icon('info', 'sm')}<span><b>Preview mode:</b> Razorpay isn't connected yet. You'll see a simulated checkout — no money is charged.</span></div>`}
        <div class="err-msg" id="cp-err"></div>
        <button class="btn gold block xl" id="cp-pay">${icon('shield', 'sm')}${CONFIG.beta ? 'Create Clan · Free' : `Pay ${Util.inr(total)} & Create Clan`}</button>
      </form>`;
    $('#cp-form').onsubmit = async e => {
      e.preventDefault();
      const name = $('#cp-name').value.trim();
      if (name.length < 3) { $('#cp-err').textContent = 'Give your clan a name (3+ characters).'; return; }
      const btn = $('#cp-pay'); UI.busy(btn, true, 'Opening checkout…');
      const res = await Payments.checkout({ amount: total, title: `Clan for ${t.destination} · ${n}×${d} days`, purpose: 'clan_create', notes: { tripId: t.id } });
      UI.busy(btn, false);
      if (!res) { UI.toast('Payment cancelled.', 'info'); return; }
      if (res.status !== 'success') { $('#cp-err').textContent = 'Payment failed — no clan was created. Please try again.'; UI.toast('Payment failed.', 'err'); return; }
      // >>> SUPABASE INTEGRATION POINT — in production the clan row is created server-side after payment verification.
      const fresh = Util.clone(t); fresh.ownerId = Auth.user.id;
      const c = Clans.create({ trip: fresh, name, desc: $('#cp-desc').value.trim(), payment: { id: res.paymentId, amount: total, mode: res.mode, status: res.status } });
      if (Nav.has('planner')) { Planner.trip = Util.clone(c.trip); Planner.ctx.clanId = c.id; }
      this.renderSuccess(c, res);
      Home.render();
    };
  },
  renderSuccess(c, res) {
    $('#payBody').innerHTML = `<div class="card paper tab-pane">
      <div class="success-burst">${Brand.seal(96)}<h2>Your clan is ready!</h2>
      <p class="hint">${Util.esc(c.name)} · capacity ${c.capacity} · you are the leader</p>
      ${res.mode === 'simulated' ? `<span class="badge sim">Simulated payment · ${Util.inr(res.amount)} · not charged</span>` : `<span class="badge live">Payment verified · ${Util.inr(res.amount)}</span>`}</div>
      <hr class="gold-rule"/>
      <h3>Invite your travellers</h3>
      ${Invite.shareBlock(c)}
      <button class="btn gold block xl" id="cp-chat" style="margin-top:16px">Open Clan Chat ${icon('arrowR', 'sm')}</button>
    </div>`;
    Invite.bindShare($('#payBody'), c);
    $('#cp-chat').onclick = () => Nav.home(() => Chat.open(c.id));
  }
};

/* =============================================================================
   INVITE — share link + join flow
   ============================================================================= */
const Invite = {
  pending: null,
  parse() {
    const m = location.hash.match(/#join=([\w]+)\.([a-z0-9]+)/i);
    if (m) { this.pending = { clanId: m[1], token: m[2] }; history.replaceState(null, '', location.href.split('#')[0]); }
  },
  message(c) { return `You're invited to join "${c.name}" on Envelora — our trip to ${c.trip.destination} (${Util.fmtDate(c.trip.start)} – ${Util.fmtDate(c.trip.end)}). Tap to join: ${Clans.inviteUrl(c)}`; },
  shareBlock(c) {
    return `<div class="invite-box">${icon('link', 'sm')}<span style="flex:1">${Util.esc(Clans.inviteUrl(c))}</span></div>
      <div class="share-grid">
        <button type="button" data-sh="wa">${icon('wa')}WhatsApp</button>
        <button type="button" data-sh="mail">${icon('mail')}Email</button>
        <button type="button" data-sh="sms">${icon('sms')}SMS</button>
        <button type="button" data-sh="copy">${icon('copy')}Copy</button>
        <button type="button" data-sh="native">${icon('share')}Share</button>
      </div>
      `;
  },
  bindShare(host, c) {
    $$('[data-sh]', host).forEach(b => b.onclick = async () => {
      const msg = this.message(c), url = Clans.inviteUrl(c);
      switch (b.dataset.sh) {
        case 'wa': window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); break;
        case 'mail': location.href = `mailto:?subject=${encodeURIComponent('Join ' + c.name + ' on Envelora')}&body=${encodeURIComponent(msg)}`; break;
        case 'sms': location.href = 'sms:?&body=' + encodeURIComponent(msg); break;
        case 'copy': this.copy(url); break;
        case 'native':
          if (navigator.share) { try { await navigator.share({ title: 'Join ' + c.name, text: msg, url }); } catch (e) { /* user cancelled */ } }
          else { this.copy(url); UI.toast('Share sheet not supported here — link copied instead.', 'info'); }
      }
    });
  },
  async copy(text) {
    try { await navigator.clipboard.writeText(text); UI.toast('Invite link copied.'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); UI.toast('Invite link copied.'); } catch (x) { UI.toast('Copy failed — long-press the link to copy.', 'err'); } ta.remove(); }
  },
  /** Invite landing card inside the intro (after the envelope opens). */
  renderCard(host) {
    const p = this.pending, c = p && Clans.get(p.clanId);
    if (p && (!c || c.token !== p.token) && Cloud.on()) return this.renderCloudCard(host);
    if (!c || c.token !== p.token) {
      host.innerHTML = `<div class="glass inv-card"><h2>Invite not found</h2><p class="sub">This invite link is invalid or has expired, or the clan was deleted. Ask the clan leader for a new link.</p><button class="btn gold block" id="inv-go">Continue to Envelora</button></div>`;
      $('#inv-go', host).onclick = () => { this.pending = null; Intro.showAuth(); };
      return;
    }
    const lead = c.members.find(m => m.role === 'leader'), full = c.members.length >= c.capacity, days = Clans.days(c);
    host.innerHTML = `<div class="glass inv-card">
      <p class="sub" style="margin-bottom:6px">You've received an invitation ✉️</p>
      <div class="shield"><div class="sh-o"></div><div class="sh-i">${c.photo ? `<img src="${Util.url(c.photo)}" alt="">` : (guideFor(c.trip.destination) || { emoji: '🧭' }).emoji}</div></div>
      <h2>${Util.esc(c.name)}</h2><p class="sub">${Util.esc(c.desc)}</p>
      <div class="inv-meta"><div><b>${Util.esc(c.trip.destination)}</b>Destination</div><div><b>${days} day${days > 1 ? 's' : ''}</b>${Util.fmtDate(c.trip.start)} – ${Util.fmtDate(c.trip.end)}</div>
      <div><b>${Util.esc(lead ? lead.name : '—')}</b>Clan leader</div><div><b>${c.members.length}/${c.capacity}</b>Members</div></div>
      ${full ? `<div class="err-msg" style="font-size:.95rem;margin-bottom:12px">This clan is full. Ask your clan leader to increase capacity.</div>` : ''}
      <button class="btn gold block xl" id="inv-join" ${full ? 'disabled' : ''}>${icon('shield', 'sm')}Join Clan</button>
      <div class="auth-foot"><button class="link-btn" id="inv-skip">Not now</button></div></div>`;
    $('#inv-skip', host).onclick = () => { this.pending = null; if (Auth.user) { App.onAuthChange(null, true); Intro.finish(); } else Intro.showAuth(); };
    $('#inv-join', host).onclick = () => {
      if (Auth.user) return this.complete(c.id, { acc: Auth.user, isNew: false }, host); // already logged in on this device
      const box = document.createElement('div'); box.className = 'glass'; host.innerHTML = ''; host.appendChild(box);
      AuthUI.render(box, { title: 'Join ' + c.name, sub: 'Register or log in with your name and phone/email to join.', cta: 'Send OTP', onDone: r => this.complete(c.id, r, host) });
    };
  },
  /** Invite opened on another phone: the clan lives in the cloud, so log in first, then join. */
  renderCloudCard(host) {
    host.innerHTML = `<div class="glass inv-card">
      <p class="sub" style="margin-bottom:6px">You've received an invitation ✉️</p>
      <div class="shield"><div class="sh-o"></div><div class="sh-i">🧭</div></div>
      <h2>Join your travel clan</h2><p class="sub">${Auth.user ? 'Tap Join to see the trip and chat with your group.' : 'Log in with your mobile or email to see the trip and join your group.'}</p>
      <div class="err-msg" id="inv-err" style="margin-bottom:10px"></div>
      <button class="btn gold block xl" id="inv-join">${icon('shield', 'sm')}Join Clan</button>
      <div class="auth-foot"><button class="link-btn" id="inv-skip">Not now</button></div></div>`;
    $('#inv-skip', host).onclick = () => { this.pending = null; if (Auth.user) { App.onAuthChange(null, true); Intro.finish(); } else Intro.showAuth(); };
    const go = r => this.complete(this.pending.clanId, r, host);
    $('#inv-join', host).onclick = () => {
      if (Auth.user) return go({ acc: Auth.user, isNew: false });
      const box = document.createElement('div'); box.className = 'glass'; host.innerHTML = ''; host.appendChild(box);
      AuthUI.render(box, { title: 'Join the clan', sub: 'Log in or register with your mobile or email to join.', cta: 'Send OTP', onDone: go });
    };
  },
  async complete(clanId, r, host) {
    if (Cloud.on() && this.pending && this.pending.clanId === clanId) {
      try { UI.toast('Joining…', 'info'); const got = await Cloud.joinClan(clanId, this.pending.token); if (!got) throw new Error('This clan is no longer available.'); }
      catch (e) { UI.toast(e.message, 'err'); this.pending = null; App.onAuthChange(r); Intro.finish(); return; }
    }
    const res = Clans.join(clanId, Auth.user);
    if (!res.ok && res.reason === 'full') {
      host.innerHTML = `<div class="glass inv-card"><h2>Clan is full</h2><p class="sub">This clan is full. Ask your clan leader to increase capacity.</p><button class="btn gold block" id="inv-home">Go to my home</button></div>`;
      $('#inv-home', host).onclick = () => { this.pending = null; App.onAuthChange(r); Intro.finish(); };
      return;
    }
    if (!res.ok) { UI.toast('This clan is no longer available.', 'err'); this.pending = null; App.onAuthChange(r); Intro.finish(); return; }
    this.pending = null;
    App.onAuthChange(r, true);
    Intro.finish();
    if (Cloud.on()) Cloud.flush(KEYS.clan(clanId));   // save my membership right away
    UI.toast(res.reason === 'already' ? 'You are already in this clan.' : `Welcome to ${res.clan.name}!`);
    setTimeout(() => Chat.open(clanId), 450);
  }
};
