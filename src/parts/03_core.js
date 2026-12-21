<script>
'use strict';
/* =============================================================================
   ENVELORA — JavaScript
   Module map (all plain objects, no framework):
     CONFIG ......... integration settings (Supabase / Razorpay placeholders)
     Util / Icons ... helpers, INR formatting, dates, SVG icons
     Store / KEYS ... localStorage wrapper with account-scoped keys
     Nav ............ History-API screen stack (Android back button support)
     UI ............. toast, confirm dialog, bottom sheet, tap-twice confirm
     DATA ........... Indian destination guides, packing defaults, game content
     Auth ........... login / OTP / accounts / guest-trip transfer
     Trips .......... trip model + persistence
     Planner ........ trip planner overlay (Day Plan, Packing, Expenses, Group, Guide)
     Expenses ....... split + settlement maths
     Payments ....... Razorpay placeholder + clearly simulated preview checkout
     Clans .......... clan model, roles, permissions, invites, capacity
     Chat ........... clan group chat, Today card, Live location, Photos
     Alerts ......... reminders, browser notifications, chime, calendar links
     Games .......... six playable game prototypes
     Home / Intro ... home screen + cinematic opening
   ============================================================================= */

/* -----------------------------------------------------------------------------
   CONFIG — integration placeholders. NEVER put secret keys in frontend code.
   ----------------------------------------------------------------------------- */
const CONFIG = {
  appName: 'Envelora',
  beta: true,                         // FREE BETA: no payments. Set to false to start charging.
  listPrice: 39,                      // ₹39 × travellers × days (after beta)
  get pricePerPersonPerDay() { return this.beta ? 0 : this.listPrice; },
  demoOtp: '246810',                  // DEMO ONLY — remove when Supabase OTP is live
  maxCoLeaders: 2,
  supabase: {
    // >>> SUPABASE INTEGRATION POINT
    // url: 'https://YOUR-PROJECT.supabase.co',
    // anonKey: 'public-anon-key',     // anon key is public; RLS policies must protect data
    url: 'https://prwvljhkgcpxjxtobcuv.supabase.co',      // Mumbai (ap-south-1)
    relay: '',   // Cloudflare Worker URL (https://….workers.dev); when set, the app talks to it instead of supabase.co
    anonKey: 'sb_publishable_O1NHihsd7SPuPDvAqL9Rgw_R0lcU9Z4'   // public key; Row Level Security protects the data
  },
  razorpay: {
    // >>> RAZORPAY INTEGRATION POINT
    // keyId is the PUBLIC key id (rzp_live_xxx / rzp_test_xxx). The key SECRET lives
    // only on your server / Supabase Edge Function. Leave empty to run in PREVIEW mode.
    keyId: '',
    createOrderUrl: '/functions/v1/razorpay-create-order',   // server: creates order with secret
    verifyUrl: '/functions/v1/razorpay-verify-payment'       // server: verifies HMAC signature
  }
};

/* -----------------------------------------------------------------------------
   SUPABASE SCHEMA (planned) — for the future backend
   -----------------------------------------------------------------------------
   profiles        (id uuid pk = auth.users.id, name text, phone text, email text, avatar_url text, created_at)
   trips           (id uuid pk, owner_id uuid → profiles, destination text, origin text, start_date date, end_date date, traveller_count int, clan_id uuid null)
   trip_days       (id uuid pk, trip_id uuid → trips, day_index int, date date)
   itinerary_items (id uuid pk, trip_day_id uuid → trip_days, position int, time time, title text, place text, departure text, arrival text,
                    travel_mode text, pickup_point text, cab_time time, driver_name text, driver_phone text, vehicle_no text,
                    vehicle_name text, vehicle_type text, vehicle_color text, notes text, night_halt text, hotel text, check_in timestamptz, check_out timestamptz)
   clans           (id uuid pk, trip_id uuid → trips, name text, description text, photo_url text, capacity int, invite_token text unique, created_by uuid)
   clan_members    (clan_id uuid, profile_id uuid, role text check (role in ('leader','co_leader','member')), joined_at, pk(clan_id, profile_id))
   messages        (id uuid pk, clan_id uuid, sender_id uuid null, kind text ('text','system','score','alert','photo'), body text, created_at)  -- Realtime enabled
   expenses        (id uuid pk, trip_id uuid, title text, amount_paise bigint, paid_by uuid/traveller_id, created_at)
   expense_splits  (expense_id uuid, traveller_id uuid, share_paise bigint)
   packing_items   (id uuid pk, trip_id uuid, category text, label text, packed bool)
   photos          (id uuid pk, clan_id uuid, uploader_id uuid, storage_path text, created_at)   -- Supabase Storage bucket "clan-photos"
   notifications   (id uuid pk, profile_id uuid, clan_id uuid null, title text, fire_at timestamptz, sent bool)
   payments        (id uuid pk, clan_id uuid, razorpay_order_id text, razorpay_payment_id text, amount_paise bigint, purpose text, status text)
   RLS: members can read their clan rows; only leader/co-leaders mutate clan info; only leader edits itinerary.
   ----------------------------------------------------------------------------- */

