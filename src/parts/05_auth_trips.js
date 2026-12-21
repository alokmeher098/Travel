
/* =============================================================================
   AUTH — accounts, OTP (demo), session
   - The session is remembered on this device for 30 days (until you sign out).
   - Account data is stored under account-scoped keys (KEYS.acct(id, ...)).
   ============================================================================= */
const wait = ms => new Promise(r => setTimeout(r, ms));
const Auth = {
  user: null,
  accounts() { return Store.get(KEYS.accounts, {}); },
  saveAccounts(a) { Store.set(KEYS.accounts, a); },
  get(id) { return this.accounts()[id] || null; },
  findByContact(type, value) {
    const v = type === 'phone' ? Util.normPhone(value) : String(value).trim().toLowerCase();
    return Object.values(this.accounts()).find(a => (type === 'phone' ? a.phone === v : a.email === v)) || null;
  },

  /** Step 1 — request OTP. */
  async sendOtp(type, value, name) {
    if (Cloud.on()) return Cloud.sendOtp(type, value, name);   // real SMS / email code from Supabase
    // >>> SUPABASE INTEGRATION POINT — OTP request
    // const { error } = type === 'phone'
    //   ? await supabase.auth.signInWithOtp({ phone: '+91' + Util.normPhone(value) })
    //   : await supabase.auth.signInWithOtp({ email: value.trim(), options: { shouldCreateUser: true } });
    // if (error) throw error;
    await wait(700);                       // DEMO: no SMS/email is actually sent
    return { demo: true };
  },

  /** Step 2 — verify the six-digit code. */
  async verifyOtp(type, value, code) {
    if (Cloud.on()) { const r = await Cloud.verifyOtp(type, value, code); this.lastErr = r.msg || ''; if (r.ok) this.cloudUser = r.user; return r.ok; }
    // >>> SUPABASE INTEGRATION POINT — OTP verification
    // const { data, error } = await supabase.auth.verifyOtp(
    //   type === 'phone' ? { phone: '+91' + Util.normPhone(value), token: code, type: 'sms' }
    //                    : { email: value.trim(), token: code, type: 'email' });
    // if (error) return false;  // then upsert into `profiles` with data.user.id
    await wait(600);
    return code === CONFIG.demoOtp;
  },

  /** Create or open the account for this contact and start the session. */
  login({ name, type, value }) {
    const accts = this.accounts();
    const cu = Cloud.on() && Cloud.uid;
    let acc = cu ? (accts[cu] || null) : this.findByContact(type, value);
    const isNew = !acc;
    if (!acc) {
      acc = { id: cu || Util.uid('acc'), name: name.trim(), phone: '', email: '', createdAt: Date.now() };
    }
    if (cu) acc.cloud = true;
    acc.name = name.trim() || acc.name;
    if (type === 'phone') acc.phone = Util.normPhone(value); else acc.email = value.trim().toLowerCase();
    accts[acc.id] = acc;
    this.saveAccounts(accts);
    this.user = acc; this.remember();
    const moved = this.transferGuestTrip();
    if (this.consentGiven) { Store.set(`envelora.v1.acct.${acc.id}.consent`, { version: CONSENT_VERSION, ts: this.consentGiven, adult: true, via: type }); this.consentGiven = 0; }
    Clans.syncMemberProfile(acc);
    if (cu) { Cloud.start(); const md = (this.cloudUser && this.cloudUser.user_metadata) || {}; if (md.name !== acc.name) Cloud.sb.auth.updateUser({ data: { name: acc.name } }).catch(() => { }); }
    return { acc, isNew, moved };
  },

  /** A trip drafted before login moves into the account on login. */
  transferGuestTrip() {
    if (!this.user) return null;
    // all trips drafted as a guest (old single draft + the new list) move into the account
    const guest = (Store.get(Trips.GUEST_LIST, []) || []).concat(Store.get(KEYS.guestTrip) ? [Store.get(KEYS.guestTrip)] : []).filter(g => g && g.destination);
    Store.del(KEYS.guestTrip); Store.del(Trips.GUEST_LIST); Store.del(Trips.GUEST_ACTIVE);
    if (!guest.length) return null;
    const mine = Trips.all();
    guest.forEach(g => {
      g.ownerId = this.user.id;
      const lead = g.travellers && g.travellers[0];
      if (lead && !lead.accountId) { lead.accountId = this.user.id; if (!lead.phone) lead.phone = this.user.phone; if (!lead.email) lead.email = this.user.email; }
      if (!mine.some(x => x.id === g.id)) mine.unshift(g);
    });
    Trips.saveList(mine); Trips.setActive(guest[0].id);
    return guest[0];
  },

  logout() { this.user = null; Store.del(KEYS.session); if (Cloud.on()) Cloud.signOut(); },
  /** Keep the login on this device for 30 days after the last use. */
  SESSION_DAYS: 30,
  remember() { if (this.user) Store.set(KEYS.session, { id: this.user.id, at: Date.now() }); },
  restore() {
    if (Cloud.on()) return this.restoreCloud();
    const s = Store.get(KEYS.session), acc = s && this.get(s.id);
    if (!acc || Date.now() - (s.at || 0) > this.SESSION_DAYS * 864e5) { Store.del(KEYS.session); return false; }
    this.user = acc; this.remember(); return true;
  },

  /** Supabase keeps the login on this phone; rebuild the account from it. */
  restoreCloud() {
    const su = Cloud.savedUser();
    if (!su || !su.id) { Store.del(KEYS.session); return false; }
    const accts = this.accounts(), md = su.user_metadata || {};
    const acc = accts[su.id] || { id: su.id, name: md.name || (su.email ? su.email.split('@')[0] : 'Traveller'), phone: '', email: '', createdAt: Date.now() };
    acc.cloud = true;
    if (su.email) acc.email = su.email.toLowerCase();
    if (su.phone) acc.phone = String(su.phone).replace(/^\+?91/, '');
    accts[acc.id] = acc; this.saveAccounts(accts);
    this.user = acc; Cloud.uid = su.id; this.remember();
    // confirm the session with the server (refreshes it); log out if it is no longer valid
    Cloud.sb.auth.getSession().then(({ data }) => {
      if (data && data.session) { Cloud.uid = data.session.user.id; Cloud.start(); }
      else if (this.user && this.user.id === su.id) { this.user = null; Store.del(KEYS.session); UI.toast('Please log in again.', 'info'); if (typeof App !== 'undefined') App.onAuthChange(null); }
    }).catch(() => Cloud.start());
    return true;
  },

  updateProfile({ name, phone, email }) {
    const accts = this.accounts();
    const acc = accts[this.user.id];
    if (phone) { const other = this.findByContact('phone', phone); if (other && other.id !== acc.id) throw new Error('That mobile number belongs to another account.'); }
    if (email) { const other = this.findByContact('email', email); if (other && other.id !== acc.id) throw new Error('That email belongs to another account.'); }
    acc.name = name.trim(); acc.phone = phone ? Util.normPhone(phone) : ''; acc.email = email ? email.trim().toLowerCase() : '';
    if (!acc.phone && !acc.email) throw new Error('Keep at least a mobile number or an email.');
    accts[acc.id] = acc; this.saveAccounts(accts); this.user = acc;
    Clans.syncMemberProfile(acc);
    // >>> SUPABASE INTEGRATION POINT — supabase.from('profiles').update({ name, phone, email }).eq('id', user.id)
    return acc;
  },
  contactOf(acc) { return acc ? (acc.phone ? '+91 ' + acc.phone.replace(/(\d{5})(\d{5})/, '$1 $2') : acc.email) : ''; }
};

