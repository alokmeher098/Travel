
/* =============================================================================
   CLOUD — Supabase login (email / mobile OTP) + sync of trips, clans, chat, tickets
   The app keeps working from localStorage; every saved key that belongs to the
   signed-in user or to one of their clans is mirrored to Supabase, and changes
   from other phones arrive through Realtime and are written back locally.
   ============================================================================= */
/* Data from the server can be written by any clan member, so it is never trusted:
   ids are reduced to safe characters, image/link fields must be safe addresses,
   lists must be lists, numbers must be numbers, roles must be real roles. */
const Safe = {
  ID: /^(id|[a-z]+Id|accountId|by|uid|path|paidBy|from_id|to_id)$/,
  IMG: /^(photo|data|thumb|src|img|avatar|signedUrl|cover)$/,
  LIST: /^(messages|members|photos|photosGone|days|items|expenses|packing|travellers|files|scores|shared|removed|payments|pics|places|tags)$/,
  NUM: /^(ts|amount|capacity|score|size|joinedAt|createdAt|updatedAt|lat|lng|steps|pct)$/,
  clean(v, key = '', depth = 0) {
    if (depth > 12) return null;
    if (Array.isArray(v)) return v.slice(0, 5000).map(x => this.clean(x, key, depth + 1));
    if (v && typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v).slice(0, 300)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        let x = this.clean(v[k], k, depth + 1);
        if (this.LIST.test(k) && x != null && !Array.isArray(x)) x = [];
        if (k === 'forWho' && x !== 'all' && !Array.isArray(x)) x = 'all';
        if (k === 'role' && !['leader', 'co', 'member'].includes(x)) x = 'member';
        o[k] = x;
      }
      return o;
    }
    if (typeof v === 'string') {
      if (this.ID.test(key)) return v.replace(/[^\w.:\/@+-]/g, '_').slice(0, 120);
      if (this.IMG.test(key)) return Util.url(v) ? v : '';
      if (this.NUM.test(key)) { const n = Number(v); return isFinite(n) ? n : 0; }
      return v.slice(0, 20000);
    }
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    return v;
  }
};
const Cloud = {
  sb: null, uid: null, applying: false, timers: {}, chans: [], started: false, warned: false,
  on() { return !!this.sb; },
  same(a, b) {
    const norm = v => Array.isArray(v) ? v.map(norm) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = norm(v[k]), o), {}) : v;
    return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
  },
  init() {
    try {
      if (!CONFIG.supabase.url || !CONFIG.supabase.anonKey || !window.supabase || !window.supabase.createClient) return;
      this.sb = window.supabase.createClient(CONFIG.supabase.relay || CONFIG.supabase.url, CONFIG.supabase.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'envelora.sb.auth' }
      });
      this.sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT') this.stop(); else if (s && s.user) this.uid = s.user.id; });
    } catch (e) { this.sb = null; }
  },
  /** The cloud session saved on this phone (read without waiting for the network). */
  savedUser() {
    try { const s = JSON.parse(localStorage.getItem('envelora.sb.auth') || 'null'); return (s && s.user) || null; } catch (e) { return null; }
  },
  err(e) {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/rate limit|too many|security purposes/i.test(m)) return 'Too many codes asked for. Please wait a minute and try again.';
    if (/phone.*(provider|disabled|not.*enabled)|unsupported phone|sms provider/i.test(m)) return 'Mobile OTP isn\'t switched on yet. Please use Email for now.';
    if (/signups? not allowed/i.test(m)) return 'New sign-ups are closed right now.';
    if (/expired|invalid/i.test(m)) return 'That code is wrong or has expired. Ask for a new one.';
    if (/fetch|network|failed to|load failed/i.test(m)) return 'No internet connection. Check your network and try again.';
    return m || 'Something went wrong. Please try again.';
  },
  phoneE164(v) { return '+91' + Util.normPhone(v); },
  async sendOtp(type, value, name) {
    const opts = { shouldCreateUser: true, data: name ? { name } : undefined };
    const { error } = type === 'phone'
      ? await this.sb.auth.signInWithOtp({ phone: this.phoneE164(value), options: opts })
      : await this.sb.auth.signInWithOtp({ email: value.trim().toLowerCase(), options: opts });
    if (error) throw new Error(this.err(error));
  },
  async verifyOtp(type, value, code) {
    const { data, error } = await this.sb.auth.verifyOtp(type === 'phone'
      ? { phone: this.phoneE164(value), token: code, type: 'sms' }
      : { email: value.trim().toLowerCase(), token: code, type: 'email' });
    if (error || !data || !data.user) return { ok: false, msg: error ? this.err(error) : '' };
    this.uid = data.user.id;
    return { ok: true, user: data.user };
  },
  async signOut() { this.stop(); try { await this.sb.auth.signOut(); } catch (e) { /* offline */ } },

  /* ---------- which local keys are synced ---------- */
  userKey(k) {
    if (!this.uid) return null;
    const p = `envelora.v1.acct.${this.uid}.`;
    if (k.startsWith(p)) return k.slice(p.length);
    if (k === 'envelora.v1.actLog.' + this.uid) return '@actLog';
    return null;
  },
  localUserKey(k) { return k === '@actLog' ? 'envelora.v1.actLog.' + this.uid : `envelora.v1.acct.${this.uid}.${k}`; },
  clanKey(k) {
    let m = k.match(/^envelora\.v1\.clan\.(clan_\w+)$/); if (m) return [m[1], 'clan'];
    m = k.match(/^envelora\.v1\.tickets\.(clan_\w+)$/); if (m) return [m[1], 'tickets'];
    return null;
  },
  localClanKey(id, k) { return k === 'clan' ? KEYS.clan(id) : 'envelora.v1.tickets.' + id; },

  /* ---------- local → cloud ---------- */
  queue(k, del) {
    if (!this.on() || !this.uid || this.applying || !this.started) return;
    if (!this.userKey(k) && !this.clanKey(k)) return;
    clearTimeout(this.timers[k]);
    this.timers[k] = setTimeout(() => this.flush(k, del), del ? 50 : 500);
  },
  async flush(k, del, tries = 0) {
    delete this.timers[k];
    const uk = this.userKey(k), ck = this.clanKey(k);
    let error = null;
    try {
      if (uk) {
        if (del) ({ error } = await this.sb.from('user_kv').delete().eq('user_id', this.uid).eq('k', uk));
        else ({ error } = await this.sb.from('user_kv').upsert({ user_id: this.uid, k: uk, v: Store.get(k), updated_at: new Date().toISOString() }));
      } else if (ck) {
        if (del) { if (ck[1] === 'clan') { await ClanPhotos.purge(ck[0]); ({ error } = await this.sb.rpc('clan_delete', { p_clan: ck[0] })); } }
        else { const v = Store.get(k); if (v != null) ({ error } = await this.sb.rpc('clan_put', { p_clan: ck[0], p_k: ck[1], p_v: v })); }
      }
    } catch (e) { error = e; }
    if (!error) {
      // pick up anything others changed meanwhile (server merged the chat)
      if (ck && !del && ck[1] === 'clan') {
        const { data } = await this.sb.from('clan_kv').select('v').eq('clan_id', ck[0]).eq('k', 'clan').maybeSingle().then(r => r, () => ({}));
        if (data && data.v && !this.timers[k] && !this.same(data.v, Store.get(k))) { this.apply(k, data.v); this.rerender(); }
      }
      return;
    }
    if (/not a member|only the leader|not found/i.test(error.message || '')) return; // nothing to retry
    if (tries < 4) { setTimeout(() => this.flush(k, del, tries + 1), 3000 * (tries + 1)); return; }
    if (!this.warned) { this.warned = true; UI.toast('Could not save to the cloud. Your changes are kept on this phone and will sync when you are back online.', 'err'); }
  },

  /* ---------- cloud → local ---------- */
  apply(k, v) {
    v = Safe.clean(v);
    this.applying = true;
    try {
      if (v === null || v === undefined) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* storage full */ }
    this.applying = false;
    try { window.dispatchEvent(new StorageEvent('storage', { key: k })); } catch (e) { /* old browser */ }
  },
  mergeMsgs(a, b) {
    const map = new Map(); (a || []).concat(b || []).forEach(m => m && m.id && !map.has(m.id) && map.set(m.id, m));
    return [...map.values()].sort((x, y) => (x.ts || 0) - (y.ts || 0)).slice(-500);
  },
  applyClan(id, k, v) {
    const lk = this.localClanKey(id, k);
    if (this.timers[lk]) return; // my own change is about to be saved; the merged copy comes back after it
    this.apply(lk, v);
    if (k === 'clan' && v && Auth.user && Clans.member(v, Auth.user.id) && !Clans.idsFor(Auth.user.id).includes(id)) Clans.linkAccount(Auth.user.id, id);
    this.rerender();
  },
  rerender() {
    clearTimeout(this.rr);
    this.rr = setTimeout(() => { try { if (typeof Home !== 'undefined' && Auth.user) Home.render(); } catch (e) { /* ignore */ } }, 300);
  },

  /** After login: pull everything, push what only this phone has, then listen for changes. */
  async start() {
    if (!this.on() || !this.uid || this.started) return;
    this.started = true;
    try {
      const { data: rows, error } = await this.sb.from('user_kv').select('k,v');
      if (error) throw error;
      const remote = new Map((rows || []).map(r => [r.k, r.v]));
      remote.forEach((v, k) => {
        const lk = this.localUserKey(k);
        if (this.timers[lk] && k !== 'trips' && k !== 'clans') return; // changed on this phone just now
        if (k === 'trips') { // keep trips that exist only on this phone
          const loc = Store.get(lk, []) || [], ids = new Set((v || []).map(t => t.id));
          const extra = loc.filter(t => t && !ids.has(t.id));
          this.apply(lk, (v || []).concat(extra));
          if (extra.length) this.queue(lk);
        } else this.apply(lk, v);
      });
      // keys that only this phone has → upload
      const pre = `envelora.v1.acct.${this.uid}.`;
      for (let i = 0; i < localStorage.length; i++) {
        const lk = localStorage.key(i), uk = this.userKey(lk || '');
        if (uk && !remote.has(uk)) this.queue(lk);
      }
      // clans I belong to
      const { data: mem } = await this.sb.from('clan_members').select('clan_id').eq('user_id', this.uid);
      const ids = (mem || []).map(m => m.clan_id);
      const mine = Clans.idsFor(this.uid);
      for (const id of mine) if (!ids.includes(id) && Store.get(KEYS.clan(id))) this.queue(KEYS.clan(id)); // made offline → upload
      if (ids.length) {
        const { data: cr } = await this.sb.from('clan_kv').select('clan_id,k,v').in('clan_id', ids);
        (cr || []).forEach(r => { const lk = this.localClanKey(r.clan_id, r.k); if (!this.timers[lk]) this.apply(lk, r.v); });
        const all = [...new Set(Clans.idsFor(this.uid).concat(ids))];
        this.applying = true; Store.set(pre + 'clans', all); this.applying = false; this.queue(pre + 'clans');
      }
      this.listen();
      this.rerender();
    } catch (e) {
      this.started = false;
      if (!this.warned) { this.warned = true; UI.toast('Working offline — your trips will sync when you are back online.', 'info'); }
      setTimeout(() => { this.warned = false; this.start(); }, 30000);
    }
  },
  listen() {
    this.chans.forEach(c => { try { this.sb.removeChannel(c); } catch (e) { } });
    this.chans = [];
    const ch = this.sb.channel('env-' + this.uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clan_kv' }, async p => {
        const row = p.new && p.new.clan_id ? p.new : p.old;
        if (!row || !row.clan_id) return;
        if (p.eventType === 'DELETE') {
          if (row.k === 'clan' || !row.k) { this.apply(KEYS.clan(row.clan_id), null); DeviceFiles.delPrefix(row.clan_id + '/'); this.apply('envelora.v1.tickets.' + row.clan_id, null); this.rerender(); }
          return;
        }
        if (p.new.updated_by === this.uid && !this.timers[this.localClanKey(row.clan_id, row.k)]) return; // my own write
        const { data } = await this.sb.from('clan_kv').select('v').eq('clan_id', row.clan_id).eq('k', row.k).maybeSingle();
        if (data && !this.same(data.v, Store.get(this.localClanKey(row.clan_id, row.k)))) this.applyClan(row.clan_id, row.k, data.v);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_kv', filter: 'user_id=eq.' + this.uid }, p => {
        const r = p.new && p.new.k ? p.new : null;
        if (!r) return;
        const lk = this.localUserKey(r.k);
        if (this.timers[lk]) return; // my own pending change wins
        if (this.same(Store.get(lk), r.v)) return;
        this.apply(lk, r.v); this.rerender();
      })
      .subscribe((st, err) => { this.rt = st; if (st !== 'SUBSCRIBED') console.warn('Envelora live updates:', st, err || ''); if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') setTimeout(() => this.started && this.listen(), 5000); });
    this.startPoll();
    this.chans.push(ch);
    // when the membership changes (I was added / removed), refresh
    window.addEventListener('online', this._online || (this._online = () => { if (this.uid) { this.started = false; this.start(); } }));
  },
  /** Backup for live updates: check the open chat every second and all my clans every 30 s (tiny requests; paused when the app is in the background). */
  seen: {},
  startPoll() {
    clearInterval(this.pollT);
    let n = 0;
    this.pollT = setInterval(async () => {
      if (!this.started || document.hidden || this.polling) return;
      this.polling = true;
      n++;
      const open = typeof Chat !== 'undefined' && Chat.clanId ? [Chat.clanId] : [];
      const ids = n % 30 === 0 && Auth.user ? Clans.idsFor(Auth.user.id) : open;
      if (!ids.length) { this.polling = false; return; }
      try {
        const { data } = await this.sb.from('clan_kv').select('clan_id,k,updated_at,updated_by').in('clan_id', ids);
        for (const r of data || []) {
          const key = r.clan_id + '|' + r.k;
          if (this.seen[key] === r.updated_at) continue;
          const first = !(key in this.seen); this.seen[key] = r.updated_at;
          if (first && r.updated_by === this.uid) continue;
          const lk = this.localClanKey(r.clan_id, r.k);
          if (this.timers[lk]) continue;
          const { data: row } = await this.sb.from('clan_kv').select('v').eq('clan_id', r.clan_id).eq('k', r.k).maybeSingle();
          if (row && !this.same(row.v, Store.get(lk))) this.applyClan(r.clan_id, r.k, row.v);
        }
      } catch (e) { /* offline: try again next tick */ }
      finally { this.polling = false; }
    }, 1000);
    document.addEventListener('visibilitychange', this._vis || (this._vis = () => { if (!document.hidden && this.started) this.seen = {}; }));
  },
  stop() {
    clearInterval(this.pollT);
    Object.values(this.timers).forEach(clearTimeout); this.timers = {};
    this.chans.forEach(c => { try { this.sb.removeChannel(c); } catch (e) { } }); this.chans = [];
    this.started = false; this.uid = null;
  },

  /** Invite link: check the secret token on the server, become a member, get the clan. */
  async joinClan(clanId, token) {
    const { data, error } = await this.sb.rpc('clan_join', { p_clan: clanId, p_token: token });
    if (error) throw new Error(/invalid invite/i.test(error.message) ? 'This invite link is not valid any more.' : this.err(error));
    if (!data) return null;
    this.apply(KEYS.clan(clanId), data);
    return Store.get(KEYS.clan(clanId));
    const { data: tk } = await this.sb.from('clan_kv').select('v').eq('clan_id', clanId).eq('k', 'tickets').maybeSingle();
    if (tk) this.apply('envelora.v1.tickets.' + clanId, tk.v);
    return data;
  }
};
// mirror every save to the cloud
(() => {
  const set = Store.set.bind(Store), del = Store.del.bind(Store);
  Store.set = (k, v) => { const ok = set(k, v); if (ok) Cloud.queue(k); return ok; };
  Store.del = k => { del(k); Cloud.queue(k, true); };
})();
Cloud.init();

