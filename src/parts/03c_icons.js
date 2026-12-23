/* =============================================================================
   OUTLINE ICONS instead of emoji.
   Extra outline icons + a converter that swaps the app's emoji for matching
   line icons wherever they appear (cards, buttons, weather, places, toasts…).
   Left alone on purpose: what people type in chat, and game play areas
   (e.g. Emoji Bounce, where the emoji are the game).
   ============================================================================= */
Object.assign(ICON_PATHS, {
  volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mountain: '<path d="M3 20l6-11 4 7 2-3 6 7z"/><path d="M7.4 12l1.6 1.4L10.6 12"/>',
  beach: '<path d="M12 4a9 9 0 019 8H3a9 9 0 019-8z"/><path d="M12 12v8M8 20h8"/>',
  palace: '<path d="M4 21V9l2-2 2 2v3h2V8l2-3 2 3v4h2V9l2-2 2 2v12z"/><path d="M10 21v-4a2 2 0 014 0v4"/>',
  temple: '<path d="M12 3l2 3h-4z"/><path d="M8 9h8l1 3H7z"/><path d="M6 12h12v9H6z"/><path d="M10 21v-4h4v4"/>',
  landmark: '<path d="M3 21h18M5 21V10h14v11M4 10l8-6 8 6"/><path d="M9 21v-6h6v6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4"/><path d="M12 13v4M9 20h6M10 17h4"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M9 3l3 7 3-7"/><path d="M12 13v4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  steps: '<path d="M7 4c2 0 3 2 3 4.5S9 13 7.5 13 5 11 5 8.5 5 4 7 4z"/><path d="M6 15.5h3v2a1.5 1.5 0 01-3 0z"/><path d="M17 8c2 0 2 4.5 1.5 7S16 18 15 17.5 14 14 14.5 12 15 8 17 8z"/>',
  cloud: '<path d="M7 18a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 1117 18z"/>',
  rain: '<path d="M7 15a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 1117 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  storm: '<path d="M7 15a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 1117 15z"/><path d="M12.5 15l-2 3.5h3l-2 3.5"/>',
  snow: '<path d="M7 15a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 1117 15z"/><path d="M8 18.5v.01M12 18.5v.01M16 18.5v.01M10 21.5v.01M14 21.5v.01"/>',
  fog: '<path d="M4 8h16M3 12h18M5 16h14M8 20h8"/>',
  partly: '<circle cx="9" cy="8" r="3"/><path d="M9 2.5v1M3.5 8h1M5 4l.7.7M13 4l-.7.7"/><path d="M9 20a3.5 3.5 0 010-7 4.5 4.5 0 018.6-1A3.5 3.5 0 1117.5 20z"/>',
  moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  party: '<path d="M4 20l4-11 7 7z"/><path d="M14 4l1 2M19 5l-2 2M20 10l-2 .5M11 3l-.5 2"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 2M5 4L3 6M19 4l2 2"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1 0 1.5-.8 1.5-1.6 0-1.2-1-1.4-1-2.4s.8-1.5 2-1.5H17a4 4 0 004-4c0-4.7-4-8.5-9-8.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M9 8.5h6M9 11.5h6M11 8.5c2.5 0 2.5 3 0 3l3.5 4"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 5v3M9 13v.01M15 13v.01M9.5 16h5"/><circle cx="12" cy="4" r="1"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  lamp: '<path d="M3 13h18c0 3.5-4 6-9 6s-9-2.5-9-6z"/><path d="M12 13c-2-2-1-4 0-7 1 3 2 5 0 7z"/>',
  train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12M9 14v.01M15 14v.01M9 21l1.5-4M15 21l-1.5-4"/>',
  plane: '<path d="M21 4L3 11l7 2.5L12.5 21z"/><path d="M10 13.5L21 4"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19l8-8"/>',
  tree: '<path d="M12 3l6 8h-3l4 5H5l4-5H6z"/><path d="M12 16v5"/>',
  waves: '<path d="M3 11c3 0 3-3 6-3s3 3 6 3 3-3 6-3"/><path d="M3 17c3 0 3-3 6-3s3 3 6 3 3-3 6-3"/>',
  palm: '<path d="M12 21V11"/><path d="M12 11C10 7 6 7 4 9M12 11c2-4 6-4 8-2M12 11c-1-4-4-6-7-6M12 11c1-4 4-6 7-6"/><path d="M5 21h14"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5z"/><path d="M16 11h2a2 2 0 010 4h-2"/><path d="M8 3v3M11 3v3"/>',
  scissors: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5L20 18M8 16.5L20 6"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="M10 21l2.5-6 2.5 2.5V21M8 12l3-4.5 3.5 2.5 3 1M11 7.5l-1.5 6"/>',
  balloon: '<path d="M12 3a6 6 0 016 6c0 4-3 7-6 7s-6-3-6-7a6 6 0 016-6z"/><path d="M11 18h2l-1-2zM12 18c0 2-2 2-2 4"/>',
  snake: '<path d="M4 19c3 0 3-4 6-4s3 4 6 4 4-6 0-8-6-1-6-4 4-3 6-2"/><path d="M17 4.5v.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  food: '<circle cx="12" cy="13" r="6"/><path d="M3 4v6M5 4v6M3 10a1 1 0 002 0M4 10v10M21 4c-2 1-2 4-2 7h2v9"/>',
  sunrise: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 4v4M5 9l2 2M19 9l-2 2M9 21h6"/>',
  fire: '<path d="M12 21c-4 0-7-3-7-7 0-4 4-6 4-10 2 1 5 4 5 7 1-1 1.5-2 1.5-3C18 10 19 12 19 14c0 4-3 7-7 7z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  speaker: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M16 9a4 4 0 010 6M19 7a7 7 0 010 10"/>',
  mute: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  megaphone: '<path d="M4 10v4l12 5V5z"/><path d="M8 15v4a1.5 1.5 0 003 0v-3M19 10v4"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  warning: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
  pawn: '<circle cx="12" cy="7" r="3"/><path d="M9 11h6M10.3 11c0 3-1 4.700-2.300 6.500h8C14.700 15.700 13.700 14 13.700 11M6.500 20.500h11M8 17.500l-1.500 3M16 17.500l1.500 3"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9v.01M15 9v.01M12 12v.01M9 15v.01M15 15v.01"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v4M9 21h6"/>',
  mask: '<path d="M4 5h16v6a8 8 0 01-16 0z"/><path d="M8 10h2M14 10h2M9 15c2 1.5 4 1.5 6 0"/>',
  cards: '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M5 6v13a2 2 0 002 2h9"/>',
  bottle: '<path d="M10 3h4v4l2 3v10a1 1 0 01-1 1H9a1 1 0 01-1-1V10l2-3z"/><path d="M8 13h8"/>',
  paw: '<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="17" cy="9" r="1.6"/><path d="M12 12c-3 0-5 3-5 5.5 0 2 2 2.5 5 2.5s5-.5 5-2.5c0-2.5-2-5.5-5-5.5z"/>',
  flower: '<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10 3 12 3s2 3 0 6.5M14.5 12c3.5-2 6.5-2 6.5 0s-3 2-6.5 0M12 14.5c2 3.5 2 6.5 0 6.5s-2-3 0-6.5M9.5 12C6 14 3 14 3 12s3-2 6.5 0"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>',
  wheel: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7"/>',
  boat: '<path d="M3 14h18l-3 5H6z"/><path d="M12 14V4l6 7h-6"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c2 2 5 2 7 0M9 9.5v.01M15 9.5v.01"/>',
  pray: '<path d="M12 4l-3 7v5l-3 4h12l-3-4v-5z"/><path d="M12 4v12"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z"/>'
});

