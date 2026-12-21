
/* =============================================================================
   REELS — animated scene behind each trip card ("Greetings from Goa").
   Original looping SVG + CSS animation per kind of place (no network):
   beach (waves, swaying palms) · mountain (snow, clouds, pines) · palace (flags, birds)
   temple (flag, sun rays, lamps) · river/lake (bobbing boat, ripples, diyas)
   tea hills (mist, rows) · desert (camel caravan, dunes) · city (toy train on a bridge)
   ============================================================================= */
const Reels = {
  /** Which scene suits a destination (from its guide's art type and a few name hints). */
  kind(dest) {
    const g = guideFor(dest) || {}, n = (dest + ' ' + (g.state || '')).toLowerCase();
    if (/srinagar|dal lake|nainital|udaipur|alleppey|alappuzha|kumarakom|backwater|varanasi|rishikesh|haridwar|ujjain|pushkar|kolkata/.test(n)) return 'boat';
    if (/goa|beach|gokarna|varkala|kovalam|puri|pondicherry|puducherry|andaman|havelock|digha|lakshadweep|diu|kanyakumari/.test(n)) return 'wave';
    if (/jaisalmer|bikaner|thar|rann|kutch/.test(n)) return 'camel';
    if (/munnar|ooty|darjeeling|coorg|wayanad|kodaikanal|assam|sikkim|meghalaya|shillong/.test(n)) return 'tea';
    return ({ wave: 'wave', mountain: 'mountain', palace: 'palace', temple: 'temple', boat: 'boat', tea: 'tea', camel: 'camel', train: 'train' })[g.art] || 'train';
  },
  palm(x, y, s, d) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C 3 -20 -2 -40 6 -62" stroke="#5b3a1e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g>${[-150, -110, -60, -20, 20].map(a => `<path d="M6 -62 q 14 -10 30 4 q -16 -4 -30 -4" fill="#1f6b3a" transform="rotate(${a} 6 -62)"/>`).join('')}<animateTransform attributeName="transform" type="rotate" values="-7 6 -62;8 6 -62;-7 6 -62" dur="3.4s" begin="-${d}s" repeatCount="indefinite"/></g></g>`;
  },
  pine(x, y, s, d) { return `<g transform="translate(${x} ${y}) scale(${s})"><g><animateTransform attributeName="transform" type="rotate" values="-3 0 0;3 0 0;-3 0 0" dur="2.8s" begin="-${d}s" repeatCount="indefinite"/><rect x="-2" y="-6" width="4" height="8" fill="#4a3424"/><path d="M0 -40 L12 -18 L5 -18 L15 -4 L-15 -4 L-5 -18 L-12 -18 Z" fill="#1d4a3a"/></g></g>`; },
  birds(n = 3) { return `<g class="rs-fly">${Array.from({ length: n }, (_, i) => `<path d="M${i * 16} ${i % 2 * 6} q 4 -5 8 0 q 4 -5 8 0" stroke="#1b1b1b" stroke-width="1.4" fill="none" class="rs-flap" style="animation-delay:${i * .15}s"/>`).join('')}</g>`; },
  cloud(x, y, s, d) { return `<g class="rs-drift" style="animation-duration:${d}s"><g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".85"><ellipse cx="0" cy="0" rx="22" ry="9"/><ellipse cx="14" cy="-6" rx="14" ry="9"/><ellipse cx="-12" cy="-4" rx="11" ry="7"/></g></g>`; },
  scene(k) {
    const sky = (a, b) => `<defs><linearGradient id="rsSky${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="160" fill="url(#rsSky${k})"/>`;
    const wave = (y, c, dur, op = 1) => `<g class="rs-wave" style="animation-duration:${dur}s"><path d="M0 ${y} ${Array.from({ length: 17 }, (_, i) => `q 25 -7 50 0`).join(' ')} V 170 H 0 Z" fill="${c}" opacity="${op}"/></g>`;
    const S = {
      wave: () => sky('#7ec8e3', '#fde7c4') + `<circle cx="320" cy="48" r="20" fill="#ffd36b" class="rs-glow"/>` + this.cloud(60, 30, 1, 38) + this.cloud(220, 22, .8, 52) +
        `<g transform="translate(250 30)">${this.birds()}</g>` + wave(98, '#3aa6c9', 9) + wave(106, '#2b8db3', 6, .9) + wave(114, '#bfe6f2', 4, .55) +
        `<path d="M0 126 Q 200 112 400 126 V160 H0Z" fill="#f2d39b"/>` + this.palm(60, 132, 1.1, 0) + this.palm(100, 138, .8, .7) + this.palm(355, 136, .95, .3),
      mountain: () => sky('#9fc5e8', '#e9f1f7') + this.cloud(80, 34, 1, 44) + this.cloud(280, 26, .9, 60) +
        `<path d="M-10 120 L70 48 L120 92 L180 30 L250 100 L310 52 L410 118 V160 H-10Z" fill="#7d8ea3"/><path d="M70 48 L84 61 L76 60 L62 62Z M180 30 L196 46 L184 44 L168 48Z M310 52 L326 66 L314 64 L300 67Z" fill="#fff"/>
        <path d="M-10 132 Q 100 104 200 128 T 410 124 V160 H-10Z" fill="#3e6b4f"/>` + [30, 70, 120, 280, 330, 370].map((x, i) => this.pine(x, 140 + (i % 2) * 6, .8 + (i % 3) * .15, i * .4)).join('') +
        `<g class="rs-snow">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 37) % 400}" cy="${(i * 23) % 150}" r="${1 + (i % 3) * .5}" fill="#fff" opacity=".9"/>`).join('')}</g>`,
      palace: () => sky('#f6a65b', '#fde3b0') + `<circle cx="300" cy="62" r="24" fill="#ffe08a" class="rs-glow"/>` + `<g transform="translate(40 34)">${this.birds(4)}</g>` +
        `<g fill="#7a3b2e"><rect x="90" y="80" width="220" height="60"/><rect x="120" y="62" width="40" height="20"/><rect x="240" y="62" width="40" height="20"/><path d="M180 80 q 20 -46 40 0z"/><path d="M120 62 q 20 -26 40 0z M240 62 q 20 -26 40 0z"/>
        ${[105, 135, 165, 195, 225, 255, 285].map(x => `<rect x="${x}" y="100" width="12" height="22" rx="6" fill="#f3c98b"/>`).join('')}</g>
        <line x1="200" y1="34" x2="200" y2="14" stroke="#4a2418" stroke-width="2"/><path class="rs-flag" d="M200 14 h22 l-5 5 l5 5 h-22z" fill="#e2483d"/>
        <line x1="140" y1="36" x2="140" y2="22" stroke="#4a2418" stroke-width="2"/><path class="rs-flag" style="animation-delay:.4s" d="M140 22 h16 l-4 4 l4 4 h-16z" fill="#f0a531"/>
        <path d="M0 140 H400 V160 H0Z" fill="#c98b4f"/>`,
      temple: () => sky('#ffcf8a', '#fff3d6') + `<g class="rs-rays" style="transform-origin:200px 60px">${Array.from({ length: 12 }, (_, i) => `<rect x="198" y="-40" width="4" height="100" fill="#ffd27a" opacity=".35" transform="rotate(${i * 30} 200 60)"/>`).join('')}</g><circle cx="200" cy="60" r="18" fill="#ffb347"/>` +
        `<g transform="translate(290 30)">${this.birds()}</g><g fill="#8a4b2a"><path d="M150 140 V96 h100 V140z"/><path d="M168 96 L200 40 L232 96z"/><path d="M128 140 V110 h30 V140z M242 140 V110 h30 V140z"/><path d="M132 110 L143 92 L154 110z M246 110 L257 92 L268 110z"/></g>
        <line x1="200" y1="40" x2="200" y2="24" stroke="#5b2c16" stroke-width="2"/><path class="rs-flag" d="M200 24 h18 l-4 4 l4 4 h-18z" fill="#ff7a1a"/>
        <rect x="190" y="116" width="20" height="24" rx="10" fill="#3a1d0f"/>${[160, 240].map((x, i) => `<circle cx="${x}" cy="134" r="3" fill="#ffcc33" class="rs-flick" style="animation-delay:${i * .3}s"/>`).join('')}<path d="M0 140 H400 V160 H0Z" fill="#d9a066"/>`,
      boat: () => sky('#89b8d6', '#f4d9b8') + `<path d="M-10 92 L60 50 L120 84 L190 40 L260 86 L330 54 L410 90 V110 H-10Z" fill="#6f879c" opacity=".8"/><path d="M190 40 L202 52 L192 50 L180 54Z M60 50 L70 59 L62 58 L52 61Z" fill="#fff"/>` + this.cloud(300, 26, .9, 50) +
        `<rect y="104" width="400" height="56" fill="#3f7fa3"/>` + Array.from({ length: 6 }, (_, i) => `<g class="rs-ripple" style="animation-delay:${i * .6}s"><path d="M${20 + i * 66} ${118 + (i % 3) * 12} h26" stroke="#bfe0f0" stroke-width="2" stroke-linecap="round"/></g>`).join('') +
        `<g class="rs-cross"><g class="rs-bob"><path d="M-40 120 q 40 14 80 0 l -8 -8 h -64z" fill="#7a2f22"/><path d="M-26 112 q 26 -22 52 0z" fill="#e8b04b"/><rect x="-24" y="105" width="48" height="7" fill="#b8452f"/><line x1="18" y1="112" x2="36" y2="132" stroke="#3a1d0f" stroke-width="2"/></g></g>` +
        [70, 150, 250, 330].map((x, i) => `<g class="rs-bob" style="animation-delay:${i * .5}s"><path d="M${x - 5} 142 h10 l-2 4 h-6z" fill="#8a4b2a"/><circle cx="${x}" cy="139" r="2.6" fill="#ffcc33" class="rs-flick" style="animation-delay:${i * .2}s"/></g>`).join(''),
      tea: () => sky('#bfe3c9', '#f3f7e6') + `<circle cx="320" cy="44" r="16" fill="#ffe08a" class="rs-glow"/>` + `<g transform="translate(60 30)">${this.birds()}</g>` +
        `<path d="M-10 96 Q 80 60 180 92 T 410 84 V160 H-10Z" fill="#5f9e5b"/><path d="M-10 118 Q 110 86 230 116 T 410 110 V160 H-10Z" fill="#3f7f43"/>` +
        Array.from({ length: 7 }, (_, i) => `<path d="M-10 ${124 + i * 6} Q 200 ${110 + i * 6} 410 ${122 + i * 6}" stroke="#2f6633" stroke-width="2" fill="none" opacity=".6"/>`).join('') +
        `<g class="rs-mist"><ellipse cx="80" cy="96" rx="90" ry="9" fill="#fff" opacity=".55"/><ellipse cx="300" cy="110" rx="110" ry="10" fill="#fff" opacity=".45"/></g>`,
      camel: () => sky('#f7b267', '#fde4b5') + `<circle cx="80" cy="54" r="24" fill="#fff1a8" class="rs-glow"/>` +
        `<path d="M-10 118 Q 90 92 200 116 T 410 110 V160 H-10Z" fill="#e0a25a"/><path d="M-10 136 Q 120 114 240 136 T 410 132 V160 H-10Z" fill="#c9843f"/>` +
        `<g class="rs-cross slow">${[0, 34, 68].map((dx, i) => `<g class="rs-bob" style="animation-delay:${i * .25}s" transform="translate(${-dx} 0)"><g fill="#6b3f1f"><path d="M0 104 q6 -14 14 -4 q6 -10 12 0 l6 -8 l4 2 l-4 10 q-2 6 -6 6 h-24 q-4 0 -2 -6z"/><rect x="2" y="108" width="2.5" height="14"/><rect x="9" y="108" width="2.5" height="14"/><rect x="18" y="108" width="2.5" height="14"/><rect x="25" y="108" width="2.5" height="14"/></g></g>`).join('')}</g>`,
      train: () => sky('#9cc9e6', '#eef5f9') + this.cloud(70, 32, 1, 40) + this.cloud(260, 24, .8, 56) +
        `<g fill="#8fa6ba">${[[20, 70], [50, 58], [80, 76], [300, 62], [330, 50], [360, 72]].map(([x, y]) => `<rect x="${x}" y="${y}" width="26" height="${120 - y}"/>`).join('')}</g>
        <path d="M0 120 H400" stroke="#6d4c35" stroke-width="5"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 50} 122 q25 22 50 0" stroke="#6d4c35" stroke-width="3" fill="none"/>`).join('')}
        <g class="rs-cross fast"><g class="rs-bob">${[0, 46, 92].map((dx, i) => `<g transform="translate(${-dx} 0)"><rect x="0" y="100" width="42" height="18" rx="4" fill="${i ? '#2f5d8c' : '#b8452f'}"/>${[6, 18, 30].map(w => `<rect x="${w}" y="104" width="7" height="6" fill="#fff6d8"/>`).join('')}<circle cx="9" cy="119" r="3" fill="#222"/><circle cx="33" cy="119" r="3" fill="#222"/></g>`).join('')}<g class="rs-smoke"><circle cx="38" cy="92" r="4" fill="#fff" opacity=".8"/></g></g></g>
        <path d="M0 140 H400 V160 H0Z" fill="#7fb07a"/>`
    };
    return `<svg class="rs" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(S[k] || S.train)()}</svg>`;
  },
  mount(root = document) {
    $$('[data-reel]', root).forEach(box => {
      if (box.dataset.reelDone) return; box.dataset.reelDone = '1';
      const reel = box.querySelector('.reel'); if (!reel) return;
      const kind = this.kind(box.dataset.reel);
      // no drawn animation: keep the card's colour until the real photo arrives
      if (typeof Explore === 'undefined') return;
      Explore.defs();
      Explore.destPhoto(box.dataset.reel).then(p => {
        if (!p || !box.isConnected) return;
        // still, DSLR-style photo (no motion)
        box.classList.add('has-reel'); reel.innerHTML = `<div class="lp still"><img class="lp-img" src="${Util.esc(p.src)}" alt="${Util.esc(p.place || box.dataset.reel)}" decoding="async"/><div class="lp-vig"></div></div>`;
        // credits live in the menu only
      }).catch(() => { });
    });
  }
};
