
/* =============================================================================
   LIVE MAP — clan members share their live location on a real map
   (OpenStreetMap tiles + Leaflet; positions through Supabase Realtime)
   ============================================================================= */
const LiveMap = {
  map: null, marks: {}, chan: null, watch: null, last: null, clanId: null, tick: null,
  LEAFLET: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js',
  shareKey: id => 'envelora.v1.liveShare.' + id,
  sharing(id) { return !!Store.get(this.shareKey(id)); },
  load() {
    if (window.L) return Promise.resolve();
    return this._p || (this._p = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = this.LEAFLET; s.onload = res; s.onerror = () => { this._p = null; rej(new Error('Map could not load. Check your internet.')); };
      document.head.appendChild(s);
    }));
  },
  ago(ts) {
    const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
    return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : 'over a day ago';
  },
  async open(c) {
    this.clanId = c.id;
    const cloud = Cloud.on() && Cloud.uid;
    UI.sheet('Live map', `
      <div class="lm-wrap"><div id="lmMap" class="lm-map" role="application" aria-label="Map of clan members"></div>
        <button class="lm-me" id="lmMe" type="button" aria-label="Show me">${icon('pin', 'sm')}</button></div>
      <div class="lm-list" id="lmList"></div>
      ${cloud ? '' : `<div class="notice">${icon('info', 'sm')}<span>Log in to share your location with your clan. Without login only you can see yourself.</span></div>`}
      <button class="btn gold block" id="lmShare" style="margin-top:10px"></button>
      <p class="hint" style="margin-top:8px">Your location is shared only with members of <b>${Util.esc(c.name)}</b>, only while Envelora is open on your phone. Tap Stop sharing any time and your dot is removed.</p>`, async body => {
      this.paintBtn(body);
      $('#lmShare', body).onclick = () => this.sharing(c.id) ? this.stop(c.id, true) : this.start(c);
      $('#lmMe', body).onclick = () => { if (this.last && this.map) this.map.setView([this.last.lat, this.last.lng], 15); else this.locateOnce(); };
      try { await this.load(); } catch (e) { $('#lmMap', body).innerHTML = `<p class="hint" style="padding:16px">${Util.esc(e.message)}</p>`; return; }
      const g = guideFor(c.trip.destination);
      this.map = L.map($('#lmMap', body), { zoomControl: true, attributionControl: true }).setView([22.5, 79], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(this.map);
      this.marks = {};
      setTimeout(() => this.map && this.map.invalidateSize(), 250);
      if (cloud) { await this.pull(c.id); this.subscribe(c.id); }
      if (this.sharing(c.id)) this.start(c, true);
      this.tick = setInterval(() => this.renderList(), 30000);
    }, () => this.close());
  },
  close() {
    clearInterval(this.tick);
    if (this.chan) { try { Cloud.sb.removeChannel(this.chan); } catch (e) { } this.chan = null; }
    if (this.map) { this.map.remove(); this.map = null; }
    // keep sending while the app is open if sharing is on; stop the GPS when the map closes and nobody asked to share
    if (!this.sharing(this.clanId)) this.unwatch();
  },
  paintBtn(body) {
    const b = $('#lmShare', body || document); if (!b) return;
    b.innerHTML = this.sharing(this.clanId) ? `${icon('pin', 'sm')}Stop sharing my location` : `${icon('pin', 'sm')}Share my live location`;
    b.classList.toggle('danger', this.sharing(this.clanId)); b.classList.toggle('gold', !this.sharing(this.clanId));
  },
  people: {},
  async pull(id) {
    const { data } = await Cloud.sb.from('live_locs').select('user_id,name,lat,lng,acc,updated_at').eq('clan_id', id);
    this.people = {}; (data || []).forEach(r => this.people[r.user_id] = r);
    this.draw(true);
  },
  subscribe(id) {
    this.chan = Cloud.sb.channel('loc-' + id + '-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_locs', filter: 'clan_id=eq.' + id }, p => {
        if (p.eventType === 'DELETE') { const uid = p.old && p.old.user_id; if (uid) delete this.people[uid]; else return this.pull(id); }
        else if (p.new) this.people[p.new.user_id] = p.new;
        this.draw(false);
      }).subscribe();
  },
  draw(fit) {
    if (!this.map || !window.L) return;
    const seen = new Set();
    Object.values(this.people).forEach(r => {
      seen.add(r.user_id);
      const me = r.user_id === (Auth.user && Auth.user.id), old = Date.now() - new Date(r.updated_at).getTime() > 15 * 60e3;
      const html = `<div class="lm-pin${me ? ' me' : ''}${old ? ' old' : ''}" style="--h:${Util.hue(r.user_id)}"><span>${Util.esc(Util.initials ? Util.initials(r.name || '?') : (r.name || '?').slice(0, 2).toUpperCase())}</span></div>`;
      const ic = L.divIcon({ html, className: 'lm-ic', iconSize: [36, 36], iconAnchor: [18, 18] });
      const tip = `<b>${Util.esc(me ? 'You' : r.name || 'Member')}</b><br>${this.ago(r.updated_at)}${r.acc ? ' · ±' + Math.round(r.acc) + ' m' : ''}`;
      if (this.marks[r.user_id]) { this.marks[r.user_id].setLatLng([r.lat, r.lng]).setIcon(ic).setPopupContent(tip); }
      else this.marks[r.user_id] = L.marker([r.lat, r.lng], { icon: ic }).addTo(this.map).bindPopup(tip);
    });
    Object.keys(this.marks).forEach(k => { if (!seen.has(k)) { this.map.removeLayer(this.marks[k]); delete this.marks[k]; } });
    const pts = Object.values(this.people).map(r => [r.lat, r.lng]);
    if (fit && pts.length) pts.length === 1 ? this.map.setView(pts[0], 14) : this.map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    this.renderList();
  },
  renderList() {
    const el = $('#lmList'); if (!el) return;
    const rows = Object.values(this.people).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    el.innerHTML = rows.length ? rows.map(r => `<button class="lm-row" data-u="${Util.esc(r.user_id)}">${Util.avatar(r.name || '?', 'sm')}<span><b>${Util.esc(r.user_id === (Auth.user && Auth.user.id) ? 'You' : r.name || 'Member')}</b><small>${this.ago(r.updated_at)}</small></span></button>`).join('')
      : '<p class="hint" style="margin:8px 0 0">Nobody is sharing right now.</p>';
    $$('.lm-row', el).forEach(b => b.onclick = () => { const r = this.people[b.dataset.u]; if (r && this.map) { this.map.setView([r.lat, r.lng], 16); this.marks[r.user_id] && this.marks[r.user_id].openPopup(); } });
  },
  locateOnce() {
    if (!navigator.geolocation) return UI.toast('Location is not available on this device.', 'err');
    navigator.geolocation.getCurrentPosition(p => { this.last = { lat: p.coords.latitude, lng: p.coords.longitude }; this.map && this.map.setView([this.last.lat, this.last.lng], 15); },
      e => UI.toast('Location permission is off. Allow it in your browser settings.', 'err'), { enableHighAccuracy: true, timeout: 12000 });
  },
  start(c, quiet) {
    if (!navigator.geolocation) return UI.toast('Location is not available on this device.', 'err');
    this.clanId = c.id;
    this.unwatch();
    let sent = 0;
    this.watch = navigator.geolocation.watchPosition(async p => {
      const cur = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
      const moved = !this.last ? 1e9 : this.dist(this.last, cur);
      const first = !this.sharing(c.id);
      if (first) { Store.set(this.shareKey(c.id), 1); this.paintBtn(); if (!quiet) Clans.post(c.id, { type: 'system', text: `📍 ${Auth.user.name} started sharing live location.` }); }
      this.last = cur;
      if (Cloud.on() && Cloud.uid) {
        if (Date.now() - sent < 15000 && moved < 30 && !first) return; // save data: every 15 s or after 30 m
        sent = Date.now();
        const row = { clan_id: c.id, user_id: Cloud.uid, name: Auth.user.name.slice(0, 60), lat: cur.lat, lng: cur.lng, acc: Math.round(cur.acc), updated_at: new Date().toISOString() };
        const { error } = await Cloud.sb.from('live_locs').upsert(row);
        if (error) UI.toast('Could not share location: ' + Cloud.err(error), 'err');
        this.people[Cloud.uid] = row;
      } else this.people.me = { user_id: Auth.user ? Auth.user.id : 'me', name: Auth.user ? Auth.user.name : 'You', lat: cur.lat, lng: cur.lng, acc: cur.acc, updated_at: new Date().toISOString() };
      this.draw(first);
    }, e => {
      UI.toast(e.code === 1 ? 'Location permission is off. Allow location for this site in your browser settings.' : 'Could not get your location: ' + e.message, 'err');
      this.stop(c.id, false);
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  },
  async stop(id, announce) {
    this.unwatch(); Store.del(this.shareKey(id)); this.paintBtn();
    if (Cloud.on() && Cloud.uid) { await Cloud.sb.from('live_locs').delete().eq('clan_id', id).eq('user_id', Cloud.uid); delete this.people[Cloud.uid]; }
    delete this.people.me; this.draw(false);
    if (announce && Auth.user) Clans.post(id, { type: 'system', text: `📍 ${Auth.user.name} stopped sharing live location.` });
  },
  unwatch() { if (this.watch != null) navigator.geolocation.clearWatch(this.watch); this.watch = null; },
  dist(a, b) { const R = 6371e3, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
};
