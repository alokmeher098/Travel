
/* =============================================================================
   HOME + HEADER + ACCOUNT MENU
   ============================================================================= */
const Home = {
  render() {
    this.header();
    const t = Trips.loadOwn(), u = Auth.user;
    $('#planBtn').innerHTML = `${icon('edit')}Plan my own trip`;
    const own = Trips.listOwn(), drafts = own.filter(x => !x.clanId);
    // members also see the clan trips they joined (view only); the leader's own copy is the clan copy
    const joined = u ? Clans.listFor(u.id).filter(c => c.trip && !own.some(x => x.clanId === c.id)).map(c => Clans.syncSeats(c).trip) : [];
    const all = own.concat(joined.filter(t => t.end >= Util.ymd(new Date())));
    const canEditT = t => { if (!t.clanId) return true; const c = Clans.get(t.clanId); return !!(c && u && Perm.can(c, u.id, 'editTrip')); };
    $('#planHint').textContent = all.length ? `Start a new trip · ${drafts.length} draft${drafts.length === 1 ? '' : 's'}${all.length > drafts.length ? ` · ${all.length - drafts.length} in clan` : ''} saved below` : (CONFIG.beta ? 'Free beta · planning and Clans are free' : 'Free to plan · Clan from ₹' + CONFIG.listPrice + ' per person per day');
    document.body.classList.toggle('has-trips', !!all.length);   // returning travellers see their trips first
    this.renderToday(all);
    // Trips: swipe right-to-left through every trip (drafts + clan trips), newest first
    if (all.length) {
      const today = Util.ymd(new Date());
      const card = (t, k) => {
        const g = guideFor(t.destination), days = Trips.dayCount(t), acts = t.days.reduce((a, d) => a + d.items.length, 0);
        const pk = t.packing.length ? Math.round(t.packing.filter(p => p.packed).length / t.packing.length * 100) : 0;
        const until = Util.daysBetween(today, t.start), past = t.end < today;
        const badge = t.clanId ? '<span class="badge gold">In clan</span>' : past ? '<span class="badge">Past</span>' : '<span class="badge">Draft</span>';
        return `<article class="postcard trip-slide" ${k === 0 ? 'id="tripCard"' : ''} data-trip="${t.id}"${t.clanId ? ` data-tclan="${t.clanId}"` : ''} tabindex="0" role="button" aria-label="${canEditT(t) ? 'Edit' : 'View'} ${Util.esc(t.destination)} trip">
          <div class="pc-img" data-reel="${Util.esc(t.destination)}" style="background:${g ? g.grad : 'linear-gradient(135deg,var(--navy),var(--navy-3))'}"><div class="reel" aria-hidden="true"></div><span class="greet">Greetings from</span><h3>${Util.esc(t.destination)}</h3>
            <span class="pc-badge">${badge}</span>
            <div class="pc-stamp"><div class="stamp"><div class="st-in"><div class="st-ic">${(g && stateMapSvg(g.mapState || g.state)) || STAMP_ART[(g && g.art) || 'train'] || STAMP_ART.train}</div><span class="st-v">${CONFIG.beta ? 'FREE' : '₹' + CONFIG.listPrice}</span></div></div></div></div>
          <div class="pc-body"><div class="pc-meta"><b>${Util.fmtDate(t.start, { day: 'numeric', month: 'short' })} – ${Util.fmtDate(t.end, { day: 'numeric', month: 'short', year: 'numeric' })}</b> · ${days} day${days > 1 ? 's' : ''}${t.from ? ' · from ' + Util.esc(t.from) : ''}<br/>
            ${t.travellers.length} travellers · leader ${Util.esc(t.travellers[0].name)}<br/>${acts} planned activit${acts === 1 ? 'y' : 'ies'} · packing ${pk}%${until > 0 ? ` · <b>${until} day${until > 1 ? 's' : ''} to go</b>` : ''}</div>
            <div class="pc-acts">${!t.clanId ? `<button class="icon-btn sm" data-deltrip="${t.id}" aria-label="Delete this draft">${icon('trash', 'sm')}</button>` : ''}<span class="btn sm">${canEditT(t) ? icon('edit', 'sm') + 'Edit' : icon('book', 'sm') + 'View'}</span></div></div>
          <p class="reel-credit" hidden></p>
        </article>`;
      };
      $('#homeTrip').innerHTML = `<div class="section-t"><h2>Your journey${all.length > 1 ? 's' : ''}</h2>${all.length > 1 ? `<span class="hint">${all.length} trips · swipe ←</span>` : ''}</div>
        <div class="trip-rail${all.length > 1 ? ' multi' : ''}">${all.map(card).join('')}</div>
        ${all.length > 1 ? `<div class="rail-dots">${all.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>` : ''}
        ${!u ? `<p class="hint" style="margin-top:8px">${icon('info', 'sm')} You're planning as a guest. Log in to keep these trips in your account — they transfer automatically.</p>` : ''}`;
      const rail = $('#homeTrip .trip-rail');
      rail.onclick = async e => {
        const del = e.target.closest('[data-deltrip]');
        if (del) {
          e.stopPropagation(); const t = Trips.all().find(x => x.id === del.dataset.deltrip); if (!t) return;
          if (await UI.confirm('Delete this draft?', `Your ${t.destination} draft (${Util.fmtDate(t.start)} – ${Util.fmtDate(t.end)}) and its day plan, packing list and expenses will be deleted.`, { ok: 'Delete draft' })) { Trips.removeOwn(t.id); this.render(); UI.toast('Draft deleted.'); }
          return;
        }
        const c = e.target.closest('[data-trip]'); if (c) this.openTrip(c);
      };
      rail.onkeydown = e => { const c = e.target.closest('[data-trip]'); if (c && e.key === 'Enter') this.openTrip(c); };
      const dots = $$('#homeTrip .rail-dots i');
      if (dots.length) rail.onscroll = () => { const k = Math.round(rail.scrollLeft / (rail.firstElementChild.offsetWidth + 12)); dots.forEach((d, n) => d.classList.toggle('on', n === k)); };
      if (typeof Reels !== 'undefined') Reels.mount($('#homeTrip'));
    } else {
      $('#homeTrip').innerHTML = `<div class="section-t"><h2>Your journey</h2></div><div class="card paper empty"><div class="em">💌</div><h4>No trip yet</h4><p>Your first letter is waiting to be written. Tap <b>Plan my own trip</b> to begin.</p></div>`;
    }
    // Clans (this page shows only clans of planned trips)
    const clans = this.clansFor('plan');
    $('#homeClans').innerHTML = clans.length ? `<div class="section-t"><h2>Your clan${clans.length > 1 ? 's' : ''}</h2></div>` + clans.map(c => {
      const m = Clans.member(c, u.id), last = c.messages[c.messages.length - 1];
      return `<div class="clan-card" data-clan="${c.id}" role="button" tabindex="0"><div class="grp-photo">${c.photo ? `<img src="${Util.url(c.photo)}" alt="">` : (guideFor(c.trip.destination) || { emoji: '🧭' }).emoji}</div>
        <div style="flex:1;min-width:0"><h3>${Util.esc(c.name)}</h3><div class="m">${c.members.length}/${c.capacity} members · ${ROLE_LABEL[m.role]} · ${Util.esc(c.trip.destination)}</div>
        ${last ? `<div class="m" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${last.type === 'system' ? '' : Util.esc((last.name || '').split(' ')[0]) + ': '}${Util.esc(last.type === 'score' ? '🏆 ' + last.game + ' scores' : last.type === 'photo' ? '📷 Photo' : last.text)}</div>` : ''}</div>${icon('arrowR')}</div>`;
    }).join('') : '';
    $$('[data-clan]').forEach(el => el.onclick = () => Chat.open(el.dataset.clan));
  },
  /** clans for one home page: plan / open / sealed (clans made in the planner are 'plan') */
  clansFor(mode) { const u = Auth.user; return u ? Clans.listFor(u.id).filter(c => (c.kind || 'plan') === mode) : []; },
  mode() { return typeof HomeMode !== 'undefined' ? HomeMode.get() : 'plan'; },
  header() {
    const u = Auth.user, btn = $('#acctBtn');
    btn.innerHTML = u ? `${Util.avatar(u.name, 'sm')}<span class="nm">${Util.esc(u.name.split(' ')[0])}</span>` : `<span class="avatar sm" style="background:var(--navy)">${icon('user', 'sm')}</span><span class="nm">Log in</span>`;
    const clans = this.clansFor(this.mode());
    const cb = $('#clanBtn'); cb.hidden = !clans.length;            // clan icon only when the account has a paid clan
    cb.innerHTML = icon('shield') + '<span class="clan-dot"></span>';
    this.closeMenu();
  },
  toggleMenu() { const m = $('#acctMenu'); if (m.hidden) this.openMenu(); else this.closeMenu(); },
  openMenu() {
    const u = Auth.user, m = $('#acctMenu');
    m.innerHTML = `<div class="mh">${u ? `<b>${Util.esc(u.name)}</b><span>${Util.esc(Auth.contactOf(u))}</span>` : '<b>Guest traveller</b><span>Not logged in</span>'}</div>
      <button data-m="edit">${icon('edit')}Edit details</button>
      <button data-m="login">${icon('login')}${u ? 'Switch account' : 'Log in'}</button>
      ${u ? `<button data-m="pay">${icon('wallet')}Payments & refunds</button>` : ''}
      ${u ? `<button data-m="out">${icon('logout')}Sign out</button>` : ''}
      <button data-m="privacy">${icon('shield')}Privacy & my data</button>
      <a class="m-link" href="${LEGAL}" target="_blank" rel="noopener">${icon('info')}Terms & policies</a>
      <button data-m="credits">${icon('info')}Credits</button>
      <button data-m="about">${icon('info')}About Envelora</button>`;
    m.hidden = false; $('#acctBtn').setAttribute('aria-expanded', 'true');
  },
  /** While a trip is running, its Today card sits on the home page too (same data as the clan's Today). */
  renderToday(list) {
    const host = $('#homeToday'); if (!host) return;
    if (!list) { const u = Auth.user, own = Trips.listOwn(); list = own.concat(u ? Clans.listFor(u.id).filter(c => c.trip && !own.some(x => x.clanId === c.id)).map(c => c.trip) : []); }
    const today = Util.ymd(new Date());
    const live = list.filter(t => t && t.days && t.days.length && t.start <= today && t.end >= today);
    if (!live.length) { host.innerHTML = ''; this._todayHtml = ''; return; }
    const html = `<div class="section-t"><h2>Today</h2><span class="hint">${live.length > 1 ? live.length + ' trips on' : 'Your trip is on'}</span></div>` + live.map(t => {
      const info = Chat.todayInfo(t), nx = info.next, c = t.clanId && Clans.get(t.clanId);
      const me = Auth.user && Trips.travellerFor(t, Auth.user.id);
      return `<div class="today-card home-today" data-ht="${t.id}"><div class="today-in">
        <div class="today-h">${icon('sun', 'sm')}<b>${Util.esc(t.destination)}</b><small>${Util.esc(info.label)}</small></div>
        <div class="today-b">
          ${nx ? `<div class="nx-box"><div class="lbl">${info.isToday && nx.time && nx.time <= info.nowT ? 'Happening now' : 'Next up'}${nx.time && !nx.timeEnd ? ' · ' + Util.fmtTime(nx.time) : nx.time ? '' : ' · today'}</div>${Track.bar(nx, t.days[info.idx].date)}
            <b style="font-family:var(--serif);font-size:1.05rem">${Util.esc(nx.title)}</b>
            ${nx.place ? `<div class="hint">${icon('pin', 'sm')} ${Util.esc(nx.place)}</div>` : ''}
            ${nx.pickup || nx.driver || nx.vehicleNo ? `<div class="nx-grid">
              <div><span>Pickup</span><br/>${Util.esc(nx.pickup || '—')}${nx.cabTime ? ' · ' + Util.fmtTime(nx.cabTime) : ''}</div>
              <div><span>Driver</span><br/>${Util.esc(nx.driver || '—')}${nx.driverPhone ? ` · <a href="tel:${Util.esc(nx.driverPhone)}">${Util.esc(nx.driverPhone)}</a>` : ''}</div></div>` : ''}
            <div class="row" style="margin-top:8px"><button class="btn soft sm" data-hrem="${info.idx}|${nx.id}">${icon('bell', 'sm')}Remind me</button></div>
          </div>` : `<p class="hint" style="margin:6px 0">${info.items.length ? 'All of today\'s plans are done. Rest well! 🌙' : 'No activities planned for today yet.'}</p>`}
          <button class="ht-full" type="button" data-hplan="${t.id}">${icon('book', 'sm')}See full plan${info.items.length ? ` · ${info.items.length} plan${info.items.length > 1 ? 's' : ''}` : ''}</button>
        </div></div></div>`;
    }).join('');
    if (html === this._todayHtml) return;
    this._todayHtml = html; host.innerHTML = html; Track.tick(host);
    host.onclick = e => {
      const r = e.target.closest('[data-hrem]'), ch = e.target.closest('[data-hchat]'), pl = e.target.closest('[data-hplan]');
      if (r) { const t = live.find(x => x.id === r.closest('[data-ht]').dataset.ht), [i, id] = r.dataset.hrem.split('|'); Alerts.remindActivity(t, +i, id); }
      else if (ch) Chat.open(ch.dataset.hchat);
      else if (pl) this.fullPlan(live.find(x => x.id === pl.dataset.hplan));
    };
  },
  /** Day-by-day plan only (no expenses or packing), opened from the home Today card. */
  fullPlan(t) {
    if (!t) return;
    const today = Util.ymd(new Date()), nowT = Util.pad(new Date().getHours()) + ':' + Util.pad(new Date().getMinutes()), n = t.days.length;
    const day = (d, i) => {
      const items = d.items.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
      const isT = d.date === today, past = d.date < today;
      const done = a => past || (isT && a.time && (a.timeEnd || a.time) < nowT);
      const nx = isT ? items.find(a => !done(a)) : null, nDone = items.filter(done).length;
      const pct = items.length ? Math.round(nDone / items.length * 100) : (past ? 100 : 0);
      return `<section class="fp-day${isT ? ' on' : ''}${past ? ' past' : ''}"${isT ? ' id="fpToday"' : ''}>
        <h3>Day ${i + 1} in ${Util.esc(t.destination)}${isT ? ' <span class="fp-tag">Today</span>' : ''}</h3>
        <div class="fp-sub"><span>Day ${i + 1} of ${n} · ${Util.fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'short' })}</span>${items.length && (isT || past) ? `<b>${nDone} of ${items.length} done</b>` : `<b>${items.length} plan${items.length === 1 ? '' : 's'}</b>`}</div>
        <div class="fp-bar"><i style="width:${pct}%"></i></div>
        ${items.length ? items.map(a => `<div class="fp-it${done(a) ? ' done' : ''}${a === nx ? ' nx' : ''}">${Track.col(a, d.date)}<span><b>${done(a) ? '✓ ' : ''}${Util.esc(a.title)}</b>${a.place ? `<small>${icon('pin', 'sm')} ${Util.esc(a.place)}</small>` : ''}${a === nx && (a.driver || a.vehicleNo || a.pickup) ? `<small class="fp-cab">🚕 ${Util.esc([a.pickup && 'Pickup: ' + a.pickup, a.driver, a.vehicleNo].filter(Boolean).join(' · '))}</small>` : ''}</span></div>`).join('') : '<p class="hint" style="margin:8px 0 0">Nothing planned for this day yet.</p>'}
      </section>`;
    };
    UI.sheet('Trip to ' + t.destination, `<div class="fp">${t.days.map(day).join('')}</div>`, b => { Track.tick(b); const e = $('#fpToday'); e && e.scrollIntoView({ block: 'start' }); });
  },
  /** Clan trips open in the clan itself: the leader edits the shared plan, members only view it. */
  openTrip(el) {
    const c = el.dataset.tclan && Clans.get(el.dataset.tclan), u = Auth.user;
    if (c && u && Clans.member(c, u.id)) return Planner.open({ clanId: c.id, readOnly: !Perm.can(c, u.id, 'editTrip'), tab: 0 });
    Planner.open({ tripId: el.dataset.trip, tab: 0 });
  },
  /** one quiet line under the trips row: "Photos · Wikimedia Commons · Credits" */
  creditNote() {
    const h = $('#homeTrip'); if (!h || h.querySelector('.ph-note')) return;
    const d = document.createElement('p'); d.className = 'ph-note';
    d.innerHTML = 'Photos from Wikimedia Commons · <button type="button">Credits</button>';
    d.querySelector('button').onclick = () => this.credits(); h.append(d);
  },
  credits() {
    const list = Explore.credits(), st = Store.get('envelora.v2.storyCredits', []) || [];
    const lic = p => p.licUrl ? `<a href="${Util.esc(p.licUrl)}" target="_blank" rel="noopener">${Util.esc(p.lic)}</a>` : Util.esc(p.lic);
    const row = (p, name) => `<div class="phc"><img src="${Util.esc(p.src)}" alt="" loading="lazy"/><div>${name ? `<b>${Util.esc(name)}</b>` : ''}<span>Photo: <a href="${Util.esc(p.page)}" target="_blank" rel="noopener">${Util.esc(p.author)}</a></span><span>${lic(p)}${/BY-SA/i.test(p.lic) ? ' · resized/cropped' : ''}</span></div></div>`;
    UI.sheet('Credits', `<p class="muted" style="margin:0 0 12px">Photos and place stories come from Wikimedia Commons and Wikipedia, used under their free licences. Envelora isn't affiliated with Wikipedia or the photographers.</p>
      <h4 class="phc-h">Trip photos</h4>${list.length ? list.map(p => row(p, p.place)).join('') : '<p class="muted">No trip photos are showing right now.</p>'}
      <h4 class="phc-h">Maps</h4><div class="phc-st"><b>State outlines</b><span>From <a href="https://github.com/VictorCazanave/svg-maps" target="_blank" rel="noopener">SVG Maps</a> (@svg-maps/india) by Victor Cazanave, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Simplified for the app.</span></div>
      <h4 class="phc-h">Place stories</h4>${st.length ? st.map(c => `<div class="phc-st"><b>${Util.esc(c.title)}</b><span>Text from the Wikipedia article “<a href="${Util.esc(c.url)}" target="_blank" rel="noopener">${Util.esc(c.title)}</a>” by Wikipedia contributors, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Shortened for the app; read-aloud is computer-generated.</span>${(c.pics || []).map(p => row(p)).join('')}</div>`).join('') : '<p class="muted">Stories you read will be credited here.</p>'}`);
  },
  /** DPDP: see, download or erase your data; contact the Grievance Officer. */
  privacy() {
    const u = Auth.user, cons = u && Store.get(`envelora.v1.acct.${u.id}.consent`);
    UI.sheet('Privacy & my data', `
      <p class="muted" style="margin:0 0 10px">Under India's Digital Personal Data Protection Act you can see your data, take a copy, correct it, erase it, and raise a grievance.</p>
      <div class="card" style="margin-bottom:10px"><h4 style="margin:0 0 6px">What we keep</h4>
        <p class="hint" style="margin:0">Your name and ${u && u.phone ? 'mobile number' : 'email'}, your trips, and what you share in your clans (chat, photos, tickets, expenses). Stored on servers in Mumbai, India, with a copy on this phone. Your location is shared only while you use the Live map. We never sell your data or show ads.</p>
        ${cons ? `<p class="hint" style="margin:8px 0 0">✓ You agreed to the Privacy Policy on ${Util.fmtDT(cons.ts)}.</p>` : ''}</div>
      ${u ? `<button class="btn soft block" id="pvEdit" style="margin-bottom:8px">${icon('edit', 'sm')}Correct my details</button>
      <button class="btn soft block" id="pvDl" style="margin-bottom:8px">${icon('share', 'sm')}Download a copy of my data</button>
      <button class="btn ghost block" id="pvDel" style="color:var(--danger);margin-bottom:12px">${icon('trash', 'sm')}Delete my account and data</button>` : `<p class="hint">Log in to download or delete your account data. As a guest, your trips are only on this phone; use “Erase Envelora data on this phone” in About Envelora to remove them.</p>`}
      <p class="hint" style="margin:0">Questions or complaints? Write to our <a href="${LEGAL}#contact" target="_blank" rel="noopener">Grievance Officer</a>. We reply within 30 days. Read the full <a href="${LEGAL}#privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>`, body => {
      if (!u) return;
      $('#pvEdit', body).onclick = () => Nav.back(() => this.menuAction('edit'));
      $('#pvDl', body).onclick = () => {
        const mine = {}; Object.keys(localStorage).filter(k => k.startsWith(`envelora.v1.acct.${u.id}.`)).forEach(k => { try { mine[k.split('.').slice(4).join('.')] = JSON.parse(localStorage.getItem(k)); } catch (e) { } });
        const clans = Clans.listFor(u.id).map(c => ({ clan: c, tickets: Store.get('envelora.v1.tickets.' + c.id, []) }));
        const out = { exportedAt: new Date().toISOString(), account: { id: u.id, name: u.name, phone: u.phone || '', email: u.email || '' }, yourData: mine, trips: Trips.all(), clans };
        const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `envelora-my-data-${Util.ymd(new Date())}.json`; document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); UI.toast('Your data file is downloading.');
      };
      $('#pvDel', body).onclick = async () => {
        const lead = Clans.listFor(u.id).filter(c => (Clans.member(c, u.id) || {}).role === 'leader');
        const ok = await UI.confirm('Delete your account?', `This permanently deletes your account, your trips and your consent record. You will leave ${Clans.listFor(u.id).length || 'all'} clan(s)${lead.length ? `; as leader, your role passes to another member (a clan with no one else is deleted)` : ''}. Your messages stay in the chat as “Deleted user”. This cannot be undone.`, { ok: 'Delete everything' });
        if (!ok) return;
        UI.toast('Deleting your account…', 'info');
        try {
          if (Cloud.on() && u.cloud) {
            const mineFiles = Clans.listFor(u.id).flatMap(c => (c.photos || []).filter(p => p.by === u.id && p.path).map(p => p.path));
            if (mineFiles.length) await Cloud.sb.storage.from(ClanPhotos.BUCKET).remove(mineFiles).catch(() => { });
            const { error } = await Cloud.sb.rpc('delete_my_account');
            if (error) throw error;
          }
          Cloud.stop && Cloud.stop();
          try { await Cloud.sb.auth.signOut({ scope: 'local' }); } catch (e) { }
          Object.keys(localStorage).filter(k => k.startsWith('envelora')).forEach(k => localStorage.removeItem(k));
          UI.toast('Your account and data were deleted.'); setTimeout(() => location.replace(location.pathname), 900);
        } catch (e) { UI.toast(Cloud.err ? Cloud.err(e) : 'Could not delete right now. Please try again.', 'err'); }
      };
    });
  },
  closeMenu() { $('#acctMenu').hidden = true; $('#acctBtn').setAttribute('aria-expanded', 'false'); },
  async menuAction(k) {
    this.closeMenu();
    if (k === 'login') { AuthUI.openSheet({ sheetTitle: 'Log in', title: Auth.user ? 'Switch account' : 'Welcome back', sub: 'Log in or create an account with a one-time code.', dark: false }); }
    if (k === 'pay' && Auth.user) Refunds.history();
    if (k === 'out') {
      const ok = await UI.confirm('Sign out?', 'Your trips and clans stay saved in this account on this browser.', { ok: 'Sign out', danger: false });
      if (ok) Nav.home(() => { Auth.logout(); App.onAuthChange(null); UI.toast('Signed out. See you on the next journey!'); });
    }
    if (k === 'edit') {
      if (!Auth.user) { UI.toast('Log in first to edit your details.', 'info'); return AuthUI.openSheet({ sheetTitle: 'Log in', dark: false }); }
      const u = Auth.user;
      UI.sheet('Edit Details', `<form id="edForm" novalidate autocomplete="off">
        <div class="field"><label class="f">Name</label><input class="input" id="ed-n" maxlength="40" value="${Util.esc(u.name)}"/></div>
        <div class="field"><label class="f">Mobile number</label><div class="phone-wrap"><span class="cc">+91</span><input class="input" id="ed-p" inputmode="numeric" maxlength="10" value="${Util.esc(u.phone)}"/></div></div>
        <div class="field"><label class="f">Email</label><input class="input" id="ed-e" type="email" value="${Util.esc(u.email)}"/></div>
        <p class="hint">Keep at least one: a mobile number or an email.</p>
        <div class="err-msg" id="ed-err"></div><button class="btn gold block">Save details</button></form>`, body => {
        $('#edForm', body).onsubmit = e => {
          e.preventDefault();
          const n = $('#ed-n', body).value.trim(), p = $('#ed-p', body).value.trim(), em = $('#ed-e', body).value.trim(), err = $('#ed-err', body);
          if (n.length < 2) return err.textContent = 'Enter your name.';
          if (p && !Util.validPhone(p)) return err.textContent = 'Enter a valid 10-digit Indian mobile number.';
          if (em && !Util.validEmail(em)) return err.textContent = 'Enter a valid email.';
          try { Auth.updateProfile({ name: n, phone: p, email: em }); } catch (ex) { return err.textContent = ex.message; }
          UI.closeSheet(() => { Home.render(); UI.toast('Details updated.'); });
        };
      });
    }
    if (k === 'credits') this.credits();
    if (k === 'privacy') this.privacy();
    if (k === 'about') UI.sheet('About Envelora', `
      <p><b>Envelora</b> is a group trip planner made for India. Plan the trip, then travel as a Clan.</p>
      <ul class="hint" style="font-size:.9rem;padding-left:18px">
        <li><b>Free beta:</b> everything is free while we test. Thank you for trying it!</li>
        <li><b>Your data:</b> trips, clans and chat sync securely to servers in India. A copy stays on this phone so the app also works offline.</li>
        <li><b>Feedback:</b> found a bug or have an idea? Tell us from the Terms &amp; policies page.</li></ul>
      <button class="btn ghost block" id="abReset" style="color:var(--danger)">${icon('trash', 'sm')}Erase Envelora data on this phone</button>`, body => {
      $('#abReset', body).onclick = e => UI.armed(e.currentTarget, () => {
        Object.keys(localStorage).filter(k => k.startsWith('envelora.')).forEach(k => localStorage.removeItem(k));
        location.reload();
      }, 'Tap again to erase everything');
    });
  },
  features() {
    const f = [['route', 'Day-by-day plan', 'Times, cabs, drivers, hotels'], ['bag', 'Packing list', 'Smart defaults per place'], ['wallet', 'Fair splits', 'Who owes whom, to the rupee'], ['shield', 'Private Clan', 'Chat, roles & invites'], ['game', 'Road-trip games', 'Ten games, one tap'], ['bell', 'Alerts', 'Reminders & clan alerts']];
    $('#features').innerHTML = f.map(([i, b, s]) => `<div class="feature"><div class="fi">${icon(i)}</div><b>${b}</b><span>${s}</span></div>`).join('');
  }
};
$('#acctBtn').addEventListener('click', e => { e.stopPropagation(); Home.toggleMenu(); });
$('#acctMenu').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) Home.menuAction(b.dataset.m); });
document.addEventListener('click', e => { if (!$('#acctMenu').hidden && !e.target.closest('#acctMenu')) Home.closeMenu(); });
$('#planBtn').addEventListener('click', () => Planner.open({ fresh: true })); // always a new trip; others stay as drafts
$('#logoBtn').addEventListener('click', () => Nav.home(() => window.scrollTo({ top: 0, behavior: 'smooth' })));
$('#clanBtn').addEventListener('click', () => {
  const cl = Home.clansFor(Home.mode());
  if (cl.length === 1) return Chat.open(cl[0].id);
  UI.sheet('Your clans', cl.map(c => `<div class="clan-card" data-pick="${c.id}"><div class="grp-photo">${c.photo ? `<img src="${Util.url(c.photo)}" alt="">` : '🧭'}</div><div style="flex:1"><h3>${Util.esc(c.name)}</h3><div class="m">${c.members.length}/${c.capacity} · ${Util.esc(c.trip.destination)}</div></div></div>`).join(''), body => {
    $$('[data-pick]', body).forEach(el => el.onclick = () => UI.closeSheet(() => Chat.open(el.dataset.pick)));
  });
});


