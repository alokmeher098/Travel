
/* =============================================================================
   CHAT — WhatsApp-inspired clan group chat (simulated realtime)
   Messages sync across tabs of this browser via the `storage` event.
   >>> SUPABASE INTEGRATION POINT — supabase.channel('clan:'+id).on('postgres_changes', {table:'messages'}, ...)
   ============================================================================= */
const Chat = {
  clanId: null, todayOpen: false, lastCount: 0,
  clan() { return Clans.get(this.clanId); },
  open(id) {
    const c = Clans.get(id); this._msgHtml = this._todayHtml = null;
    if (!c || !Auth.user || !Clans.member(c, Auth.user.id)) { UI.toast('You are not a member of this clan.', 'err'); return; }
    this.clanId = id; this.todayOpen = false;
    Clans.linkAccount(Auth.user.id, id);
    UI.openOverlay('chat', () => { this.clanId = null; Home.render(); });
    this.render();
  },
  render() {
    const c = this.clan(); if (!c) return;
    $('#chPhoto').innerHTML = c.photo ? `<img src="${Util.url(c.photo)}" alt="">` : (guideFor(c.trip.destination) || { emoji: '🧭' }).emoji;
    $('#chName').textContent = c.name;
    $('#chCount').textContent = `${c.members.length} member${c.members.length > 1 ? 's' : ''} · ${c.members.map(m => m.name.split(' ')[0]).join(', ')}`;
    $('#chSettings').innerHTML = icon('settings');
    $('#sendBtn').innerHTML = icon('send');
    $('#chChips').innerHTML = [['today', 'sun', 'Today'], ['tickets', 'ticket', 'Tickets'], ['route', 'route', 'Route'], ['loc', 'pin', 'Live map'], ['stories', 'book', 'Place stories'], ['steps', 'route', 'Steps'], ['games', 'game', 'Games'], ['exp', 'wallet', 'Expenses'], ['alerts', 'bell', 'Alerts']]
      .map(([k, ic, l]) => `<button class="chip" data-chip="${k}">${icon(ic, 'sm')}${l}</button>`).join('');
    this.renderToday();
    if ((typeof Tickets !== 'undefined')) Tickets.banner();
    this.renderMessages(false);
    const sc = $('#chScroll'); requestAnimationFrame(() => sc.scrollTop = sc.scrollHeight);
  },
  /* ---------- TODAY CARD (pinned) ---------- */
  todayInfo(t) {
    const today = Util.ymd(new Date());
    let idx = Util.daysBetween(t.start, today), label;
    const n = t.days.length;
    if (idx < 0) { label = `Trip starts in ${-idx} day${idx === -1 ? '' : 's'} · Day 1 preview`; idx = 0; }
    else if (idx >= n) { label = 'Trip completed · Last day recap'; idx = n - 1; }
    else label = `Day ${idx + 1} of ${n} · ${Util.fmtDate(t.days[idx].date, { weekday: 'long', day: 'numeric', month: 'short' })}`;
    const isToday = t.days[idx].date === today;
    const items = t.days[idx].items.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const nowT = Util.pad(new Date().getHours()) + ':' + Util.pad(new Date().getMinutes());
    let next = isToday ? items.find(a => (a.timeEnd || a.time || '23:59') >= nowT) : items[0];
    return { idx, label, items, next, isToday, nowT };
  },
  renderToday() {
    const c = this.clan(), t = c.trip, el = $('#todayCard');
    const info = this.todayInfo(t), me = Trips.travellerFor(t, Auth.user.id);
    const nx = info.next;
    el.className = 'today-card' + (this.todayOpen ? '' : ' collapsed');
    const th = `<div class="today-in">
      <button class="today-h" id="todayToggle">${icon('sun', 'sm')}<b>Today</b><small>${!this.todayOpen && nx ? `Next ${Util.fmtSpan(nx)} · ${Util.esc(nx.title)}` : Util.esc(info.label)}</small><i class="today-car">${this.todayOpen ? '▴' : '▾'}</i></button>
      <div class="today-b">
        ${nx ? `<div class="nx-box"><div class="lbl">${info.isToday && nx.time && nx.time <= info.nowT ? 'Happening now' : 'Next up'}${nx.time && !nx.timeEnd ? ' · ' + Util.fmtTime(nx.time) : ''}</div>${Track.bar(nx, t.days[info.idx].date)}
          <b style="font-family:var(--serif);font-size:1.05rem">${Util.esc(nx.title)}</b>
          ${nx.place ? `<div class="hint">${icon('pin', 'sm')} ${Util.esc(nx.place)}</div>` : ''}
          <div class="nx-grid">
            <div><span>Pickup</span><br/>${Util.esc(nx.pickup || '—')}${nx.cabTime ? ' · ' + Util.fmtTime(nx.cabTime) : ''}</div>
            <div><span>Travel</span><br/>${Util.esc(nx.mode || '—')}</div>
            <div><span>Driver</span><br/>${Util.esc(nx.driver || '—')}${nx.driverPhone ? ` · <a href="tel:${Util.esc(nx.driverPhone)}">${Util.esc(nx.driverPhone)}</a>` : ''}</div>
            <div><span>Vehicle</span><br/>${Util.esc([nx.vehicleColor, nx.vehicleName, nx.vehicleType].filter(Boolean).join(' ') || '—')}${nx.vehicleNo ? ' · ' + Util.esc(nx.vehicleNo) : ''}</div>
          </div>
          <div class="row" style="margin-top:8px"><button class="btn soft sm" id="tdRemind">${icon('bell', 'sm')}Remind me</button><button class="btn soft sm" id="tdAlert">${icon('users', 'sm')}Alert the clan</button></div>
        </div>` : `<p class="hint" style="margin:6px 0">${info.items.length ? 'All of today\'s plans are done. Rest well! 🌙' : 'No activities planned for this day yet.'}</p>`}
        ${info.items.map(a => `<div class="tl ${a === nx ? 'nx' : ''} ${info.isToday && a.time && (a.timeEnd || a.time) < info.nowT && a !== nx ? 'past' : ''}">${Track.col(a, t.days[info.idx].date)}<span><b>${Util.esc(a.title)}</b>${a.place ? '<br/><span class="hint">' + Util.esc(a.place) + '</span>' : ''}</span></div>`).join('')}
        <div class="exp-status">${me ? ExpensesUI.myStatus(t, me.id) : '<span>Expenses</span><b>—</b>'}</div>
      </div></div>`;
    if (th !== this._todayHtml) { this._todayHtml = th; el.innerHTML = th; } Track.tick(el);
    $('#todayToggle').onclick = () => { this.todayOpen = !this.todayOpen; this.renderToday(); };
    if (nx) {
      $('#tdRemind').onclick = () => Alerts.remindActivity(t, info.idx, nx.id);
      $('#tdAlert').onclick = () => Alerts.alertClan(c.id, `${nx.title} at ${Util.fmtTime(nx.time)}${nx.pickup ? ' · pickup: ' + nx.pickup : ''}. Please be ready!`);
    }
  },
  /* ---------- MESSAGES ---------- */
  renderMessages(scroll) {
    const c = this.clan(); if (!c) return;
    const box = $('#msgs'), uid = Auth.user && Auth.user.id;
    const sc = $('#chScroll'), atBottom = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 120;
    let lastDay = '';
    const html = c.messages.map(m => {
      const day = Util.ymd(m.ts); let sep = '';
      if (day !== lastDay) { lastDay = day; sep = `<div class="day-sep">${day === Util.ymd(new Date()) ? 'Today' : Util.fmtDate(day, { weekday: 'short', day: 'numeric', month: 'short' })}</div>`; }
      if (m.type === 'system') return sep + `<div class="msg sys"><div class="bub">${Util.esc(m.text)}<div class="ts">${Util.fmtClock(m.ts)}</div></div></div>`;
      const mine = m.by === uid, col = `hsl(${Util.hue(m.name)} 45% 38%)`;
      let content = Util.esc(m.text).replace(/\n/g, '<br/>');
      let cls = '';
      if (m.type === 'score') { cls = 'score'; content = `🏆 <b>${Util.esc(m.game)}</b><br/>${(m.scores || []).map((s, i) => `${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '•'} ${Util.esc(s.name)} — <b>${s.score}</b>`).join('<br/>')}`; }
      if (m.type === 'alert') { cls = 'alert'; content = `🔔 <b>Clan alert</b><br/>${content}`; }
      if (m.type === 'photo') { const ph = (c.photos || []).find(p => p.id === m.photoId); content = `<i class="hint">📷 ${ph && ClanPhotos.isVideo(ph) ? 'Video' : 'Photo'} (sharing photos is off for now)</i>` + (content ? '<br/>' + content : ''); }
      return sep + `<div class="msg ${mine ? 'me' : ''}">${mine ? '' : Util.avatar(m.name, 'sm')}<div class="bub ${cls}">${mine ? '' : `<div class="who" style="color:${col}">${Util.esc(m.name)}</div>`}${content}<div class="ts">${Util.fmtClock(m.ts)}${mine ? ' ✓✓' : ''}</div></div></div>`;
    }).join('') || `<div class="empty"><div class="em">💌</div><h4>Say hello to your clan</h4></div>`;
    if (html !== this._msgHtml) { this._msgHtml = html; box.innerHTML = html; } // redraw only when something changed (no blink)
    ClanPhotos.hydrate(box);
    if (scroll || atBottom) requestAnimationFrame(() => sc.scrollTop = sc.scrollHeight);
    this.lastCount = c.messages.length;
  },
  send(text) {
    text = text.trim(); if (!text) return;
    Clans.post(this.clanId, { type: 'text', text: text.slice(0, 1000) });
  },
  /** Light update after a sync: header text + Today + messages, without rebuilding the chips. */
  refresh() {
    const c = this.clan(); if (!c) return;
    $('#chName').textContent = c.name;
    $('#chCount').textContent = `${c.members.length} member${c.members.length > 1 ? 's' : ''} · ${c.members.map(m => m.name.split(' ')[0]).join(', ')}`;
    this.renderToday(); this.renderMessages();
  },
  /* ---------- CHIP ACTIONS ---------- */
  chip(k) {
    const c = this.clan();
    if (k === 'today') { this.todayOpen = true; this.renderToday(); $('#chScroll').scrollTo({ top: 0, behavior: 'smooth' }); }
    if (k === 'loc') this.liveLocation(c);
    if (k === 'route') RouteMap.open(c);
    if (k === 'tickets') Tickets.open(c);
    if (k === 'games') Games.open();
    if (k === 'studio') Studio.open(c);
    if (k === 'steps') Steps.open(c);
    if (k === 'stories') Stories.open(c);
    if (k === 'exp') this.expenses(c);
    if (k === 'alerts') Alerts.openSheet(c.id);
  },
  expenses(c) {
    UI.sheet('Clan expenses', '<div id="chExp"></div>', body => {
      const draw = () => {
        const cur = Clans.get(c.id);
        ExpensesUI.render($('#chExp', body), cur.trip, {
          canAdd: true,
          onChange: info => {
            Clans.setTrip(c.id, cur.trip);
            if (info && info.added) Clans.post(c.id, { type: 'text', text: `🧾 Added expense "${info.title}" — ${Util.inr(info.amt)}` });
            draw(); this.renderToday();
          }
        });
      };
      draw();
    });
  },
  liveLocation(c) { LiveMap.open(c); },

  photos(c) {
    const ph = ClanPhotos.list(c);
    const canDel = p => p.by === Auth.user.id || Perm.can(c, Auth.user.id, 'editInfo');
    UI.sheet('Clan photos', `
      <div class="notice">${icon('info', 'sm')}<span>Photos and videos are shared with everyone in <b>${Util.esc(c.name)}</b> and saved on each member's phone. Photos download automatically; videos when you tap them.</span></div>
      <button class="btn gold block" id="phUp">${icon('camera', 'sm')}Add a photo or video</button>
      <div class="ph-quota"><div><i style="width:${Math.min(100, ClanPhotos.used(c) / ClanPhotos.LIMIT * 100).toFixed(1)}%"></i></div><span>${ClanPhotos.mb(ClanPhotos.used(c))} of 1 GB used · up to 50 MB per file</span></div>
      <p class="hint" style="margin:8px 0">${ph.length} item${ph.length === 1 ? '' : 's'} · tap to open</p>
      <div class="photo-grid">${ph.map(p => `<div class="ph${ClanPhotos.isVideo(p) ? ' is-vid' : ''}" data-ph="${p.id}">${ClanPhotos.isVideo(p) ? `<span class="vid-tile">▶<small>${ClanPhotos.mb(+p.size || 0)}</small></span>` : `<img ${ClanPhotos.attr(p)} alt="Photo by ${Util.esc(p.name)}"/>`}<span class="by">${Util.esc(p.name.split(' ')[0])}</span></div>`).join('')}
      ${Array.from({ length: Math.max(0, 6 - ph.length) }, () => `<div class="ph">📷</div>`).join('')}</div>`, body => {
      ClanPhotos.hydrate(body);
      $('#phUp', body).onclick = async () => {
        const f = await Util.pickImage('image/*,video/*'); if (!f) return;
        const isVid = /^video\//.test(f.type);
        if (!isVid && !/^image\//.test(f.type)) return UI.toast('Please choose a photo or a video.', 'err');
        const btn = $('#phUp', body); UI.busy(btn, true, isVid ? `Uploading video (${ClanPhotos.mb(f.size)})…` : 'Uploading…');
        try {
          let file = f;
          if (!isVid) { try { file = await Util.imageToDataUrl(f, 1600, .82); } catch (e) { throw new Error('Could not read that image.'); } }
          const p = await ClanPhotos.add(c.id, file);
          Clans.post(c.id, { type: 'photo', photoId: p.id, text: '' });
          UI.toast(isVid ? 'Video shared with the clan.' : 'Photo shared with the clan.');
          this.photos(Clans.get(c.id));
        } catch (e) { UI.busy(btn, false); UI.toast(e.message || 'Could not upload the photo.', 'err'); }
      };
      body.querySelector('.photo-grid').onclick = e => {
        const el = e.target.closest('[data-ph]'); if (el) this.viewPhoto(c, el.dataset.ph);
      };
    });
  },
  viewPhoto(c, id) {
    const canDel = p => p.by === Auth.user.id || Perm.can(Clans.get(c.id), Auth.user.id, 'editInfo');
    { const p = ClanPhotos.find(Clans.get(c.id), id); if (!p) return UI.toast('This photo was deleted.', 'err');
        const vid = ClanPhotos.isVideo(p);
        UI.sheet(vid ? 'Video' : 'Photo', `${vid ? ClanPhotos.html(p, 'pv-media') : `<img ${ClanPhotos.attr(p)} alt="" style="border-radius:14px;width:100%;min-height:120px;background:rgba(13,27,42,.06)"/>`}<p class="hint" style="margin-top:8px">Shared by ${Util.esc(p.name)} · ${Util.fmtDT(p.ts)}</p>
          <div class="row"><button class="btn ghost" id="phBack">Album</button><button class="btn soft" id="phSave">⬇ Save to phone</button>${vid ? '' : `<button class="btn gold" id="phEdit">${icon('edit', 'sm')}Edit</button>`}${canDel(p) ? `<button class="btn danger" id="phDel">${icon('trash', 'sm')}Delete</button>` : ''}</div>`, b2 => {
          ClanPhotos.hydrate(b2);
          $('#phBack', b2).onclick = () => this.photos(Clans.get(c.id));
          $('#phEdit', b2) && ($('#phEdit', b2).onclick = () => Nav.back(() => Studio.open(Clans.get(c.id), p)));
          $('#phSave', b2).onclick = async e => { const b = e.currentTarget; UI.busy(b, true, 'Saving…'); const bl = p.data ? await (await fetch(p.data)).blob() : await ClanPhotos.blob(p.path); UI.busy(b, false); if (!bl) return UI.toast('Could not download it. Check your internet.', 'err'); Studio.save(bl, `envelora-${p.id}.${(p.path || '.jpg').split('.').pop()}`); };
          $('#phDel', b2) && ($('#phDel', b2).onclick = e2 => UI.armed(e2.currentTarget, () => {
            ClanPhotos.remove(c.id, p); this._msgHtml = null;
            this.renderMessages(); this.photos(Clans.get(c.id)); UI.toast('Photo deleted.');
          }));
        });
    }
  }
};
$('#msgs').addEventListener('click', e => { const im = e.target.closest('[data-open-ph]'); if (im && Chat.clanId) Chat.viewPhoto(Chat.clan(), im.dataset.openPh); });
$('#chChips').addEventListener('click', e => { const b = e.target.closest('[data-chip]'); if (b) Chat.chip(b.dataset.chip); });
$('#chTitle').addEventListener('click', () => ClanSettings.open(Chat.clanId));
$('#chSettings').addEventListener('click', () => ClanSettings.open(Chat.clanId));
$('#composer').addEventListener('submit', e => { e.preventDefault(); const i = $('#chInput'); Chat.send(i.value); i.value = ''; i.style.height = ''; i.focus(); });
$('#chInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); $('#composer').requestSubmit(); } });
// Keep the chat (header + message box) inside the part of the screen the keyboard leaves visible.
if (window.visualViewport) {
  const vv = window.visualViewport, root = document.documentElement;
  const fit = () => {
    const sc = $('#chScroll'), near = sc && sc.scrollHeight - sc.scrollTop - sc.clientHeight < 80;
    root.style.setProperty('--vvh', vv.height + 'px'); root.style.setProperty('--vvt', vv.offsetTop + 'px');
    if (near && document.activeElement === $('#chInput')) requestAnimationFrame(() => sc.scrollTop = sc.scrollHeight);
  };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
// WhatsApp-style: while typing, only the messages scroll; header + message box stay put.
{
  const chat = $('#chat'), sc = $('#chScroll'), inp = $('#chInput'), down = $('#chDown');
  const toEnd = () => { sc.scrollTop = sc.scrollHeight; };
  new MutationObserver(() => document.documentElement.classList.toggle('chat-open', chat.classList.contains('open'))).observe(chat, { attributes: true, attributeFilter: ['class'] });
  // keyboard is open when the visible height drops well below the tallest height seen
  let tall = window.visualViewport ? window.visualViewport.height : innerHeight;
  const kbCheck = () => {
    const h = window.visualViewport ? window.visualViewport.height : innerHeight;
    if (h > tall) tall = h;
    const open = h < tall - 150;
    if (open !== chat.classList.contains('kb')) { chat.classList.toggle('kb', open); if (open) { toEnd(); setTimeout(toEnd, 250); } }
  };
  window.addEventListener('orientationchange', () => { tall = 0; setTimeout(kbCheck, 400); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', kbCheck); else window.addEventListener('resize', kbCheck);
  inp.addEventListener('focus', () => { setTimeout(toEnd, 50); setTimeout(() => { kbCheck(); toEnd(); }, 400); });
  // the page itself must never slide when the keyboard opens
  const pin = () => { if (chat.classList.contains('open') && (window.scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0); };
  window.addEventListener('scroll', pin, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { pin(); if (document.activeElement === inp) toEnd(); });
  sc.addEventListener('scroll', () => { down.hidden = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 200; }, { passive: true });
  down.addEventListener('pointerdown', e => e.preventDefault());
  down.addEventListener('click', () => { toEnd(); requestAnimationFrame(toEnd); down.hidden = true; });
  // keep focus in the box after tapping send (keyboard stays open, like WhatsApp)
  $('#sendBtn').addEventListener('pointerdown', e => { if (document.activeElement === inp) e.preventDefault(); });
}
// Fold the Today card when typing so the chat gets the screen.
$('#chInput').addEventListener('focus', () => { if (Chat.todayOpen) { Chat.todayOpen = false; Chat.renderToday(); } });
$('#chInput').addEventListener('input', e => { const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; });
// Simulated realtime: other tabs of this browser update the open chat.
window.addEventListener('storage', e => {
  if (!e.key || !Chat.clanId || e.key !== KEYS.clan(Chat.clanId)) return;
  const c = Chat.clan();
  if (!c || !Auth.user || !Clans.member(c, Auth.user.id)) { UI.toast('You are no longer a member of this clan.', 'err'); Nav.home(); return; }
  const fresh = c.messages.slice(Chat.lastCount);
  Chat.refresh();
  fresh.filter(m => m.type === 'alert' && m.by !== Auth.user.id).forEach(m => { Alerts.chime(); Alerts.notify('Clan alert · ' + c.name, m.text); });
  if (Nav.has('clanSettings')) ClanSettings.render();
});

/* =============================================================================
   CLAN SETTINGS — strategy-game-inspired clan hall
   ============================================================================= */
const ClanSettings = {
  id: null,
  open(id) { this.id = id; UI.openOverlay('clanSettings', () => { if (Chat.clanId) Chat.render(); }); this.render(); },
  render() {
    const c = Clans.get(this.id), u = Auth.user;
    if (!c || !u || !Clans.member(c, u.id)) { Nav.home(); return; }
    const me = Clans.member(c, u.id), can = a => Perm.can(c, u.id, a);
    const lead = c.members.find(m => m.role === 'leader'), days = Clans.days(c), open = c.capacity - c.members.length;
    const emoji = (guideFor(c.trip.destination) || { emoji: '🧭' }).emoji;
    const order = { leader: 0, co: 1, member: 2 };
    const members = c.members.slice().sort((a, b) => order[a.role] - order[b.role] || a.joinedAt - b.joinedAt);
    $('#csHome').innerHTML = icon('back');
    $('#csBody').innerHTML = `
      <div class="cs-hero">
        <div class="shield"><div class="sh-o"></div><div class="sh-i">${c.photo ? `<img src="${Util.url(c.photo)}" alt="Clan photo">` : emoji}</div>
          ${can('editInfo') ? `<label class="icon-btn dark cam" id="csPhoto" for="csPhotoIn" role="button" aria-label="Change group photo" style="background:var(--navy)">${icon('camera', 'sm')}</label><input type="file" id="csPhotoIn" accept="image/*" class="vh-file" />` : ''}</div>
        <h2>${Util.esc(c.name)}</h2>
        <p class="desc">${Util.esc(c.desc)}</p>
        <div class="cs-stats">
          <div class="cs-stat"><b>${c.members.length}/${c.capacity}</b><span>Members</span></div>
          <div class="cs-stat"><b>${days}</b><span>Trip days</span></div>
          <div class="cs-stat"><b>${Util.esc(ROLE_LABEL[me.role])}</b><span>Your rank</span></div>
        </div>
      </div>
      <div class="cs-sec">
        <div class="cs-panel"><h3>${icon('crown')}Leader & trip</h3>
          <div class="cs-member" style="margin:0 0 10px">${Util.avatar(lead.name)}<div class="info"><b>${Util.esc(lead.name)}</b><span>${Util.esc(lead.contact || '')}</span></div><span class="role-b leader">Leader</span></div>
          <p style="margin:0 0 4px"><b>${Util.esc(c.trip.destination)}</b>${c.trip.from ? ' from ' + Util.esc(c.trip.from) : ''}</p>
          <p class="hint" style="margin:0 0 12px">${Util.fmtDate(c.trip.start, { weekday: 'short', day: 'numeric', month: 'short' })} → ${Util.fmtDate(c.trip.end, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${days} day${days > 1 ? 's' : ''}</p>
          <button class="btn gold block" id="csTrip">${icon(can('editTrip') ? 'edit' : 'book', 'sm')}${can('editTrip') ? 'Edit trip plan' : 'View trip plan'}</button>
          <p class="hint" style="margin:8px 0 0;font-size:.78rem">🎁 When the trip is complete, the clan closes automatically 12 hours after the last day and everyone gets their own Envelora Wrap.</p>
        </div>

        ${can('editInfo') ? `<div class="cs-panel"><h3>${icon('edit')}Clan info</h3>
          <div class="field"><label class="f">Clan name</label><input class="input" id="csName" maxlength="32" value="${Util.esc(c.name)}"/></div>
          <div class="field"><label class="f">Description</label><input class="input" id="csDesc" maxlength="90" value="${Util.esc(c.desc)}"/></div>
          <button class="btn gold block" id="csSave">Save clan info</button></div>` : ''}

        <div class="cs-panel"><h3>${icon('users')}Members <span class="hint" style="margin-left:auto;font-family:var(--sans);font-size:.8rem">${open > 0 ? open + ' open spot' + (open > 1 ? 's' : '') : 'Full'}</span></h3>
          ${members.map(m => this.memberRow(c, m, u.id)).join('')}
          <p class="hint" style="margin:6px 0 0">Sensitive actions need a second tap to confirm. Max ${CONFIG.maxCoLeaders} co-leaders.</p>
        </div>

        ${can('invite') ? `<div class="cs-panel"><h3>${icon('link')}Invite members</h3>${open > 0 ? '' : `<div class="notice">${icon('info', 'sm')}<span>This clan is full. New people can't join until you buy more capacity.</span></div>`}${Invite.shareBlock(c)}</div>` : ''}

        ${can('buyCapacity') ? `<div class="cs-panel"><h3>${icon('plus')}Extra clan capacity</h3>
          <div class="cap-now"><div><b>${c.capacity}</b><span>spots</span></div><div><b>${c.members.length}</b><span>joined</span></div><div><b>${Math.max(0, c.capacity - c.members.length)}</b><span>open</span></div></div>
          <p class="hint">${(() => { const sd = Clans.spotDays(c), started = Util.ymd(new Date()) >= c.trip.start, total = Trips.dayCount(c.trip);
            if (!sd) return 'The trip has ended, so no more spots can be added.';
            if (CONFIG.beta) return 'Free during beta: add spots whenever you need them.';
            return started ? `The trip is on: a new spot is charged only for the <b>${sd} day${sd > 1 ? 's' : ''} left</b> (of ${total}). ₹${CONFIG.pricePerPersonPerDay} × ${sd} day${sd > 1 ? 's' : ''} per spot.`
              : `The trip hasn't started, so a new spot covers the <b>whole ${total}-day trip</b> (${Util.fmtDate(c.trip.start)} – ${Util.fmtDate(c.trip.end)}). ₹${CONFIG.pricePerPersonPerDay} × ${total} days per spot.`; })()}</p>
          <div class="cap-opts"${Clans.spotDays(c) ? '' : ' hidden'}>${[1, 2].map(n => `<button class="cap-opt" data-cap="${n}"><b>+${n} spot${n > 1 ? 's' : ''}</b><span>${CONFIG.beta ? 'Free' : Util.inr(CONFIG.pricePerPersonPerDay * Clans.spotDays(c) * n)} · capacity → ${c.capacity + n}</span></button>`).join('')}</div></div>` : ''}

        <div class="cs-panel"><h3>${icon('shield')}Your permissions · ${ROLE_LABEL[me.role]}</h3>
          <ul class="perm-list">${({
            leader: ['Edit the trip plan', 'Promote / remove co-leaders, appoint a new leader', 'Remove members & co-leaders', 'Invite, edit photo, name & description', 'Buy extra capacity'],
            co: ['Remove regular members', 'Invite members', 'Edit group photo, name & description', 'Buy extra capacity', 'View trip plan, chat, games & expenses'],
            member: ['View trip plan', 'Chat with the clan', 'Play games', 'View & add expenses', 'Cannot invite or edit clan info']
          })[me.role].map(x => `<li>${x}</li>`).join('')}</ul></div>

        <div class="cs-panel"><h3>${icon('wallet')}Payments</h3>
          ${(c.payments || []).map(p => `<div class="bal" style="border-color:rgba(212,178,106,.2)"><span>${Util.esc(p.purpose)}<br/><span class="hint">${Util.fmtDT(p.ts)}</span></span><span class="v">${Util.inr(p.amount)} <span class="badge ${p.mode === 'simulated' ? 'sim' : 'live'}">${p.mode === 'simulated' ? 'Simulated' : 'Paid'}</span></span></div>`).join('')}
        </div>

        ${me.role !== 'leader' ? `<button class="btn danger block" id="csLeave" style="margin-bottom:24px">${icon('door', 'sm')}Leave clan</button>` : `<p class="hint" style="text-align:center;color:rgba(241,230,204,.5)">Leaders must appoint a new leader before leaving.</p><button class="btn danger block" id="csCancel" style="margin:4px 0 24px">${icon('trash', 'sm')}Cancel trip & refund</button>`}
      </div>`;
    this.bind(c);
  },
  memberRow(c, m, uid) {
    const acts = [];
    if (Perm.can(c, uid, 'promote', m.accountId)) acts.push(`<button class="btn ghost sm" data-ma="promote" data-id="${m.accountId}">Make co-leader</button>`);
    if (Perm.can(c, uid, 'demote', m.accountId)) acts.push(`<button class="btn ghost sm" data-ma="demote" data-id="${m.accountId}">Remove co-leader</button>`);
    if (Perm.can(c, uid, 'transferLeader', m.accountId)) acts.push(`<button class="btn ghost sm" data-ma="leader" data-id="${m.accountId}">${icon('crown', 'sm')}Make leader</button>`);
    if (Perm.can(c, uid, 'remove', m.accountId)) acts.push(`<button class="btn ghost sm" data-ma="remove" data-id="${m.accountId}" style="color:#ffb4a8">Remove</button>`);
    return `<div class="cs-member${acts.length ? ' tappable' : ''}"${acts.length ? ` role="button" tabindex="0" aria-expanded="false" data-mrow="${m.accountId}"` : ''}>${Util.avatar(m.name)}<div class="info"><b>${Util.esc(m.name)}${m.accountId === uid ? ' (you)' : ''}</b><span>Joined ${Util.fmtDT(m.joinedAt)}</span><div style="margin-top:4px"><span class="role-b ${m.role}">${ROLE_LABEL[m.role]}</span></div></div>${acts.length ? `<span class="m-more" aria-hidden="true">⋯</span><div class="ma" hidden>${acts.join('')}</div>` : ''}</div>`;
  },
  bind(c) {
    const u = Auth.user, body = $('#csBody');
    $('#csTrip').onclick = () => {
      const fresh = Clans.get(c.id);
      Planner.open({ clanId: c.id, readOnly: !Perm.can(fresh, u.id, 'editTrip') });
    };
    // The camera icon is a <label> for a real file input, so a tap opens the picker natively
    // (works in in-app browsers that block scripted clicks on hidden inputs).
    $('#csPhotoIn') && ($('#csPhotoIn').onchange = async e => {
      const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      if (f.type && !/^image\//.test(f.type)) return UI.toast('Please choose a photo.', 'err');
      try {
        const data = await Util.imageToDataUrl(f, 320, .8);
        const cur = Clans.get(c.id); if (!Perm.can(cur, u.id, 'editInfo')) return;
        cur.photo = data; if (!Clans.save(cur)) return;
        Clans.post(c.id, { type: 'system', text: `${u.name} changed the group photo.` });
        // Refresh every place the group photo shows: settings, chat header and messages, home cards.
        this.render(); const ph = $('#chPhoto'); if (ph && Chat.clan() && Chat.clan().id === c.id) { ph.innerHTML = `<img src="${Util.url(data)}" alt="">`; Chat.renderMessages && Chat.renderMessages(); }
        Home.render && Home.render(); UI.toast('Group photo updated.');
      } catch (e) { UI.toast('Could not read that image.', 'err'); }
    });
    $('#csSave') && ($('#csSave').onclick = () => {
      const name = $('#csName').value.trim(), desc = $('#csDesc').value.trim();
      if (name.length < 3) return UI.toast('Clan name needs 3+ characters.', 'err');
      const cur = Clans.get(c.id); if (!Perm.can(cur, u.id, 'editInfo')) return;
      const changed = []; if (cur.name !== name) changed.push(`renamed the clan to "${name}"`); if (cur.desc !== desc) changed.push('updated the description');
      if (!changed.length) return UI.toast('Nothing changed.', 'info');
      cur.name = name; cur.desc = desc || cur.desc; Clans.save(cur);
      Clans.post(c.id, { type: 'system', text: `${u.name} ${changed.join(' and ')}.` });
      this.render(); UI.toast('Clan info saved.');
    });
    Invite.bindShare(body, c);
    $$('[data-cap]', body).forEach(b => b.onclick = async () => {
      const n = +b.dataset.cap, cur = Clans.get(c.id); if (!Perm.can(cur, u.id, 'buyCapacity')) return;
      const spotDays = Clans.spotDays(cur); if (!spotDays) return UI.toast('The trip has ended, so no more spots can be added.', 'err');
      const amount = CONFIG.pricePerPersonPerDay * spotDays * n;
      const res = await Payments.checkout({ amount, title: `+${n} clan spot${n > 1 ? 's' : ''} · ${cur.name}`, purpose: 'clan_capacity', notes: { clanId: cur.id, spots: n } });
      if (!res) return UI.toast('Payment cancelled.', 'info');
      if (res.status !== 'success') return UI.toast('Payment failed — capacity unchanged.', 'err');
      const fresh = Clans.get(c.id);
      fresh.capacity += n; Clans.syncSeats(fresh);
      fresh.payments.push({ id: res.paymentId, amount, mode: res.mode, status: res.status, purpose: `+${n} capacity`, ts: Date.now(), by: u.id });
      Clans.save(fresh);
      Clans.post(c.id, { type: 'system', text: `${u.name} added ${n} spot${n > 1 ? 's' : ''} · capacity is now ${fresh.capacity}${res.mode === 'simulated' ? ' (simulated payment)' : ''}.` });
      this.render(); UI.toast(`Capacity increased to ${fresh.capacity}.`);
    });
    $$('[data-ma]', body).forEach(b => b.onclick = () => UI.armed(b, () => this.memberAction(b.dataset.ma, b.dataset.id)));
    // tap a member to show what you can do with them (leader: everyone; co-leader: members; members: nothing)
    $$('[data-mrow]', body).forEach(row => {
      const toggle = e => {
        if (e.target.closest('[data-ma]')) return;
        const box = row.querySelector('.ma'), open = box.hidden;
        $$('[data-mrow] .ma', body).forEach(x => { x.hidden = true; x.parentElement.setAttribute('aria-expanded', 'false'); x.parentElement.classList.remove('open'); });
        box.hidden = !open; row.setAttribute('aria-expanded', String(open)); row.classList.toggle('open', open);
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
    });
    $('#csCancel') && ($('#csCancel').onclick = () => Refunds.open(Clans.get(c.id)));
    $('#csLeave') && ($('#csLeave').onclick = e => UI.armed(e.currentTarget, () => {
      const cur = Clans.get(c.id); Clans.removeMember(cur, u.id);
      Clans.post(c.id, { type: 'system', text: `${u.name} left the clan.` });
      UI.toast('You left ' + cur.name + '.'); Nav.home(() => Home.render());
    }, 'Tap again to leave'));
  },
  memberAction(act, id) {
    const u = Auth.user, c = Clans.get(this.id), m = Clans.member(c, id);
    if (!m) return this.render();
    const permMap = { promote: 'promote', demote: 'demote', leader: 'transferLeader', remove: 'remove' };
    if (!Perm.can(c, u.id, permMap[act], id)) { UI.toast('You do not have permission for that.', 'err'); return this.render(); }
    let text = '';
    if (act === 'promote') { m.role = 'co'; Clans.save(c); text = `${u.name} promoted ${m.name} to co-leader.`; }
    if (act === 'demote') { m.role = 'member'; Clans.save(c); text = `${u.name} removed ${m.name} as co-leader.`; }
    if (act === 'leader') { const old = Clans.transferLeader(c, id); text = `${u.name} appointed ${m.name} as the new clan leader. ${u.name} is now ${old === 'co' ? 'a co-leader' : 'a member'}.`; }
    if (act === 'remove') { Clans.removeMember(c, id); text = `${u.name} removed ${m.name} from the clan.`; }
    Clans.post(this.id, { type: 'system', text });
    UI.toast('Done.');
    this.render();
  }
};
$('#csHome').addEventListener('click', () => Nav.back());   // back arrow → previous screen (the clan chat)

/* =============================================================================
   ALERTS — reminders, browser notifications, chime, calendar links
   Reminders are stored per account. Delivery only happens while the page is open.
   >>> SUPABASE INTEGRATION POINT — `notifications` table + scheduled Edge Function / Web Push for background delivery.
   ============================================================================= */
const Alerts = {
  fired: new Set(),
  key() { return Auth.user ? KEYS.acct(Auth.user.id, 'reminders') : null; },
  list() { const k = this.key(); return k ? Store.get(k, []) : []; },
  save(l) { const k = this.key(); if (k) Store.set(k, l); },
  add(r) { const l = this.list(); r = Object.assign({ id: Util.uid('rem'), fired: false, created: Date.now() }, r); l.push(r); l.sort((a, b) => a.at - b.at); this.save(l); return r; },
  actTime(t, dayIdx, a) { const d = Util.parseYmd(t.days[dayIdx].date); const [h, m] = (a.time || '09:00').split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); },
  remindActivity(t, dayIdx, actId) {
    if (!Auth.user) { UI.toast('Log in to save reminders to your account.', 'info'); AuthUI.openSheet({ sheetTitle: 'Log in', title: 'Log in for reminders', sub: 'Reminders are saved to your account.', dark: false }); return; }
    const a = t.days[dayIdx].items.find(x => x.id === actId); if (!a) return;
    const at = this.actTime(t, dayIdx, a);
    UI.sheet('Remind me', `
      <div class="card" style="margin-bottom:12px"><b style="font-family:var(--serif);font-size:1.1rem">${Util.esc(a.title)}</b><p class="hint" style="margin:0">Day ${dayIdx + 1} · ${Util.fmtDT(at)}${a.place ? ' · ' + Util.esc(a.place) : ''}</p></div>
      <label class="f">When should we remind you?</label>
      <div class="share-chips" id="rmOpts">${[[0, 'At start time'], [10, '10 min before'], [30, '30 min before'], [60, '1 hour before']].map(([m, l], i) => `<button class="chip ${i === 2 ? 'on' : ''}" data-m="${m}">${l}</button>`).join('')}</div>
      <button class="btn gold block" id="rmSave" style="margin-top:14px">${icon('bell', 'sm')}Set reminder</button>
      <div class="row" style="margin-top:8px"><a class="btn ghost sm" target="_blank" rel="noopener" href="${this.gcalUrl({ title: a.title, at, location: a.place, notes: a.notes })}">${icon('cal', 'sm')}Google Calendar</a><button class="btn ghost sm" id="rmIcs">${icon('cal', 'sm')}Download .ics</button></div>
      <p class="hint" style="margin-top:10px">In-app reminders fire while Envelora is open (browser notification + chime). Add to your calendar for guaranteed alerts.</p>`, body => {
      let mins = 30;
      $$('#rmOpts .chip', body).forEach(b => b.onclick = () => { mins = +b.dataset.m; $$('#rmOpts .chip', body).forEach(x => x.classList.toggle('on', x === b)); });
      $('#rmIcs', body).onclick = () => this.ics({ title: a.title, at, location: a.place, notes: a.notes });
      $('#rmSave', body).onclick = () => {
        const when = at - mins * 60000;
        this.add({ title: a.title, body: `${mins ? mins + ' min to go' : 'Starting now'}${a.place ? ' · ' + a.place : ''}${a.pickup ? ' · pickup: ' + a.pickup : ''}`, at: when, location: a.place, clanId: t.clanId || null });
        this.askPermission();
        UI.closeSheet(() => UI.toast(when < Date.now() ? 'Reminder saved (time already passed — it will fire now).' : 'Reminder set for ' + Util.fmtDT(when) + '.'));
      };
    });
  },
  openSheet(clanId) {
    const c = clanId && Clans.get(clanId), t = c ? c.trip : Trips.loadOwn();
    const now = Date.now();
    const upcoming = t ? t.days.flatMap((d, di) => d.items.map(a => ({ a, di, at: this.actTime(t, di, a) }))).filter(x => x.at > now).sort((x, y) => x.at - y.at).slice(0, 5) : [];
    const mine = this.list();
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const local = new Date(now + 3600000); local.setSeconds(0, 0);
    const dtVal = `${Util.ymd(local)}T${Util.pad(local.getHours())}:${Util.pad(local.getMinutes())}`;
    UI.sheet('Alerts & reminders', `
      <div class="card" style="margin-bottom:12px"><div class="row" style="align-items:center"><span>Browser notifications: <b>${perm === 'granted' ? 'On' : perm === 'denied' ? 'Blocked' : perm === 'unsupported' ? 'Not supported' : 'Off'}</b></span>
        ${perm === 'default' ? `<button class="btn sm" id="alPerm" style="flex:none">Enable</button>` : ''}<button class="btn soft sm" id="alChime" style="flex:none">🔔 Test chime</button></div></div>
      ${c ? `<div class="card" style="margin-bottom:12px"><h3>Alert the Clan</h3><textarea class="input" id="alMsg" placeholder="e.g. Cab is at the lobby! Come down in 5 minutes." maxlength="200"></textarea><button class="btn danger block" id="alSend" style="margin-top:8px">${icon('bell', 'sm')}Send alert to everyone</button></div>` : ''}
      <div class="card" style="margin-bottom:12px"><h3>Upcoming activity alerts</h3>
        ${upcoming.length ? upcoming.map(x => `<div class="bal"><span><b>${Util.esc(x.a.title)}</b><br/><span class="hint">Day ${x.di + 1} · ${Util.fmtDT(x.at)}</span></span><button class="btn soft sm v" data-rm="${x.a.id}" data-di="${x.di}">${icon('bell', 'sm')}Remind me</button></div>`).join('') : '<p class="hint" style="margin:0">No upcoming timed activities. Add times in the Day Plan.</p>'}</div>
      <form class="card" id="alForm" style="margin-bottom:12px" novalidate><h3>Custom reminder</h3>
        <div class="field"><label class="f">Reminder</label><input class="input" id="alT" maxlength="80" placeholder="e.g. Pack swimwear for the cruise"/></div>
        <div class="field"><label class="f">Date & time</label><input class="input" type="datetime-local" id="alAt" min="${Util.ymd(new Date())}T${Util.pad(new Date().getHours())}:${Util.pad(new Date().getMinutes())}" value="${dtVal}"/></div>
        <div class="err-msg" id="alErr"></div><button class="btn gold block">${icon('plus', 'sm')}Add reminder</button></form>
      <h3>My reminders</h3>
      ${mine.length ? mine.map(r => `<div class="exp-item"><span style="font-size:1.2rem">${r.fired ? '✅' : '⏰'}</span><div class="meta"><b>${Util.esc(r.title)}</b>${Util.fmtDT(r.at)}${r.fired ? ' · delivered' : ''}</div>
        <a class="icon-btn plain" title="Add to Google Calendar" target="_blank" rel="noopener" href="${this.gcalUrl(r)}">${icon('cal', 'sm')}</a>
        <button class="icon-btn plain" data-ics="${r.id}" title="Download .ics">${icon('down', 'sm')}</button>
        <button class="icon-btn plain" data-del="${r.id}" style="color:var(--danger)" aria-label="Delete reminder">${icon('trash', 'sm')}</button></div>`).join('') : '<p class="hint">No reminders yet.</p>'}`, body => {
      $('#alPerm', body) && ($('#alPerm', body).onclick = () => this.askPermission(() => this.openSheet(clanId)));
      $('#alChime', body).onclick = () => this.chime();
      $('#alSend', body) && ($('#alSend', body).onclick = () => { const v = $('#alMsg', body).value.trim(); if (!v) return $('#alMsg', body).focus(); this.alertClan(clanId, v); UI.closeSheet(); });
      $$('[data-rm]', body).forEach(b => b.onclick = () => this.remindActivity(t, +b.dataset.di, b.dataset.rm));
      $('#alForm', body).onsubmit = e => {
        e.preventDefault();
        const title = $('#alT', body).value.trim(), v = $('#alAt', body).value;
        if (!title) return $('#alErr', body).textContent = 'Write what to remind you about.';
        if (!v) return $('#alErr', body).textContent = 'Pick a date and time.';
        const at = new Date(v).getTime();
        if (at < Date.now() - 60000) return $('#alErr', body).textContent = 'Pick a time in the future.';
        if (!Auth.user) return $('#alErr', body).textContent = 'Log in to save reminders.';
        this.add({ title, body: 'Custom reminder', at, clanId: clanId || null }); this.askPermission();
        UI.toast('Reminder set for ' + Util.fmtDT(at) + '.'); this.openSheet(clanId);
      };
      body.onclick = e => {
        const d = e.target.closest('[data-del]'), ic = e.target.closest('[data-ics]');
        if (d) { this.save(this.list().filter(r => r.id !== d.dataset.del)); this.openSheet(clanId); }
        if (ic) this.ics(this.list().find(r => r.id === ic.dataset.ics));
      };
    });
  },
  alertClan(clanId, text) {
    Clans.post(clanId, { type: 'alert', text });
    this.chime(); UI.toast('Alert sent to the clan.');
    // >>> SUPABASE INTEGRATION POINT — trigger Web Push / SMS to all clan members via Edge Function.
  },
  askPermission(cb) {
    if (!('Notification' in window) || Notification.permission !== 'default') { cb && cb(); return; }
    try { Notification.requestPermission().then(() => cb && cb()); } catch (e) { cb && cb(); }
  },
  notify(title, body) {
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, tag: 'envelora-' + title }); } catch (e) { /* some mobile browsers need a service worker */ }
  },
  chime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = this._ctx || (this._ctx = new AC()); if (ctx.state === 'suspended') ctx.resume();
      [[880, 0], [1318.5, .16], [1760, .32]].forEach(([f, t0]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, ctx.currentTime + t0); g.gain.linearRampToValueAtTime(.18, ctx.currentTime + t0 + .02); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t0 + .9);
        o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + 1);
      });
    } catch (e) { /* audio blocked until user gesture */ }
  },
  /** Runs every 15 s while the app is open. */
  tick() {
    if (!Auth.user) return;
    const now = Date.now(), l = this.list(); let ch = false;
    l.forEach(r => { if (!r.fired && r.at <= now) { r.fired = true; ch = true; this.chime(); this.notify('⏰ ' + r.title, r.body || 'Envelora reminder'); UI.toast('Reminder: ' + r.title, 'info', 6000); } });
    if (ch) this.save(l);
    // Automatic heads-up 15 minutes before any timed activity of today's plan.
    const t = Trips.loadOwn() || (Chat.clan() && Chat.clan().trip);
    if (!t) return;
    t.days.forEach((d, di) => d.items.forEach(a => {
      if (!a.time) return; const at = this.actTime(t, di, a), k = a.id + '@' + at;
      if (at - now <= 15 * 60000 && at > now && !this.fired.has(k)) { this.fired.add(k); UI.toast(`Upcoming: ${a.title} at ${Util.fmtTime(a.time)}`, 'info', 6000); this.notify('Upcoming: ' + a.title, Util.fmtTime(a.time) + (a.place ? ' · ' + a.place : '')); }
    }));
  },
  gcalUrl(r) {
    const f = ts => new Date(ts).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(r.title) + '&dates=' + f(r.at) + '/' + f(r.at + 3600000) + '&details=' + encodeURIComponent((r.notes || r.body || '') + '\nPlanned with Envelora') + '&location=' + encodeURIComponent(r.location || '');
  },
  ics(r) {
    if (!r) return;
    const f = ts => new Date(ts).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const e = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Envelora//Trip//EN', 'BEGIN:VEVENT', 'UID:' + (r.id || Util.uid('ev')) + '@envelora', 'DTSTAMP:' + f(Date.now()), 'DTSTART:' + f(r.at), 'DTEND:' + f(r.at + 3600000), 'SUMMARY:' + e(r.title), 'LOCATION:' + e(r.location), 'DESCRIPTION:' + e(r.notes || r.body), 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(r.title), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'envelora-reminder.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
};
setInterval(() => Alerts.tick(), 15000);
