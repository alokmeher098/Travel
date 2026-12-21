
/* =============================================================================
   ROUTE — the clan's sightseeing route for a day, drawn on a map.
   Built from the Day Plan every time it opens, so it always matches the plan.
   Places → map points: OpenStreetMap Nominatim (cached on this phone).
   Road path: OSRM demo server; if it can't answer, a dashed straight line.
   ============================================================================= */
const RouteMap = {
  GEO_KEY: 'envelora.v1.geoCache',
  map: null, layer: null, seq: 0,
  cache() { return Store.get(this.GEO_KEY, {}) || {}; },
  /** ordered stops for one day: travel "from → to", otherwise the place */
  stops(t, di) {
    if (di < 0) {                                   // whole trip: start → stops → destination
      const S = [{ name: t.from, acts: [{ title: 'Start of the trip', time: '' }] }]
        .concat((t.stops || []).map(s => ({ name: s.name, acts: [{ title: s.nights ? `Stop · ${s.nights} night${s.nights > 1 ? 's' : ''}` : 'Stop on the way', time: '' }] })))
        .concat([{ name: t.destination, acts: [{ title: 'Destination', time: '' }] }]).filter(x => x.name);
      return { stops: S, missing: [] };
    }
    const items = (t.days[di].items || []).slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const out = [];
    const push = (name, a, kind) => {
      name = String(name || '').trim(); if (!name) return;
      const last = out[out.length - 1];
      if (last && last.name.toLowerCase() === name.toLowerCase()) { last.acts.push(a); return; }
      out.push({ name, acts: [a], kind });
    };
    items.forEach(a => {
      if (a.from || a.to) { push(a.from, a, 'from'); push(a.to, a, 'to'); }
      else push(a.place, a, 'place');
    });
    return { stops: out, missing: items.filter(a => !a.place && !a.from && !a.to) };
  },
  async geocode(name, near) {
    const c = this.cache(), k = (name + '|' + near).toLowerCase();
    if (c[k]) return c[k];
    const q = async query => {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 9000);
      try {
        const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=' + encodeURIComponent(query), { signal: ac.signal, headers: { 'Accept-Language': 'en' } });
        const j = r.ok ? await r.json() : []; return j && j[0] ? [+j[0].lat, +j[0].lon] : null;
      } catch (e) { return null; } finally { clearTimeout(tm); }
    };
    // the place near the trip city first, then the place on its own
    let p = near && !name.toLowerCase().includes(near.toLowerCase()) ? await q(name + ', ' + near) : null;
    const tried = !!(near && !name.toLowerCase().includes(near.toLowerCase()));
    if (!p) { if (tried) await new Promise(r => setTimeout(r, 1100)); p = await q(name); }   // be gentle with the free map server
    if (p) { const cc = this.cache(); cc[k] = p; const keys = Object.keys(cc); if (keys.length > 300) delete cc[keys[0]]; Store.set(this.GEO_KEY, cc); }
    return p;
  },
  async road(pts) {
    if (pts.length < 2) return null;
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 10000);
    try {
      const r = await fetch('https://router.project-osrm.org/route/v1/driving/' + pts.map(p => p[1] + ',' + p[0]).join(';') + '?overview=full&geometries=geojson', { signal: ac.signal });
      const j = r.ok ? await r.json() : null; const rt = j && j.routes && j.routes[0];
      return rt ? { line: rt.geometry.coordinates.map(c => [c[1], c[0]]), km: rt.distance / 1000, min: rt.duration / 60 } : null;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  },
  gmaps(stops) {
    const s = stops.filter(x => x.pt); if (s.length < 2) return '';
    const f = x => x.pt[0].toFixed(5) + ',' + x.pt[1].toFixed(5);
    const mid = s.slice(1, -1).slice(0, 8).map(f).join('|');
    return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + f(s[0]) + '&destination=' + f(s[s.length - 1]) + (mid ? '&waypoints=' + encodeURIComponent(mid) : '');
  },
  todayIdx(t) { const i = t.days.findIndex(d => d.date === Util.ymd(new Date())); return i < 0 ? 0 : i; },
  open(c) {
    const t = c && c.trip; if (!t || !t.days || !t.days.length) return UI.toast('Add a day plan first.', 'err');
    this.clanId = c.id; this.day = t.days.some(d => d.date === Util.ymd(new Date())) ? this.todayIdx(t) : -1;   // before the trip: the whole route
    UI.sheet('Sightseeing route', `
      <div class="rt-days" id="rtDays"><button class="chip${this.day === -1 ? ' on' : ''}" data-rd="-1">Whole trip<small>${Util.esc(t.from || 'Start')} → ${Util.esc(t.destination)}</small></button>${t.days.map((d, i) => `<button class="chip${i === this.day ? ' on' : ''}" data-rd="${i}">Day ${i + 1}<small>${Util.fmtDate(d.date, { day: 'numeric', month: 'short' })}</small></button>`).join('')}</div>
      <div class="lm-wrap rt-wrap"><div id="rtMap" class="lm-map rt-map" role="application" aria-label="Route map"></div><div class="rt-load" id="rtLoad">Finding places…</div></div>
      <div class="rt-sum" id="rtSum"></div>
      <ol class="rt-list" id="rtList"></ol>
      <p class="hint rt-note">The route follows your Day Plan. Edit the plan and it changes here too.</p>`, body => {
      $('#rtDays', body).onclick = e => { const b = e.target.closest('[data-rd]'); if (!b) return; this.day = +b.dataset.rd; $$('#rtDays .chip', body).forEach(x => x.classList.toggle('on', x === b)); this.draw(); };
      LiveMap.load().then(() => {
        if (this.map) { try { this.map.remove(); } catch (e) { } }
        this.map = L.map($('#rtMap', body), { zoomControl: true }).setView([22.5, 79], 5);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(this.map);
        setTimeout(() => this.map && this.map.invalidateSize(), 250);
        this.draw();
      }).catch(err => { $('#rtLoad', body).textContent = err.message; this.list(); });
    }, () => { if (this.map) { try { this.map.remove(); } catch (e) { } this.map = null; } });
  },
  /** stop list under the map (also works without the map) */
  list(stops) {
    const c = Clans.get(this.clanId), t = c.trip, { stops: s, missing } = stops ? { stops, missing: this._missing || [] } : this.stops(t, this.day);
    const nowT = Util.pad(new Date().getHours()) + ':' + Util.pad(new Date().getMinutes()), isT = this.day >= 0 && t.days[this.day].date === Util.ymd(new Date());
    $('#rtList').innerHTML = s.length ? s.map((x, i) => {
      const a = x.acts[0], done = isT && x.acts.every(y => y.time && (y.timeEnd || y.time) < nowT);
      return `<li class="${done ? 'done' : ''}${x.pt === null ? ' nf' : ''}"><span class="rt-n">${i + 1}</span><div><b>${Util.esc(x.name)}</b><small>${a.time ? Util.fmtSpan(a) + ' · ' : ''}${Util.esc(x.acts.map(y => y.title).join(', '))}${x.pt === null ? ' · not found on the map' : ''}</small></div></li>`;
    }).join('') + (missing.length ? `<li class="nf"><span class="rt-n">·</span><div><small>${missing.length} plan${missing.length > 1 ? 's' : ''} without a place: ${Util.esc(missing.map(y => y.title).join(', '))}</small></div></li>` : '')
      : `<li class="nf"><div><small>No places in this day's plan yet. Add a place, or departure and arrival, to activities.</small></div></li>`;
  },
  async draw() {
    const seq = ++this.seq, c = Clans.get(this.clanId); if (!c || !this.map) return;
    const t = c.trip, { stops, missing } = this.stops(t, this.day); this._missing = missing;
    const load = $('#rtLoad'), sum = $('#rtSum');
    if (this.layer) { this.layer.remove(); this.layer = null; }
    this.list(stops); sum.innerHTML = '';
    if (!stops.length) { load.textContent = 'No places to show for this day.'; load.hidden = false; return; }
    load.textContent = 'Finding places…'; load.hidden = false;
    const near = this.day < 0 ? '' : t.destination || '';
    for (const s of stops) { s.pt = await this.geocode(s.name, near); if (seq !== this.seq) return; }
    this.list(stops);
    const pts = stops.filter(s => s.pt).map(s => s.pt);
    if (!pts.length) { load.textContent = 'These places could not be found on the map. Try fuller names, like "Hirakud Dam, Sambalpur".'; return; }
    load.textContent = 'Drawing route…';
    const rd = await this.road(pts); if (seq !== this.seq || !this.map) return;
    const g = L.layerGroup();
    if (rd) { L.polyline(rd.line, { color: '#0D1B2A', weight: 6, opacity: .25 }).addTo(g); L.polyline(rd.line, { color: '#b48f45', weight: 4 }).addTo(g); }
    else if (pts.length > 1) L.polyline(pts, { color: '#b48f45', weight: 3, dashArray: '6 8' }).addTo(g);
    stops.forEach((s, i) => {
      if (!s.pt) return;
      const ic = L.divIcon({ html: `<span class="rt-pin${i === 0 ? ' first' : i === stops.length - 1 ? ' last' : ''}">${i + 1}</span>`, className: 'rt-ic', iconSize: [30, 30], iconAnchor: [15, 15] });
      L.marker(s.pt, { icon: ic, title: s.name }).bindPopup(`<b>${Util.esc(s.name)}</b><br>${Util.esc(s.acts.map(y => (y.time ? Util.fmtSpan(y) + ' · ' : '') + y.title).join('<br>'))}`).addTo(g);
    });
    g.addTo(this.map); this.layer = g;
    this.map.fitBounds(L.latLngBounds(rd ? rd.line : pts).pad(.18), { maxZoom: 14 });
    load.hidden = true;
    const gm = this.gmaps(stops);
    sum.innerHTML = `${rd ? `<span>${icon('route', 'sm')}<b>${rd.km < 10 ? rd.km.toFixed(1) : Math.round(rd.km)} km</b> by road</span><span>${icon('clock', 'sm')}<b>${rd.min >= 60 ? Math.floor(rd.min / 60) + ' h ' + Math.round(rd.min % 60) + ' min' : Math.round(rd.min) + ' min'}</b> driving</span>` : `<span>${icon('route', 'sm')}${pts.length} stops</span>`}
      ${gm ? `<a class="btn soft sm" href="${Util.url(gm)}" target="_blank" rel="noopener">${icon('pin', 'sm')}Open in Google Maps</a>` : ''}`;
  },
};