/* =============================================================================
   CLAN MEDIA — photos, videos and ticket files are kept on each phone
   (IndexedDB "device storage", like downloaded songs in a music app).
   The server is only the delivery route between clan members (private bucket
   "clan-photos", members only), with limits per clan:
     photos + videos: 1 GB · tickets: 150 MB · one file: up to 50 MB.
   The clan record only keeps a small reference { id, path, kind, mime, size, by, name, ts }.
   Photos and tickets download automatically; videos download when tapped.
   ============================================================================= */
const DeviceFiles = {
  db: null,
  open() {
    if (!this.db) this.db = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('envelora-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('f');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return this.db;
  },
  async get(k) {
    try { const d = await this.open(); return await new Promise(res => { const q = d.transaction('f').objectStore('f').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }
    catch (e) { return null; }
  },
  async put(k, blob) {
    try { const d = await this.open(); await new Promise(res => { const tx = d.transaction('f', 'readwrite'); tx.objectStore('f').put(blob, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); }); return true; }
    catch (e) { return false; }
  },
  async del(k) { try { const d = await this.open(); await new Promise(res => { const tx = d.transaction('f', 'readwrite'); tx.objectStore('f').delete(k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { } },
  /** remove every file of a clan from this phone */
  async delPrefix(prefix) {
    try {
      const d = await this.open();
      await new Promise(res => { const tx = d.transaction('f', 'readwrite'); const st = tx.objectStore('f'); const q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return; if (String(c.key).startsWith(prefix)) c.delete(); c.continue(); }; tx.oncomplete = res; tx.onerror = res; });
    } catch (e) { }
  },
  async usage() {
    let n = 0, bytes = 0;
    try { const d = await this.open(); await new Promise(res => { const q = d.transaction('f').objectStore('f').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return res(); n++; bytes += (c.value && c.value.size) || 0; c.continue(); }; q.onerror = res; }); } catch (e) { }
    return { n, bytes };
  }
};
// ask the browser not to clear our files when the phone runs low on space
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { }

const ClanPhotos = {
  BUCKET: 'clan-photos', BLANK: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  LIMIT: 1024 * 1048576, TICKET_LIMIT: 150 * 1048576, MAX_FILE: 50 * 1048576,
  mem: {}, loading: {},
  init() { try { localStorage.removeItem('envelora.photoUrls'); } catch (e) { } },
  mb(b) { return b >= 1048576 * 1000 ? +(b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; },
  list(c, kind) { return ((c && c.photos) || []).filter(p => !kind || (p.kind || 'photo') === kind).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)); },
  find(c, id) { return ((c && c.photos) || []).find(p => p.id === id); },
  used(c) { return ((c && c.photos) || []).reduce((a, p) => a + (+p.size || 0), 0); },
  isVideo(p) { return p && (p.kind === 'video' || /^video\//.test(p.mime || '')); },
  src(p) { if (!p) return ''; if (p.data) return p.data; return this.mem[p.path] || ''; },
  /** <img> attributes; the real address (a file on this phone) is filled in by hydrate() */
  attr(p) { return p.data ? `src="${Util.url(p.data)}"` : `src="${this.BLANK}" data-sp="${Util.esc(p.path || '')}"`; },
  /** HTML for a photo or a video (videos: tap to download, then they play from the phone) */
  html(p, cls = '') {
    if (!this.isVideo(p)) return `<img ${this.attr(p)} alt="Photo by ${Util.esc(p.name || '')}" class="${cls}"/>`;
    return `<div class="mvid ${cls}" data-vp="${Util.esc(p.path || '')}" data-vsize="${+p.size || 0}"><button type="button" class="mvid-dl">▶<small>Video · ${this.mb(+p.size || 0)}<br/>Tap to download</small></button></div>`;
  },
  /** file bytes: from this phone, or downloaded once and then kept on this phone */
  async blob(path) {
    if (!path) return null;
    let b = await DeviceFiles.get(path);
    if (b) return b;
    if (!Cloud.on()) return null;
    if (this.loading[path]) return this.loading[path];
    return (this.loading[path] = (async () => {
      try {
        const { data, error } = await Cloud.sb.storage.from(this.BUCKET).download(path);
        if (error || !data) return null;
        await DeviceFiles.put(path, data);
        return data;
      } catch (e) { return null; } finally { delete this.loading[path]; }
    })());
  },
  async objUrl(path) {
    if (this.mem[path]) return this.mem[path];
    const b = await this.blob(path); if (!b) return '';
    return (this.mem[path] = URL.createObjectURL(b));
  },
  /** Fill <img data-sp> (auto-download) and show already-downloaded videos under root. */
  hydrate(root) {
    if (!root) return;
    root.querySelectorAll('img[data-sp]').forEach(im => {
      const p = im.dataset.sp, s = this.mem[p];
      if (s) { if (im.getAttribute('src') !== s) im.src = s; return; }
      this.objUrl(p).then(u => { if (u && im.isConnected) im.src = u; });
    });
    root.querySelectorAll('[data-vp]').forEach(v => {
      if (v.querySelector('video')) return;
      const p = v.dataset.vp, show = u => { if (u && v.isConnected && !v.querySelector('video')) v.innerHTML = `<video src="${u}" controls playsinline preload="metadata"></video>`; };
      if (this.mem[p]) return show(this.mem[p]);
      DeviceFiles.get(p).then(b => { if (b) show(this.mem[p] || (this.mem[p] = URL.createObjectURL(b))); });
    });
  },
  async downloadVideo(el) {
    const p = el.dataset.vp, btn = el.querySelector('button'); if (!p || (btn && btn.disabled)) return;
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳<small>Downloading…</small>'; }
    const u = await this.objUrl(p);
    if (u) el.innerHTML = `<video src="${u}" controls playsinline autoplay></video>`;
    else if (btn) { btn.disabled = false; btn.innerHTML = '⚠️<small>Couldn\'t download.<br/>Tap to try again</small>'; }
  },
  /** Upload a file once; it's kept on this phone and delivered to the clan. */
  async upload(clanId, blob, path, limit, used, label) {
    if (blob.size > this.MAX_FILE) throw new Error(`That ${label} is ${this.mb(blob.size)}. One file can be up to ${this.mb(this.MAX_FILE)}.`);
    if (used + blob.size > limit) throw new Error(`Not enough space: this clan has used ${this.mb(used)} of ${this.mb(limit)} for ${label === 'ticket' ? 'tickets' : 'photos and videos'}. Delete something first.`);
    if (!(Cloud.on() && Auth.user && Auth.user.cloud)) throw new Error('Log in to share files with your clan.');
    if (typeof File !== 'undefined' && blob instanceof File) blob = new Blob([await blob.arrayBuffer()], { type: blob.type });
    const { error } = await Cloud.sb.storage.from(this.BUCKET).upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false });
    if (error) throw new Error(/fetch|network|failed/i.test(error.message || '') ? 'No internet connection. Check your network and try again.' : /limit|quota|size|exceed/i.test(error.message || '') ? 'Not enough space in this clan for that file.' : 'Could not upload. Please try again.');
    await DeviceFiles.put(path, blob); this.mem[path] = URL.createObjectURL(blob);
  },
  /** Share a photo (JPEG data URL or Blob) or a video (Blob) with the clan. */
  async add(clanId, file, extra = {}) {
    const c = Clans.get(clanId); if (!c) throw new Error('Clan not found.');
    const blob = typeof file === 'string' ? await (await fetch(file)).blob() : file;
    const kind = /^video\//.test(blob.type) ? 'video' : 'photo';
    const id = Util.uid(kind === 'video' ? 'vd' : 'ph'), ext = kind === 'video' ? ((blob.type.split('/')[1] || 'mp4').replace('quicktime', 'mov').replace(/[^a-z0-9]/g, '') || 'mp4') : 'jpg';
    const p = { id, kind, mime: blob.type || 'image/jpeg', size: blob.size, by: Auth.user.id, name: Auth.user.name, ts: Date.now(), ...extra };
    if (Cloud.on() && Auth.user && Auth.user.cloud) {
      p.path = `${clanId}/${id}.${ext}`;
      await this.upload(clanId, blob, p.path, this.LIMIT, this.used(c), kind);
    } else if (kind === 'photo' && typeof file === 'string') p.data = file;
    else throw new Error('Log in to share videos with your clan.');
    const cur = Clans.get(clanId); cur.photos = [p, ...(cur.photos || [])];
    if (!Clans.save(cur)) throw new Error('Phone storage is full.');
    return p;
  },
  async remove(clanId, p) {
    const cur = Clans.get(clanId); if (!cur) return;
    cur.photos = (cur.photos || []).filter(x => x.id !== p.id);
    cur.photosGone = [...new Set([...(cur.photosGone || []), p.id])].slice(-300);
    Clans.save(cur);
    if (p.path) { DeviceFiles.del(p.path); if (this.mem[p.path]) { URL.revokeObjectURL(this.mem[p.path]); delete this.mem[p.path]; } }
    if (p.path && Cloud.on()) try { await Cloud.sb.storage.from(this.BUCKET).remove([p.path]); } catch (e) { }
  },
  /** Clan deleted: remove its files from the server (best effort) and from this phone. */
  async purge(clanId) {
    DeviceFiles.delPrefix(clanId + '/');
    try {
      for (const dir of [clanId, clanId + '/tickets']) {
        const { data } = await Cloud.sb.storage.from(this.BUCKET).list(dir, { limit: 1000 });
        const paths = (data || []).filter(f => f.id || /\./.test(f.name)).map(f => dir + '/' + f.name);
        if (paths.length) await Cloud.sb.storage.from(this.BUCKET).remove(paths);
      }
    } catch (e) { }
  },
  /** An address the editor canvas can use (a file on this phone). */
  async url(p) { if (!p) return ''; if (p.data) return p.data; return this.objUrl(p.path); }
};
ClanPhotos.init();
// tap a video to download it to this phone
document.addEventListener('click', e => { const v = e.target.closest('.mvid-dl'); if (v) { e.stopPropagation(); ClanPhotos.downloadVideo(v.closest('[data-vp]')); } }, true);
