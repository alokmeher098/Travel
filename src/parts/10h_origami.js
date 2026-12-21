
/* =============================================================================
   ORIGAMI — Envelora's own folded-paper scenes for places (drawn in code,
   not copied from any photo, so they need no credit). One scene per kind of
   place; colours vary a little by place name so every card looks its own.
   ============================================================================= */
const Origami = {
  hash(s) { let h = 2166136261; for (const c of String(s).toLowerCase()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
  rnd(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; },
  kind(name) {
    const s = String(name || '').toLowerCase(), g = typeof guideFor === 'function' ? guideFor(name) : null, w = s + ' ' + ((g && (g.state + ' ' + (g.tagline || ''))) || '');
    if (/goa|beach|andaman|havelock|gokarna|varkala|pondicherry|puducherry|kovalam|digha|puri|island|coast|lakshadweep/.test(w)) return 'beach';
    if (/kerala|alleppey|alappuzha|backwater|kumarakom|munnar|coorg|wayanad|tea/.test(w)) return 'backwater';
    if (/varanasi|rishikesh|haridwar|ayodhya|mathura|vrindavan|bodh gaya|amritsar|tirupati|madurai|temple|pilgrim|spiritual|ujjain|dwarka|somnath/.test(w)) return 'temple';
    if (/jaipur|udaipur|jodhpur|jaisalmer|rajasthan|agra|delhi|hampi|mysuru|mysore|fort|palace|heritage|lucknow|hyderabad|gwalior|orchha|bikaner/.test(w)) return 'palace';
    if (/manali|shimla|leh|ladakh|spiti|kasol|himachal|uttarakhand|sikkim|gangtok|darjeeling|mussoorie|nainital|kashmir|srinagar|gulmarg|auli|ooty|mountain|hill|trek|shillong|meghalaya|tawang/.test(w)) return 'mountain';
    if (/mumbai|bengaluru|bangalore|kolkata|chennai|pune|city|metro/.test(w)) return 'city';
    return ['mountain', 'temple', 'lake', 'palace'][this.hash(s) % 4];
  },
  P: {   // [sky top, sky bottom, sun, far light, far dark, mid light, mid dark, near light, near dark, accent]
    mountain: ['#9ec9e6', '#f3e4c9', '#f6c86b', '#b7c6dd', '#8ea1bf', '#6f9a8c', '#4f7a6c', '#3f6b52', '#2c4f3c', '#f7f4ee'],
    beach: ['#7cc3e3', '#fbe2c0', '#f7b55a', '#6fb7c9', '#3f8ea6', '#2f7f99', '#1f6078', '#f0d39a', '#d9b26f', '#f7f4ee'],
    backwater: ['#a9d6c4', '#f2e8c8', '#f6c86b', '#8fc29a', '#5f9a70', '#4b8a5c', '#336b45', '#5fa7a0', '#3d807a', '#c98b4a'],
    temple: ['#f6b98a', '#fbe6c7', '#f39a4a', '#e7a66d', '#c97f45', '#d9874a', '#b0612e', '#9a7b5a', '#75573c', '#c0392b'],
    palace: ['#f3c78f', '#fbebd0', '#f3a64a', '#e9c08a', '#c99a5e', '#e8b075', '#c4874c', '#d9b98c', '#b89566', '#2f6f9e'],
    lake: ['#a7cfe8', '#f3ead6', '#f6c86b', '#9fb9d6', '#7690b4', '#6aa08f', '#4c7f6f', '#5b9cc0', '#3b7aa0', '#f7f4ee'],
    city: ['#c7b8e6', '#f7e3cf', '#f6a86b', '#a9a0c9', '#8077a8', '#9a8fbf', '#6d6396', '#5a5486', '#403b66', '#f6d36b']
  },
  shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c + amt * 255))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); },
  /** two-face folded peak */
  peak(x, base, w, h, L, D, fold = 0) { const t = `${x + fold},${base - h}`; return `<polygon points="${x - w / 2},${base} ${t} ${x + fold * .4},${base}" fill="${L}"/><polygon points="${x + fold * .4},${base} ${t} ${x + w / 2},${base}" fill="${D}"/>`; },
  tree(x, base, s, L, D) { let o = `<g class="o-sw" style="--sd:${(x % 7) * .3}s"><rect x="${x - s * .06}" y="${base - s * .25}" width="${s * .12}" height="${s * .25}" fill="#6b4a2e"/>`; for (let i = 0; i < 3; i++) { const y = base - s * .2 - i * s * .25, w = s * (.62 - i * .14); o += this.peak(x, y, w, s * .38, L, D); } return o + '</g>'; },
  palm(x, base, s, lean, L, D) {
    let o = `<g class="o-sw o-palm" style="--sd:${(x % 5) * .4}s">`, cx = x, cy = base; for (let i = 0; i < 5; i++) { const nx = cx + lean * s * .05, ny = cy - s * .17; o += `<polygon points="${cx - s * .035},${cy} ${cx + s * .035},${cy} ${nx + s * .03},${ny} ${nx - s * .03},${ny}" fill="${i % 2 ? '#8a6038' : '#a7774a'}"/>`; cx = nx; cy = ny; }
    [[-1, .1], [1, .05], [-.6, -.25], [.7, -.3], [0, -.4]].forEach(([dx, dy], i) => { const ex = cx + dx * s * .42, ey = cy + dy * s * .2 + s * .12; o += `<polygon points="${cx},${cy} ${ex},${ey} ${cx + dx * s * .2},${cy - s * .06}" fill="${i % 2 ? L : D}"/>`; });
    return o + '</g>';
  },
  boat(x, y, s, L, D, sail) { return `<g class="o-boat"><polygon points="${x - s},${y} ${x + s},${y} ${x + s * .6},${y + s * .45} ${x - s * .6},${y + s * .45}" fill="${D}"/><polygon points="${x - s},${y} ${x},${y + s * .2} ${x + s},${y} ${x},${y - s * .05}" fill="${L}"/>` + (sail ? `<polygon points="${x},${y - s * 1.3} ${x},${y - s * .05} ${x + s * .75},${y - s * .1}" fill="#f7f4ee"/><polygon points="${x},${y - s * 1.3} ${x},${y - s * .05} ${x - s * .45},${y - s * .1}" fill="#e2ddd2"/>` : '') + '</g>'; },
  sun(x, y, r, c) { let o = `<g class="o-sun" style="transform-origin:${x}px ${y}px">`; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4; o += `<polygon points="${x},${y} ${x + r * Math.cos(a)},${y + r * Math.sin(a)} ${x + r * Math.cos(b)},${y + r * Math.sin(b)}" fill="${i % 2 ? c : this.shade(c, -.07)}"/>`; } return o + '</g>'; },
  waves(y, h, L, D, W, n, R) { let o = `<g class="o-wv"><rect x="0" y="${y}" width="${W * 2}" height="${h}" fill="${D}"/>`; const step = W / n; for (let i = 0; i < n; i++) { const x = i * step, j = (R() - .5) * 4; o += `<polygon points="${x},${y} ${x + step / 2},${y + 8 + j} ${x + step},${y}" fill="${L}"/>`; } for (let i = 0; i < n; i++) { const x = W + i * (W / n); o += `<polygon points="${x},${y} ${x + W / n / 2},${y + 8} ${x + W / n},${y}" fill="${L}"/>`; } return o + '</g>'; },
  dome(x, base, r, L, D) { const pts = (s, e) => { const a = []; for (let i = s; i <= e; i++) { const t = Math.PI + i * Math.PI / 6; a.push(`${x + r * Math.cos(t)},${base + r * Math.sin(t) * 1.15}`); } return a.join(' '); }; return `<polygon points="${x},${base} ${pts(0, 3)}" fill="${L}"/><polygon points="${x},${base} ${pts(3, 6)}" fill="${D}"/><polygon points="${x - 1.5},${base - r * 1.15} ${x + 1.5},${base - r * 1.15} ${x},${base - r * 1.15 - 9}" fill="${D}"/>`; },

  /** the SVG text for a place */
  svg(name, W = 400, H = 240) {
    const k = this.kind(name), h = this.hash(name), R = this.rnd(h), P = this.P[k].map((c, i) => i > 2 && i < 9 ? this.shade(c, (R() - .5) * .08) : c);
    const id = 'o' + (h % 99999);
    let s = `<style>.o-ly{transform-box:fill-box;transform-origin:50% 100%;animation:oFold 12s cubic-bezier(.3,1.35,.5,1) var(--ld) infinite both}
@keyframes oFold{0%{transform:scaleY(.02) skewX(-6deg);opacity:.2}9%{transform:scaleY(1.04);opacity:1}13%,86%{transform:none;opacity:1}95%,100%{transform:scaleY(.02) skewX(6deg);opacity:.2}}
.o-sun{animation:oSpin 30s linear infinite}@keyframes oSpin{to{transform:rotate(360deg)}}
.o-cl{animation:oDrift 12s ease-in-out var(--cd) infinite alternate}@keyframes oDrift{to{transform:translateX(26px)}}
.o-boat{transform-box:fill-box;transform-origin:50% 100%;animation:oBob 3.2s ease-in-out infinite}@keyframes oBob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-3px) rotate(3deg)}}
.o-wv{animation:oWave 6s linear infinite}@keyframes oWave{to{transform:translateX(-400px)}}
.o-sw{transform-box:fill-box;transform-origin:50% 100%;animation:oSway 4s ease-in-out var(--sd) infinite alternate}@keyframes oSway{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
.o-palm{animation-duration:3s}
.o-flag{transform-box:fill-box;transform-origin:0 50%;animation:oFlag 1.4s ease-in-out infinite alternate}@keyframes oFlag{to{transform:scaleX(.7) skewY(8deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient>
      <filter id="${id}f" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#000" flood-opacity=".18"/></filter>
      <filter id="${id}p"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${h % 97}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
      <rect width="${W}" height="${H}" fill="url(#${id}s)"/>`;
    const sx = 60 + R() * 280, sy = 40 + R() * 30;
    s += `<g filter="url(#${id}f)">${this.sun(sx, sy, 22 + R() * 6, P[2])}</g>`;
    // a few folded-paper clouds
    for (let i = 0; i < 2; i++) { const cx = 30 + R() * 340, cy = 30 + R() * 40; s += `<g filter="url(#${id}f)" opacity=".95" class="o-cl" style="--cd:${i * 3}s"><polygon points="${cx - 28},${cy + 8} ${cx - 10},${cy - 8} ${cx + 6},${cy + 8}" fill="#fbfaf6"/><polygon points="${cx - 6},${cy + 8} ${cx + 12},${cy - 12} ${cx + 32},${cy + 8}" fill="#ebe7df"/></g>`; }
    let li = 0; const layer = inner => `<g filter="url(#${id}f)"><g class="o-ly" style="--ld:${(li++) * .18}s">${inner}</g></g>`;
    if (k === 'mountain') {
      let far = ''; for (let i = 0; i < 4; i++) { const x = -30 + i * 140 + R() * 40, hh = 110 + R() * 50; far += this.peak(x, 180, 190, hh, P[3], P[4], 8); far += `<polygon points="${x - 22},${180 - hh + 32} ${x + 8},${180 - hh} ${x + 4},${180 - hh + 28} ${x + 26},${180 - hh + 34}" fill="${P[9]}"/>`; }
      let mid = ''; for (let i = 0; i < 5; i++) mid += this.peak(-20 + i * 105 + R() * 30, 205, 150, 60 + R() * 35, P[5], P[6], 6);
      let near = `<polygon points="0,${H} 0,200 ${W * .45},214 ${W},196 ${W},${H}" fill="${P[8]}"/><polygon points="0,200 ${W * .45},214 ${W},196 ${W},206 ${W * .45},222 0,212" fill="${P[7]}"/>`;
      for (let i = 0; i < 7; i++) near += this.tree(20 + i * 58 + R() * 20, 226 + R() * 8, 38 + R() * 14, P[7], P[8]);
      s += layer(far) + layer(mid) + layer(near);
    } else if (k === 'beach') {
      s += layer(this.peak(70, 150, 200, 38, P[3], P[4], 5) + this.peak(330, 150, 220, 30, P[3], P[4], 5));
      s += layer(this.waves(148, 40, P[5], P[6], W, 9, R) + this.waves(172, 26, P[3], P[5], W, 11, R));
      s += layer(this.boat(150 + R() * 140, 160, 16, '#f7f4ee', '#d8d2c6', true));
      s += layer(`<polygon points="0,${H} 0,200 ${W * .55},190 ${W},206 ${W},${H}" fill="${P[8]}"/><polygon points="0,200 ${W * .55},190 ${W},206 ${W},214 ${W * .5},199 0,210" fill="${P[7]}"/>`);
      s += layer(this.palm(330, 214, 120, -1.2, '#4f9a5c', '#2f7341') + this.palm(372, 220, 95, -.6, '#5aa766', '#357c48'));
    } else if (k === 'backwater') {
      let hills = ''; for (let i = 0; i < 5; i++) hills += this.peak(-10 + i * 100 + R() * 30, 160, 170, 55 + R() * 25, P[3], P[4], 7);
      s += layer(hills);
      s += layer(this.waves(158, 82, P[7], P[8], W, 10, R));
      s += layer(`<polygon points="${120},178 ${260},178 ${245},194 ${135},194" fill="#7a4e2c"/><polygon points="${135},178 ${150},160 ${232},160 ${247},178" fill="${P[9]}"/><polygon points="${150},160 ${191},150 ${232},160" fill="#e8b97a"/>`);
      s += layer(this.palm(40, 200, 110, 1, P[5], P[6]) + this.palm(355, 205, 120, -1, P[5], P[6]) + `<polygon points="0,${H} 0,206 90,200 140,${H}" fill="${P[6]}"/><polygon points="${W},${H} ${W},210 320,206 280,${H}" fill="${P[6]}"/>`);
    } else if (k === 'temple') {
      s += layer(this.peak(60, 170, 220, 50, P[3], P[4], 6) + this.peak(340, 170, 240, 42, P[3], P[4], 6));
      const tx = 200; let t = `<rect x="${tx - 58}" y="150" width="116" height="40" fill="${P[6]}"/><rect x="${tx - 58}" y="150" width="58" height="40" fill="${P[5]}"/>`;
      for (let i = 0; i < 5; i++) { const w = 70 - i * 12, y = 150 - i * 18; t += `<polygon points="${tx - w / 2},${y} ${tx},${y - 20} ${tx},${y}" fill="${P[5]}"/><polygon points="${tx},${y} ${tx},${y - 20} ${tx + w / 2},${y}" fill="${P[6]}"/>`; }
      t += `<rect x="${tx - 1}" y="52" width="2" height="26" fill="#5a3a22"/><polygon class="o-flag" points="${tx + 1},52 ${tx + 22},58 ${tx + 1},64" fill="${P[9]}"/>`;
      t += this.peak(tx - 82, 190, 44, 52, P[5], P[6], 3) + this.peak(tx + 82, 190, 44, 52, P[5], P[6], 3);
      s += layer(t);
      let steps = ''; for (let i = 0; i < 4; i++) steps += `<rect x="${40 - i * 10}" y="${190 + i * 8}" width="${W - 80 + i * 20}" height="8" fill="${i % 2 ? P[7] : P[8]}"/>`;
      s += layer(steps + this.waves(222, 18, '#6fa9c4', '#3f7f9e', W, 12, R) + this.boat(90, 226, 13, '#f2e6d0', '#a0744a', false));
    } else if (k === 'palace') {
      s += layer(this.peak(80, 175, 260, 45, P[3], P[4], 6) + this.peak(320, 175, 240, 55, P[3], P[4], 6));
      const bx = 110, bw = 180; let b = `<rect x="${bx}" y="120" width="${bw}" height="78" fill="${P[6]}"/><rect x="${bx}" y="120" width="${bw / 2}" height="78" fill="${P[5]}"/>`;
      for (let i = 0; i < 5; i++) { const ax = bx + 16 + i * 34; b += `<path d="M${ax} 198 v-26 a10 10 0 0 1 20 0 v26z" fill="${this.shade(P[6], -.12)}"/>`; }
      for (let i = 0; i < 6; i++) b += `<rect x="${bx + 6 + i * 30}" y="110" width="14" height="10" fill="${i % 2 ? P[5] : P[6]}"/>`;
      b += this.dome(200, 110, 34, P[5], P[6]) + this.dome(bx + 8, 120, 15, P[5], P[6]) + this.dome(bx + bw - 8, 120, 15, P[5], P[6]);
      b += `<rect x="${bx - 6}" y="120" width="12" height="78" fill="${P[6]}"/><rect x="${bx + bw - 6}" y="120" width="12" height="78" fill="${P[5]}"/>`;
      s += layer(b);
      s += layer(`<polygon points="0,${H} 0,198 ${W},198 ${W},${H}" fill="${P[8]}"/><polygon points="0,198 ${W},198 ${W},208 0,212" fill="${P[7]}"/>` + this.waves(214, 26, P[9], this.shade(P[9], -.12), W, 10, R));
    } else if (k === 'lake') {
      let m = ''; for (let i = 0; i < 4; i++) m += this.peak(-10 + i * 135 + R() * 30, 165, 200, 70 + R() * 40, P[3], P[4], 8);
      s += layer(m) + layer(this.waves(162, 78, P[7], P[8], W, 9, R) + this.boat(220, 190, 18, '#f7f4ee', '#c9c1b2', true));
      let tr = ''; for (let i = 0; i < 4; i++) tr += this.tree(20 + i * 30, 238, 40, P[5], P[6]); for (let i = 0; i < 3; i++) tr += this.tree(320 + i * 30, 238, 42, P[5], P[6]);
      s += layer(tr);
    } else {
      let c = ''; for (let i = 0; i < 9; i++) { const x = i * 46 + R() * 8, w = 34 + R() * 10, hh = 50 + R() * 90; c += `<rect x="${x}" y="${200 - hh}" width="${w / 2}" height="${hh}" fill="${P[5]}"/><rect x="${x + w / 2}" y="${200 - hh}" width="${w / 2}" height="${hh}" fill="${P[6]}"/>`; for (let r = 0; r < hh / 18 - 1; r++) c += `<rect x="${x + 5}" y="${200 - hh + 8 + r * 18}" width="5" height="6" fill="${P[9]}" opacity=".85"/>`; }
      s += layer(c) + layer(`<polygon points="0,${H} 0,198 ${W},198 ${W},${H}" fill="${P[8]}"/><polygon points="0,198 ${W},198 ${W},206 0,210" fill="${P[7]}"/>`);
    }
    s += `<rect width="${W}" height="${H}" filter="url(#${id}p)" fill="#fff"/>`;   // paper grain
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" overflow="hidden">${s}</svg>`;
  },
  url(name) { return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(this.svg(name)))); }
};