/* -----------------------------------------------------------------------------
   UTIL
   ----------------------------------------------------------------------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const Util = {
  uid(p = 'id') { return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },
  token(n = 10) { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const a = new Uint32Array(n); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 1e9); a.forEach(v => s += c[v % c.length]); return s; },
  /** Safe address for src/href: base64 image/PDF data, blob:, or https. Anything else becomes ''. */
  url(u) {
    const s = String(u ?? '');
    if (/^data:(image\/(png|jpe?g|webp|gif)|application\/pdf);base64,[A-Za-z0-9+\/=\s]+$/i.test(s) || /^blob:https?:\/\/[^\s"'<>]+$/i.test(s) || /^blob:null\/[\w-]+$/i.test(s) || /^https:\/\/[^\s"<>\\]+$/i.test(s)) return this.esc(s);
    if (/^\/\/[^\s"<>\\]+$/.test(s)) return this.esc('https:' + s);
    return '';
  },
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  inr(n, dec) {
    const v = Number(n) || 0;
    const d = dec ?? (Math.round(v) === v ? 0 : 2);
    return '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  },
  pad(n) { return String(n).padStart(2, '0'); },
  /** Local YYYY-MM-DD */
  ymd(d) { d = new Date(d); return d.getFullYear() + '-' + Util.pad(d.getMonth() + 1) + '-' + Util.pad(d.getDate()); },
  parseYmd(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); },
  addDays(s, n) { const d = Util.parseYmd(s); d.setDate(d.getDate() + n); return Util.ymd(d); },
  daysBetween(a, b) { return Math.round((Util.parseYmd(b) - Util.parseYmd(a)) / 864e5); },
  fmtDate(s, o = { day: 'numeric', month: 'short' }) { return s ? Util.parseYmd(s).toLocaleDateString('en-IN', o) : ''; },
  fmtSpanPlain(a) { return Util.fmtSpan(a); },
  fmtSpan(a) { return a && a.time ? Util.fmtTime(a.time) + (a.timeEnd ? ' – ' + Util.fmtTime(a.timeEnd) : '') : '—'; },
  fmtTime(t) { if (!t) return '—'; const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return ((h % 12) || 12) + ':' + Util.pad(m) + ' ' + ap; },
  fmtClock(ts) { return new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); },
  fmtDT(ts) { return new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); },
  initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'; },
  hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; },
  avatar(name, cls = '') { const h = Util.hue(name); return `<span class="avatar ${cls}" style="background:linear-gradient(135deg,hsl(${h} 45% 42%),hsl(${(h + 40) % 360} 50% 30%))">${Util.esc(Util.initials(name))}</span>`; },
  normPhone(p) { let d = String(p || '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); if (d.length === 11 && d.startsWith('0')) d = d.slice(1); return d; },
  validPhone(p) { return /^[6-9]\d{9}$/.test(Util.normPhone(p)); },
  validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); },
  debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; },
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  pick(a) { return a[Math.floor(Math.random() * a.length)]; },
  clone(o) { return JSON.parse(JSON.stringify(o)); },
  /** Downscale an image file to a JPEG dataURL (keeps localStorage small). */
  imageToDataUrl(file, max = 640, q = .78) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = rej;
      fr.onload = () => {
        const img = new Image();
        img.onerror = rej;
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', q));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  },
  pickImage(accept = 'image/*') {
    return new Promise(res => {
      const inp = $('#filePick'); inp.value = ''; inp.accept = accept;
      inp.onchange = () => res(inp.files && inp.files[0] ? inp.files[0] : null);
      inp.click();
    });
  }
};

/* -----------------------------------------------------------------------------
   ICONS — hand-drawn inline SVG (stroke icons)
   ----------------------------------------------------------------------------- */