/* =============================================================================
   NOW — live date, clock and weather for the user's location
   Weather: Open-Meteo (free, no key). Place name: BigDataCloud reverse geocoding.
   Falls back to the trip destination when location is off; cached 15 min.
   ============================================================================= */
/* The home pictures follow the real sky: colours by the clock (dawn, day, dusk, night), rain, snow
   and clouds by the weather. All the drawing is CSS: html[data-sky] and html[data-wx] in 01b_design.html. */
const Sky = {
  phase(d = new Date()) { const h = d.getHours() + d.getMinutes() / 60; return h < 5 || h >= 19.25 ? 'night' : h < 8 ? 'dawn' : h < 16.5 ? 'day' : 'dusk'; },
  weather(w) { const c = w ? w.code : 0; return (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 3 ? 'cloud' : ''; },
  set(w) {
    const r = document.documentElement.dataset, x = this.weather(w); r.sky = this.phase();
    if (x) r.wx = x; else delete r.wx;
  }
};
Sky.set();
const Now = {
  CODES: { 0: ['☀️', 'Clear sky'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Cloudy'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Fog'],
    51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Heavy drizzle'], 61: ['🌦️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'],
    71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'], 75: ['❄️', 'Heavy snow'], 80: ['🌦️', 'Rain showers'], 81: ['🌧️', 'Rain showers'], 82: ['⛈️', 'Violent showers'],
    56: ['🌧️', 'Freezing drizzle'], 57: ['🌧️', 'Freezing drizzle'], 66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'], 77: ['🌨️', 'Snow grains'], 85: ['🌨️', 'Snow showers'], 86: ['🌨️', 'Snow showers'],
    95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm, hail'], 99: ['⛈️', 'Thunderstorm, hail'] },
  KEY: 'envelora.v1.weather',
  wx: null, msg: 'Finding your weather…',
  start() {
    this.render(); clearInterval(this._t);
    this._t = setInterval(() => this.tickClock(), 1000);
    this.load(false);
    // keep it current: every 10 minutes, and when you come back to the app
    clearInterval(this._w); this._w = setInterval(() => this.load(false), 10 * 60000);
    if (!this._vis) { this._vis = true; document.addEventListener('visibilitychange', () => { if (!document.hidden) this.load(false); }); }
  },
  /** Background theme for the card, from the weather code and day/night. */
  theme(w) {
    if (!w) return new Date().getHours() >= 6 && new Date().getHours() < 18 ? 'wx-day' : 'wx-night';
    const c = w.code;
    if (c >= 95) return 'wx-storm';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'wx-snow';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'wx-rain';
    if (c === 45 || c === 48) return 'wx-fog';
    if (w.day === 0) return c >= 2 ? 'wx-night wx-cloudy' : 'wx-night';
    return c >= 3 ? 'wx-cloud' : c === 2 ? 'wx-day wx-cloudy' : 'wx-day';
  },
  tickClock() {
    const c = $('#nowTime'); if (!c) return;
    const d = new Date();
    c.textContent = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    if (d.getSeconds() === 0) Sky.set(this.wx), $('#nowDate').textContent = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  },
  render() {
    const el = $('#nowCard'); if (!el) return;
    const d = new Date(), w = this.wx;
    el.className = 'now-card ' + this.theme(w); Sky.set(w);
    const [ic, txt] = w ? (this.CODES[w.code] || ['🌡️', 'Weather']) : ['', ''];
    el.innerHTML = `<div class="clock"><small>Today</small><b id="nowTime">${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</b><span id="nowDate">${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
      <div class="wx">${w ? `<span class="ic" aria-hidden="true">${w.day === 0 && w.code <= 1 ? '🌙' : ic}</span><div><div class="t">${Math.round(w.temp)}°C</div><div class="d"><b>${Util.esc(txt)}</b><br/>${Util.esc(w.place)}</div></div>`
        : `<div class="d">${Util.esc(this.msg)}<br/><button class="wx-btn" id="wxRetry" type="button">${icon('pin', 'sm')} Use my location</button></div>`}</div>
      ${w ? `<div class="wx-grid"><div>Feels like<b>${Math.round(w.feels)}°</b></div><div>High / Low<b>${Math.round(w.hi)}° / ${Math.round(w.lo)}°</b></div><div>Humidity<b>${w.hum}%</b></div><div>Wind<b>${Math.round(w.wind)} km/h</b></div></div>` : ''}`;
    const r = $('#wxRetry'); if (r) r.onclick = () => this.load(true);
  },
  /** fetch JSON with a time limit, so a slow network never leaves the card stuck */
  async getJSON(u, ms = 9000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(u, { signal: ac.signal }); if (!r.ok) throw new Error('http'); return await r.json(); } finally { clearTimeout(t); }
  },
  async load(force) {
    if (this._busy) return; this._busy = true;
    const cached = Store.get(this.KEY);
    // show the last reading at once, then refresh it in the background
    if (cached && !this.wx) { this.wx = cached; this.render(); }
    try {
      const pos = await this.locate();
      // fresh enough and still in the same place: keep it
      const near = cached && cached.lat != null && Math.abs(cached.lat - pos.lat) < .05 && Math.abs(cached.lon - pos.lon) < .05;
      if (!force && near && Date.now() - cached.at < 10 * 60000) { this.wx = cached; return; }
      const [place, j] = await Promise.all([
        pos.name ? Promise.resolve(pos.name) : this.placeName(pos.lat, pos.lon),
        this.getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`)]);
      const c = j && j.current; if (!c || c.temperature_2m == null) throw new Error('bad');
      this.wx = { at: Date.now(), lat: +pos.lat, lon: +pos.lon, temp: c.temperature_2m, feels: c.apparent_temperature, hum: c.relative_humidity_2m, code: c.weather_code, wind: c.wind_speed_10m, day: c.is_day, hi: j.daily.temperature_2m_max[0], lo: j.daily.temperature_2m_min[0], place: place + (pos.fromTrip ? ' (your trip)' : '') };
      Store.set(this.KEY, this.wx);
    } catch (e) {
      // keep showing the last reading if we have one; otherwise say what to do
      if (!this.wx) this.msg = e && e.message === 'noloc' ? 'Allow location to see the weather where you are.' : 'Weather is unavailable right now. Check your internet.';
    } finally { this._busy = false; this.render(); }
  },
  /** Device location first; otherwise the trip's destination. */
  locate() {
    const viaTrip = async () => {
      const t = Trips.loadOwn(); if (!t) throw new Error('noloc');
      const g = await this.getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&countryCode=IN&name=' + encodeURIComponent(t.destination));
      if (!g.results || !g.results.length) throw new Error('noloc');
      return { lat: g.results[0].latitude, lon: g.results[0].longitude, name: g.results[0].name, fromTrip: true };
    };
    if (!navigator.geolocation) return viaTrip();
    return new Promise((res, rej) => navigator.geolocation.getCurrentPosition(
      p => res({ lat: p.coords.latitude.toFixed(3), lon: p.coords.longitude.toFixed(3) }),
      () => viaTrip().then(res, rej), { timeout: 10000, maximumAge: 0, enableHighAccuracy: false }));
  },
  async placeName(lat, lon) {
    try {
      const j = await this.getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`, 6000);
      return [j.city || j.locality, j.principalSubdivision].filter(Boolean).join(', ') || 'Your location';
    } catch (e) { return 'Your location'; }
  }
};
/* =============================================================================
   APP — auth state changes
   ============================================================================= */
const App = {
  onAuthChange(r, quiet) {
    if (r && !quiet) {
      if (r.moved) UI.toast(`Welcome, ${r.acc.name.split(' ')[0]}! Your ${r.moved.destination} draft is now saved to your account.`);
      else UI.toast(r.isNew ? `Welcome to Envelora, ${r.acc.name.split(' ')[0]}! Fresh account created.` : `Welcome back, ${r.acc.name.split(' ')[0]}!`);
    }
    Home.render();
    Planner.reload();
  }
};

/* =============================================================================
   INTRO — cinematic opening (stamps → seal → flap → letter → glass card)
   ============================================================================= */
const Intro = {
  stamps() {
    const spots = [[6, 8, -14], [78, 6, 12], [4, 70, 9], [82, 74, -10], [40, 3, 5], [62, 86, -6], [18, 40, -22], [88, 40, 18], [24, 88, 14], [52, 62, -4], [92, 14, -8], [2, 30, 10], [94, 60, -12], [36, 92, 8], [22, 18, 6], [66, 22, -9], [10, 52, 15], [72, 58, 7]];
    const arts = Object.keys(STAMP_ART), places = ['GOA', 'MANALI', 'JAIPUR', 'UDAIPUR', 'RISHIKESH', 'VARANASI', 'OOTY', 'SHIMLA', 'KERALA', 'LADAKH'];
    const tints = ['#F1E6CC', '#F5EFE3', '#e7d3a8', '#efdcc0'];
    const small = innerWidth < 600;
    // Phones: keep stamps in the corners so they never sit behind the logo, envelope or hint.
    if (small) spots.splice(0, spots.length, [3, 3, -14], [38, 0, 6], [72, 2, 12], [1, 19, 8], [76, 18, -9], [20, 10, -4], [55, 11, 10], [0, 66, -8], [78, 65, 11], [2, 85, 9], [38, 91, -6], [74, 86, -10], [22, 76, 7], [55, 77, -5]);
    $('#stamps').innerHTML = spots.map(([x, y, r], i) => {
      return `<div class="stamp" style="left:${x}%;top:${y}%;--r:${r}deg;--z:${small ? .72 : .95};--sc:${tints[i % 4]};--dx:${(i % 3 - 1) * 10 + 4}px;--dy:${(i % 2 ? -1 : 1) * (8 + i % 4 * 3)}px;--dd:${9 + i % 5 * 2}s;animation-delay:${.15 + i * .12}s,${1 + i * .3}s"><div class="st-in"><span class="st-t">${places[i % places.length]}</span><div class="st-ic">${STAMP_ART[arts[i % arts.length]]}</div><span class="st-v">₹${[5, 10, 15, 20, 25][i % 5]}</span></div></div>`;
    }).join('');
  },
  /** Logo animation: V turns 90° left → E N come out; V turns 180° right → E L O R A come out; V straightens and shines → login. */
  play() {
    const sp = $('#splash'), V = $('#spV'); if (!sp) return this.open();
    // each time the app opens, the ENVELORA letters take the next page colour: cream, sea green, glacier white (the V stays gold)
    try { const k = 'envelora.splashTint', n = ((+localStorage.getItem(k) || 0) + 1) % 3; localStorage.setItem(k, n); sp.dataset.tint = ['plan', 'open', 'sealed'][(n + 2) % 3]; } catch (e) { sp.dataset.tint = 'plan'; }
    // Each letter starts at the V's centre and flies out to its place.
    const vc = V.getBoundingClientRect(), cx = vc.left + vc.width / 2;
    $$('.sp-ch', sp).forEach(ch => { const r = ch.getBoundingClientRect(); ch.style.setProperty('--dx', (cx - (r.left + r.width / 2)) + 'px'); });
    // Start with the V in the middle of the screen; the word glides to centre once ELORA is out.
    const wd = $('#spWord'); wd.style.transition = 'none'; wd.style.setProperty('--shift', (innerWidth / 2 - cx) + 'px'); wd.offsetWidth; wd.style.transition = '';
    $$('.sp-l', sp).forEach((ch, i, a) => { ch.style.setProperty('--d', ((a.length - 1 - i) * .07) + 's'); ch.style.setProperty('--rot', '-90deg'); });
    $$('.sp-r', sp).forEach((ch, i) => { ch.style.setProperty('--d', (i * .045) + 's'); ch.style.setProperty('--rot', '90deg'); });
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = fast ? [['in en elora shine', 0], ['done', 900]] : [['in', 20], ['left', 220], ['en', 470], ['right', 760], ['elora', 1060], ['up', 1400], ['shine', 1750], ['breathe', 2520], ['done', 2870]];
    this.timers = steps.map(([c, t]) => setTimeout(() => c === 'done' ? this.open() : sp.classList.add(...c.split(' ')), t));
  },
  skip() { (this.timers || []).forEach(clearTimeout); const sp = $('#splash'); sp && sp.classList.add('in', 'en', 'elora', 'shine'); this.open(); },
  open() {
    const el = $('#intro'); if (el.classList.contains('opened')) return;
    el.classList.add('opened', 'rising');
    // Already logged in on this device → go straight to home (an invite link still shows its join card).
    if (Auth.user && !Invite.pending) { App.onAuthChange(null, true); return this.finish(); }
    setTimeout(() => { el.classList.add('revealed'); Invite.pending ? Invite.renderCard($('#introAuth')) : this.showAuth(); }, 150);
  },
  showAuth() {
    const host = $('#introAuth'); host.innerHTML = '<div class="glass" id="introGlass"></div>';
    AuthUI.render($('#introGlass'), {
      title: 'Welcome to Envelora', sub: 'Open the envelope · Begin the journey',
      onDone: r => { App.onAuthChange(r); this.finish(); },
      onSkip: () => this.finish()
    });
  },
  finish() {
    $('#app').hidden = false; Home.render(); Now.start(); Siya.init && !Siya._on && (Siya._on = 1, Siya.init());
    const el = $('#intro'); el.classList.add('gone');
    setTimeout(() => { $('#introAuth').innerHTML = ''; UI.syncLock(); }, 700);
  }
};

/* =============================================================================
   BOOT
   ============================================================================= */
(function boot() {
  Brand.mount();
  $$('[data-nav-back]').forEach(b => { if (!b.innerHTML.trim()) b.innerHTML = b.closest('.sheet') ? icon('close') : icon('back'); });
  Invite.parse();
  Auth.restore();
  Intro.stamps();
  Promise.race([document.fonts ? document.fonts.ready : null, new Promise(r => setTimeout(r, 120))]).then(() => requestAnimationFrame(() => Intro.play()));
  Home.features();
  history.replaceState({ envDepth: 0 }, '');
  // Re-route if someone pastes an invite link into an already-open tab.
  window.addEventListener('hashchange', () => { if (/#join=/.test(location.hash)) location.reload(); });
  // >>> SUPABASE INTEGRATION POINT — create the client here once keys exist:
  // if (CONFIG.supabase.url) window.supabase = supabase.createClient(CONFIG.supabase.url, CONFIG.supabase.anonKey);
  // NOTE: session is intentionally NOT restored — every fresh opening starts logged out.
})();
// keep the home Today card current (next activity moves on as the day goes)
setInterval(() => { if (!document.hidden && $('#homeToday')) try { Home.renderToday(); } catch (e) { } }, 60000);
</script>
</body>
</html>