/* Auth card UI — used by the intro, the login sheet and the invite flow.
   Always renders EMPTY fields (no autofill of previous sessions). */
const AuthUI = {
  render(host, { title = 'Welcome aboard', sub = 'Log in or create your Envelora account', cta = 'Send OTP', onDone, onSkip, dark = true } = {}) {
    const st = { type: 'phone', name: '', value: '' };
    const stepOne = () => {
      host.innerHTML = `
        <h2>${Util.esc(title)}</h2>
        <p class="sub">${Util.esc(sub)}</p>
        <form novalidate autocomplete="off">
          <div class="field"><label class="f" for="au-name">Your name</label>
            <input class="input" id="au-name" name="envelora-name" autocomplete="off" placeholder="e.g. Priya Sharma" maxlength="40" /></div>
          <div class="seg" role="tablist">
            <button type="button" class="on" data-t="phone">Mobile number</button>
            <button type="button" data-t="email">Email</button>
          </div>
          <div class="field" id="au-cwrap"></div>
          <div class="hp-field" aria-hidden="true"><label for="au-web">Website</label><input id="au-web" name="website" tabindex="-1" autocomplete="off"/></div>
          <div class="field"><label class="f" for="au-cap">Security check · solve the sum</label>
            <div class="cap-row"><canvas id="au-capImg" width="150" height="48" role="img"></canvas>
              <button type="button" class="icon-btn" id="au-capNew" aria-label="New question">↻</button>
              <input class="input" id="au-cap" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="= ?" /></div></div>
          <div class="err-msg" id="au-err"></div>
          <button class="btn gold block" type="submit" id="au-send">${Util.esc(cta)}</button>
          <label class="au-legal au-consent"><input type="checkbox" id="au-ok" /> <span>I am 18 or older, and I agree to the <a href="${LEGAL}#terms" target="_blank" rel="noopener">Terms</a> and the <a href="${LEGAL}#privacy" target="_blank" rel="noopener">Privacy Policy</a>, including Envelora using my name, contact and trip details to run my trips and clans.</span></label>
          ${onSkip ? `<div class="auth-foot"><button type="button" class="link-btn" id="au-skip">Explore first — log in later</button></div>` : ''}
        </form>`;
      const cwrap = $('#au-cwrap', host);
      const drawContact = () => {
        cwrap.innerHTML = st.type === 'phone'
          ? `<label class="f" for="au-val">10-digit mobile number</label><div class="phone-wrap"><span class="cc">+91</span><input class="input" id="au-val" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="98765 43210" /></div>`
          : `<label class="f" for="au-val">Email address</label><input class="input" id="au-val" type="email" inputmode="email" autocomplete="off" placeholder="you@example.com" />`;
        const v = $('#au-val', host);
        if (st.type === 'phone') v.addEventListener('input', () => v.value = v.value.replace(/\D/g, '').slice(0, 10));
      };
      drawContact();
      // Maths captcha (light protection against bots spamming OTPs).
      // >>> SUPABASE INTEGRATION POINT — verify a server-issued challenge (or Cloudflare Turnstile) in the send-OTP Edge Function; a check in the browser alone can be bypassed.
      const cap = { a: 0, op: '+', b: 0, ans: 0, tries: 0, lockUntil: 0 };
      const newCap = () => {
        const r = n => 1 + Math.floor(Math.random() * n), k = Math.floor(Math.random() * 3);
        if (k === 0) { cap.a = r(20); cap.b = r(9); cap.op = '+'; cap.ans = cap.a + cap.b; }
        else if (k === 1) { cap.b = r(9); cap.a = cap.b + r(15); cap.op = '−'; cap.ans = cap.a - cap.b; }
        else { cap.a = 1 + r(8); cap.b = 1 + r(8); cap.op = '×'; cap.ans = cap.a * cap.b; }
        const cv = $('#au-capImg', host), x = cv.getContext('2d'), W = cv.width, H = cv.height;
        x.clearRect(0, 0, W, H); x.fillStyle = '#f4ecda'; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) { x.strokeStyle = `hsla(${Math.random() * 360},45%,45%,.35)`; x.lineWidth = 1 + Math.random(); x.beginPath(); x.moveTo(Math.random() * W, Math.random() * H); x.bezierCurveTo(Math.random() * W, Math.random() * H, Math.random() * W, Math.random() * H, Math.random() * W, Math.random() * H); x.stroke(); }
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(13,27,42,${Math.random() * .25})`; x.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
        const txt = `${cap.a} ${cap.op} ${cap.b} =`; let px = 12;
        [...txt].forEach(ch => { x.save(); x.translate(px, 32 + (Math.random() * 6 - 3)); x.rotate((Math.random() - .5) * .35); x.font = `700 ${22 + Math.floor(Math.random() * 5)}px Georgia, serif`; x.fillStyle = '#0d1b2a'; x.fillText(ch, 0, 0); px += ch === ' ' ? 7 : x.measureText(ch).width + 2; x.restore(); });
        cv.setAttribute('aria-label', `Maths question: ${cap.a} ${({ '+': 'plus', '−': 'minus', '×': 'times' })[cap.op]} ${cap.b}`);
        const inp = $('#au-cap', host); inp.value = ''; inp.classList.remove('err');
      };
      newCap();
      // Live countdown while locked: the message ticks every second and Send OTP stays disabled.
      const lockTick = () => {
        const err = $('#au-err', host), btn = $('#au-send', host); if (!err || !btn) { clearInterval(cap.timer); return; }
        const left = Math.ceil((cap.lockUntil - Date.now()) / 1000);
        if (left > 0) { err.textContent = `Wrong answer 3 times. Try again in ${left} second${left === 1 ? '' : 's'}.`; btn.disabled = true; return; }
        clearInterval(cap.timer); cap.timer = null; btn.disabled = false; err.textContent = ''; newCap();
        UI.toast('You can try again now. Solve the new sum.', 'info');
      };
      const startLock = () => { cap.lockUntil = Date.now() + 30000; clearInterval(cap.timer); lockTick(); cap.timer = setInterval(lockTick, 250); };
      $('#au-capNew', host).addEventListener('click', () => { newCap(); $('#au-cap', host).focus(); });
      $('#au-cap', host).addEventListener('input', e => e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3));
      $$('.seg button', host).forEach(b => b.addEventListener('click', () => {
        st.type = b.dataset.t; $$('.seg button', host).forEach(x => x.classList.toggle('on', x === b)); drawContact(); $('#au-err', host).textContent = '';
      }));
      onSkip && $('#au-skip', host).addEventListener('click', onSkip);
      $('form', host).addEventListener('submit', async e => {
        e.preventDefault();
        const name = $('#au-name', host), val = $('#au-val', host), err = $('#au-err', host);
        [name, val].forEach(i => i.classList.remove('err')); err.textContent = '';
        if (name.value.trim().length < 2) { name.classList.add('err'); err.textContent = 'Please enter your name.'; name.focus(); return; }
        if (st.type === 'phone' && !Util.validPhone(val.value)) { val.classList.add('err'); err.textContent = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).'; val.focus(); return; }
        if (st.type === 'email' && !Util.validEmail(val.value)) { val.classList.add('err'); err.textContent = 'Enter a valid email address.'; val.focus(); return; }
        const capIn = $('#au-cap', host); capIn.classList.remove('err');
        if (Date.now() < cap.lockUntil) { lockTick(); return; }
        if (!capIn.value) { capIn.classList.add('err'); err.textContent = 'Please solve the sum to continue.'; capIn.focus(); return; }
        if (+capIn.value !== cap.ans) {
          cap.tries++; newCap(); $('#au-cap', host).classList.add('err');
          if (cap.tries >= 3) { cap.tries = 0; startLock(); }
          else { err.textContent = 'That answer is not right. Try this new sum.'; $('#au-cap', host).focus(); }
          return;
        }
        if ($('#au-web', host).value) { newCap(); err.textContent = 'Could not send OTP. Try again.'; return; } // honeypot: only bots fill the hidden field
        const okc = $('#au-ok', host); if (okc && !okc.checked) { err.textContent = 'Please tick the box to confirm you are 18+ and agree to the Terms and Privacy Policy.'; okc.focus(); return; }
        Auth.consentGiven = Date.now();
        st.name = name.value.trim(); st.value = val.value.trim();
        const btn = $('#au-send', host); UI.busy(btn, true, 'Sending OTP…');
        try { await Auth.sendOtp(st.type, st.value, st.name); stepTwo(); }
        catch (ex) { UI.busy(btn, false); newCap(); err.textContent = Cloud.on() ? ex.message : 'Could not send OTP. Try again.'; }
      });
    };
    const stepTwo = () => {
      const shown = st.type === 'phone' ? '+91 ' + Util.normPhone(st.value) : st.value;
      host.innerHTML = `
        <h2>Verify OTP</h2>
        <p class="sub">Enter the 6-digit code sent to<br/><b>${Util.esc(shown)}</b></p>
        <form novalidate autocomplete="off">
          <div class="otp-boxes">${'<input inputmode="numeric" maxlength="1" autocomplete="off" aria-label="OTP digit" />'.repeat(6)}</div>
          ${Cloud.on() ? `<div class="hint" style="text-align:center;margin:-4px 0 8px">${st.type === 'phone' ? 'Check your SMS.' : 'Check your inbox (and Spam folder).'} The code is valid for a few minutes.</div>` : `<div class="demo-otp">DEMO MODE — no SMS/email is sent. Use OTP <b>${CONFIG.demoOtp}</b></div>`}
          <div class="err-msg" id="au-err" style="text-align:center"></div>
          <button class="btn gold block" type="submit" id="au-verify">Verify & Continue</button>
          <div class="auth-foot"><button type="button" class="link-btn" id="au-resend" disabled>Resend in 30s</button> · <button type="button" class="link-btn" id="au-change">Change details</button></div>
        </form>`;
      const boxes = $$('.otp-boxes input', host);
      boxes.forEach((b, i) => {
        b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); if (boxes.every(x => x.value)) $('form', host).requestSubmit(); });
        b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) boxes[i - 1].focus(); });
        b.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length) { e.preventDefault(); t.split('').forEach((c, j) => boxes[j] && (boxes[j].value = c)); (boxes[t.length] || boxes[5]).focus(); if (t.length === 6) $('form', host).requestSubmit(); } });
      });
      setTimeout(() => boxes[0].focus(), 60);
      let left = 30; const rs = $('#au-resend', host);
      const tick = setInterval(() => { if (!host.isConnected || !rs.isConnected) return clearInterval(tick); left--; if (left <= 0) { clearInterval(tick); rs.disabled = false; rs.textContent = 'Resend OTP'; } else rs.textContent = `Resend in ${left}s`; }, 1000);
      rs.addEventListener('click', async () => { rs.disabled = true; rs.textContent = 'Sending…'; try { await Auth.sendOtp(st.type, st.value, st.name); UI.toast(Cloud.on() ? 'A new code is on its way.' : 'Demo OTP re-sent (simulated).', 'info'); rs.textContent = 'Sent'; } catch (ex) { UI.toast(ex.message, 'err'); rs.disabled = false; rs.textContent = 'Resend OTP'; } });
      $('#au-change', host).addEventListener('click', () => { clearInterval(tick); stepOne(); });
      let busy = false;
      $('form', host).addEventListener('submit', async e => {
        e.preventDefault(); if (busy) return;
        const code = boxes.map(b => b.value).join(''); const err = $('#au-err', host);
        if (code.length !== 6) { err.textContent = 'Enter all 6 digits.'; return; }
        busy = true; const btn = $('#au-verify', host); UI.busy(btn, true, 'Verifying…');
        const ok = await Auth.verifyOtp(st.type, st.value, code);
        if (!ok) { busy = false; UI.busy(btn, false); err.textContent = Cloud.on() ? (Auth.lastErr || 'Incorrect code. Try again.') : 'Incorrect OTP. (Demo OTP is ' + CONFIG.demoOtp + ')'; boxes.forEach(b => b.value = ''); boxes[0].focus(); return; }
        clearInterval(tick);
        const res = Auth.login({ name: st.name, type: st.type, value: st.value });
        onDone && onDone(res);
      });
    };
    stepOne();
  },
  /** Login as a bottom sheet; resolves with the login result or null if dismissed. */
  openSheet(opts = {}) {
    return new Promise(res => {
      let done = false;
      UI.sheet(opts.sheetTitle || 'Log in', '<div id="authSheetHost"></div>', body => {
        AuthUI.render($('#authSheetHost', body), {
          ...opts,
          onDone: r => { done = true; UI.closeSheet(() => { App.onAuthChange(r); res(r); }); }
        });
      }, () => { if (!done) res(null); });
    });
  }
};

/* =============================================================================
   TRIPS — trip model + persistence
   ============================================================================= */
const Trips = {
  /* Several trips per account: a list of trips + the one currently open ("active"). */
  GUEST_LIST: 'envelora.v1.guest.trips', GUEST_ACTIVE: 'envelora.v1.guest.activeTrip',
  key() { return Auth.user ? KEYS.acct(Auth.user.id, 'trip') : KEYS.guestTrip; },          // old single-trip key (migrated)
  listKey() { return Auth.user ? KEYS.acct(Auth.user.id, 'trips') : this.GUEST_LIST; },
  activeKey() { return Auth.user ? KEYS.acct(Auth.user.id, 'activeTrip') : this.GUEST_ACTIVE; },
  all() {
    let l = Store.get(this.listKey(), null);
    if (!Array.isArray(l)) { const old = Store.get(this.key()); l = old && old.destination ? [old] : []; Store.set(this.listKey(), l); if (old) Store.set(this.activeKey(), old.id); Store.del(this.key()); }
    return l;
  },
  saveList(l) { return Store.set(this.listKey(), l); },
  setActive(id) { Store.set(this.activeKey(), id); },
  /** A trip sealed into a clan uses the clan copy; if the clan is gone the trip becomes a draft again. */
  resolve(t) {
    if (!t || !t.clanId) return t;
    const c = Clans.get(t.clanId);
    if (c && c.trip && Auth.user && Clans.member(c, Auth.user.id)) return Clans.syncSeats(c).trip;
    if (!c) { delete t.clanId; const l = this.all(), i = l.findIndex(x => x.id === t.id); if (i >= 0) { l[i] = t; this.saveList(l); } }
    return t;
  },
  /** The trip currently open (most recent if none chosen). */
  loadOwn() {
    const l = this.all(); if (!l.length) return null;
    const id = Store.get(this.activeKey());
    return this.resolve(l.find(x => x.id === id) || l[0]);
  },
  /** Every trip of this account, newest first (clan trips resolved to the clan copy). */
  listOwn() { return this.all().slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map(t => this.resolve(t)); },
  saveOwn(t) {
    t.updatedAt = Date.now(); const l = this.all(), i = l.findIndex(x => x.id === t.id);
    if (i >= 0) l[i] = t; else l.unshift(t);
    this.setActive(t.id); return this.saveList(l);
  },
  removeOwn(id) { this.saveList(this.all().filter(x => x.id !== id)); if (Store.get(this.activeKey()) === id) Store.del(this.activeKey()); },
  create({ destination, from, start, end, names }) {
    const t = {
      id: Util.uid('trip'), destination: destination.trim(), from: from.trim(), start, end,
      ownerId: Auth.user ? Auth.user.id : null, clanId: null, createdAt: Date.now(), updatedAt: Date.now(),
      travellers: names.map((n, i) => ({ id: Util.uid('tv'), name: n, phone: i === 0 && Auth.user ? Auth.user.phone : '', email: i === 0 && Auth.user ? Auth.user.email : '', accountId: i === 0 && Auth.user ? Auth.user.id : null })),
      days: [], packing: [], expenses: []
    };
    this.syncDays(t);
    this.seedPacking(t);
    return t;
  },
  dayCount(t) { return Math.max(1, Util.daysBetween(t.start, t.end) + 1); },
  /** Keep trip.days aligned with start/end dates while preserving items by index. */
  syncDays(t) {
    const n = this.dayCount(t);
    const old = t.days || [];
    t.days = Array.from({ length: n }, (_, i) => ({ date: Util.addDays(t.start, i), items: (old[i] && old[i].items) || [] }));
    // Items from removed days move to the last day so nothing is lost silently.
    for (let i = n; i < old.length; i++) t.days[n - 1].items.push(...(old[i].items || []));
  },
  seedPacking(t) {
    const g = guideFor(t.destination);
    t.packing = [];
    Object.entries(PACKING_DEFAULTS).forEach(([cat, arr]) => arr.forEach(text => t.packing.push({ id: Util.uid('pk'), cat, text, packed: false })));
    if (g) g.packing.forEach(text => t.packing.push({ id: Util.uid('pk'), cat: 'For ' + g.name, text, packed: false }));
  },
  leader(t) { return t.travellers[0]; },
  travellerFor(t, accountId) { return accountId ? t.travellers.find(x => x.accountId === accountId) : null; },
  amount(t) { return CONFIG.pricePerPersonPerDay * t.travellers.length * this.dayCount(t); }
};

/* =============================================================================
   EXPENSES — split + settlement maths (integer paise to avoid float drift)
   ============================================================================= */
const Expenses = {
  compute(t) {
    const bal = {}; t.travellers.forEach(p => bal[p.id] = 0);
    let total = 0;
    (t.expenses || []).forEach(e => {
      const paise = Math.round(Number(e.amount) * 100);
      const sharers = (e.shared || []).filter(id => id in bal);
      if (!sharers.length || !(e.paidBy in bal)) return;
      total += paise;
      bal[e.paidBy] += paise;
      const base = Math.floor(paise / sharers.length); let rem = paise - base * sharers.length;
      sharers.forEach(id => { bal[id] -= base + (rem > 0 ? 1 : 0); rem--; });
    });
    // Greedy settlement: largest debtor pays largest creditor.
    const debt = Object.entries(bal).filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v);
    const cred = Object.entries(bal).filter(([, v]) => v > 0).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v);
    const settlements = [];
    let i = 0, j = 0;
    while (i < debt.length && j < cred.length) {
      const x = Math.min(debt[i].v, cred[j].v);
      if (x > 0) settlements.push({ from: debt[i].id, to: cred[j].id, amount: x / 100 });
      debt[i].v -= x; cred[j].v -= x;
      if (debt[i].v === 0) i++; if (cred[j].v === 0) j++;
    }
    const balances = {}; Object.entries(bal).forEach(([k, v]) => balances[k] = v / 100);
    return { total: total / 100, perHead: t.travellers.length ? total / 100 / t.travellers.length : 0, balances, settlements };
  },
  name(t, id) { const p = t.travellers.find(x => x.id === id); return p ? p.name : 'Former member'; }
};