const ICON_PATHS = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2.3.6 4 2.3 4 5.2"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 00-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
  game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><circle cx="16" cy="11.5" r="1"/><circle cx="18.5" cy="14" r="1"/>',
  wallet: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20M16 15h2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4a1 1 0 00-1-1H4a1 1 0 00-1 1v11a1 1 0 001 1h4"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z"/><path d="M9 9.5c.3 2 2.2 4 4.5 4.6l1.2-1.2 1.8.8c-.2 1.3-1.3 2-2.6 1.8C10.9 15 8.6 12.6 8 9.6 7.8 8.4 8.6 7.3 9.8 7.1l.8 1.8z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 6l10 7 10-7"/>',
  sms: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  send: '<path d="M4 12l16-8-6 16-2-7z"/><path d="M12 13l8-9"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  car: '<path d="M3 16v-4l2-5h14l2 5v4"/><path d="M3 12h18"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/>',
  bed: '<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 00-3-3h-8v5"/><circle cx="6.5" cy="11" r="1.6"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  backpack: '<path d="M5 11a7 7 0 0114 0v8a2 2 0 01-2 2H7a2 2 0 01-2-2z"/><path d="M9.5 5V4.5a2.5 2.5 0 015 0V5"/><path d="M8.5 14h7v4h-7z"/><path d="M8.5 16h7"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 000-7H8a3.5 3.5 0 010-7h8"/>',
  book: '<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/>',
  ticket: '<path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
  logout: '<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l-5-5 5-5M5 12h11"/>',
  login: '<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  link: '<path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1"/><path d="M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 005 5L15 12l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>',
  sort: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  restart: '<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>',
  door: '<path d="M14 3H6v18h8"/><path d="M14 3l6 2v16l-6-2zM10 12h.01"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>'
};
/* BRAND: the logo's envelope-flap "V" with its seal dot, and the full wordmark. */
const Brand = {
  V: '<svg class="vmark" viewBox="0 0 44 50" aria-hidden="true"><path d="M4 6 L22 42" stroke-width="1.5"/><path d="M40 4 L22 42" stroke-width="2.6"/><circle cx="22" cy="45.5" r="3.4"/></svg>',
  wordmark() { return 'EN' + this.V + 'ELORA'; },
  seal(size, mini) { return `<span class="seal${mini ? ' mini' : ''}"${size ? ` style="--s:${size}px"` : ''}>${this.V}</span>`; },
  mount(root = document) { $$('[data-brand]', root).forEach(e => e.innerHTML = this.wordmark()); $$('[data-vmark]', root).forEach(e => e.innerHTML = this.V); }
};
function icon(n, cls = '') { return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[n] || ''}</svg>`; }

/* Simple stamp illustrations (original line art) */
const STAMP_ART = {
  mountain: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M4 40l13-20 7 10 6-8 14 18z" fill="#D4B26A33"/><path d="M14 25l3-5 3 4"/><circle cx="36" cy="12" r="4" fill="#D4B26A"/></svg>',
  palace: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M8 40V24h32v16M14 24v-6a10 10 0 0120 0v6" fill="#D4B26A33"/><path d="M24 8V4M20 40v-8a4 4 0 018 0v8M4 40h40"/><circle cx="12" cy="20" r="2"/><circle cx="36" cy="20" r="2"/></svg>',
  wave: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><circle cx="34" cy="14" r="6" fill="#D4B26A"/><path d="M4 30c5-5 9-5 14 0s9 5 14 0 9-5 12-2M4 38c5-5 9-5 14 0s9 5 14 0 9-5 12-2"/><path d="M12 26V12l8 6"/></svg>',
  temple: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M24 4l6 12H18z" fill="#D4B26A55"/><path d="M14 16h20v6H14zM16 22v18M32 22v18M22 22v18M26 22v18M8 40h32"/></svg>',
  boat: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M6 30h36l-6 8H12z" fill="#D4B26A44"/><path d="M24 30V8l12 18H24M24 12l-10 14h10"/><path d="M4 42c4-2 8-2 12 0s8 2 12 0 8-2 12 0"/></svg>',
  tea: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M4 36c8-10 16-14 22-14s12 4 18 10" /><path d="M4 42c10-8 22-10 40-4"/><path d="M14 22c0-6 4-10 10-12M26 18c2-4 6-6 10-6" /><circle cx="36" cy="10" r="3" fill="#D4B26A"/></svg>',
  train: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><rect x="12" y="8" width="24" height="26" rx="5" fill="#D4B26A33"/><path d="M12 22h24M18 14h12"/><circle cx="18" cy="28" r="2"/><circle cx="30" cy="28" r="2"/><path d="M16 34l-4 8M32 34l4 8M14 40h20"/></svg>',
  camel: '<svg viewBox="0 0 48 48" fill="none" stroke="#0D1B2A" stroke-width="1.6"><path d="M8 18l4-4 3 3v8c3-6 7-8 10-4 2-4 6-4 9 1 2 3 2 6 2 9v11M16 25v15M22 28v12M34 30v10" /><path d="M4 42h40"/><circle cx="38" cy="10" r="4" fill="#D4B26A"/></svg>'
};

/* -----------------------------------------------------------------------------
   STORE — localStorage wrapper. Account-scoped keys keep data separate per user.
   ----------------------------------------------------------------------------- */
const KEYS = {
  accounts: 'envelora.v1.accounts',
  session: 'envelora.v1.session',                       // { id, at } — keeps you logged in on this device                     // { [accountId]: profile }
  guestTrip: 'envelora.v1.guest.trip',                  // trip drafted before login
  acct: (id, k) => `envelora.v1.acct.${id}.${k}`,      // per-account: trip, clans, reminders
  clan: id => `envelora.v1.clan.${id}`                  // shared clan record (simulated backend row)
};
const Store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { UI.toast('Browser storage is full — remove some photos and try again.', 'err'); return false; }
  },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};

/* -----------------------------------------------------------------------------
   NAV — every overlay/sheet pushes a history entry so the Android/browser back
   button closes the top-most screen instead of leaving the site.
   ----------------------------------------------------------------------------- */
const Nav = {
  stack: [],            // [{ id, close() }]
  pending: [],          // callbacks to run after a back navigation settles
  open(id, close) {
    this.stack.push({ id, close });
    history.pushState({ envDepth: this.stack.length }, '');
  },
  top() { return this.stack[this.stack.length - 1]; },
  has(id) { return this.stack.some(s => s.id === id); },
  /** Go back one screen; optional cb runs once the screen is closed. */
  back(cb) {
    if (!this.stack.length) { cb && cb(); return; }
    if (cb) this.pending.push(cb);
    history.back();
  },
  /** Close every overlay and return to home. */
  home(cb) {
    const n = this.stack.length;
    if (!n) { cb && cb(); return; }
    if (cb) this.pending.push(cb);
    history.go(-n);
  },
  /** Close screens until `id` is on top (or stack empty). */
  backTo(id, cb) {
    const idx = this.stack.map(s => s.id).lastIndexOf(id);
    const n = idx < 0 ? this.stack.length : this.stack.length - 1 - idx;
    if (!n) { cb && cb(); return; }
    if (cb) this.pending.push(cb);
    history.go(-n);
  },
  onPop(e) {
    const depth = (e.state && e.state.envDepth) || 0;
    while (this.stack.length > depth) { const s = this.stack.pop(); try { s.close(); } catch (err) { console.error(err); } }
    const cbs = this.pending.splice(0);
    cbs.forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
  }
};
window.addEventListener('popstate', e => Nav.onPop(e));

/* -----------------------------------------------------------------------------
   UI — toasts, confirm dialog, sheet, overlays, tap-twice confirmation
   ----------------------------------------------------------------------------- */
const UI = {
  toast(msg, type = 'ok', ms = 2800) {
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = (type === 'err' ? icon('info') : type === 'ok' ? icon('check') : icon('bell')) + `<span>${Util.esc(msg)}</span>`;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
  },
  /** Promise-based confirm dialog for destructive actions. */
  confirm(title, msg = '', { ok = 'Confirm', danger = true, cancel = 'Cancel' } = {}) {
    return new Promise(res => {
      const d = document.createElement('div');
      d.className = 'dialog';
      d.innerHTML = `<div class="box" role="alertdialog"><h3>${Util.esc(title)}</h3><p class="hint" style="font-size:.9rem">${Util.esc(msg)}</p>
        <div class="acts"><button class="btn ghost" data-a="0">${Util.esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'gold'}" data-a="1">${Util.esc(ok)}</button></div></div>`;
      d.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b || e.target === d) { d.remove(); res(b ? b.dataset.a === '1' : false); } });
      document.body.appendChild(d);
      $('[data-a="1"]', d).focus();
    });
  },
  /** Open a full-screen overlay and register it with Nav. */
  openOverlay(id, onClose) {
    const el = document.getElementById(id);
    if (Nav.has(id)) return el;
    // Newest screen always sits on top of the ones already open (stays below sheets/dialogs).
    el.style.zIndex = 50 + Math.min(19, document.querySelectorAll('.overlay.open').length);
    el.classList.add('open');
    document.body.classList.add('lock');
    Nav.open(id, () => { el.classList.remove('open'); onClose && onClose(); UI.syncLock(); });
    return el;
  },
  syncLock() {
    const any = $$('.overlay.open').length || $('#sheet').classList.contains('open') || !$('#intro').classList.contains('gone');
    document.body.classList.toggle('lock', !!any);
  },
  /** Bottom sheet (modal). Re-opening while open replaces its content. */
  sheet(title, html, onMount, onClose) {
    const sh = $('#sheet'); sh.classList.remove('sl-dark');   // a sealed-trip sheet adds it back in onMount
    $('#sheetTitle').textContent = title;
    const body = $('#sheetBody');
    body.innerHTML = html;
    body.scrollTop = 0;
    UI._sheetClose = onClose;
    if (!Nav.has('sheet')) {
      sh.classList.add('open'); $('#scrim').classList.add('open'); document.body.classList.add('lock');
      Nav.open('sheet', () => {
        sh.classList.remove('open'); $('#scrim').classList.remove('open');
        const fn = UI._sheetClose; UI._sheetClose = null; fn && fn();
        setTimeout(() => { if (!sh.classList.contains('open')) body.innerHTML = ''; }, 400);
        UI.syncLock();
      });
    }
    onMount && onMount(body);
    return body;
  },
  closeSheet(cb) { if (Nav.top() && Nav.top().id === 'sheet') Nav.back(cb); else cb && cb(); },
  /** Tap-twice confirmation for sensitive actions (role/member changes). */
  armed(btn, fn, label = 'Tap again to confirm') {
    if (btn.classList.contains('armed')) {
      clearTimeout(btn._armT); btn.classList.remove('armed'); btn.innerHTML = btn._orig; fn(); return;
    }
    $$('.btn.armed').forEach(b => { clearTimeout(b._armT); b.classList.remove('armed'); b.innerHTML = b._orig; });
    btn._orig = btn.innerHTML; btn.classList.add('armed'); btn.textContent = label;
    btn._armT = setTimeout(() => { btn.classList.remove('armed'); btn.innerHTML = btn._orig; }, 3500);
  },
  /** Loading state helper for buttons */
  busy(btn, on, text) {
    if (on) { btn._txt = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner" style="width:18px;height:18px;border-width:2px"></span> ${Util.esc(text || 'Please wait…')}`; }
    else { btn.disabled = false; if (btn._txt != null) btn.innerHTML = btn._txt; }
  }
};
/* Autocomplete — custom suggestion list (replaces <datalist>, which renders badly in
   some Android browsers / in-app webviews). Tap, mouse and keyboard friendly. */