const Emo = {
  MAP: {
    '🏔': 'mountain', '⛰': 'mountain', '🗻': 'mountain', '🕳': 'mountain', '🏖': 'beach', '⛱': 'beach', '🏝': 'palm', '🌴': 'palm',
    '🏰': 'palace', '🏯': 'palace', '🛕': 'temple', '🏛': 'landmark', '🕌': 'landmark', '⛪': 'landmark', '🕍': 'landmark', '🗽': 'landmark', '🏟': 'landmark',
    '🧭': 'compass', '🏆': 'trophy', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal', '🎖': 'medal', '🏅': 'medal',
    '💬': 'chat', '🗨': 'chat', '🎁': 'gift', '❤': 'heart', '💛': 'heart', '💙': 'heart', '🧡': 'heart', '💖': 'heart', '💕': 'heart', '🥾': 'steps', '👣': 'steps', '🚶': 'walk', '🏃': 'walk',
    '☀': 'sun', '🌞': 'sun', '😎': 'sun', '🌤': 'partly', '⛅': 'partly', '🌥': 'partly', '🌦': 'rain', '☁': 'cloud', '🌧': 'rain', '☔': 'rain', '⛈': 'storm', '🌩': 'storm', '🌨': 'snow', '❄': 'snow', '☃': 'snow', '🌫': 'fog', '🌙': 'moon', '🌛': 'moon', '🌜': 'moon',
    '🌄': 'sunrise', '🌅': 'sunrise', '🌇': 'sunrise', '🎉': 'party', '🎊': 'party', '🥳': 'party', '🎡': 'party', '✨': 'sparkle', '⭐': 'star', '🌟': 'star', '💫': 'sparkle',
    '🧾': 'receipt', '⏰': 'alarm', '⏱': 'clock', '⏲': 'clock', '🕒': 'clock', '⌛': 'hourglass', '⏳': 'hourglass', '🏁': 'flag', '🚩': 'flag', '🎨': 'palette', '🖌': 'palette',
    '💰': 'money', '💸': 'money', '💵': 'money', '🪙': 'coin', '🤖': 'robot', '🪔': 'lamp', '🕯': 'lamp', '🚂': 'train', '🚆': 'train', '🚄': 'train', '🚌': 'car', '🚕': 'car', '🚗': 'car', '🛺': 'car', '🚙': 'car', '🏍': 'car', '✈': 'plane', '🛫': 'plane',
    '🍃': 'leaf', '🌿': 'leaf', '🌾': 'leaf', '🪶': 'leaf', '🍂': 'leaf', '🌳': 'tree', '🌲': 'tree', '🏞': 'tree', '🌊': 'waves', '☕': 'coffee', '🍵': 'coffee', '✂': 'scissors', '🎬': 'film', '🎥': 'film', '📽': 'film',
    '🎈': 'balloon', '🐍': 'snake', '🔒': 'lock', '🔐': 'lock', '🍽': 'food', '🍛': 'food', '🍲': 'food', '🍜': 'food', '🥘': 'food', '🔥': 'fire', '🌐': 'globe', '🌍': 'globe', '🌏': 'globe',
    '🔊': 'speaker', '🔈': 'speaker', '🔉': 'speaker', '🔇': 'mute', '📣': 'megaphone', '📢': 'megaphone', '🗺': 'map', '⚠': 'warning', '🎲': 'dice', '♟': 'pawn', '🎤': 'mic', '🎭': 'mask', '🃏': 'cards', '🍾': 'bottle',
    '🦁': 'paw', '🐅': 'paw', '🐯': 'paw', '🐘': 'paw', '🐠': 'paw', '🐢': 'paw', '🐇': 'paw', '🐒': 'paw', '🦚': 'paw', '🌸': 'flower', '🌺': 'flower', '🌼': 'flower', '💧': 'drop', '☸': 'wheel', '🛶': 'boat', '⛵': 'boat', '🚤': 'boat',
    '🙏': 'pray', '🧘': 'user', '🕵': 'user', '👤': 'user', '👥': 'users', '👨‍👩‍👧': 'users', '👑': 'crown', '💡': 'bulb', '😊': 'smile', '🙂': 'smile', '😄': 'smile',
    '📍': 'pin', '📌': 'pin', '📸': 'camera', '📷': 'camera', '🖼': 'image', '🎟': 'ticket', '🎫': 'ticket', '🧳': 'bag', '🎒': 'backpack', '🛍': 'bag', '🏨': 'bed', '🛏': 'bed', '🔔': 'bell', '💌': 'mail', '✉': 'mail', '📩': 'mail', '📧': 'mail',
    '✅': 'check', '✔': 'check', '📖': 'book', '📚': 'book', '📕': 'book', '🎮': 'game', '🕹': 'game', '📅': 'cal', '📆': 'cal', '🗓': 'cal', '📱': 'phone', '📞': 'phone', '🔗': 'link', '⚙': 'settings', '🛡': 'shield', '💼': 'bag', '👛': 'wallet', '💳': 'wallet',
    '🔎': 'search', '🔍': 'search', '✏': 'edit', '📝': 'edit', '🗑': 'trash', '🏠': 'door', '🚪': 'door'
  },
  re: null,
  build() {
    const keys = Object.keys(this.MAP).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    this.re = new RegExp('(' + keys.join('|') + ')\\uFE0F?', 'gu');
  },
  skip(el) {
    if (!el || !el.closest) return true;
    if (el.closest('script,style,textarea,input,[contenteditable],[data-emoji="keep"],#gArea,.bouncer,.ghost-edit')) return true;
    // what people type in chat stays as they wrote it (app notices, scores and alerts get icons)
    const bub = el.closest('.bub'); if (bub && !bub.closest('.msg.sys') && !bub.classList.contains('score') && !bub.classList.contains('alert')) return true;
    return false;
  },
  svg(name) {
    if (!ICON_PATHS[name]) name = 'sparkle';
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'i ei'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICON_PATHS[name]; return s;
  },
  swapText(t) {
    const v = t.nodeValue; if (!v || !this.re.test(v)) return; this.re.lastIndex = 0;
    if (this.skip(t.parentElement)) return;
    const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = this.re.exec(v))) {
      if (m.index > last) frag.append(v.slice(last, m.index));
      frag.append(this.svg(this.MAP[m[1]]));
      last = m.index + m[0].length;
    }
    if (last < v.length) frag.append(v.slice(last));
    t.replaceWith(frag);
  },
  scan(root) {
    if (!root) return;
    if (root.nodeType === 3) return this.swapText(root);
    if (root.nodeType !== 1 || this.skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(t => this.swapText(t));
  },
  init() {
    if (!ICON_PATHS.search) ICON_PATHS.search = '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>';
    this.build();
    let q = new Set(), sched = false;
    const run = () => { sched = false; const l = [...q]; q = new Set(); l.forEach(n => n.isConnected && this.scan(n)); };
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') q.add(m.target);
        else m.addedNodes.forEach(n => q.add(n));
      }
      if (!sched && q.size) { sched = true; queueMicrotask(run); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    this.scan(document.body);
  }
};
Emo.init();
