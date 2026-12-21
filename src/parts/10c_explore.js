
/* =============================================================================
   EXPLORE — "Explore destinations" on the home page.
   Round destination photos (swipe) + larger getaway cards. Every photo is a
   "living photo": real Wikimedia Commons photo (free licence, credited) with
   slow zoom in/out, rippling water, wind, walking people and birds layered on.
   No photo (offline)? The animated scene for that kind of place is shown.
   Tap → starts a new trip with that destination filled in.
   ============================================================================= */
const Explore = {
  // [shown name, planner destination, Wikipedia article with a good photo, scene kind]
  LIST: [
    ['Goa', 'Goa', 'Palolem Beach', 'wave'], ['Kerala', 'Alleppey', 'Kerala backwaters', 'boat'], ['Manali', 'Manali', 'Manali, Himachal Pradesh', 'mountain'],
    ['Srinagar', 'Srinagar', 'Dal Lake', 'boat'], ['Jaipur', 'Jaipur', 'Hawa Mahal', 'palace'], ['Udaipur', 'Udaipur', 'Lake Pichola', 'boat'],
    ['Varanasi', 'Varanasi', 'Ghats in Varanasi', 'boat'], ['Rishikesh', 'Rishikesh', 'Lakshman Jhula', 'boat'], ['Darjeeling', 'Darjeeling', 'Darjeeling', 'tea'],
    ['Andaman', 'Havelock Island', 'Radhanagar Beach', 'wave'], ['Ladakh', 'Leh', 'Pangong Tso', 'mountain'], ['Munnar', 'Munnar', 'Munnar', 'tea'],
    ['Agra', 'Agra', 'Taj Mahal', 'palace'], ['Shimla', 'Shimla', 'Shimla', 'mountain'], ['Hampi', 'Hampi', 'Hampi', 'temple'], ['Jaisalmer', 'Jaisalmer', 'Jaisalmer Fort', 'camel']
  ],
  CARDS: [['Goa', 'Beaches, shacks & sunsets'], ['Srinagar', 'Shikara rides on Dal Lake'], ['Jaipur', 'Forts, palaces & bazaars'], ['Varanasi', 'Ghats & the Ganga aarti'], ['Ladakh', 'High passes & blue lakes'], ['Munnar', 'Tea hills in the mist']],
  CK: 'envelora.v1.destPhotos', TTL: 30 * 864e5,
  item(name) { return this.LIST.find(x => x[0] === name); },
  async photos() {
    const c = Store.get(this.CK, null);
    if (c && Date.now() - c.at < this.TTL && c.map) return c.map;
    const titles = this.LIST.map(x => x[2]);
    const j = await Stories.api('en', { action: 'query', titles: titles.join('|'), redirects: 1, prop: 'pageimages', piprop: 'name' });
    const q = j.query || {}, pages = Object.values(q.pages || {}), norm = t => { const n = (q.normalized || []).find(x => x.from === t); const r = (q.redirects || []).find(x => x.from === (n ? n.to : t)); return r ? r.to : n ? n.to : t; };
    const fileOf = {}; this.LIST.forEach(x => { const p = pages.find(pg => pg.title === norm(x[2])); if (p && p.pageimage && !/\.svg$/i.test(p.pageimage)) fileOf[x[0]] = 'File:' + p.pageimage.replace(/_/g, ' '); });
    const files = [...new Set(Object.values(fileOf))], lic = await Stories.licensed(files);
    const byFile = {}; files.forEach(f => { const hit = lic.find(l => l.page && decodeURIComponent(l.page).replace(/_/g, ' ').endsWith(f)); if (hit) byFile[f] = hit; });
    const map = {}; Object.entries(fileOf).forEach(([k, f]) => { const p = byFile[f]; if (p) map[k] = { src: p.src, author: p.author, lic: p.lic, page: p.page }; });
    Store.set(this.CK, { at: Date.now(), map });
    return map;
  },
  defs() {
    if (document.getElementById('lpDefs')) return;
    const d = document.createElement('div'); d.id = 'lpDefs'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="lpWater" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.09" numOctaves="2" seed="3"><animate attributeName="baseFrequency" dur="7s" values="0.008 0.09;0.011 0.12;0.008 0.09" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="lpWind" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="1" seed="7"><animate attributeName="seed" dur="3s" values="7;8;9;8;7" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    document.body.appendChild(d);
  },
  walkers(n = 3) {
    return `<svg class="lp-walk" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<g class="lp-person" style="animation-duration:${18 + i * 5}s;animation-delay:${-i * 6}s"><g transform="translate(0 ${146 - (i % 2) * 4}) scale(${.58 - i * .06})" fill="rgba(20,20,25,.78)" stroke="rgba(20,20,25,.78)" stroke-linecap="round">
      <circle cx="0" cy="-23" r="3.2" stroke="none"/><line x1="0" y1="-19" x2="0" y2="-8" stroke-width="2.6"/><line class="lp-arm" x1="0" y1="-17" x2="0" y2="-9" stroke-width="1.8"/>
      <line class="lp-leg a" x1="0" y1="-8" x2="0" y2="2" stroke-width="2.2"/><line class="lp-leg b" x1="0" y1="-8" x2="0" y2="2" stroke-width="2.2"/></g></g>`).join('')}</svg>`;
  },
  birds() { return `<svg class="lp-birds" viewBox="0 0 400 160" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g class="rs-fly">${[0, 1, 2].map(i => `<path d="M${i * 16} ${20 + i % 2 * 6} q 4 -5 8 0 q 4 -5 8 0" stroke="rgba(25,25,25,.7)" stroke-width="1.4" fill="none" class="rs-flap" style="animation-delay:${i * .15}s"/>`).join('')}</g></svg>`; },
  /** A living photo: real photo + motion layers. full=false for small circles (zoom only). */
  living(name, photo, full, kindIn) {
    const it = this.item(name), kind = kindIn || (it ? it[3] : 'train');
    if (!photo) return `<div class="lp lp-${kind} lp-scene">${Reels.scene(kind)}</div>`;
    const src = Util.esc(photo.src), water = ['wave', 'boat'].includes(kind), wind = ['tea', 'mountain', 'temple', 'wave'].includes(kind);
    return `<div class="lp lp-${kind}"><div class="lp-move" style="animation-delay:${-(name.length % 7) * 1.7}s">
        <img class="lp-img" src="${Util.url(src)}" alt="${Util.esc(name)}" loading="lazy" decoding="async"/>
        ${full && water ? `<img class="lp-img lp-water" src="${Util.url(src)}" alt="" aria-hidden="true" loading="lazy"/>` : ''}
        ${full && wind ? `<img class="lp-img lp-wind" src="${Util.url(src)}" alt="" aria-hidden="true" loading="lazy"/>` : ''}
      </div><div class="lp-light"></div>${full ? this.birds() + (['wave', 'boat', 'palace', 'temple', 'camel'].includes(kind) ? this.walkers(kind === 'camel' ? 2 : 3) : '') : ''}</div>`;
  },
  /** Credits for the photos currently shown on trip cards. */
  credits() {
    const all = Store.get('envelora.v2.tripPhotos', {}) || {}, seen = new Set();
    const dests = Trips.all().map(t => t.destination).concat(typeof OpenTrips !== 'undefined' ? OpenTrips.data().map(p => p.dest) : []);
    return dests.map(d => d && all['d:' + d.trim().toLowerCase()]).filter(x => x && x.p && !seen.has(x.p.src) && seen.add(x.p.src)).map(x => x.p);
  },
  /** Real photo of a destination's famous place (cached 30 days). */
  async destPhoto(dest) {
    const key = 'd:' + dest.trim().toLowerCase(), all = Store.get('envelora.v2.tripPhotos', {}) || {};
    if (all[key] && Date.now() - all[key].at < this.TTL) return all[key].p;
    const bad = f => !f || /\.svg$/i.test(f) || /map|flag|logo|seal|emblem|locator|coat/i.test(f);
    let file = null;
    // the place's own article: its photo + its map position
    const lead = await Stories.api('en', { action: 'query', titles: dest + (/india/i.test(dest) ? '' : '|' + dest + ', India'), redirects: 1, prop: 'pageimages|coordinates', piprop: 'name' });
    const lps = Object.values((lead.query && lead.query.pages) || {}).filter(x => !('missing' in x));
    const lp = lps.find(x => x.coordinates) || lps[0];
    if (lp && !bad(lp.pageimage)) file = lp.pageimage;
    // famous sights only from within ~20 km of that place (by map position, not by name)
    let sights = [];
    const co = lp && lp.coordinates && lp.coordinates[0];
    if (co) {
      const gs = await Stories.api('en', { action: 'query', generator: 'geosearch', ggscoord: co.lat + '|' + co.lon, ggsradius: 20000, ggslimit: 40, prop: 'pageimages|description', piprop: 'name' }).catch(() => null);
      sights = Object.values((gs && gs.query && gs.query.pages) || {})
        .filter(x => x.title !== lp.title && !bad(x.pageimage) && Stories.LANDMARK.test(x.title + ' ' + (x.description || '')) && !/station|airport|school|college|university|hospital|district|constituency|railway|road/i.test(x.title + ' ' + (x.description || '')))
        .sort((a, b) => (a.index || 0) - (b.index || 0)).slice(0, 6);
    }
    const cand = sights.map(x => ({ f: 'File:' + x.pageimage.replace(/_/g, ' '), place: x.title })).concat(file ? [{ f: 'File:' + file.replace(/_/g, ' '), place: dest }] : []);
    const lic = cand.length ? await Stories.licensed(cand.map(c => c.f), 1600) : [];
    const score = l => (l.w >= 1600 ? 2 : l.w >= 1000 ? 1 : 0) + (l.w && l.h && l.w / l.h >= 1.25 ? 2 : 0);
    const best = lic.map((l, k) => ({ l, k, s: score(l) })).sort((a, b) => b.s - a.s || a.k - b.k)[0];
    const pick = best && best.l, from = pick && cand.find(c => c.f === pick.file);
    const p = pick ? { src: pick.src, author: pick.author, lic: pick.lic, licUrl: pick.licUrl, page: pick.page, place: from ? from.place : dest } : null;
    all[key] = { at: Date.now(), p }; const ks = Object.keys(all); if (ks.length > 60) ks.sort((a, b) => all[a].at - all[b].at).slice(0, ks.length - 60).forEach(k => delete all[k]);
    Store.set('envelora.v2.tripPhotos', all);
    return p;
  },
  render() {
    const host = $('#homeExplore'); if (!host) return;
    if (host.dataset.done) return; host.dataset.done = '1';
    this.defs();
    const draw = (map = {}) => {
      host.innerHTML = `<div class="section-t"><h2>Explore destinations</h2><span class="hint">swipe ←</span></div>
        <div class="ex-circles">${this.LIST.map(x => `<button class="ex-c" data-dest="${Util.esc(x[1])}" aria-label="Plan a trip to ${Util.esc(x[0])}"><span class="ex-ring">${this.living(x[0], map[x[0]], false)}</span><b>${Util.esc(x[0])}</b></button>`).join('')}</div>
        <div class="section-t" style="margin-top:18px"><h2>Trending getaways</h2></div>
        <div class="ex-cards">${this.CARDS.map(([n, tag]) => { const it = this.item(n); return `<button class="ex-card" data-dest="${Util.esc(it[1])}" aria-label="Plan a trip to ${Util.esc(n)}">${this.living(n, map[n], true)}<span class="ex-tag">${Util.esc(n)}</span><span class="ex-foot"><small>${Util.esc(tag)}</small><b>Clan from ${Util.inr(CONFIG.pricePerPersonPerDay)}/person/day</b></span></button>`; }).join('')}</div>`;
      host.onclick = e => { const b = e.target.closest('[data-dest]'); if (b) Planner.open({ fresh: true, dest: b.dataset.dest }); };
      // run the motion only while visible (saves battery)
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('play', en.isIntersecting)), { rootMargin: '60px' }); $$('.lp', host).forEach(l => io.observe(l)); }
      else $$('.lp', host).forEach(l => l.classList.add('play'));
    };
    draw(); // instantly with animated scenes, then swap in real photos
    this.photos().then(map => { if (Object.keys(map).length) { host.dataset.done = '1'; draw(map); } }).catch(() => { });
  }
};