const Autocomplete = {
  /** items: [{ v, alias, meta, key }]. Shows popular items on focus, matches names and old names,
      and always offers the typed text so any place can be entered. */
  attach(input, list, items, popular = []) {
    let shown = [], active = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; };
    const pick = v => { input.value = v; close(); input.dispatchEvent(new Event('change', { bubbles: true })); };
    const mark = (txt, q) => q ? Util.esc(txt).replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'), '<b>$1</b>') : Util.esc(txt);
    const draw = () => {
      const raw = input.value.trim(), q = raw.toLowerCase();
      if (!q) shown = popular.slice(0, 8);
      else {
        const starts = items.filter(i => i.v.toLowerCase().startsWith(q) || (i.alias && i.alias.toLowerCase().startsWith(q)));
        starts.sort((x, y) => (popular.includes(x) ? 0 : 1) - (popular.includes(y) ? 0 : 1));   // well-known places first
        const has = items.filter(i => !starts.includes(i) && (i.key.includes(q)));
        shown = [...starts, ...has].slice(0, 8);
        if (!shown.some(i => i.v.toLowerCase() === q)) shown.push({ v: raw, free: true });
      }
      if (!shown.length) return close();
      list.innerHTML = shown.map((it, i) => it.free
        ? `<li role="option" id="${list.id}-${i}" class="free ${i === active ? 'on' : ''}" data-i="${i}">${icon('plus', 'sm')}<span>Use “${Util.esc(it.v)}”</span></li>`
        : `<li role="option" id="${list.id}-${i}" class="${i === active ? 'on' : ''}" data-i="${i}">${icon('pin', 'sm')}<span>${mark(it.v, q)}${it.alias ? ` <em>(${mark(it.alias, q)})</em>` : ''}</span>${it.meta ? `<small>${Util.esc(it.meta)}</small>` : ''}</li>`).join('');
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
    };
    input.addEventListener('input', () => { active = -1; draw(); });
    input.addEventListener('focus', draw);
    let pressing = false;
    input.addEventListener('blur', () => setTimeout(() => { if (!pressing) close(); }, 250));
    input.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; draw(); input.setAttribute('aria-activedescendant', list.id + '-' + active); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(shown[active].v); }
      else if (e.key === 'Escape') close();
    });
    // Choose on the finished tap ("click"), never on finger-down. Phones send the click after the
    // finger lifts; if the list had already closed, that click would land on whatever lay underneath
    // (a place chip, the next field, a date box). pointerdown/mousedown only keep focus in the input.
    const hold = e => { if (e.target.closest('li')) { e.preventDefault(); pressing = true; clearTimeout(list._pt); list._pt = setTimeout(() => { pressing = false; }, 800); } };
    list.addEventListener('pointerdown', hold);
    list.addEventListener('mousedown', hold);
    list.addEventListener('click', e => {
      const li = e.target.closest('li'); if (!li) return;
      e.preventDefault(); pressing = false;
      Autocomplete.guardUntil = Date.now() + 450;           // ignore a stray tap right after choosing
      pick(shown[+li.dataset.i].v);
    });
  }
};
// Swallow a "ghost" tap that reaches the page just after a suggestion was chosen.
['click', 'pointerdown', 'mousedown', 'touchend'].forEach(t => document.addEventListener(t, e => {
  if (Date.now() < (Autocomplete.guardUntil || 0) && !e.target.closest('.ac-list')) { e.preventDefault(); e.stopPropagation(); }
}, true));

