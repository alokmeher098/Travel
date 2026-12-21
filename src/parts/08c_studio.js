
/* =============================================================================
   STUDIO — simple photo and video editor for clan members. Everything runs on
   the phone (canvas + MediaRecorder); nothing is uploaded.
   Photo: crop, rotate, flip, light/colour, filters, text, stickers, frames.
   Video: trim, crop, filters, text, stickers, speed, mute → renders a new video.
   ============================================================================= */
const Studio = {
  FILTERS: [['none', 'Original', {}], ['vivid', 'Vivid', { sat: 140, con: 112 }], ['warm', 'Golden', { warm: 35, sat: 115 }], ['cool', 'Monsoon', { warm: -35, con: 105 }],
    ['mono', 'Mono', { gray: 100, con: 115 }], ['vintage', 'Vintage', { sepia: 45, con: 92, bri: 105, vig: 45 }], ['fade', 'Fade', { con: 82, bri: 108, sat: 80 }], ['drama', 'Drama', { con: 135, sat: 90, vig: 60, bri: 95 }]],
  STICKERS: ['📍', '✈️', '🏖️', '🏔️', '🚂', '🛺', '🌅', '☕', '🍛', '❤️', '😎', '🎉', '⭐', '🔥', '📸', '🙏'],
  ASPECTS: [['orig', 'Original'], ['free', '✂ Free'], ['1:1', 'Square'], ['4:5', 'Portrait'], ['9:16', 'Story'], ['16:9', 'Wide']],
  fresh() { return { bri: 100, con: 100, sat: 100, warm: 0, sepia: 0, gray: 0, vig: 0, blur: 0, filter: 'none', aspect: 'orig', fc: { x: .1, y: .1, w: .8, h: .8 }, cropping: false, rot: 0, flip: false, frame: 'none', layers: [], speed: 1, mute: false, start: 0, end: 0 }; },

  /* ---------- shared drawing ---------- */
  look(s) { const f = (this.FILTERS.find(x => x[0] === s.filter) || this.FILTERS[0])[2], g = k => (f[k] !== undefined ? f[k] : ({ bri: 100, con: 100, sat: 100 }[k] || 0)); return { bri: s.bri * g('bri') / 100, con: s.con * g('con') / 100, sat: s.sat * g('sat') / 100, warm: s.warm + g('warm'), sepia: Math.min(100, s.sepia + g('sepia')), gray: Math.min(100, s.gray + g('gray')), vig: Math.min(100, s.vig + g('vig')) }; },
  cropRect(w, h, aspect) {
    if (aspect === 'orig' || aspect === 'free') return [0, 0, w, h];
    const [a, b] = aspect.split(':').map(Number), r = a / b;
    return w / h > r ? [(w - h * r) / 2, 0, h * r, h] : [0, (h - w / r) / 2, w, w / r];
  },
  outSize(srcW, srcH, s, max) {
    const [, , cw, ch] = this.cropRect(srcW, srcH, s.aspect), sw = s.rot % 180 ? ch : cw, sh = s.rot % 180 ? cw : ch, f = s.aspect === 'free' && !s.cropping ? s.fc : null, ow = f ? sw * f.w : sw, oh = f ? sh * f.h : sh, k = Math.min(1, max / Math.max(ow, oh));
    return [Math.round(ow * k / 2) * 2, Math.round(oh * k / 2) * 2];
  },
  draw(ctx, src, srcW, srcH, W, H, s) {
    const L = this.look(s), [cx, cy, cw, ch] = this.cropRect(srcW, srcH, s.aspect);
    ctx.save(); ctx.clearRect(0, 0, W, H);
    ctx.filter = `brightness(${L.bri}%) contrast(${L.con}%) saturate(${L.sat}%) sepia(${L.sepia}%) grayscale(${L.gray}%)${s.blur ? ` blur(${s.blur * W / 1000}px)` : ''}`;
    // Free crop: draw the whole (rotated) picture larger and shift it so only the box is visible.
    const f = s.aspect === 'free' && !s.cropping ? s.fc : null, FW = f ? W / f.w : W, FH = f ? H / f.h : H;
    ctx.translate(FW / 2 - (f ? f.x * FW : 0), FH / 2 - (f ? f.y * FH : 0)); ctx.rotate(s.rot * Math.PI / 180); if (s.flip) ctx.scale(-1, 1);
    const dw = s.rot % 180 ? FH : FW, dh = s.rot % 180 ? FW : FH;
    ctx.drawImage(src, cx, cy, cw, ch, -dw / 2, -dh / 2, dw, dh);
    ctx.restore(); ctx.save();
    if (L.warm) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = L.warm > 0 ? `rgba(255,150,40,${L.warm / 120})` : `rgba(40,120,255,${-L.warm / 120})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    if (L.vig) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${L.vig / 110})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (s.cropping) { ctx.restore(); return; }
    this.drawFrame(ctx, W, H, s);
    s.layers.forEach(l => {
      const px = l.size * W / 100; ctx.font = `${l.type === 'text' ? '600 ' : ''}${px}px ${l.type === 'text' ? "'Jost','Segoe UI',sans-serif" : 'sans-serif'}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (l.type === 'text') { ctx.lineJoin = 'round'; ctx.lineWidth = px / 7; ctx.strokeStyle = l.color === '#ffffff' || l.color === '#f2c230' ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.85)'; ctx.strokeText(l.text, l.x * W, l.y * H); ctx.fillStyle = l.color; }
      ctx.fillText(l.text, l.x * W, l.y * H);
    });
    ctx.restore();
  },
  drawFrame(ctx, W, H, s) {
    if (s.frame === 'none') return;
    const c = Chat.clan && Chat.clan(), place = c ? c.trip.destination : 'Envelora', u = Math.min(W, H) / 100;
    if (s.frame === 'postcard') {
      ctx.lineWidth = u * 2.4; ctx.strokeStyle = '#f5efe3'; ctx.strokeRect(u * 1.2, u * 1.2, W - u * 2.4, H - u * 2.4);
      ctx.setLineDash([u * 3, u * 2]); ctx.lineWidth = u * .6; ctx.strokeStyle = '#D4B26A'; ctx.strokeRect(u * 3.2, u * 3.2, W - u * 6.4, H - u * 6.4); ctx.setLineDash([]);
      ctx.font = `${u * 6}px 'Marcellus',Georgia,serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = u * 1.5;
      ctx.fillText('Greetings from', u * 6, H - u * 13); ctx.font = `${u * 9}px 'Marcellus',Georgia,serif`; ctx.fillText(place.replace(/\s*\(.*\)$/, ''), u * 6, H - u * 5); ctx.shadowBlur = 0;
    } else if (s.frame === 'polaroid') {
      ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, W, u * 4); ctx.fillRect(0, 0, u * 4, H); ctx.fillRect(W - u * 4, 0, u * 4, H); ctx.fillRect(0, H - u * 16, W, u * 16);
      ctx.fillStyle = '#2b2b2b'; ctx.font = `${u * 6}px 'Marcellus',Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(place.replace(/\s*\(.*\)$/, '') + ' · ' + new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }), W / 2, H - u * 8);
    } else if (s.frame === 'stamp') {
      ctx.fillStyle = '#f5efe3'; const r = u * 2.2;
      for (let x = r; x < W; x += r * 3) { ctx.beginPath(); ctx.arc(x, 0, r, 0, 7); ctx.arc(x, H, r, 0, 7); ctx.fill(); }
      for (let y = r; y < H; y += r * 3) { ctx.beginPath(); ctx.arc(0, y, r, 0, 7); ctx.arc(W, y, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(13,27,42,.75)'; ctx.font = `${u * 7}px 'Marcellus',Georgia,serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = u; ctx.fillText('₹39', W - u * 5, u * 5); ctx.shadowBlur = 0;
    }
  },

  /* ---------- screens ---------- */
  open(c, photo) {
    this.c = c;
    UI.openOverlay('studio', () => this.cleanup());
    if (photo) { ClanPhotos.url(photo).then(u => u ? this.photo(u) : (UI.toast('Could not load that photo. Check your internet.', 'err'), this.home())); return; }
    this.home();
  },
  cleanup() { this.stopVideo && this.stopVideo(); this.stopVideo = null; $('#stBody').innerHTML = ''; },
  home() {
    this.cleanup();
    const ph = [];
    $('#stTitle').textContent = 'Studio'; $('#stSub').textContent = 'Edit photos and videos from the trip';
    $('#stBody').innerHTML = `<div class="st-pick">
      <label class="st-big" for="stPhotoIn"><span>🖼️</span><b>Edit a photo</b><small>Crop, filters, text, stickers, frames</small></label>
      <label class="st-big" for="stVidIn"><span>🎬</span><b>Edit a video</b><small>Trim, filters, text, speed — renders a new video</small></label>
      <input type="file" id="stPhotoIn" accept="image/*" hidden /><input type="file" id="stVidIn" accept="video/*" hidden /></div>
      ${ph.length ? `<h3 class="st-h">Or edit a clan photo</h3><div class="st-album">${ph.map(p => `<button data-ph="${p.id}"><img ${ClanPhotos.attr(p)} alt="Clan photo by ${Util.esc(p.name)}"/></button>`).join('')}</div>` : ''}
      <p class="hint st-note">Editing happens on your phone. Nothing is uploaded until you choose to share.</p>`;
    $('#stPhotoIn').onchange = e => { const f = e.target.files[0]; if (f) { const r = new FileReader(); r.onload = () => this.photo(r.result); r.readAsDataURL(f); } };
    $('#stVidIn').onchange = e => { const f = e.target.files[0]; if (f) this.video(f); };
    ClanPhotos.hydrate($('#stBody'));
    const al = $('.st-album'); if (al) al.onclick = async e => { const b = e.target.closest('[data-ph]'); if (!b) return; const u = await ClanPhotos.url(ClanPhotos.find(Clans.get(this.c.id), b.dataset.ph)); if (u) this.photo(u); else UI.toast('Could not load that photo. Check your internet.', 'err'); };
  },
  /* Tool panel shared by photo and video. `kind` controls extras. */
  tools(kind) {
    const sl = (k, l, min, max) => `<label class="st-sl"><span>${l}</span><input type="range" min="${min}" max="${max}" data-k="${k}"/><output data-o="${k}"></output></label>`;
    return `<div class="st-tabs" role="tablist">${[['adj', 'Adjust'], ['flt', 'Filters'], ['crop', 'Crop'], ['txt', 'Text'], ['stk', 'Stickers'], ['frm', 'Frame']].concat(kind === 'video' ? [['vid', 'Trim & speed']] : []).map(([k, l], i) => `<button class="chip ${i ? '' : 'on'}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="st-pane" data-pane="adj">${sl('bri', 'Brightness', 40, 160)}${sl('con', 'Contrast', 40, 160)}${sl('sat', 'Saturation', 0, 200)}${sl('warm', 'Warmth', -60, 60)}${sl('vig', 'Vignette', 0, 100)}${sl('blur', 'Soften', 0, 10)}<button class="btn ghost sm" data-act="reset">Reset adjustments</button></div>
      <div class="st-pane" data-pane="flt" hidden><div class="st-flts">${this.FILTERS.map(([k, l]) => `<button data-flt="${k}"><canvas width="72" height="72"></canvas><span>${l}</span></button>`).join('')}</div></div>
      <div class="st-pane" data-pane="crop" hidden><p class="hint st-crophint" hidden>Drag the corners or move the box on the picture, then tap Apply crop.</p><div class="share-chips">${this.ASPECTS.map(([k, l]) => `<button class="chip" data-asp="${k}">${l}</button>`).join('')}</div>
        <div class="st-cropbtns"><button class="btn gold sm" data-act="applyCrop" hidden>✓ Apply crop</button><button class="btn ghost sm" data-act="rotL">⟲ Left</button><button class="btn ghost sm" data-act="rotR">⟳ Right</button><button class="btn ghost sm" data-act="flip">⇋ Flip</button></div></div>
      <div class="st-pane" data-pane="txt" hidden><form class="row" id="stTxtF" autocomplete="off" style="gap:8px"><input class="input" id="stTxt" maxlength="40" placeholder="Type text, e.g. Goa 2025"/><button class="btn gold" style="flex:none">Add</button></form>
        <div class="st-colors">${['#ffffff', '#0d1b2a', '#D4B26A', '#e0483e', '#2f9e57', '#2f6fd1', '#f2c230'].map((c, i) => `<button data-col="${c}" class="${i ? '' : 'on'}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>
      <div class="st-pane" data-pane="stk" hidden><div class="st-stk">${this.STICKERS.map(e => `<button data-stk="${e}">${e}</button>`).join('')}</div></div>
      <div class="st-pane" data-pane="frm" hidden><div class="share-chips">${[['none', 'None'], ['postcard', 'Postcard'], ['polaroid', 'Polaroid'], ['stamp', 'Stamp edge']].map(([k, l]) => `<button class="chip" data-frm="${k}">${l}</button>`).join('')}</div></div>
      ${kind === 'video' ? `<div class="st-pane" data-pane="vid" hidden><label class="st-sl"><span>Start</span><input type="range" min="0" step="0.1" id="stS"/><output id="stSo"></output></label><label class="st-sl"><span>End</span><input type="range" min="0" step="0.1" id="stE"/><output id="stEo"></output></label>
        <p class="hint" id="stLen" style="margin:2px 0 8px"></p><div class="share-chips">${[.5, 1, 1.5, 2].map(v => `<button class="chip" data-spd="${v}">${v}×</button>`).join('')}<button class="chip" data-act="mute">🔇 Mute</button></div></div>` : ''}
      <div class="st-layers" id="stLayers"></div>`;
  },
  /* Wires the tool panel to state `s`; `redraw` repaints the preview. */
  bindTools(host, s, redraw0, thumbSrc) {
    let color = '#ffffff', sel = -1;
    // Free-crop box laid over the preview canvas.
    const stage = $('.st-stage'), box = document.createElement('div');
    box.className = 'st-cropbox'; box.hidden = true; box.innerHTML = ['nw', 'ne', 'sw', 'se'].map(h => `<i data-h="${h}"></i>`).join('');
    stage.appendChild(box);
    const place = () => {
      box.hidden = !s.cropping; if (!s.cropping) return;
      const c = $('#stCv').getBoundingClientRect(), r = stage.getBoundingClientRect(), f = s.fc;
      Object.assign(box.style, { left: (c.left - r.left + f.x * c.width) + 'px', top: (c.top - r.top + f.y * c.height) + 'px', width: f.w * c.width + 'px', height: f.h * c.height + 'px' });
    };
    const redraw = () => { redraw0(); place(); };
    let cd = null;
    box.addEventListener('pointerdown', e => { const c = $('#stCv').getBoundingClientRect(); cd = { h: e.target.dataset.h || 'move', x: e.clientX, y: e.clientY, f: Object.assign({}, s.fc), cw: c.width, ch: c.height }; box.setPointerCapture(e.pointerId); e.preventDefault(); });
    box.addEventListener('pointermove', e => {
      if (!cd) return;
      const dx = (e.clientX - cd.x) / cd.cw, dy = (e.clientY - cd.y) / cd.ch, o = cd.f, M = .08, f = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (cd.h === 'move') { f.x = Math.max(0, Math.min(1 - o.w, o.x + dx)); f.y = Math.max(0, Math.min(1 - o.h, o.y + dy)); }
      else {
        if (cd.h.includes('w')) { f.x = Math.max(0, Math.min(o.x + o.w - M, o.x + dx)); f.w = o.x + o.w - f.x; }
        if (cd.h.includes('e')) f.w = Math.max(M, Math.min(1 - o.x, o.w + dx));
        if (cd.h.includes('n')) { f.y = Math.max(0, Math.min(o.y + o.h - M, o.y + dy)); f.h = o.y + o.h - f.y; }
        if (cd.h.includes('s')) f.h = Math.max(M, Math.min(1 - o.y, o.h + dy));
      }
      s.fc = f; place();
    });
    box.addEventListener('pointerup', () => { cd = null; });
    addEventListener('resize', place);
    const setCropping = on => { s.cropping = on; const a = $('[data-act="applyCrop"]', host), h = $('.st-crophint', host); if (a) a.hidden = !on; if (h) h.hidden = !on; };
    const sync = () => {
      $$('[data-k]', host).forEach(i => { i.value = s[i.dataset.k]; $(`[data-o="${i.dataset.k}"]`, host).textContent = s[i.dataset.k]; });
      $$('[data-flt]', host).forEach(b => b.classList.toggle('on', b.dataset.flt === s.filter));
      $$('[data-asp]', host).forEach(b => b.classList.toggle('on', b.dataset.asp === s.aspect));
      $$('[data-frm]', host).forEach(b => b.classList.toggle('on', b.dataset.frm === s.frame));
      $$('[data-spd]', host).forEach(b => b.classList.toggle('on', +b.dataset.spd === s.speed));
      const m = $('[data-act="mute"]', host); if (m) m.classList.toggle('on', s.mute);
      $('#stLayers', host).innerHTML = s.layers.length ? `<p class="hint" style="margin:8px 0 4px">Drag text and stickers on the picture to move them.</p>` + s.layers.map((l, i) => `<div class="st-layer ${i === sel ? 'on' : ''}" data-li="${i}"><span>${Util.esc(l.text)}</span><button data-sz="-1" aria-label="Smaller">A−</button><button data-sz="1" aria-label="Bigger">A+</button><button data-del="${i}" aria-label="Remove">✕</button></div>`).join('') : '';
    };
    host.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { s[k] = +e.target.value; $(`[data-o="${k}"]`, host).textContent = s[k]; redraw(); } });
    host.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.tab && s.cropping) { setCropping(false); redraw(); }
      if (t.dataset.tab) { $$('[data-tab]', host).forEach(b => b.classList.toggle('on', b === t)); $$('[data-pane]', host).forEach(p => p.hidden = p.dataset.pane !== t.dataset.tab); if (t.dataset.tab === 'flt') this.thumbs(host, thumbSrc()); return; }
      if (t.dataset.flt) s.filter = t.dataset.flt;
      if (t.dataset.asp) { s.aspect = t.dataset.asp; setCropping(s.aspect === 'free'); }
      if (t.dataset.frm) s.frame = t.dataset.frm;
      if (t.dataset.spd) s.speed = +t.dataset.spd;
      if (t.dataset.stk) { s.layers.push({ type: 'emoji', text: t.dataset.stk, x: .5, y: .5, size: 16 }); sel = s.layers.length - 1; UI.toast('Sticker added — drag it into place.'); }
      if (t.dataset.col) { color = t.dataset.col; $$('[data-col]', host).forEach(b => b.classList.toggle('on', b === t)); if (sel >= 0 && s.layers[sel] && s.layers[sel].type === 'text') s.layers[sel].color = color; }
      if (t.dataset.del !== undefined) { s.layers.splice(+t.dataset.del, 1); sel = -1; }
      if (t.dataset.sz) { const li = +t.closest('[data-li]').dataset.li; s.layers[li].size = Math.max(3, Math.min(40, s.layers[li].size + +t.dataset.sz * 1.5)); }
      const a = t.dataset.act;
      if (a === 'reset') Object.assign(s, { bri: 100, con: 100, sat: 100, warm: 0, vig: 0, blur: 0 });
      if (a === 'rotL') s.rot = (s.rot + 270) % 360; if (a === 'rotR') s.rot = (s.rot + 90) % 360; if (a === 'flip') s.flip = !s.flip;
      if (a === 'mute') s.mute = !s.mute;
      if (a === 'applyCrop') { setCropping(false); UI.toast('Crop applied. Tap ✂ Free again to change it.'); }
      sync(); redraw();
    });
    $('#stTxtF', host).onsubmit = e => { e.preventDefault(); const v = $('#stTxt', host).value.trim(); if (!v) return; s.layers.push({ type: 'text', text: v, x: .5, y: .25, size: 9, color }); sel = s.layers.length - 1; $('#stTxt', host).value = ''; sync(); redraw(); };
    // Drag layers on the preview canvas
    const cv = $('#stCv'); let drag = null;
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
    cv.addEventListener('pointerdown', e => {
      if (s.cropping) return;
      const [x, y, r] = at(e); let best = -1, bd = 1e9;
      s.layers.forEach((l, i) => { const d = Math.hypot((l.x - x) * r.width, (l.y - y) * r.height); if (d < bd && d < Math.max(40, l.size * r.width / 100)) { bd = d; best = i; } });
      if (best < 0) return; sel = best; drag = { dx: s.layers[best].x - x, dy: s.layers[best].y - y }; cv.setPointerCapture(e.pointerId); e.preventDefault(); sync();
    });
    cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = at(e), l = s.layers[sel]; l.x = Math.max(0, Math.min(1, x + drag.dx)); l.y = Math.max(0, Math.min(1, y + drag.dy)); redraw(); });
    cv.addEventListener('pointerup', () => { drag = null; });
    sync();
  },
  thumbs(host, src) {
    if (!src) return;
    $$('[data-flt]', host).forEach(b => { const cv = b.querySelector('canvas'), s = Object.assign(this.fresh(), { filter: b.dataset.flt, aspect: '1:1' }); this.draw(cv.getContext('2d'), src.el, src.w, src.h, 72, 72, s); });
  },
  async share(blob, name) {
    if (/^envelora-(photo|video)/.test(name)) Wraps.log('edit', name.includes('video') ? 'video' : 'photo');
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'From our Envelora trip' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    this.save(blob, name);
  },
  save(blob, name) {
    if (/^envelora-(photo|video)/.test(name)) Wraps.log('edit', name.includes('video') ? 'video' : 'photo');
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000); UI.toast('Saved to your downloads.');
  },

  /* ---------- PHOTO ---------- */
  photo(dataUrl) {
    this.cleanup();
    $('#stTitle').textContent = 'Photo editor'; $('#stSub').textContent = 'Tap a tool below';
    const img = new Image(), s = this.fresh();
    img.onload = () => {
      $('#stBody').innerHTML = `<div class="st-stage"><canvas id="stCv"></canvas></div>
        <div class="st-actions"><button class="btn ghost sm" id="stBack">← Back</button><button class="btn soft sm" id="stShare">${icon('share', 'sm')}Save</button></div>
        <div class="st-tools" id="stTools">${this.tools('photo')}</div>`;
      const cv = $('#stCv'), ctx = cv.getContext('2d');
      const redraw = () => { const [w, h] = this.outSize(img.naturalWidth, img.naturalHeight, s, 1080); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } this.draw(ctx, img, img.naturalWidth, img.naturalHeight, w, h, s); };
      this.bindTools($('#stTools'), s, redraw, () => ({ el: img, w: img.naturalWidth, h: img.naturalHeight }));
      redraw();
      const render = () => new Promise(res => { const [w, h] = this.outSize(img.naturalWidth, img.naturalHeight, s, 2048), out = document.createElement('canvas'); out.width = w; out.height = h; this.draw(out.getContext('2d'), img, img.naturalWidth, img.naturalHeight, w, h, s); out.toBlob(b => res([b, out]), 'image/jpeg', .9); });
      $('#stBack').onclick = () => this.home();
      $('#stShare').onclick = async e => { const b = e.currentTarget; UI.busy(b, true, 'Rendering…'); const [blob] = await render(); UI.busy(b, false); this.share(blob, 'envelora-photo-' + Date.now() + '.jpg'); };
    };
    img.onerror = () => UI.toast('Could not open that photo.', 'err');
    if (/^https?:/.test(dataUrl)) img.crossOrigin = 'anonymous';
    img.src = dataUrl;
  },

  /* ---------- VIDEO ---------- */
  video(file) {
    this.cleanup();
    $('#stTitle').textContent = 'Video editor'; $('#stSub').textContent = 'Trim, style, then render';
    const v = document.createElement('video'), url = URL.createObjectURL(file), s = this.fresh();
    v.src = url; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    let raf = 0, rendering = false;
    this.stopVideo = () => { cancelAnimationFrame(raf); v.pause(); rendering = false; URL.revokeObjectURL(url); };
    v.onerror = () => UI.toast('This video format can’t be opened here.', 'err');
    v.onloadedmetadata = () => {
      const D = v.duration; s.start = 0; s.end = Math.min(D, 60);
      $('#stBody').innerHTML = `<div class="st-stage"><canvas id="stCv"></canvas><button class="st-play" id="stPlay" aria-label="Play preview">▶︎</button></div>
        <div class="st-actions"><button class="btn ghost sm" id="stBack">← Back</button><button class="btn gold sm" id="stRender">🎬 Render video</button></div>
        <div class="st-prog" id="stProg" hidden><div><i id="stBar"></i></div><span id="stPct"></span></div>
        <div id="stOut"></div><div class="st-tools" id="stTools">${this.tools('video')}</div>`;
      const cv = $('#stCv'), ctx = cv.getContext('2d');
      const redraw = () => { const [w, h] = this.outSize(v.videoWidth, v.videoHeight, s, 720); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } this.draw(ctx, v, v.videoWidth, v.videoHeight, w, h, s); };
      const loop = () => { if (rendering) return; redraw(); if (!v.paused) { if (v.currentTime >= s.end) { v.pause(); v.currentTime = s.start; } raf = requestAnimationFrame(loop); } };
      v.onseeked = redraw; v.onplay = () => { $('#stPlay').textContent = '❚❚'; loop(); }; v.onpause = () => { $('#stPlay').textContent = '▶︎'; };
      $('#stPlay').onclick = () => { if (rendering) return; if (v.paused) { if (v.currentTime < s.start || v.currentTime >= s.end) v.currentTime = s.start; v.playbackRate = s.speed; v.muted = s.mute; v.play(); } else v.pause(); };
      this.bindTools($('#stTools'), s, () => { v.playbackRate = s.speed; v.muted = s.mute; redraw(); lenTxt(); }, () => ({ el: v, w: v.videoWidth, h: v.videoHeight }));
      const S = $('#stS'), E = $('#stE'), lenTxt = () => { $('#stSo').textContent = s.start.toFixed(1) + 's'; $('#stEo').textContent = s.end.toFixed(1) + 's'; $('#stLen').textContent = `Clip: ${((s.end - s.start) / s.speed).toFixed(1)}s after speed · max 60s`; };
      S.max = E.max = D.toFixed(1); S.value = 0; E.value = s.end;
      S.oninput = () => { s.start = Math.min(+S.value, s.end - .5); if (s.end - s.start > 60) s.end = s.start + 60, E.value = s.end; S.value = s.start; v.currentTime = s.start; lenTxt(); };
      E.oninput = () => { s.end = Math.max(+E.value, s.start + .5); if (s.end - s.start > 60) s.start = s.end - 60, S.value = s.start; E.value = s.end; v.currentTime = s.end; lenTxt(); };
      lenTxt(); v.currentTime = 0.01;
      $('#stBack').onclick = () => this.home();
      $('#stRender').onclick = () => doRender().catch(e => { rendering = false; $('#stRender').disabled = false; $('#stProg').hidden = true; Studio._err = String(e); console.error(e); UI.toast('Could not render this video: ' + (e.message || e), 'err'); });
      const doRender = async () => {
        if (rendering) return;
        if (!window.MediaRecorder || !cv.captureStream) return UI.toast('Video rendering isn’t supported in this browser. Try Chrome.', 'err');
        const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
        const mime = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
        rendering = true; v.pause(); $('#stRender').disabled = true; $('#stProg').hidden = false; $('#stOut').innerHTML = '';
        const stream = cv.captureStream(30);
        if (!s.mute) {
          try {
            this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
            if (!v._src) { v._src = this.ac.createMediaElementSource(v); v._dest = this.ac.createMediaStreamDestination(); v._src.connect(v._dest); v._src.connect(this.ac.destination); }
            await this.ac.resume(); v._dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
          } catch (e) { }
        }
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5e6 } : undefined), chunks = [];
        rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        rec.onstop = () => {
          rendering = false; $('#stRender').disabled = false; $('#stProg').hidden = true;
          stream.getTracks().forEach(t => t.kind === 'video' && t.stop());
          const blob = new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] }), ext = blob.type.includes('mp4') ? 'mp4' : 'webm', ou = URL.createObjectURL(blob);
          $('#stOut').innerHTML = `<div class="st-done"><b>✅ Your video is ready</b> <span class="hint">${(blob.size / 1048576).toFixed(1)} MB · ${ext.toUpperCase()}</span><video src="${ou}" controls playsinline></video>
            <div class="row" style="gap:8px"><button class="btn gold sm" id="stVShare">${icon('share', 'sm')}Share</button><button class="btn soft sm" id="stVSave">⬇ Save</button></div></div>`;
          $('#stVShare').onclick = () => this.share(blob, 'envelora-video-' + Date.now() + '.' + ext);
          $('#stVSave').onclick = () => this.save(blob, 'envelora-video-' + Date.now() + '.' + ext);
          v.muted = s.mute; $('#stOut').scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
        // Seek to the trim start (seeked may not fire if we are already there).
        await new Promise(r => { if (Math.abs(v.currentTime - s.start) < .05) return r(); const t = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(t); r(); }; v.currentTime = s.start; });
        redraw();
        v.onseeked = redraw; v.playbackRate = s.speed; v.muted = s.mute;
        rec.start(250);
        await v.play().catch(() => { });
        const tick = () => {
          if (!rendering) return;
          redraw();
          const pct = Math.min(100, (v.currentTime - s.start) / (s.end - s.start) * 100);
          $('#stBar').style.width = pct + '%'; $('#stPct').textContent = `Rendering… ${Math.round(pct)}%`;
          if (v.currentTime >= s.end || v.ended) { v.pause(); rec.stop(); v.onplay = () => { $('#stPlay').textContent = '❚❚'; loop(); }; return; }
          raf = requestAnimationFrame(tick);
        };
        tick();
      };
    };
  }
};
