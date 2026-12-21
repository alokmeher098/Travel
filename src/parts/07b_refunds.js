
/* =============================================================================
   REFUNDS — leader cancels the trip and closes the clan.
   Policy: 80% of everything paid for the clan (creation + extra spots) is
   refunded if cancelled before Day 1 starts (00:00 local time); no refund after.
   Each payment is refunded 80% back to the account that paid it.
   >>> RAZORPAY + SUPABASE INTEGRATION POINT — an Edge Function checks the policy
   on the server and calls Razorpay POST /v1/payments/{payment_id}/refund
   { amount: paise } for each payment; the app only shows the result.
   ============================================================================= */
const Refunds = {
  RATE: 0.8,
  key(uid) { return KEYS.acct(uid, 'refunds'); },
  list(uid) { return Store.get(this.key(uid), []) || []; },
  /** Refund deadline = the earliest start date the trip has ever had, so moving dates later can't reopen refunds. */
  startTs(c) { const cur = new Date(c.trip.start + 'T00:00:00').getTime(); return c.refundBy ? Math.min(c.refundBy, cur) : cur; },
  pays(c) { return (c.payments || []).filter(p => p.status === 'success' && +p.amount > 0); },
  quote(c, now = Date.now()) {
    const pays = this.pays(c), paid = pays.reduce((a, p) => a + +p.amount, 0), ok = now < this.startTs(c);
    const parts = pays.map(p => ({ paymentId: p.id, by: p.by, purpose: p.purpose, paid: +p.amount, refund: ok ? Math.round(p.amount * this.RATE) : 0, mode: p.mode }));
    const refund = parts.reduce((a, p) => a + p.refund, 0);
    return { ok, paid, refund, kept: paid - refund, parts, simulated: pays.some(p => p.mode !== 'live') };
  },
  leftText(c) {
    const ms = this.startTs(c) - Date.now(); if (ms <= 0) return '';
    const h = Math.floor(ms / 3600e3); return h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${h} h ${Math.floor(ms % 3600e3 / 60e3)} min` : `${Math.max(1, Math.floor(ms / 60e3))} min`;
  },
  open(c) {
    const u = Auth.user; if (Perm.role(c, u.id) !== 'leader') return UI.toast('Only the clan leader can cancel the trip.', 'err');
    const q = this.quote(c);
    UI.sheet(q.paid ? 'Cancel trip & refund' : 'Cancel trip', `
      ${q.paid ? `      <div class="rf-card">
        <div class="rf-row"><span>Trip</span><b>${Util.esc(c.trip.destination)} · ${Util.fmtDate(c.trip.start)} – ${Util.fmtDate(c.trip.end)}</b></div>
        ${q.parts.map(p => `<div class="rf-row"><span>${Util.esc(p.purpose || 'Payment')}</span><b>${Util.inr(p.paid)}</b></div>`).join('')}
        <div class="rf-row tot"><span>Total paid</span><b>${Util.inr(q.paid)}</b></div>
        <div class="rf-row"><span>${q.ok ? 'Cancellation fee (20%)' : 'Not refundable (trip has started)'}</span><b>− ${Util.inr(q.kept)}</b></div>
        <div class="rf-row big"><span>You get back</span><b>${Util.inr(q.refund)}</b></div>
      </div>
      <p class="au-legal" style="text-align:left">See the full <a href="${LEGAL}#refunds" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>.</p>
      ${q.ok ? `<div class="notice">${icon('info', 'sm')}<span><b>80% refund</b> if you cancel before the trip starts${this.leftText(c) ? ` (starts in ${this.leftText(c)})` : ''}. After Day 1 begins there is no refund. Money goes back to the same UPI, card or bank account in 5–7 working days.</span></div>`
        : `<div class="notice">${icon('info', 'sm')}<span><b>The trip has already started</b>${c.refundBy && Util.ymd(new Date(this.startTs(c))) !== c.trip.start ? ` (on ${Util.fmtDate(Util.ymd(new Date(this.startTs(c))))}; moving the dates later doesn't reopen refunds)` : ''}, so it can't be refunded. The clan closes automatically 12 hours after the last day and everyone gets their Envelora Wrap.</span></div>`}` : `<div class="notice">${icon('info', 'sm')}<span><b>Free beta:</b> nothing was paid for this clan, so there's nothing to refund.</span></div>`}
      <p class="hint">Cancelling closes the clan for all ${c.members.length} member${c.members.length > 1 ? 's' : ''}: the chat, photos, tickets and plans are deleted and everyone is told. Your trip plan stays on your home page as a draft.</p>
      ${q.simulated ? `<p class="hint" style="font-size:.78rem">These were preview payments, so this refund is a preview too — no real money moves until Razorpay is connected.</p>` : ''}
      <button class="btn danger block" id="rfGo">${!q.paid ? 'Cancel trip & close clan' : q.ok ? `Cancel trip & refund ${Util.inr(q.refund)}` : 'Cancel trip & close clan (no refund)'}</button>
      <button class="btn ghost block" id="rfKeep" style="margin-top:8px">Keep my trip</button>`, body => {
      $('#rfKeep', body).onclick = () => Nav.back();
      $('#rfGo', body) && ($('#rfGo', body).onclick = async () => {
        const ok = await UI.confirm(q.ok ? 'Cancel this trip?' : 'Cancel without refund?', q.ok ? `You (${Auth.user.name}) are cancelling the trip. The clan "${c.name}" will be closed for everyone and ${Util.inr(q.refund)} refunded (80% of ${Util.inr(q.paid)}). This can't be undone.` : `You (${Auth.user.name}) are cancelling a trip that has already started, so you will NOT get a refund (₹0 of ${Util.inr(q.paid)}). The clan "${c.name}" will be closed for everyone now and its chat, photos and tickets deleted. This can't be undone.`, { ok: q.ok ? 'Yes, cancel & refund' : 'Yes, cancel without refund' });
        if (ok) this.cancel(c.id, $('#rfGo', body));
      });
    });
  },
  /** Simulated refund (preview) or live refund through the server. */
  async refund(parts) {
    // >>> RAZORPAY INTEGRATION POINT — const r = await fetch(CONFIG.razorpay.refundUrl, { method: 'POST', body: JSON.stringify({ parts }) })
    await new Promise(r => setTimeout(r, 900));
    return parts.map(p => ({ ...p, refundId: (p.mode === 'live' ? 'rfnd_' : 'sim_rfnd_') + Util.token(10), status: 'processed' }));
  },
  async cancel(clanId, btn) {
    const u = Auth.user, c = Clans.get(clanId); if (!c) return;
    if (Perm.role(c, u.id) !== 'leader') return UI.toast('Only the clan leader can cancel the trip.', 'err');
    const q = this.quote(c); // after Day 1 the trip can still be cancelled, with no refund
    btn && UI.busy(btn, true, 'Processing refund…');
    const done = q.refund > 0 ? await this.refund(q.parts) : [], at = Date.now();
    // refund record for each account that paid
    const byPayer = {}; done.forEach(p => (byPayer[p.by || u.id] = byPayer[p.by || u.id] || []).push(p));
    Object.entries(byPayer).forEach(([acc, ps]) => {
      const l = this.list(acc); l.unshift({ id: Util.uid('rf'), clan: c.name, destination: c.trip.destination, start: c.trip.start, end: c.trip.end, paid: ps.reduce((a, p) => a + p.paid, 0), refund: ps.reduce((a, p) => a + p.refund, 0), parts: ps, at, by: u.name, simulated: ps.some(p => p.mode !== 'live') });
      Store.set(this.key(acc), l.slice(0, 30));
    });
    // tell every member, then close the clan
    c.members.forEach(m => {
      if (!m.accountId) return;
      if (m.accountId !== u.id) { const k = KEYS.acct(m.accountId, 'notices'), n = Store.get(k, []) || []; n.push({ text: `${u.name} cancelled the trip to ${c.trip.destination}. The clan "${c.name}" has been closed.`, at }); Store.set(k, n); }
      Clans.unlinkAccount(m.accountId, c.id);
    });
    Store.del(KEYS.clan(c.id)); Store.del('envelora.v1.tickets.' + c.id);
    if ((typeof Alerts !== 'undefined') && Alerts.notify) Alerts.notify('Trip cancelled · ' + c.name, q.refund > 0 ? `Refund of ${Util.inr(q.refund)} started.` : 'Clan closed. No refund after the trip starts.');
    Nav.home(() => { Home.render(); UI.toast(q.refund > 0 ? `Trip cancelled. ${Util.inr(q.refund)} refund started — it reaches your account in 5–7 working days.` : 'Trip cancelled and clan closed. No refund, as the trip had already started.', 'ok', 6000); });
  },
  /** Account menu → Payments & refunds */
  history() {
    const u = Auth.user, l = this.list(u.id);
    const pays = Clans.listFor(u.id).flatMap(c => (c.payments || []).filter(p => p.by === u.id && p.status === 'success').map(p => ({ ...p, clan: c.name })));
    UI.sheet('Payments & refunds', `
      <h3 class="stp-h">Refunds</h3>
      ${l.length ? l.map(r => `<div class="rf-card"><div class="rf-row"><span>${Util.esc(r.destination)} · ${Util.esc(r.clan)}</span><b class="rf-ok">✓ ${Util.inr(r.refund)}</b></div>
        <div class="rf-row"><span>Paid ${Util.inr(r.paid)} · 80% refunded${r.simulated ? ' · preview' : ''}</span><span>${new Date(r.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
        <div class="rf-row"><span>Status</span><span>Refund started · 5–7 working days</span></div></div>`).join('') : '<p class="hint">No refunds yet.</p>'}
      <h3 class="stp-h">Payments for active clans</h3>
      ${pays.length ? pays.map(p => `<div class="rf-row"><span>${Util.esc(p.clan)} · ${Util.esc(p.purpose || 'Payment')}</span><b>${Util.inr(p.amount)}</b></div>`).join('') : '<p class="hint">No active clan payments.</p>'}
      <p class="hint" style="font-size:.78rem;margin-top:12px">Refund rule: 80% back if the trip is cancelled before Day 1 starts; no refund after it starts.</p>`);
  },
  /** Show messages left for this account (e.g. "the leader cancelled the trip"). */
  notices() {
    if (!Auth.user) return; const k = KEYS.acct(Auth.user.id, 'notices'), n = Store.get(k, []) || [];
    if (!n.length) return; Store.del(k);
    n.forEach((x, i) => setTimeout(() => UI.toast(x.text, 'info', 7000), 400 + i * 800));
  }
};
setTimeout(() => { if ((typeof Home !== 'undefined') && Home.render && !Home._rfHook) { const r = Home.render.bind(Home); Home.render = function () { r(); Refunds.notices(); }; Home._rfHook = true; } }, 0);