// Any element with [data-nav-back] closes the top screen.
document.addEventListener('click', e => { if (e.target.closest('[data-nav-back]')) Nav.back(); });
$('#scrim').addEventListener('click', () => UI.closeSheet());

/** Policies page (Privacy, Terms, Refunds, Delivery, Contact) */
const CONSENT_VERSION = '2026-11-25'; // bump when the Privacy Policy changes in an important way
const LEGAL = 'https://alokmeher098.github.io/Travel/envelora/legal.html';

/* =============================================================================
   TRACK — the live from–to tracker (start · moving dot · end), used everywhere
   ============================================================================= */
const Track = {
  ts(date, hm) { if (!date || !hm) return 0; const d = Util.parseYmd(date); const [h, m] = hm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); },
  attrs(a, date) { return `data-s="${this.ts(date, a.time)}" data-e="${this.ts(date, a.timeEnd)}"`; },
  /** vertical: start on top, end at the bottom (for lists) */
  col(a, date) {
    if (!(a.time && a.timeEnd)) return `<span class="t">${Util.fmtSpan(a)}</span>`;
    return `<span class="t trk trk-col" ${this.attrs(a, date)}><span class="trk-t">${Util.fmtTime(a.time)}</span><span class="trk-line"><i class="trk-fill"></i><i class="trk-dot"></i></span><span class="trk-t end">${Util.fmtTime(a.timeEnd)}</span></span>`;
  },
  /** horizontal: start · line with the dot · end (for the "now / next up" box) */
  bar(a, date) {
    if (!(a.time && a.timeEnd)) return '';
    return `<div class="trk trk-bar" ${this.attrs(a, date)}><span class="trk-t">${Util.fmtTime(a.time)}</span><span class="trk-line"><i class="trk-fill"></i><i class="trk-dot"></i></span><span class="trk-t end">${Util.fmtTime(a.timeEnd)}</span></div>`;
  },
  tick(root = document) {
    const now = Date.now();
    root.querySelectorAll('.trk').forEach(el => {
      const s = +el.dataset.s, e = +el.dataset.e; if (!s || !e || e <= s) return;
      el.style.setProperty('--p', Math.max(0, Math.min(1, (now - s) / (e - s))).toFixed(4));
      el.classList.toggle('live', now >= s && now < e); el.classList.toggle('done', now >= e);
    });
  }
};
setInterval(() => { if (!document.hidden) Track.tick(document); }, 20000);
