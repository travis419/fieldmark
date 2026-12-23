// Purrdex: spot an animal, snap it, collect it.
// Plain script, no build step. Backend is Supabase (see ../supabase/schema.sql):
//   profiles, sightings, sighting_notes, friendships, messages, secret_messages tables;
//   photos + avatars storage buckets; "identify" edge function for animal ID.
{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
try { if (localStorage.getItem('fm-night') === '1') { document.documentElement.classList.add('night'); const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', '#1C1D15'); } } catch {}
const CFG = window.FIELDMARK_CONFIG || {};
const configured = /^https:\/\/.+/.test(CFG.supabaseUrl || '') && CFG.supabaseKey && !/PASTE/.test(CFG.supabaseKey + CFG.supabaseUrl);
// A password reset link opens the app with type=recovery in the address (or a one-time code, if this phone asked for the reset).
let RECOVERY = /type=recovery/.test(location.hash + location.search);
try { const asked = +localStorage.getItem('fm-reset-at') || 0; if (!RECOVERY && /[?&]code=/.test(location.search) && Date.now() - asked < 24 * 3600 * 1000) RECOVERY = true; } catch {}
const sb = configured && window.supabase ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

// ---------- icons ----------
const sv = (p, size = 24, sw = 1.8, col = 'currentColor') => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z"/><path d="M5 19l8-8"/>',
  paw: '<path d="M12 12.5c2.6 0 4.5 2.2 4.5 4.3 0 1.6-1.4 2.5-2.8 2.2-.7-.2-1.1-.4-1.7-.4s-1 .2-1.7.4c-1.4.3-2.8-.6-2.8-2.2 0-2.1 1.9-4.3 4.5-4.3z"/><circle cx="6.3" cy="10.8" r="1.7"/><circle cx="9.7" cy="7.2" r="1.7"/><circle cx="14.3" cy="7.2" r="1.7"/><circle cx="17.7" cy="10.8" r="1.7"/>',
  birds: '<path d="M3 10c1.8-1.8 3.8-1.8 5.3 0 1.5-1.8 3.5-1.8 5.3 0"/><path d="M10.4 16.5c1.8-1.8 3.8-1.8 5.3 0 1.5-1.8 3.5-1.8 5.3 0"/>',
  sprout: '<path d="M12 20v-7.5"/><path d="M12 12.5C12 8.5 9.6 6.3 5.5 6.3c0 4 2.4 6.2 6.5 6.2z"/><path d="M12 14c0-3.5 2.2-5.6 6.2-5.6 0 3.5-2.2 5.6-6.2 5.6z"/>',
  cam: '<path d="M4 9a2 2 0 0 1 2-2h2l1.5-2h5L16 7h2a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.3"/>',
  msg: '<path d="M10 4.5c3.9 0 7 2.5 7 5.6s-3.1 5.6-7 5.6c-.8 0-1.6-.1-2.4-.3L4 17l1-2.9C3.8 13 3 11.6 3 10.1 3 7 6.1 4.5 10 4.5z"/><path d="M19 10.5c1.3 1 2 2.3 2 3.7 0 1.3-.6 2.5-1.6 3.4l.8 2.4-3-1.2c-.7.2-1.4.3-2.2.3-1.6 0-3.1-.4-4.3-1.2"/>',
  map: '<path d="M9 4.5L3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  retake: '<path d="M4 12a8 8 0 0114-5l2 2"/><path d="M20 4v5h-5"/>',
  pin: '<path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  pencil: '<path d="M4 20l4-1 10-10-3-3L5 16z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/>',
  addp: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/><path d="M19 8v6M16 11h6"/>',
  send: '<path d="M4 12l16-7-6 16-3-7z"/><path d="M11 14l9-9"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2"/><circle cx="9.2" cy="10" r=".6" fill="currentColor"/><circle cx="14.8" cy="10" r=".6" fill="currentColor"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>',
  sort: '<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.6 2H4.9z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/><path d="M12 5.5V4"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.6C5 7.6 7 6 9.1 6c1.3 0 2.3.6 2.9 1.6.6-1 1.6-1.6 2.9-1.6C17 6 19 7.6 19 10.4 19 15.6 12 20 12 20z"/>',
  star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.3 3.6-8.3.9 1.5 1.6 2.4 2.9 3 .3-2.6 1.4-4.6 3.2-6.5.2 3.6 3.3 6 3.3 10.3 0 4.6-2.7 7.7-6.5 7.7z"/><path d="M12 21c-1.6 0-2.8-1.2-2.8-2.9 0-1.6 1.3-2.6 2.1-4.2.9 1.4 3.5 2.4 3.5 4.3 0 1.6-1.2 2.8-2.8 2.8z"/>'
};
const EMOJI = ['❤️', '😂', '😮', '😢', '👍', '🔥'];
const doodle = (name, size = 48, sw = 2.8) => `<svg aria-hidden="true" class="doodle" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${(DOODLES[name] || DOODLES.sun).replace(/stroke-width="[\d.]+"/g, '')}</svg>`;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// ---------- state ----------
const S = {
  phase: 'loading', uid: null, email: '', profile: null, profileLoaded: false,
  prof: {}, all: [], loaded: false, notes: {},
  friends: [], incoming: [], outgoing: [],
  msgs: new Map(), secret: new Map(), reacts: new Map(), reactFor: null, burn: null,
  likeCounts: {}, myLikes: new Map(), likesOn: new Map(), left: null, comments: new Map(), spots: new Map(), push: null,
  tab: 'feed', stack: [], sheet: null, flipped: false, q: '', cap: null, addErr: '', delArm: null,
  auth: { mode: 'signin', email: '', err: '', info: '', busy: false }, mapFilter: 'all', stickers: false
};
const CAT = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));
const LETTER = { dogs: 'D', birds: 'B', marsupials: 'M', reptiles: 'R', sea: 'S', cats: 'C', frogs: 'F', insects: 'I', other: 'O' };

// ---------- helpers ----------
const low = s => String(s || '').trim().toLowerCase();
const pad = n => String(n).padStart(3, '0');
const ago = ms => { const m = Math.max(0, (Date.now() - ms) / 60000); return m < 1 ? 'now' : m < 60 ? Math.floor(m) + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : m < 43200 ? Math.floor(m / 1440) + 'd' : new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); };
const longDate = ms => new Date(ms).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = ms => new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
const clock = ms => new Date(ms).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
let toastT;
let toastKey = null, toastAt = 0;
function hideToast() { clearTimeout(toastT); const t = $('#toast'); if (t) t.classList.remove('on'); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); toastAt = Date.now(); toastKey = null; clearTimeout(toastT); toastT = setTimeout(hideToast, 2600); }
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const toS = r => ({ id: r.id, owner: r.user_id, name: r.name, scientific: r.scientific || '', cat: r.cat, match: r.match || '', origin: r.origin || '', fact: r.fact || '',
  path: r.photo_path, place: r.place || '', lat: r.lat, lng: r.lng, takenAt: Date.parse(r.taken_at), createdAt: Date.parse(r.created_at),
  fx: typeof r.focus_x === 'number' ? r.focus_x : null, fy: typeof r.focus_y === 'number' ? r.focus_y : null,
  rarity: ['uncommon', 'rare'].includes(r.rarity) ? r.rarity : 'common', likes: r.like_count || 0, supers: r.super_count || 0, nickname: r.nickname || '', counted: typeof r.like_count === 'number' });
const RARITY = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' };
// Travis's palette. fg is the text colour that stays readable on each one; sub is for small text.
const COLORS = {
  moss: { name: 'Mosswood', bg: '#44442A', fg: '#F4F0E4', sub: '#D9D3BE', back: '#2B2B1C', box: '#45452D' },
  iron: { name: 'Iron Rock', bg: '#503D39', fg: '#F4F0E4', sub: '#D8C9C4', back: '#2F2421', box: '#4A3A36' },
  uluru: { name: 'Uluru Red', bg: '#984631', fg: '#FBF1EB', sub: '#F2CFC2', back: '#4A2217', box: '#6A3526' },
  olive: { name: 'Olive Green', bg: '#A69F4E', fg: '#22231A', sub: '#3F3B17', back: '#3F3C1C', box: '#5A562C' },
  glacier: { name: 'Glacier Mist', bg: '#A7BFD9', fg: '#1F2C38', sub: '#3A4B5C', back: '#22303D', box: '#364858' },
  almond: { name: 'Almond Cream', bg: '#E9E2D0', fg: '#2E2E1E', sub: '#6B6650', back: '#3B3829', box: '#55513E' }
};
for (const k in COLORS) COLORS[k].key = k;
// animal pictures always sit on a light circle with a dark outline; each colour gets a pale version of itself
const AV_TINT = { moss: '#C3C6A8', iron: '#DCCDC8', uluru: '#EEC6B8', olive: '#E2DDA8', glacier: '#CCDBEA', almond: '#F4F0E4' };
const AV_PLAIN = '#CFCB98', AV_INK = '#2E2E1E';
const colorOf = (key, dflt) => COLORS[key] || COLORS[dflt];
// a person's chosen card colour, as CSS variables on that card
function cardStyle(uid) { const p = profOf(uid) || {}; const c = colorOf(p.card_color, 'moss'); return `--cc:${c.bg};--ccfg:${c.fg};--ccsub:${c.sub};--ccback:${c.back};--ccbox:${c.box}`; }
const cardCls = uid => { const p = profOf(uid) || {}; return p.card_color === 'almond' ? ' cc-light' : ''; };
const rarBadge = s => s.rarity && s.rarity !== 'common' ? `<span class="rar ${s.rarity}">${s.rarity === 'rare' ? '★ ' : ''}${RARITY[s.rarity]}</span>` : '';
// Crop photos around the animal: object-position keeps this point in view however the photo is cut.
const fp = s => s && s.fx != null && s.fy != null ? ` style="object-position:${+s.fx}% ${+s.fy}%"` : '';
const mineList = () => S.all.filter(s => s.owner === S.uid);
function listOf(uid) { return S.all.filter(s => s.owner === uid); }
function profOf(uid) { return uid === S.uid ? S.profile : S.prof[uid]; }
function nameOf(uid) { const p = profOf(uid); return p && p.username ? '@' + p.username : '@someone'; }
const isFriend = uid => S.friends.includes(uid);

// ---------- photos (private bucket, short-lived signed links) ----------
const URLS = new Map(); let urlQueue = new Set(), urlTimer = null;
function photo(path) {
  if (!path) return BLANK;
  if (/^demo\/[a-z0-9-]+\.jpg$/.test(path)) return path; // illustrations that ship with the app
  const hit = URLS.get(path);
  if (hit && hit.exp > Date.now() + 60000) return hit.url;
  urlQueue.add(path); clearTimeout(urlTimer); urlTimer = setTimeout(flushUrls, 30);
  return hit ? hit.url : BLANK;
}
// small copies (name_t.jpg) load fast in grids; older photos have none, so those fall back to the full photo
const NO_THUMB = new Set();
const thumbOf = path => path && /\.jpg$/.test(path) ? path.replace(/\.jpg$/, '_t.jpg') : null;
function thumb(path) {
  const t = thumbOf(path); if (!t || NO_THUMB.has(t) || /^demo\//.test(path)) return photo(path);
  const hit = URLS.get(t); if (hit && hit.exp > Date.now() + 60000) return hit.url;
  const full = URLS.get(path); photo(t); return full && full.exp > Date.now() + 60000 ? full.url : BLANK;
}
async function flushUrls() {
  const paths = [...urlQueue]; urlQueue = new Set();
  let got = false;
  for (let i = 0; i < paths.length; i += 100) {
    const { data } = await sb.storage.from('photos').createSignedUrls(paths.slice(i, i + 100), 6 * 3600);
    for (const d of data || []) {
      if (d.signedUrl && d.path) { URLS.set(d.path, { url: d.signedUrl, exp: Date.now() + 6 * 3600 * 1000 }); got = true; }
      else if (d.path && /_t\.jpg$/.test(d.path)) { NO_THUMB.add(d.path); got = true; }
    }
  }
  if (got) render();
}
const avatarUrl = path => sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
function avatarHtml(p, size = 32) {
  const a = p && p.avatar, key = p && AV_TINT[p.avatar_color] ? p.avatar_color : null;
  const tint = `;background:${key ? AV_TINT[key] : AV_PLAIN};color:${AV_INK}`;
  if (a && a.type === 'photo' && (a.preview || a.path)) return `<span class="av" style="width:${size}px;height:${size}px"><img src="${esc(a.preview || avatarUrl(a.path))}" alt=""></span>`;
  const icon = (a && DOODLES[a.icon]) ? a.icon : 'koala';
  return `<span class="av" style="width:${size}px;height:${size}px${tint}">${doodle(icon, Math.round(size * .72), size > 60 ? 2.8 : 3)}</span>`;
}

// species numbers: order each species was first found by that person
function numbers(list) {
  const seen = new Map();
  [...list].sort((a, b) => a.createdAt - b.createdAt).forEach(s => { const k = low(s.name); if (!seen.has(k)) seen.set(k, seen.size + 1); });
  return seen;
}
function species(list) {
  const m = new Map();
  [...list].sort((a, b) => b.createdAt - a.createdAt).forEach(s => { const k = low(s.name); if (!m.has(k)) m.set(k, s); });
  return [...m.values()];
}

// ---------- index maths ----------
function indexFor(list) {
  const out = {};
  for (const c of CATEGORIES) out[c.key] = { cat: c, seen: new Map(), extras: [] };
  for (const s of species(list)) {
    const bucket = out[CAT[s.cat] ? s.cat : 'other'];
    const item = bucket.cat.items.find(i => low(i[0]) === low(s.match) || low(i[0]) === low(s.name));
    if (item) { if (!bucket.seen.has(item[0])) bucket.seen.set(item[0], s); }
    else bucket.extras.push(s);
  }
  let found = 0, total = 0;
  for (const k in out) { const b = out[k]; b.found = b.seen.size + b.extras.length; b.total = b.cat.items.length + b.extras.length; found += b.found; total += b.total; }
  return { cats: out, found, total };
}

// ---------- navigation ----------
const TABS = ['feed', 'index', 'friends', 'me'];
// Each screen opened on top of a tab gets a browser history entry, so the phone's back swipe
// steps back inside the app instead of leaving it.
const hDepth = () => (history.state && history.state.fm) || 0;
let unwinding = false;
function clearStack() {
  S.stack = []; S.flipped = false; S.delArm = null; S.stickers = false; S.sheet = null;
  const d = hDepth();
  if (d > 0) { unwinding = true; history.go(-d); }
}
function go(tab) { S.tab = tab; clearStack(); if (!unwinding && location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); render(true); }
function push(scr) { S.stack.push(scr); history.pushState({ fm: S.stack.length }, '', location.hash); S.flipped = false; S.delArm = null; S.sheet = null; render(true); }
function swipeCard(dir) {
  const t = topScreen(); if (!t || t.type !== 'card' || !t.list) return;
  const i = t.list.indexOf(t.id), nid = t.list[i + (dir === 'left' ? 1 : -1)];
  if (!nid) return;
  S.swipeDir = dir; replaceTop({ ...t, id: nid }); setTimeout(() => { S.swipeDir = null; }, 400);
}
let swipeAt = null;
app.addEventListener('touchstart', e => { const w = e.target.closest('.flipwrap'); swipeAt = w && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!swipeAt) return; const tc = e.changedTouches[0], dx = tc.clientX - swipeAt.x, dy = tc.clientY - swipeAt.y; swipeAt = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) swipeCard(dx < 0 ? 'left' : 'right');
}, { passive: true });
function replaceTop(scr) { if (S.stack.length) S.stack[S.stack.length - 1] = scr; else return push(scr); S.flipped = false; S.delArm = null; render(true); }
function popLocal() { S.stack.pop(); S.flipped = false; S.delArm = null; S.stickers = false; S.sheet = null; render(true); }
function pop() { if (S.stack.length && hDepth() === S.stack.length) history.back(); else popLocal(); }
addEventListener('popstate', () => {
  if (unwinding) { unwinding = false; if (S.tab && location.hash !== '#' + S.tab) history.replaceState(null, '', '#' + S.tab); return; }
  const d = hDepth();
  if (S.sheet && d >= S.stack.length) { S.sheet = null; render(); return; }
  if (S.stack.length > d) { while (S.stack.length > d) S.stack.pop(); S.flipped = false; S.delArm = null; S.stickers = false; S.sheet = null; render(true); }
});
addEventListener('hashchange', () => { if (unwinding) return; const h = location.hash.slice(1); if (TABS.includes(h) && h !== S.tab) go(h); });
const topScreen = () => S.stack[S.stack.length - 1];

// ---------- render ----------
let pending = false;
const scrollMem = {};
function screenKey() { const t = topScreen(); return t ? t.type + ':' + (t.uid || '') + ':' + (t.id || t.key || '') : 'tab:' + S.tab; }
function editing() { const a = document.activeElement; return a && app.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'file' && a.id !== 'msgtext' && a.id !== 'ctext'; }
function growMsg(el) { if (!el) return; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 128) + 'px'; }
app.addEventListener('focusout', () => setTimeout(() => { if (pending && !editing()) render(); }, 0));

let holdUntil = 0, holdT = null;
function holdRenders(ms) { holdUntil = Math.max(holdUntil, Date.now() + ms); }
function render(fresh) {
  if (!fresh && Date.now() < holdUntil) { clearTimeout(holdT); holdT = setTimeout(() => render(), holdUntil - Date.now() + 10); return; }
  if (S.uid && topScreen() && topScreen().type === 'notifs') markNotifsSeen();
  if (!fresh && editing()) { pending = true; return; }
  pending = false;
  const key = screenKey(), m = $('main', app);
  if (m && app.dataset.key) scrollMem[app.dataset.key] = m.scrollTop;
  const mt = $('#msgtext') || $('#ctext'), keep = mt && { id: mt.id, v: mt.value, a: mt.selectionStart, b: mt.selectionEnd, f: document.activeElement === mt };
  const nt = topScreen(), keepMap = MAP && nt && nt.type === 'map' && MAP._fmKey === mapKey(nt) && !fresh ? MAP.getContainer() : null;
  if (keepMap) keepMap.remove(); else dropMap();
  app.innerHTML = view();
  const mt2 = keep && $('#' + keep.id);
  if (mt2 && keep && !fresh) { mt2.value = keep.v; growMsg(mt2); if (keep.f) { mt2.focus({ preventScroll: true }); try { mt2.setSelectionRange(keep.a, keep.b); } catch {} } }
  if (app.dataset.key && app.dataset.key !== key) { if (toastKey && toastKey !== key) hideToast(); }
  if (!toastKey && Date.now() - toastAt < 400) toastKey = key;
  app.dataset.key = key;
  app.classList.toggle('dark', !!(topScreen() && topScreen().type === 'secret'));
  const m2 = $('main', app);
  if (m2) m2.scrollTop = fresh ? 0 : (scrollMem[key] || 0);
  const t = topScreen();
  if (t && t.type === 'map') { const ph = $('#map', app); if (keepMap && ph) { ph.replaceWith(keepMap); MAP.invalidateSize(false); drawPins(t, false); } else initMap(t); }
  if (t && (t.type === 'chat' || t.type === 'secret')) { const log = $('.chatlog', app); if (log && (fresh || log.dataset.stick !== 'no' || !logStick[key] || logStick[key] === 'yes')) log.scrollTop = log.scrollHeight; }
}
const logStick = {};

function view() {
  if (S.phase === 'config') return `<div class="boot" style="padding:24px"><div style="color:var(--moss)">${doodle('koala', 80)}</div><h1 style="margin:10px 0">Purrdex</h1><p>Purrdex isn't connected to its database yet. Fill in config.js with your Supabase project address and publishable key.</p></div>`;
  if (S.phase === 'loading') return `<div class="boot"><h1>Purrdex</h1><p class="dots">Opening</p></div>`;
  if (S.phase === 'auth') return topScreen() && topScreen().type === 'policy' ? vPolicy(topScreen()) : vAuth();
  if (S.phase === 'newpass') return vNewPass();
  if (!S.profileLoaded) return `<div class="boot"><h1>Purrdex</h1><p class="dots">Loading your animals</p></div>`;
  if (!S.profile) return vOnboard();
  const top = topScreen();
  let body;
  if (top) body = (({ password: vNewPass, stack: vStack, capture: vCapture, card: vCard, profile: vProfile, notifs: vNotifs, settings: vSettings, help: vHelp, cat: vCat, avatar: vAvatar, messages: vInbox, chat: vChat, map: vMap, policy: vPolicy, secret: vSecret })[top.type] || (window.PD_EXT && PD_EXT.views[top.type]) || (() => '<main></main>'))(top);
  else body = ({ feed: vFeed, index: vIndex, friends: vFriends, me: () => vProfile({ uid: S.uid }) })[S.tab]() + nav();
  return body + sheet();
}

function nav() {
  const badge = S.incoming.length || unreadCount() || (window.PD_EXT && PD_EXT.waiting()) ? '<i class="dot" aria-hidden="true"></i>' : '';
  const t = (k, icon, label, extra = '') => `<a href="#${k}" class="${S.tab === k ? 'on' : ''}" ${S.tab === k ? 'aria-current="page"' : ''} data-tab="${k}"><span class="tabic">${sv(I[icon], 26, S.tab === k ? 2 : 1.7)}${extra}</span>${label}</a>`;
  return `<nav class="tabs" aria-label="Main">${t('feed', 'leaf', 'Feed')}${t('index', 'paw', 'Index')}<button class="camb" data-act="camera" aria-label="Add an animal">${sv(I.cam, 28, 2, '#F4F0E4')}</button>${t('friends', 'birds', 'Friends', badge)}${t('me', 'sprout', 'Me')}</nav>`;
}

function sheet() {
  if (window.PD_EXT && PD_EXT.sheet) { const x = PD_EXT.sheet(); if (x) return x; }
  if (S.sheet === 'cardmenu' && S.menuFor) { const c = S.all.find(x => x.id === S.menuFor); if (c) { const ck = (CAT[c.cat] || CAT.other).key, armed = S.delArm === c.id;
    return `<div class="scrim" data-act="closeSheet"><div class="sheet menu" role="dialog" aria-label="Card options">
      <button class="mrow" data-act="nickOpen">${sv(I.pencil, 20, 2)}${c.nickname ? 'Change nickname' : 'Add a nickname'}</button>
      <button class="mrow" data-act="cat" data-key="${esc(ck)}">${sv(I.paw, 20, 1.8)}See in my index</button>
      <button class="mrow danger" data-act="delete" data-id="${esc(c.id)}">${sv(I.close, 20, 2)}${armed ? 'Tap again to delete this card' : 'Delete card'}</button>
      <button class="btn ghost wide" data-act="closeSheet">Cancel</button></div></div>`; } }
  if (S.sheet === 'nick' && S.menuFor) { const c = S.all.find(x => x.id === S.menuFor); if (c) return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Nickname">
      <h2>Nickname</h2><p class="muted" style="margin:0">Know this ${esc(c.name.toLowerCase())}'s name? Friends will see it on the card.</p>
      <div class="field"><input id="nickIn" maxlength="30" placeholder="e.g. Bluey" value="${esc(c.nickname || '')}" autocomplete="off"></div>
      <div class="row2">${c.nickname ? '<button class="btn line" data-act="nickClear">Remove</button>' : '<button class="btn line" data-act="closeSheet">Cancel</button>'}<button class="btn dark" data-act="nickSave">Save</button></div></div></div>`; }
  if (S.sheet === 'camera') return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Add an animal">
    <h2>Add an animal</h2>
    <label for="camIn" class="btn brown wide">${sv(I.cam, 22, 2)}Take a photo</label>
    <label for="libIn" class="btn line wide">${sv(I.photo, 22, 1.8)}Choose from library</label>
    <button class="btn wide muted" data-act="closeSheet">Cancel</button></div></div>`;
  if (S.sheet === 'viewer' && S.view) return `<div class="viewer" role="dialog" aria-label="Photo" data-act="closeViewer"><img src="${esc(S.view.src)}" alt="Photo"><button class="ib vclose" data-act="closeViewer" aria-label="Close photo">${sv(I.close, 24, 2, '#F4F0E4')}</button></div>`;
  if (S.sheet === 'sort') return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Sort cards">
      <h2>Sort cards by</h2>
      <div class="sortlist" role="radiogroup">${Object.entries(SORTS).map(([k, label]) => `<button role="radio" aria-checked="${sortKey() === k}" data-act="sortPick" data-k="${k}">${esc(label)}${sortKey() === k ? sv(I.check, 18, 2.2) : ''}</button>`).join('')}</div></div></div>`;
  if (S.sheet === 'burn' && S.burn) {
    const n = esc(nameOf(S.burn.uid));
    return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Burn this chat">
      <div class="burnic">${sv(I.flame, 40, 1.8)}</div>
      <h2 style="text-align:center">Burn this chat?</h2>
      <p style="margin:0;text-align:center">This deletes every ${S.burn.secret ? 'secret ' : ''}message${S.burn.secret ? '' : ', photo'} and reaction in this chat, for you and ${n}. It can't be undone.</p>
      <button class="btn wide burnnow" data-act="burnNow" ${S.burn.busy ? 'disabled' : ''}>${S.burn.busy ? '<span class="dots">Burning</span>' : 'Burn it'}</button>
      <button class="btn wide muted" data-act="closeSheet">Cancel</button></div></div>`;
  }
  if (S.sheet === 'top3') {
    const sp = species(mineList()), sel = S.top3Draft || [];
    return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Pick your top 3">
      <h2>Pick your top 3</h2>
      ${sp.length ? `<div class="pick">${sp.map(s => `<button data-act="t3toggle" data-id="${esc(s.id)}" aria-pressed="${sel.includes(s.id)}"><img src="${esc(thumb(s.path))}" alt=""${fp(s)}>${esc(s.name)}</button>`).join('')}</div>` : `<p class="empty">Save a few animals first.</p>`}
      <button class="btn dark wide" data-act="t3save">Save top 3 (${sel.length}/3)</button></div></div>`;
  }
  return '';
}

// ----- sign in -----
function vAuth() {
  const a = S.auth, up = a.mode === 'signup', reset = a.mode === 'reset';
  return `<main class="authm">
    <div style="color:var(--moss)">${doodle('koala', 72)}</div>
    <h1 style="font-size:30px">Purrdex</h1>
    <p style="margin:0">Snap the animals you spot, collect them all, and see what your friends find.</p>
    <form class="stack" data-form="auth" novalidate>
      <div><label class="lab" for="au-email">Email</label><div class="field"><input id="au-email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" value="${esc(a.email)}" required></div></div>
      ${reset ? '' : `<div><label class="lab" for="au-pass">Password</label><div class="field"><input id="au-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="8" required></div>${up ? '<p class="muted" style="font-size:12px;margin:6px 4px 0">At least 8 characters.</p>' : ''}</div>`}
      ${a.err ? `<p class="err" role="alert">${esc(a.err)}</p>` : ''}${a.info ? `<p class="note" role="status">${esc(a.info)}</p>` : ''}
      <button class="btn dark wide" type="submit" ${a.busy ? 'disabled' : ''}>${a.busy ? '<span class="dots">One sec</span>' : (up ? 'Create account' : reset ? 'Email me a reset link' : 'Sign in')}</button>
      ${up ? `<p class="muted" style="font-size:12px;margin:0">By creating an account you agree to how Purrdex handles your data in the <button type="button" class="linkish" data-act="policy">privacy policy</button>.</p>` : ''}
    </form>
    <div class="authlinks">
      ${up || reset ? `<button data-act="authMode" data-mode="signin">I have an account. Sign in</button>` : `<button data-act="authMode" data-mode="signup">New here? Create an account</button><button data-act="authMode" data-mode="reset">Forgot your password?</button>`}
      <button data-act="policy">Privacy policy</button>
    </div>
  </main>`;
}
function vNewPass(t) {
  const fromMe = !!(t && t.type);
  return `${fromMe ? `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Change password</h1></header>` : ''}
  <main class="authm">${fromMe ? '' : `<h1>New password</h1><p style="margin:0">Pick a new password for ${esc((S.recoverySession && S.recoverySession.user.email) || 'your account')}.</p>`}
    <form class="stack" data-form="newpass" novalidate>
      <div><label class="lab" for="np-pass">New password</label><div class="field"><input id="np-pass" type="password" autocomplete="new-password" minlength="8" required></div></div>
      ${S.auth.err ? `<p class="err" role="alert">${esc(S.auth.err)}</p>` : ''}
      <p class="muted" style="font-size:12px;margin:0 4px">At least 8 characters.</p>
      <button class="btn dark wide" type="submit" ${S.passBusy ? 'disabled' : ''}>${S.passBusy ? '<span class="dots">Saving</span>' : 'Save password'}</button></form></main>`;
}

// ----- onboarding -----
function vOnboard() {
  const icon = S.obIcon || 'koala';
  return `<main style="display:flex;flex-direction:column;gap:18px;padding-top:calc(40px + var(--top))">
    <h1 style="font-size:28px">Purrdex</h1>
    <p style="margin:0">Pick a username so friends can find you.</p>
    <div><label class="lab" for="ob-user">Username</label>
      <div class="field"><span class="muted">@</span><input id="ob-user" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="yourname" value="${esc(S.obName || '')}"></div>
      ${S.obErr ? `<p class="err">${esc(S.obErr)}</p>` : `<p class="muted" style="font-size:12px;margin:6px 4px 0">3 to 20 letters, numbers, dots or underscores.</p>`}</div>
    <div><span class="lab">Pick an animal for your picture</span>
      <div class="avgrid">${Object.keys(DOODLES).map(k => `<button data-act="obIcon" data-icon="${k}" aria-label="${k}" aria-pressed="${k === icon}">${doodle(k, 54)}</button>`).join('')}</div></div>
    <button class="btn dark wide" data-act="obSave">Start spotting</button>
  </main>`;
}

// ----- feed -----
function allPosts(filter = 'all') {
  return S.all.filter(s => filter === 'all' || (filter === 'mine') === (s.owner === S.uid)).sort((a, b) => b.createdAt - a.createdAt);
}
// ----- notifications: likes and comments on your cards, friend requests -----
const seenKey = () => 'fm-seen-' + S.uid;
function notifSeen() { if (S.notifSeen == null) { try { S.notifSeen = +localStorage.getItem(seenKey()) || 0; } catch { S.notifSeen = 0; } } return S.notifSeen; }
function markNotifsSeen() { const now = Date.now(); if (notifSeen() >= now - 1000) return; S.notifSeen = now; try { localStorage.setItem(seenKey(), String(now)); } catch {} }
const nKey = n => [n.kind, n.who, n.s ? n.s.id : '', n.at].join(':');
function hiddenNotifs() { if (!S.nHidden) { try { S.nHidden = new Set(JSON.parse(localStorage.getItem('fm-nhide-' + S.uid) || '[]')); } catch { S.nHidden = new Set(); } } return S.nHidden; }
function hideNotif(k) { const h = hiddenNotifs(); h.add(k); try { localStorage.setItem('fm-nhide-' + S.uid, JSON.stringify([...h].slice(-500))); } catch {} S.nOpen = null; render(); }
function notifList() {
  const out = [], mine = new Map(mineList().map(x => [x.id, x]));
  for (const [sid, list] of S.likesOn) { const c = mine.get(sid); if (!c) continue;
    for (const l of list) out.push({ at: Date.parse(l.created_at) || 0, who: l.user_id, kind: l.super ? 'super' : 'like', s: c }); }
  for (const [sid, list] of S.comments) { const c = mine.get(sid); if (!c) continue;
    for (const m of list) if (m.author !== S.uid) out.push({ at: Date.parse(m.created_at) || 0, who: m.author, kind: 'comment', s: c, body: m.body }); }
  for (const [sid, list] of S.comments) for (const m of list) if (m.reply_to === S.uid && m.author !== S.uid) { const c = S.all.find(x => x.id === sid); if (c) out.push({ at: Date.parse(m.created_at) || 0, who: m.author, kind: 'reply', s: c, body: m.body }); }
  for (const f of S.friendRows || []) {
    if (f.status === 'pending' && f.addressee === S.uid) out.push({ at: Date.parse(f.created_at) || 0, who: f.requester, kind: 'request' });
    if (f.status === 'accepted' && f.requester === S.uid && f.accepted_at) out.push({ at: Date.parse(f.accepted_at) || 0, who: f.addressee, kind: 'accepted' });
  }
  const hid = hiddenNotifs();
  return out.filter(n => !hid.has(nKey(n))).sort((a, b) => b.at - a.at).slice(0, 80);
}
const bellBtn = (ring) => `<button class="ib${ring ? ' ring' : ''}" data-act="notifs" aria-label="Notifications${notifNew() ? ', new' : ''}"><span class="tabic">${sv(I.bell, ring ? 22 : 24)}${notifNew() ? '<i class="dot" aria-hidden="true"></i>' : ''}</span></button>`;
const msgBtn = () => { const u = unreadCount(); return `<button class="ib" data-act="messages" aria-label="Messages${u ? ', new messages' : ''}"><span class="tabic">${sv(I.msg, 24)}${u ? '<i class="dot" aria-hidden="true"></i>' : ''}</span></button>`; };
const topIcons = () => `<span class="topic">${bellBtn()}${msgBtn()}</span>`;
const notifNew = () => { const seen = notifSeen(); return notifList().some(n => n.at > seen); };
function vNotifs(t) {
  const list = notifList(), seen = t.since ?? notifSeen();
  const text = n => n.kind === 'like' ? `liked your <b>${esc(n.s.name)}</b>` : n.kind === 'super' ? `super liked your <b>${esc(n.s.name)}</b>`
    : n.kind === 'comment' ? `commented on your <b>${esc(n.s.name)}</b>: “${esc(n.body.length > 80 ? n.body.slice(0, 79) + '…' : n.body)}”`
    : n.kind === 'reply' ? `replied about their <b>${esc(n.s.name)}</b>: “${esc(n.body.length > 80 ? n.body.slice(0, 79) + '…' : n.body)}”`
    : n.kind === 'request' ? 'wants to be friends' : 'accepted your friend request';
  const icon = n => n.kind === 'super' ? sv(I.star, 15, 2) : n.kind === 'like' ? sv(I.heart, 15, 2) : n.kind === 'comment' || n.kind === 'reply' ? sv(I.msg, 15, 2) : sv(I.addp, 15, 2);
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Notifications</h1></header>
  <main>${list.length ? list.map(n => { const k = nKey(n), open = S.nOpen && S.nOpen.k === k ? ' open-' + S.nOpen.dir : '';
    return `<div class="nwrap${open}" data-nk="${esc(k)}"><button class="ndel" data-act="nDel" data-k="${esc(k)}" aria-label="Delete notification" ${open ? '' : 'tabindex="-1"'}>${sv(I.close, 20, 2.2)}</button><div class="nrow${n.at > seen ? ' new' : ''}">
      <button class="nav" data-act="profile" data-uid="${esc(n.who)}" aria-label="Open ${esc(nameOf(n.who))}">${avatarHtml(profOf(n.who), 44)}<span class="nk ${n.kind}" aria-hidden="true">${icon(n)}</span></button>
      <button class="nbody" ${n.s ? `data-act="card" data-uid="${esc(n.s.owner)}" data-id="${esc(n.s.id)}"` : `data-act="profile" data-uid="${esc(n.who)}"`}><span><b>${esc(nameOf(n.who))}</b> ${text(n)}</span><span class="t">${ago(n.at)}${n.at > seen ? '<i class="dot" aria-label="New"></i>' : ''}</span></button>
      ${n.s ? `<button class="nthumb" data-act="card" data-uid="${esc(n.s.owner)}" data-id="${esc(n.s.id)}" aria-label="${esc(n.s.name)}"><img src="${esc(thumb(n.s.path))}" alt="" loading="lazy"${fp(n.s)}></button>`
        : n.kind === 'request' && S.incoming.includes(n.who) ? `<button class="btn dark sm" data-act="accept" data-uid="${esc(n.who)}">Accept</button>` : ''}</div></div>`; }).join('')
    : `<div class="empty"><div>${doodle('bird', 64)}</div><p>Likes, comments and friend requests show up here.</p></div>`}</main>`;
}
function unreadCount() { let n = 0; for (const list of S.msgs.values()) for (const m of list) if (m.recipient === S.uid && !m.read_at) n++; return n; }
function vFeed() {
  const all = allPosts(), posts = all.slice(0, S.feedLimit || 80), nums = {};
  const num = (uid, name) => { nums[uid] = nums[uid] || numbers(listOf(uid)); return nums[uid].get(low(name)) || 0; };
  const tip = !standalone() && !S.tipGone && !localStorage.getItem('fm-tip') ? `<div class="note tip"><span>${/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'Tip: open Purrdex in Safari, then tap Share and Add to Home Screen.' : /Android/.test(navigator.userAgent) ? 'Tip: open the menu and tap Install app.' : 'Tip: add Purrdex to your home screen.'}</span><button data-act="tipGone" aria-label="Hide tip">${sv(I.close, 18, 2)}</button></div>` : '';
  const unread = unreadCount();
  return `<header class="top"><h1>Purrdex</h1>
    <button class="ib" data-act="map" aria-label="Map">${sv(I.map, 24)}</button>
    ${topIcons()}</header>
  <main>${tip}${posts.length ? posts.map(p => `<article class="post">
      <div class="who">${avatarHtml(profOf(p.owner), 32)}<button data-act="profile" data-uid="${esc(p.owner)}">${esc(nameOf(p.owner))}</button><span class="t">${ago(p.createdAt)}</span></div>
      <button class="frame rar-${esc(p.rarity)}${cardCls(p.owner)}" style="${cardStyle(p.owner)}" data-act="card" data-uid="${esc(p.owner)}" data-id="${esc(p.id)}" aria-label="Open ${esc(p.name)}${p.rarity !== 'common' ? ', ' + RARITY[p.rarity] : ''}">
        <img src="${esc(photo(p.path))}" alt="${esc(p.name)}" loading="lazy"${fp(p)}>
        <div class="cap"><b>${esc(p.name)}${p.nickname ? ` <i class="nick">“${esc(p.nickname)}”</i>` : ''} ${rarBadge(p)}</b><span class="capr">${likeIcons(S.likeCounts[p.id] || { likes: p.likes, supers: p.supers }, true)}#${pad(num(p.owner, p.name))}</span></div></button>
    </article>`).join('') + (all.length > posts.length ? `<button class="btn line wide" data-act="moreFeed" style="margin:4px 0 8px">Show older sightings</button>` : '') : (S.loaded ? `<div class="empty"><div>${doodle('bird', 72)}</div><p>Nothing here yet. Tap the camera to add the first animal you spot.</p><button class="btn brown" data-act="camera">${sv(I.cam, 22, 2)}Add an animal</button></div>` : `<p class="empty"><span class="dots">Loading</span></p>`)}
  </main>`;
}

// ----- capture -----
function vCapture() {
  const c = S.cap; if (!c) return '';
  const r = c.id;
  const cat = r && CAT[r.category] ? CAT[r.category].name : '';
  let pill = '';
  if (c.status === 'id') pill = `<div class="pill"><span class="dots">Looking</span></div>`;
  else if (c.status === 'done' && r && r.animal) pill = `<div class="pill">${sv(I.check, 18, 2)}${c.typed ? 'Looked up from what you typed' : r.confidence ? esc(Math.round(r.confidence)) + '% sure' : 'Identified'}</div>`;
  else if (c.status === 'done') pill = `<div class="pill warn">Couldn't spot an animal. Type it in below.</div>`;
  else if (c.status === 'error') pill = `<div class="pill warn">${esc(c.err || 'Couldn\'t identify it. Type it in below.')}</div>`;
  const named = r && r.animal && r.name;
  const showFix = c.fixOpen || c.status === 'error' || (c.status === 'done' && !named);
  const loc = c.loc;
  return `<header class="top"><label for="camIn" class="back" style="color:var(--moss)">${sv(I.retake, 20)}Retake</label><span style="flex:1"></span>
    <button class="ib" data-act="capDiscard" aria-label="Delete photo">${sv(I.trash, 22, 1.8, '#984631')}</button></header>
  <main class="stack" style="gap:0">
    <div class="frame${cardCls(S.uid)}" style="${cardStyle(S.uid)}">${c.preview ? `<img src="${esc(c.preview)}" alt="Your photo"${fp(r && { fx: r.focus_x, fy: r.focus_y })}>` : `<div style="aspect-ratio:4/3.4;border-radius:15px;background:#5a5a3d"></div>`}
      <div style="padding:12px 10px 10px"><span class="kick">${named ? '#NEW · ' + esc(cat) : 'NEW SIGHTING'}</span><span class="big">${named ? esc(r.name) : (c.status === 'id' || c.status === 'prep' ? '<span class="dots">Identifying</span>' : 'Unknown animal')}</span></div></div>
    ${pill}
    ${named && (r.origin || r.fact) ? `<section class="info">${r.origin ? `<div><div class="k">Origins</div>${esc(r.origin)}</div>` : ''}${r.origin && r.fact ? '<hr>' : ''}${r.fact ? `<div><div class="k">Fun fact</div>${esc(r.fact)}</div>` : ''}</section>` : ''}
    <div style="margin-top:14px">${showFix ? `<label class="lab" for="fix">What animal is it?</label>
      <div class="addrow" style="margin:0"><div class="field"><input id="fix" placeholder="e.g. possum" autocomplete="off" value="${esc(c.fix || '')}"></div>
      <button class="btn dark" data-act="fixGo" ${c.status === 'id' ? 'disabled' : ''}>Look up</button></div>`
      : (c.status === 'done' ? `<button class="btn ghost wide" data-act="fixOpen">Wrong animal? Type it in</button>` : '')}</div>
    <div style="margin-top:16px"><label class="lab" for="nickCap">Nickname <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">(optional, friends see it)</span></label>
      <div class="field"><input id="nickCap" placeholder="e.g. Bluey" maxlength="30" value="${esc(c.nick || '')}" autocomplete="off"></div></div>
    <div style="margin-top:16px"><label class="lab" for="where">Where</label>
      <div class="field">${sv(I.pin, 18, 1.8, '#A69F4E')}<input id="where" placeholder="e.g. Burleigh Heads, QLD" value="${esc(c.place || '')}" autocomplete="off"></div>
      <p class="muted locline">${loc ? `On the map at ${esc(loc.lat.toFixed(4))}, ${esc(loc.lng.toFixed(4))} <button data-act="locClear">Remove</button>`
        : c.locBusy ? '<span class="dots">Finding your location</span>' : `${c.locErr ? esc(c.locErr) + ' ' : 'Not on the map yet. '}<button data-act="useLoc">${sv(I.locate, 15, 1.8)}Use my location</button>`}</p>
      <p class="muted" style="font-size:12px;margin:2px 4px 0">${c.exif && c.exif.taken ? 'Taken ' + esc(longDate(c.exif.taken)) + ', ' + esc(clock(c.exif.taken)) : 'Date and time: now'}</p></div>
  </main>
  <footer class="act"><button class="btn dark wide" data-act="capSave" ${named && !c.saving ? '' : 'disabled'}>${c.saving ? '<span class="dots">Saving</span>' : 'Save to my index'}</button></footer>`;
}

// ----- sighting card -----
function vCard(t) {
  const list = listOf(t.uid), s = list.find(x => x.id === t.id);
  if (!s) return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button></header><main><p class="empty">${S.loaded ? 'This sighting is gone.' : '<span class="dots">Loading</span>'}</p></main>`;
  const mine = t.uid === S.uid, n = numbers(list).get(low(s.name)) || 0;
  const cat = CAT[s.cat] || CAT.other, note = mine ? (S.notes[s.id] || '') : '';
  const where = s.place || (s.lat != null ? (mine ? 'Unnamed spot' : 'Somewhere nearby') : 'No place added');
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button>
    ${avatarHtml(profOf(t.uid), 34)}<button data-act="profile" data-uid="${esc(t.uid)}" style="font-weight:600">${esc(nameOf(t.uid))}</button><span style="flex:1"></span>
    ${s.lat != null ? `<button class="ib" data-act="mapAt" data-uid="${esc(t.uid)}" data-id="${esc(s.id)}" aria-label="Show on map">${sv(I.map, 22)}</button>` : ''}${mine ? `<button class="ib" data-act="cardMenu" data-id="${esc(s.id)}" aria-label="More options">${sv(I.more, 22)}</button>` : ''}</header>
  <main class="stack">
    <div class="flipwrap${S.swipeDir ? ' in-' + S.swipeDir : ''}">${S.flipped ? '' : `<button class="ib expand" data-act="viewPhoto" data-src="${esc(photo(s.path))}" aria-label="Open the photo full size">${sv(I.expand, 20, 2, '#F4F0E4')}</button>`}<div class="flip ${S.flipped ? 'on' : ''}">
      <button class="frame tall face rar-${esc(s.rarity)}${cardCls(t.uid)}" style="${cardStyle(t.uid)}" data-act="flip" aria-label="Flip card to see when and where" ${S.flipped ? 'tabindex="-1" aria-hidden="true"' : ''}>
        <img src="${esc(photo(s.path))}" alt="${esc(s.name)}"${fp(s)}>
        <div style="padding:12px 10px 10px"><span class="kick">#${pad(n)} · ${esc(cat.name)} ${rarBadge(s)}</span><span class="big">${esc(s.name)}</span>${s.nickname ? `<span class="nickbig">“${esc(s.nickname)}”</span>` : ''}</div></button>
      <div class="face backf" style="${cardStyle(t.uid)}" ${S.flipped ? '' : 'aria-hidden="true"'}>
        <button data-act="flip" style="display:flex;flex-direction:column;gap:12px;text-align:left" aria-label="Flip card back to the photo" ${S.flipped ? '' : 'tabindex="-1"'}>
          <span class="kick" style="align-self:center">#${pad(n)} · ${esc(s.name)}</span>
          <span><span class="date">${esc(longDate(s.takenAt || s.createdAt))}</span><br>${esc(clock(s.takenAt || s.createdAt))}</span>
          <span class="place">${sv(I.pin, 18, 1.8, '#A69F4E')}<span>${esc(where)}</span></span></button>
        ${mine ? `<div class="notebox"><label class="lab" for="note">My note</label><textarea id="note" data-id="${esc(s.id)}" placeholder="What happened? Only you can see this." ${S.flipped ? '' : 'tabindex="-1"'}>${esc(note)}</textarea></div>` : ''}
        ${s.origin ? `<div class="binfo"><span class="k">Origins</span>${esc(s.origin)}</div>` : ''}${s.fact ? `<div class="binfo"><span class="k">Fun fact</span>${esc(s.fact)}</div>` : ''}
        <span style="font-size:12px;color:#BDB79F">Tap the top of the card to flip back</span>
      </div></div>${S.reveal === s.id ? `<button class="reveal ${esc(s.rarity)}" data-act="revealGone" aria-label="Close"><span>${s.rarity === 'rare' ? sv(I.star, 46, 2) : sv(I.star, 38, 2)}<b>${RARITY[s.rarity]} card!</b><small>${s.rarity === 'rare' ? 'About 1 in 17 saves' : 'About 1 in 4 saves'}</small></span></button>` : ''}</div>
    ${S.flipped ? '' : `<p class="hint" style="margin:0">Tap the card to flip it${t.list && t.list.length > 1 ? `. Swipe for the next one (${t.list.indexOf(s.id) + 1} of ${t.list.length})` : ''}</p>`}
    ${likesBox(s, mine)}
    ${commentsBox(s, mine)}
  </main>`;
}

// ----- phone notifications -----
function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
async function pushCheck() {
  if (!pushSupported()) { S.push = isIOS() && !standalone() ? 'install' : 'unsupported'; render(); return; }
  if (Notification.permission === 'denied') { S.push = 'denied'; render(); return; }
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); S.push = sub ? 'on' : 'off'; }
  catch { S.push = 'off'; }
  render();
}
function setNight(on) {
  document.documentElement.classList.toggle('night', !!on);
  try { localStorage.setItem('fm-night', on ? '1' : '0'); } catch {}
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', on ? '#1C1D15' : '#E9E2D0');
  render();
}
function nightRow() {
  const on = document.documentElement.classList.contains('night');
  return `<div class="sec"><h2>Night mode</h2></div><div class="pushrow"><span class="muted">Darker colours for using Purrdex at night</span><button class="switch" role="switch" aria-checked="${on}" aria-label="Night mode" data-act="nightToggle"><i></i></button></div>`;
}
function pushRow() {
  const st = S.push;
  const text = { on: 'On for new messages, likes and comments', off: 'Get a notification for new messages, likes and comments', busy: 'One sec',
    install: 'Add Purrdex to your home screen from Safari first, then turn this on there.', denied: "Notifications are blocked for Purrdex. Turn them on in your phone's Settings, then come back.",
    unsupported: "This browser can't show notifications." }[st] || '';
  const can = st === 'on' || st === 'off';
  return `<div class="sec"><h2>Notifications</h2></div>
    <div class="pushrow"><span class="muted">${esc(text)}</span>${can ? `<button class="switch" role="switch" aria-checked="${st === 'on'}" aria-label="Notifications" data-act="pushToggle"><i></i></button>` : ''}</div>`;
}
const keyBytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((k.length + 3) % 4)), c => c.charCodeAt(0));
async function togglePush() { if (S.push === 'on') await pushOff(false); else if (S.push === 'off') await pushOn(); }
async function pushOn() {
  S.push = 'busy'; render();
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { S.push = perm === 'denied' ? 'denied' : 'off'; render(); return; }
    const { data, error } = await sb.functions.invoke('notify', { body: { kind: 'key' } });
    if (error || !data || !data.publicKey) throw new Error('no key');
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.publicKey) });
    const j = sub.toJSON();
    const { error: e2 } = await sb.rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (e2) throw e2;
    S.push = 'on'; toast('Notifications on');
  } catch { S.push = 'off'; toast("Notifications couldn't be turned on. Try again."); }
  render();
}
async function pushOff(quiet) {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
  if (sub) { await sb.rpc('drop_push', { p_endpoint: sub.endpoint }); await sub.unsubscribe().catch(() => {}); }
  if (!quiet) { S.push = 'off'; toast('Notifications off'); render(); }
}
// tell the other person's phone; the server checks you really sent it, and sends at most one per item
function notify(kind, id) { if (id) sb.functions.invoke('notify', { body: { kind, id } }).catch(() => {}); }
// open the screen a notification points at
function openFrom(open) {
  const [kind, a, b] = String(open || '').split(':');
  if (kind === 'chat' && a && isFriend(a)) openChat(a);
  else if (kind === 'card' && a && b) push({ type: 'card', uid: a, id: b });
  else if (kind === 'duel' && a && window.PD_EXT) PD_EXT.open(a);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.open && S.uid) openFrom(e.data.open); });

// ----- sorting (index and cards) -----
const SORTS = { number: 'Card categories', added: 'Recently added', name: 'Name A to Z', newest: 'Newest photo', oldest: 'Oldest photo', rarity: 'Rarity' };
const RANK = { rare: 2, uncommon: 1, common: 0 };
function sortKey() { if (!S.sort) { try { S.sort = localStorage.getItem('fm-isort'); } catch {} } if (!SORTS[S.sort]) S.sort = 'number'; return S.sort; }
// items: { name, num, photos: [sightings] }
function sortGroups(items) {
  const k = sortKey(), when = s => s.takenAt || s.createdAt;
  const newest = it => Math.max(...it.photos.map(when)), oldest = it => Math.min(...it.photos.map(when));
  const best = it => Math.max(...it.photos.map(s => RANK[s.rarity] || 0));
  const added = it => Math.max(...it.photos.map(s => s.createdAt));
  const cmp = { number: (a, b) => a.num - b.num, added: (a, b) => added(b) - added(a), name: (a, b) => a.name.localeCompare(b.name, 'en') || a.num - b.num,
    newest: (a, b) => newest(b) - newest(a), oldest: (a, b) => oldest(a) - oldest(b), rarity: (a, b) => best(b) - best(a) || a.num - b.num }[k];
  return items.sort(cmp);
}
// the main index orders its categories the same way: by name, by newest or oldest find, or by rarest card
function sortCats(cats, ix) {
  const k = sortKey(); if (k === 'number') return cats;
  const mine = mineList(), when = s => s.takenAt || s.createdAt;
  const inCat = c => mine.filter(s => (CAT[s.cat] ? s.cat : 'other') === c.key);
  const score = c => { const l = inCat(c); if (!l.length) return null;
    return k === 'added' ? Math.max(...l.map(s => s.createdAt)) : k === 'newest' ? Math.max(...l.map(when)) : k === 'oldest' ? -Math.min(...l.map(when)) : k === 'rarity' ? Math.max(...l.map(s => RANK[s.rarity] || 0)) * 1e6 + l.length : 0; };
  if (k === 'name') return [...cats].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return [...cats].map((c, i) => ({ c, i, v: score(c) })).sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity) || a.i - b.i).map(x => x.c);
}
const sortChip = () => `<button class="sortchip" data-act="sortOpen" aria-label="Sort by ${esc(SORTS[sortKey()])}">${sv(I.sort, 15, 2)}Sort: ${esc(SORTS[sortKey()])}</button>`;

// ----- cards: one per animal, like a Pokédex -----
function cardGrid(uid, list, newest) {
  const nums = numbers(list), groups = new Map();
  for (const s of list) { const k = low(s.name); const g = groups.get(k) || []; g.push(s); groups.set(k, g); }
  const items = [...groups.entries()].map(([k, g]) => ({ k, g, name: g[0].name, num: nums.get(k), photos: g }));
  const added = it => Math.max(...it.photos.map(x => x.createdAt));
  const order = (newest ? items.sort((a, b) => added(b) - added(a)) : sortGroups(items)).map(x => [x.k, x.g]);
  const rank = RANK;
  return `<div class="cards">${order.map(([k, g]) => {
    g.sort((a, b) => b.createdAt - a.createdAt);
    const best = g.reduce((m, x) => rank[x.rarity] > rank[m.rarity] ? x : m, g[0]), cover = g[0], n = nums.get(k);
    const act = g.length > 1 ? `data-act="stack" data-uid="${esc(uid)}" data-key="${esc(k)}" data-id="${esc(cover.id)}"` : `data-act="card" data-uid="${esc(uid)}" data-id="${esc(cover.id)}"`;
    return `<button ${act} class="${cardCls(uid).trim()}" style="${cardStyle(uid)}" aria-label="#${pad(n)} ${esc(cover.name)}${g.length > 1 ? ', spotted ' + g.length + ' times' : ''}"><img src="${esc(thumb(cover.path))}" alt="" loading="lazy"${fp(cover)}><span class="n">#${pad(n)}</span>${best.rarity !== 'common' ? `<span class="rdot ${best.rarity}" aria-hidden="true">${best.rarity === 'rare' ? '★' : '◆'}</span>` : ''}${g.length > 1 ? `<span class="xn">×${g.length}</span>` : ''}</button>`;
  }).join('')}</div>`;
}
function vStack(t) {
  const list = listOf(t.uid).filter(s => low(s.name) === t.key).sort((a, b) => b.createdAt - a.createdAt);
  const n = numbers(listOf(t.uid)).get(t.key) || 0, name = list[0] ? list[0].name : '';
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>#${pad(n)} ${esc(name)}</h1></header>
  <main>${list.length ? `<p class="muted" style="margin:0 0 12px">Spotted ${list.length} time${list.length === 1 ? '' : 's'}${t.uid === S.uid ? '' : ' by ' + esc(nameOf(t.uid))}.</p>
    <div class="stackgrid">${list.map(s => { const c = S.likeCounts[s.id];
      return `<button class="frame rar-${esc(s.rarity)}${cardCls(t.uid)}" style="${cardStyle(t.uid)}" data-act="card" data-uid="${esc(t.uid)}" data-id="${esc(s.id)}" aria-label="${esc(s.name)}, ${esc(shortDate(s.takenAt || s.createdAt))}"><img src="${esc(thumb(s.path))}" alt="" loading="lazy"${fp(s)}>
        <div class="cap"><b>${esc(shortDate(s.takenAt || s.createdAt))} ${rarBadge(s)}</b><span class="capr">${likeIcons(c || { likes: s.likes, supers: s.supers }, true)}</span></div></button>`; }).join('')}</div>`
    : `<p class="empty">${S.loaded ? 'Nothing here.' : '<span class="dots">Loading</span>'}</p>`}</main>`;
}

// ----- likes and comments -----
const likeIcons = (c, small) => `${c.likes ? `<span class="lk">${sv(I.heart, small ? 13 : 17, 2)}<b>${c.likes}</b></span>` : ''}${c.supers ? `<span class="lk sup">${sv(I.star, small ? 13 : 17, 2)}<b>${c.supers}</b></span>` : ''}`;
const likedOnce = () => { try { return !!localStorage.getItem('fm-liked'); } catch { return false; } };
function leftLine() { const l = S.left || { like: 0, super: 0 }; return `${l.like} like${l.like === 1 ? '' : 's'} and ${l.super} super like${l.super === 1 ? '' : 's'} left today`; }
function likesBox(s, mine) {
  const c = S.likeCounts[s.id] || { likes: s.likes || 0, supers: s.supers || 0 };
  const counts = c.likes || c.supers ? `<span class="lcount" aria-label="${c.likes} likes, ${c.supers} super likes">${likeIcons(c)}</span>` : '';
  if (mine) {
    const who = (S.likesOn.get(s.id) || []).map(l => esc(nameOf(l.user_id)) + (l.super ? ' (super)' : '')).join(', ');
    return counts || who ? `<section class="likes">${counts}${who ? `<span class="lwho">Liked by ${who}</span>` : ''}</section>` : '';
  }
  if (!isFriend(s.owner)) return '';
  const mineL = S.myLikes.get(s.id), left = S.left || { like: 0, super: 0 };
  if (mineL !== undefined) return `<section class="likes">${counts}<span class="lme">${mineL ? 'You super liked this' : 'You liked this'} · <button class="linkish" data-act="unlike" data-id="${esc(s.id)}">Take back</button></span><span class="lhelp">${leftLine()}</span></section>`;
  return `<section class="likes">${counts}<span class="lbtns">
    <button class="btn line sm" data-act="like" data-id="${esc(s.id)}" ${left.like > 0 ? '' : 'disabled'}>${sv(I.heart, 18, 2)} Like <small>${left.like} left</small></button>
    <button class="btn line sm sup" data-act="like" data-id="${esc(s.id)}" data-super="1" ${left.super > 0 ? '' : 'disabled'}>${sv(I.star, 18, 2)} Super like <small>${left.super} left</small></button></span>
    ${likedOnce() ? '' : `<span class="lhelp">Everyone gets 3 likes and 1 super like a day, so a super like is your favourite of the day. They come back at midnight. You can also double-tap a photo in the feed to like it.</span>`}</section>`;
}
function commentsBox(s, mine) {
  const list = S.comments.get(s.id) || [];
  if (mine) { const rt = S.replyTo && S.replyTo.sid === s.id ? S.replyTo.who : null;
    return list.length ? `<section class="comments"><h2>Comments</h2><p class="muted csub" style="margin:0 2px 4px">Each comment is between you and the person who wrote it.</p>${list.map(c => commentRow(c, true)).join('')}
    ${rt ? `<form class="cform" data-form="comment" data-id="${esc(s.id)}" data-reply="${esc(rt)}"><div class="field"><textarea id="ctext" rows="1" maxlength="500" placeholder="Reply to ${esc(nameOf(rt))}" aria-label="Reply to ${esc(nameOf(rt))}"></textarea></div><button class="btn dark sm" type="submit">Reply</button></form>
      <p class="muted csub"><button class="linkish" data-act="replyCancel">Cancel</button><span class="ccount" id="ccount" aria-live="polite"></span></p>` : ''}</section>` : ''; }
  if (!isFriend(s.owner)) return '';
  return `<section class="comments"><h2>Comment</h2>
    ${list.map(c => commentRow(c, false)).join('')}
    <form class="cform" data-form="comment" data-id="${esc(s.id)}"><div class="field"><textarea id="ctext" rows="1" maxlength="500" placeholder="Write to ${esc(nameOf(s.owner))}" aria-label="Write a comment"></textarea></div><button class="btn dark sm" type="submit">Post</button></form>
    <p class="muted csub"><span>Only ${esc(nameOf(s.owner))} sees your comments.</span><span class="ccount" id="ccount" aria-live="polite"></span></p></section>`;
}
function commentRow(c, mine) {
  const to = c.reply_to && mine && c.author === S.uid ? ` <span class="t">to ${esc(nameOf(c.reply_to))}</span>` : '';
  return `<div class="crow${c.reply_to ? ' rep' : ''}"><div class="cbody"><b>${esc(c.author === S.uid ? 'You' : nameOf(c.author))}</b>${to} <span class="t">${ago(Date.parse(c.created_at))}</span><div>${esc(c.body)}</div></div>
    ${mine && c.author !== S.uid && isFriend(c.author) ? `<button class="btn line sm creply" data-act="replyComment" data-id="${esc(c.id)}">Reply</button>` : ''}
    ${mine || c.author === S.uid ? `<button class="ib" data-act="delComment" data-id="${esc(c.id)}" aria-label="Delete comment">${sv(I.close, 18, 2)}</button>` : ''}</div>`;
}
async function giveLike(id, isSuper, shown) {
  try { localStorage.setItem('fm-liked', '1'); } catch {}
  if (!shown) { likeNow(id, isSuper); render(); }
  const { data, error } = await sb.rpc('give_like', { sid: id, is_super: !!isSuper });
  if (error) { toast("That like didn't go through. Try again."); await loadLikes(); render(); return; }
  const msg = { none_left: isSuper ? "You've used today's super like. It's back at midnight." : "You've used today's 3 likes. They're back at midnight.", already: 'You already liked this one.', own: "You can't like your own photo.", not_found: "You can only like friends' photos." }[data];
  if (msg) toast(msg); // a like that worked needs no words: the heart says it
  if (data === 'ok') notify('like', id);
  await loadLikes(); render();
}
async function takeBack(id) { await sb.rpc('take_back_like', { sid: id }); await loadLikes(); render(); }
async function postComment(id, body, replyTo) {
  const row = { sighting_id: id, body }; if (replyTo) row.reply_to = replyTo;
  const { data, error } = await sb.from('comments').insert(row).select().single();
  if (!error && replyTo) S.replyTo = null;
  if (error) { toast("That comment didn't post. Try again."); return; }
  notify('comment', data.id);
  await loadComments(); render();
}
// the owner's reply goes into their chat with the person who commented
function replyComment(id) {
  let c = null, sid = null; for (const [k, list] of S.comments) { const x = list.find(y => y.id === id); if (x) { c = x; sid = k; break; } }
  if (!c) return;
  S.replyTo = { sid, who: c.author }; render(true);
  setTimeout(() => { const t = $('#ctext'); if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); } }, 60);
}
async function delComment(id) {
  const { error } = await sb.from('comments').delete().eq('id', id);
  if (error) { toast("Couldn't delete that comment."); return; }
  for (const [k, list] of S.comments) S.comments.set(k, list.filter(c => c.id !== id));
  render();
}
async function loadLikes() {
  const [rows, left, counts] = await Promise.all([
    sb.from('likes').select('*').limit(5000),
    sb.rpc('likes_left'),
    S.all.length ? sb.rpc('like_counts', { ids: S.all.map(x => x.id) }) : Promise.resolve({ data: {} })]);
  if (!rows.error && rows.data) {
    S.myLikes = new Map(); S.likesOn = new Map();
    for (const l of rows.data) {
      if (l.user_id === S.uid) S.myLikes.set(l.sighting_id, !!l.super);
      else { const a = S.likesOn.get(l.sighting_id) || []; a.push(l); S.likesOn.set(l.sighting_id, a); }
    }
    await loadProfiles(rows.data.map(l => l.user_id));
  }
  if (!left.error && left.data) S.left = left.data;
  if (!counts.error && counts.data) S.likeCounts = counts.data;
  for (const x of S.all) if (x.counted) S.likeCounts[x.id] = { likes: x.likes, supers: x.supers };
}
async function loadComments() {
  const { data, error } = await sb.from('comments').select('*').order('created_at', { ascending: true }).limit(3000);
  if (error || !data) return;
  S.comments = new Map();
  for (const c of data) { const a = S.comments.get(c.sighting_id) || []; a.push(c); S.comments.set(c.sighting_id, a); }
  await loadProfiles(data.map(c => c.author));
}

// ----- index -----
function tile(item, s, code, hint, count) {
  if (s) return `<button class="tile" ${count > 1 ? `data-act="stack" data-key="${esc(low(s.name))}"` : 'data-act="card"'} data-uid="${esc(S.uid)}" data-id="${esc(s.id)}"><span class="sq found${cardCls(S.uid)}" style="${cardStyle(S.uid)}"><img src="${esc(thumb(s.path))}" alt="" loading="lazy"${fp(s)}><span class="n">${code}</span>${count > 1 ? `<span class="xn">×${count}</span>` : ''}</span><b>${esc(item)}</b></button>`;
  if (hint === true) return `<div class="tile unseen"><span class="sq">?<span class="n">${code}</span></span><b>${esc(item)}</b><span class="nf">Not found yet</span></div>`;
  return `<div class="tile unseen"><span class="sq">?<span class="n">${code}</span></span>${esc(hint)}</div>`;
}
function catTiles(b) {
  const L = LETTER[b.cat.key];
  const code = i => L + String(i + 1).padStart(2, '0');
  const all = b.cat.items.map((it, i) => ({ name: it[0], s: b.seen.get(it[0]), code: code(i), hint: it[1] }))
    .concat(b.extras.map((s, i) => ({ name: s.name, s, code: code(b.cat.items.length + i) })));
  // found ones first, in card number order (#001, #002...), so a new find is never buried behind rows of question marks
  const nums = numbers(mineList()), mine = mineList();
  const found = sortGroups(all.filter(x => x.s).map(x => ({ ...x, num: nums.get(low(x.s.name)) || 0, photos: mine.filter(m => low(m.name) === low(x.s.name)) }))), todo = all.filter(x => !x.s);
  return found.concat(todo).map(x => tile(x.name, x.s && x.photos ? [...x.photos].sort((a, b) => b.createdAt - a.createdAt)[0] : x.s, x.code, x.hint, x.photos ? x.photos.length : 0)).join('');
}
function vIndex() {
  const ix = indexFor(mineList()), q = low(S.q);
  let body;
  if (!S.loaded) body = `<p class="empty"><span class="dots">Loading your animals</span></p>`;
  else if (q) {
    const found = [], todo = [], nums = numbers(mineList()), mine = mineList();
    for (const k in ix.cats) { const b = ix.cats[k], L = LETTER[k];
      b.cat.items.forEach((it, i) => { if (!low(it[0]).includes(q)) return; const s = b.seen.get(it[0]), code = L + String(i + 1).padStart(2, '0'); (s ? found : todo).push({ name: it[0], s, code }); });
      b.extras.forEach((s, i) => { if (low(s.name).includes(q)) found.push({ name: s.name, s, code: L + String(b.cat.items.length + i + 1).padStart(2, '0') }); }); }
    const hits = sortGroups(found.map(x => ({ ...x, num: nums.get(low(x.s.name)) || 0, photos: mine.filter(m => low(m.name) === low(x.s.name)) })))
      .map(x => tile(x.name, [...x.photos].sort((a, b) => b.createdAt - a.createdAt)[0] || x.s, x.code, undefined, x.photos.length)).concat(todo.map(x => tile(x.name, null, x.code, true)));
    body = hits.length ? `<div class="grid3">${hits.join('')}</div>` : `<p class="empty">No animals or breeds match that.</p>`;
  } else if (sortKey() !== 'number' && ix.found) {
    body = cardGrid(S.uid, mineList()); // a sort picked: every card you've added, in that order
  } else {
    body = `<div class="grid2">${sortCats(CATEGORIES.filter(c => c.items.length || ix.cats[c.key].found), ix).map(c => { const b = ix.cats[c.key]; const pct = b.total ? Math.round(b.found / b.total * 100) : 0;
      return `<button class="cat" data-act="cat" data-key="${c.key}" aria-label="${esc(c.name)}, ${b.found} of ${b.total} found"><span class="ic">${doodle(c.icon, 60)}</span><span class="nm">${esc(c.name)}<span><b>${b.found}</b>/${b.total}</span></span><span class="bar"><i style="width:${pct}%"></i></span></button>`; }).join('')}</div>`;
  }
  const pct = ix.total ? Math.round(ix.found / ix.total * 100) : 0;
  return `<header class="top" style="flex-direction:column;align-items:stretch;gap:12px">
    <div class="idxhead"><h1 style="font-size:26px">My index</h1>${topIcons()}</div>
    <div class="bar" style="background:var(--soft)"><i style="width:${pct}%"></i></div>
    <label class="field" for="search">${sv(I.search, 18)}<input id="search" type="search" placeholder="Search animals or breeds" value="${esc(S.q)}" autocomplete="off"></label>
    ${S.loaded ? `<div class="sortrow"><span class="idxcount"><b>${ix.found}</b> <span class="muted">/ ${ix.total} found</span></span>${ix.found ? sortChip() : ''}</div>` : ''}</header>
  <main id="idxbody">${body}</main>`;
}
function vCat(t) {
  const b = indexFor(mineList()).cats[t.key];
  return `<header class="top" style="flex-direction:column;align-items:stretch;gap:10px">
    <button class="back" data-act="pop">${sv(I.back, 22, 2)}My index</button>
    <div class="idxhead"><span style="display:flex;align-items:center;gap:10px">${doodle(b.cat.icon, 42, 3.1)}<h1>${esc(b.cat.name)}</h1></span><span><b>${b.found}</b> <span class="muted">/ ${b.total} ${esc(b.cat.unit)}</span></span></div>

    <div class="bar" style="background:var(--soft)"><i style="width:${b.total ? Math.round(b.found / b.total * 100) : 0}%"></i></div></header>
  <main>${b.total ? `<div class="grid3">${catTiles(b)}</div>` : `<p class="empty">Nothing here yet.</p>`}</main>`;
}

// ----- profile -----
function friendButton(uid) {
  if (isFriend(uid)) return `<button class="ib ring" data-act="chat" data-uid="${esc(uid)}" aria-label="Message ${esc(nameOf(uid))}">${sv(I.msg, 22)}</button>`;
  if (S.incoming.includes(uid)) return `<button class="btn dark" data-act="accept" data-uid="${esc(uid)}" style="min-height:44px">Accept</button>`;
  if (S.outgoing.includes(uid)) return `<span class="muted" style="font-size:13px">Requested</span>`;
  return `<button class="btn dark" data-act="addUid" data-uid="${esc(uid)}" style="min-height:44px">Add</button>`;
}
// sections on Me that fold away; remembered on this phone
const isOpen = k => { try { return localStorage.getItem('fm-open-' + k) !== '0'; } catch { return true; } };
const foldHead = (k, label) => `<button class="foldh" data-act="fold" data-k="${k}" aria-expanded="${isOpen(k)}"><h2>${label}</h2><span class="chev">${sv(I.back, 16, 2.2)}</span></button>`;
// friends' cards you've liked, super liked or commented on
function likedSection() {
  const mark = new Map();
  for (const [id, sup] of S.myLikes) mark.set(id, sup ? 'super' : 'like');
  for (const [id, list] of S.comments) if (list.some(c => c.author === S.uid && !c.reply_to) && !mark.has(id)) mark.set(id, 'comment');
  const cards = S.all.filter(x => x.owner !== S.uid && mark.has(x.id)).sort((a, b) => b.createdAt - a.createdAt);
  if (!cards.length) return '';
  const ic = k => k === 'super' ? sv(I.star, 13, 2) : k === 'like' ? sv(I.heart, 13, 2) : sv(I.msg, 13, 2);
  return `<div class="sec">${foldHead('liked', "Cards I've liked")}<span class="secr muted" style="font-size:13px">${cards.length}</span></div>
    ${isOpen('liked') ? `<div class="cards">${cards.map(x => `<button class="${cardCls(x.owner).trim()}" style="${cardStyle(x.owner)}" data-act="card" data-uid="${esc(x.owner)}" data-id="${esc(x.id)}" aria-label="${esc(x.name)} by ${esc(nameOf(x.owner))}"><img src="${esc(thumb(x.path))}" alt="" loading="lazy"${fp(x)}><span class="mk ${mark.get(x.id)}">${ic(mark.get(x.id))}</span><span class="by">${esc(nameOf(x.owner))}</span></button>`).join('')}</div>` : ''}`;
}
function vProfile(t) {
  const uid = t.uid, mine = uid === S.uid, p = profOf(uid) || {}, list = listOf(uid);
  const sp = species(list), top = (p.top3 || []).map(id => list.find(s => s.id === id)).filter(Boolean);
  const locked = !mine && !isFriend(uid);
  const head = t.type ? `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><span style="flex:1"></span></header>`
    : `<header class="top"><h1 style="font-size:26px">Me</h1><button class="ib" data-act="settings" aria-label="Settings">${sv(I.gear, 24)}</button>${topIcons()}</header>`;
  const pinned = list.some(s => s.lat != null);
  const secretNew = !mine && (S.secret.get(uid) || []).some(m => m.recipient === S.uid && !m.read_at);
  return `${head}<main>
    <div class="prof"><div class="avwrap">${avatarHtml(p, 76)}${mine ? `<button class="pencil" data-act="avatar" aria-label="Edit profile">${sv(I.pencil, 15, 2, '#F4F0E4')}</button>` : ''}</div>
      <div class="meta"><div class="un">${esc(nameOf(uid))}</div><div class="muted" style="font-size:14px">${locked ? 'Not friends yet' : !S.loaded ? '&nbsp;' : `${sp.length} found${mine ? ' · ' + S.friends.length + ' friend' + (S.friends.length === 1 ? '' : 's') : ''}`}</div>
        ${mine ? `<button class="btn line sm editp" data-act="avatar">Edit profile</button>` : ''}</div>
      ${mine ? '' : (isFriend(uid) && window.PD_EXT ? PD_EXT.profileBtn(uid) : '') + friendButton(uid)}</div>
    ${locked ? `<div class="empty"><div>${doodle('frog', 64)}</div><p>Become friends to see ${esc(nameOf(uid))}'s animals.</p></div>` : `
    ${!mine && !top.length ? '' : `<div class="sec"><h2>${mine ? 'My top 3' : 'Top 3'}</h2>${mine ? `<button data-act="t3open">${top.length ? 'Edit' : 'Pick'}</button>` : ''}</div>
    <div class="top3">${[0, 1, 2].map(i => { const s = top[i];
      return s ? `<button class="t3${cardCls(uid)}" style="${cardStyle(uid)}" data-act="card" data-uid="${esc(uid)}" data-id="${esc(s.id)}"><img src="${esc(thumb(s.path))}" alt=""${fp(s)}><b>${esc(s.name)}</b></button>`
        : mine ? `<button class="t3 empty" data-act="t3open" aria-label="Pick a favourite"><span class="ph">+</span></button>` : ''; }).join('')}</div>`}
    <div class="sec">${mine ? foldHead('cards', 'My cards') : '<h2>Cards</h2>'}<span class="secr">${pinned ? `<button class="ib" data-act="mapOf" data-uid="${esc(uid)}" aria-label="Map">${sv(I.map, 20)}</button>` : ''}</span></div>
    ${mine && !isOpen('cards') ? '' : !S.loaded ? `<p class="empty"><span class="dots">Loading</span></p>` : list.length ? cardGrid(uid, list, true)
      : `<p class="empty">${mine ? 'Your cards show up here once you save an animal.' : 'No cards yet.'}</p>`}
    ${mine ? likedSection() : ''}
    ${!mine && isFriend(uid) ? `<button class="quietdel" data-act="unfriend" data-uid="${esc(uid)}">${S.delArm === 'f' + uid ? 'Tap again to remove' : 'Remove friend'}</button>` : ''}`}
    <p class="legal"><button data-act="policy" data-uid="${mine ? '' : esc(uid)}">View privacy policy${secretNew ? '<i class="pdot" aria-hidden="true"></i>' : ''}</button></p>
  </main>`;
}
const HELP = [
  ['Adding an animal', 'Tap the camera, take or pick a photo, and Purrdex works out the animal. If it gets it wrong, tap "Wrong animal?" and type it in. Add a nickname if you know its name.'],
  ['Your cards', 'Each animal gets one card, numbered in the order you found it. Spot the same animal again and it stacks, shown as ×2. Tap a card to flip it for when, where, its origins and a fun fact. Swipe left or right to move to the next card.'],
  ['Rarity', 'Every save rolls a rarity, like opening a pack. About 1 in 4 cards is Uncommon and about 1 in 17 is Rare. It has nothing to do with how rare the animal is.'],
  ['Likes and super likes', 'You get 3 likes and 1 super like a day, and they come back at midnight. In the feed, double-tap a friend\'s photo to like it, or hold it for 2 seconds to super like it.'],
  ['Comments', 'Only you and the card\'s owner see what you write. The owner can reply right on the card.'],
  ['Nicknames', 'Open one of your cards, tap ⋯ in the top corner, then Add a nickname. Friends see it on the card.'],
  ['My index', 'Your index shows every animal by category. Pick a sort to see all your cards in that order instead, or Card categories to go back.'],
  ['Location', 'Your exact spot stays private. Friends see your pins rounded to about 2 km.'],
  ['Notifications', 'The bell shows likes, comments and friend requests. Swipe one sideways to delete it. To get alerts on your iPhone, add Purrdex to your home screen from Safari, open it from there, then turn on Notifications in Settings.']
];
function vHelp() {
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>How it works</h1></header>
  <main class="help">${HELP.map(([q, a]) => `<details><summary>${esc(q)}<span class="chev">${sv(I.back, 16, 2.2)}</span></summary><p>${esc(a)}</p></details>`).join('')}</main>`;
}
function vSettings() {
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Settings</h1></header>
  <main>
    <button class="btn line wide" data-act="help" style="margin-top:4px">How Purrdex works</button>
    ${nightRow()}${pushRow()}
    <div class="sec"><h2>Account</h2></div>
    <div class="acct"><span class="muted">Signed in as ${esc(S.email)}</span><button class="btn line wide" data-act="changePass">Change password</button><button class="btn line wide" data-act="signOut">Sign out</button>
      <button class="quietdel" data-act="deleteAccount">${S.delArm === 'acct' ? 'Tap again to delete everything' : 'Delete my account'}</button>
      ${S.delArm === 'acct' ? '<p class="err" style="text-align:center">This deletes your sightings, photos, notes, friends and messages for good.</p>' : ''}</div>
    <p class="legal"><button data-act="policy" data-uid="">Privacy policy</button></p>
  </main>`;
}
function vAvatar() {
  const d = S.avDraft || {};
  const ac = d.avatar_color || (S.profile && S.profile.avatar_color) || '', cc = d.card_color || (S.profile && S.profile.card_color) || 'moss';
  const prev = d.type === 'photo' ? `<span class="av" style="width:120px;height:120px"><img src="${esc(d.preview || avatarUrl(d.path))}" alt=""></span>` : avatarHtml({ avatar: { type: 'icon', icon: d.icon || 'koala' }, avatar_color: ac }, 120);
  const swatches = (act, cur, plain) => `<div class="swatches${plain ? ' seven' : ''}" role="radiogroup">${plain ? `<button role="radio" class="plain" aria-checked="${cur === 'none'}" aria-label="Default green" data-act="${act}" data-k="none">${cur === 'none' ? sv(I.check, 18, 2.4) : ''}</button>` : ''}${Object.entries(COLORS).map(([k, c]) => `<button role="radio" aria-checked="${cur === k}" aria-label="${esc(c.name)}" data-act="${act}" data-k="${k}" style="background:${plain ? AV_TINT[k] : c.bg};color:${plain ? AV_INK : c.fg}">${cur === k ? sv(I.check, 18, 2.4) : ''}</button>`).join('')}</div>`;
  const ccol = COLORS[cc];
  return `<header class="top"><button class="back" data-act="pop">${sv(I.back, 22, 2)}Profile</button></header>
  <main class="stack" style="align-items:stretch">
    <h1 style="font-size:26px">Edit profile</h1>
    <div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin:8px 0">${prev}</div>
    <div><label class="lab" for="unameIn">Username</label>
      <div class="field"><span class="muted">@</span><input id="unameIn" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20" value="${esc(d.username ?? ((S.profile && S.profile.username) || ''))}"></div>
      ${S.unameErr ? `<p class="err">${esc(S.unameErr)}</p>` : '<p class="muted csub" style="margin:6px 2px 0">3 to 20 letters, numbers, dots or underscores. Friends stay friends if you change it.</p>'}</div>
    <label for="avIn" class="btn brown wide">${sv(I.cam, 22, 2)}Use a photo</label>
    <span class="lab" style="margin-top:6px">Or pick an animal</span>
    <div class="avgrid">${Object.keys(DOODLES).map(k => `<button data-act="avIcon" data-icon="${k}" aria-label="${k}" aria-pressed="${d.type !== 'photo' && (d.icon || 'koala') === k}">${doodle(k, 54)}</button>`).join('')}</div>
    ${d.type === 'photo' ? '' : `<span class="lab" style="margin-top:6px">Picture background</span>
    ${swatches('avColor', ac || 'none', true)}`}
    <span class="lab" style="margin-top:6px">Card colour</span>
    ${swatches('cardColor', cc)}
    <div class="frame minicard${cc === 'almond' ? ' cc-light' : ''}" style="--cc:${ccol.bg};--ccfg:${ccol.fg};--ccsub:${ccol.sub}" aria-hidden="true"><div class="cap"><b>Your cards</b><span>#001</span></div></div>
    <button class="btn dark wide" data-act="avSave" ${S.avSaving ? 'disabled' : ''}>${S.avSaving ? '<span class="dots">Saving</span>' : 'Save'}</button>
  </main>`;
}

// ----- privacy policy (and the way into secret chat) -----
function vPolicy(t) {
  const html = typeof policyHtml === 'function' ? policyHtml(CFG) : '<p>The privacy policy is missing.</p>';
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Privacy policy</h1></header>
  <main class="policy">${html}
    ${t.uid && S.uid ? `<div class="policyend"><button class="btn line" data-act="secret" data-uid="${esc(t.uid)}">Click for more</button></div>` : ''}</main>`;
}

// ----- friends -----
function vFriends() {
  const reqs = S.incoming.map(f => `<div class="frow req"><button data-act="profile" data-uid="${esc(f)}">${avatarHtml(S.prof[f], 48)}</button>
      <div class="body"><button data-act="profile" data-uid="${esc(f)}" style="text-align:left"><div class="un">${esc(nameOf(f))}</div><div class="sub">Wants to be friends</div></button>
      <div class="reqbtns"><button class="btn dark sm" data-act="accept" data-uid="${esc(f)}">Accept</button><button class="btn line sm" data-act="decline" data-uid="${esc(f)}">Not now</button></div></div></div>`).join('');
  const rows = S.friends.map(f => { const p = S.prof[f]; const list = listOf(f); const sp = species(list); const last = [...list].sort((a, b) => b.createdAt - a.createdAt);
    return `<div class="frow"><button data-act="profile" data-uid="${esc(f)}" aria-label="Open ${esc(nameOf(f))}">${avatarHtml(p, 56)}</button>
      <div class="body"><button data-act="profile" data-uid="${esc(f)}" style="text-align:left"><div class="un">${esc(nameOf(f))}</div>
        <div class="sub">${sp.length} found${last[0] ? ' · Just found: ' + esc(last[0].name) : ''}</div></button>
        ${last.length ? `<div class="thumbs">${last.slice(0, 3).map(s => `<button data-act="card" data-uid="${esc(f)}" data-id="${esc(s.id)}" aria-label="${esc(s.name)}"><img src="${esc(thumb(s.path))}" alt="" loading="lazy"${fp(s)}></button>`).join('')}<button class="more" data-act="profile" data-uid="${esc(f)}">See all</button></div>` : ''}</div>
      <button class="ib ring" data-act="chat" data-uid="${esc(f)}" aria-label="Message ${esc(nameOf(f))}">${sv(I.msg, 22)}</button></div>`; }).join('');
  const waiting = S.outgoing.map(f => `<div class="frow req"><span>${avatarHtml(S.prof[f], 40)}</span><div class="body"><div class="un">${esc(nameOf(f))}</div><div class="sub">Request sent</div></div><button class="btn line sm" data-act="cancelReq" data-uid="${esc(f)}">Cancel</button></div>`).join('');
  const unread = unreadCount();
  return `<header class="top"><h1 style="font-size:26px">Friends</h1><button class="ib" data-act="invite" aria-label="Invite a friend">${sv(I.share, 22)}</button>${topIcons()}</header>
  <main>
    <div class="addrow"><label class="field" for="adduser"><span class="muted">@</span><input id="adduser" placeholder="Add by username" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"></label><button class="btn dark" data-act="addFriend">Add</button></div>
    ${S.addErr ? `<p class="err">${esc(S.addErr)}</p>` : ''}
    ${window.PD_EXT ? PD_EXT.friendsBar() : ''}
    ${reqs ? `<div class="sec"><h2>Requests</h2></div>${reqs}` : ''}
    ${rows ? (reqs ? '<div class="sec"><h2>Friends</h2></div>' : '') + rows : (reqs ? '' : `<div class="empty"><div>${doodle('frog', 64)}</div><p>Add friends by their username to see what they've found and message them.</p><button class="btn line" data-act="invite">${sv(I.share, 20)}Invite a friend</button></div>`)}
    ${waiting ? `<div class="sec"><h2>Waiting</h2></div>${waiting}` : ''}
  </main>`;
}

// ----- messages -----
function peerOf(m) { return m.sender === S.uid ? m.recipient : m.sender; }
function vInbox() {
  const rows = [...new Set([...S.msgs.keys(), ...S.friends])].map(uid => { const list = S.msgs.get(uid) || []; return { uid, last: list[list.length - 1], unread: list.some(m => m.recipient === S.uid && !m.read_at) }; })
    .filter(r => r.last || isFriend(r.uid))
    .sort((a, b) => (b.last ? Date.parse(b.last.created_at) : 0) - (a.last ? Date.parse(a.last.created_at) : 0));
  const preview = m => !m ? 'Say hi' : (m.sender === S.uid ? 'You: ' : '') + (m.body ? m.body : m.photo_path ? 'Sent a photo' : 'Sent a sticker');
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Messages</h1></header>
  <main>${rows.length ? rows.map(r => `<button class="irow" data-act="chat" data-uid="${esc(r.uid)}">${avatarHtml(profOf(r.uid), 52)}
      <span class="body"><span class="un">${esc(nameOf(r.uid))}</span><span class="sub ${r.unread ? 'new' : ''}">${esc(preview(r.last))}</span></span>
      <span class="t">${r.last ? ago(Date.parse(r.last.created_at)) : ''}${r.unread ? '<i class="dot" aria-label="New"></i>' : ''}</span></button>`).join('')
    : `<div class="empty"><div>${doodle('bird', 64)}</div><p>Add a friend first, then you can message them here.</p><button class="btn line" data-act="tab" data-tab="friends">Find friends</button></div>`}</main>`;
}
function reactChips(r, mine) {
  if (!r) return '';
  const counts = {}; let minePick = null;
  for (const [who, e] of Object.entries(r)) { if (!e) continue; counts[e] = (counts[e] || 0) + 1; if (who === S.uid) minePick = e; }
  const keys = Object.keys(counts); if (!keys.length) return '';
  return `<span class="reacts ${mine ? 'me' : 'them'}" aria-label="Reactions: ${esc(keys.join(' '))}">${keys.map(e => `<span class="${e === minePick ? 'mine' : ''}">${e}${counts[e] > 1 ? `<small>${counts[e]}</small>` : ''}</span>`).join('')}</span>`;
}
function bubbles(list, decode, reacts) {
  let lastDay = ''; const seen = new Set();
  list = list.filter(m => !seen.has(m.id) && seen.add(m.id));
  return list.map(m => {
    const at = Date.parse(m.created_at), day = shortDate(at), mine = m.sender === S.uid;
    const sep = day !== lastDay ? `<div class="daysep">${esc(day)}</div>` : ''; lastDay = day;
    const v = decode ? decode(m) : m;
    let inner = '';
    if (v.locked) inner = `<span class="txt muted">${esc(v.locked)}</span>`;
    if (v.photo_path) { const src = v.preview || photo(v.photo_path); inner += `<button class="mphotob" data-act="viewPhoto" data-src="${esc(src)}" aria-label="Open photo"><img class="mphoto" src="${esc(src)}" alt="Photo"></button>`; }
    if (v.sticker && DOODLES[v.sticker]) inner += `<span class="sticker">${doodle(v.sticker, 84, 2.6)}</span>`;
    if (v.body) inner += `<span class="txt">${esc(v.body)}</span>`;
    const bare = v.sticker && !v.body && !v.photo_path && !v.locked;
    const canReact = !m.sending && !m.failed && !v.locked;
    const bar = canReact && S.reactFor === m.id ? `<div class="rbar ${mine ? 'me' : 'them'}" role="group" aria-label="React to this message">${EMOJI.map(e => `<button data-act="react" data-id="${esc(m.id)}" data-e="${e}" aria-label="React ${e}" aria-pressed="${!!(reacts && reacts.get(m.id) && reacts.get(m.id)[S.uid] === e)}">${e}</button>`).join('')}${v.body ? `<button class="copy" data-act="copyMsg" data-id="${esc(m.id)}" aria-label="Copy message">Copy</button>` : ''}</div>` : '';
    return `${sep}${bar}<div class="bub ${mine ? 'me' : 'them'} ${bare ? 'bare' : ''} ${m.failed ? 'failed' : ''}" ${canReact ? `data-mid="${esc(m.id)}"` : ''}>${inner}<span class="mt">${esc(clock(at))}${m.failed ? ' · Not sent' : m.sending ? ' · Sending' : ''}</span></div>${reactChips(reacts && reacts.get(m.id), mine)}`;
  }).join('');
}
function composer(uid, form, photos) {
  return `${S.stickers ? `<div class="stickers" role="group" aria-label="Stickers">${Object.keys(DOODLES).map(k => `<button data-act="sendSticker" data-key="${k}" aria-label="Send ${k} sticker">${doodle(k, 44, 2.6)}</button>`).join('')}</div>` : ''}
  <form class="composer" data-form="${form}" data-uid="${esc(uid)}">
    ${photos ? `<label for="msgIn" class="ib" aria-label="Send a photo">${sv(I.photo, 24)}</label>` : ''}
    <button type="button" class="ib" data-act="stickers" aria-label="Stickers" aria-pressed="${S.stickers}">${sv(I.smile, 24)}</button>
    <div class="field"><textarea id="msgtext" rows="1" placeholder="Message" autocomplete="off" maxlength="2000" enterkeyhint="send" aria-label="Message"></textarea></div>
    <button type="submit" class="ib send" aria-label="Send">${sv(I.send, 22, 2, '#F4F0E4')}</button></form>`;
}
function vChat(t) {
  const uid = t.uid, list = S.msgs.get(uid) || [];
  return `<header class="top chathead"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button>
    <button data-act="profile" data-uid="${esc(uid)}" class="who">${avatarHtml(profOf(uid), 36)}<b>${esc(nameOf(uid))}</b></button>
    ${list.length ? `<button class="ib burnb" data-act="burnAsk" data-uid="${esc(uid)}" aria-label="Burn this chat">${sv(I.flame, 22, 1.8)}</button>` : ''}</header>
  <div class="chatlog" role="log" aria-label="Messages with ${esc(nameOf(uid))}">${bubbles(list, null, S.reacts) || `<p class="empty">No messages yet. Say hi, send a photo or a sticker.</p>`}${list.length && !localStorage.getItem('fm-reacted') ? '<p class="hint rhint">Long-press or double-tap a message to react</p>' : ''}</div>
  ${isFriend(uid) ? composer(uid, 'chat', true) : `<footer class="act"><p class="muted" style="margin:0;text-align:center">You can message ${esc(nameOf(uid))} once you're friends.</p></footer>`}`;
}

// ----- secret chat (end-to-end encrypted) -----
function vSecret(t) {
  const uid = t.uid, st = SEC.state;
  const head = `<header class="top chathead"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button>
    <span class="who">${sv(I.lock, 22, 2)}<b>${esc(nameOf(uid))}</b></span>
    ${st === 'ready' && (S.secret.get(uid) || []).length ? `<button class="ib burnb" data-act="burnAsk" data-uid="${esc(uid)}" data-secret="1" aria-label="Burn this chat">${sv(I.flame, 22, 1.8)}</button>` : ''}</header>`;
  if (st === 'move') return `${head}<main class="stack"><h1>Secret chat</h1><p>Your secret chat key lives on another phone or browser. If you set it up here instead, messages sent to the old one can't be opened here, and that one stops working.</p>
    <button class="btn dark wide" data-act="secretMove" data-uid="${esc(uid)}">Use this phone</button></main>`;
  if (st !== 'ready') return `${head}<main><p class="empty"><span class="dots">${st === 'error' ? 'Secret chat isn\'t available in this browser' : 'Unlocking'}</span></p></main>`;
  const theirs = S.prof[uid] && S.prof[uid].secret_key;
  const all = S.secret.get(uid) || [], list = [], reacts = new Map();
  // reactions travel as encrypted secret messages too; fold them onto the message they react to
  let locked = 0;
  for (const m of all) { const v = SEC.plain.get(m.id); if (v && v.react) { const r = reacts.get(v.react.to) || {}; r[m.sender] = v.react.r || null; reacts.set(v.react.to, r); } else if (v || m.sending || m.failed) list.push(m); else locked++; }
  return `${head}
  <div class="chatlog" role="log" aria-label="Secret messages with ${esc(nameOf(uid))}">
    <p class="secnote">Only you and ${esc(nameOf(uid))} can read these. They're locked on your phones before they're sent.${SEC.code[uid] ? ` Safety code: <b>${esc(SEC.code[uid])}</b>. If it matches on both phones, nobody is listening in.` : ''}</p>
    ${theirs ? '' : `<p class="secnote">${esc(nameOf(uid))} hasn't opened secret chat yet. You can send once they have.</p>`}
    ${locked ? `<p class="secnote">${locked === 1 ? 'One message was' : locked + ' messages were'} locked to a different phone or browser, so ${locked === 1 ? "it can't" : "they can't"} be opened here.</p>` : ''}
    ${bubbles(list, m => SEC.plain.get(m.id) || { locked: 'Can\'t open this one on this phone' }, reacts)}</div>
  ${theirs && isFriend(uid) ? composer(uid, 'secret', false) : ''}`;
}

// ----- map -----
let MAP = null; const mapView = {};
function mapPins(t) {
  const list = t.uid ? listOf(t.uid) : allPosts(S.mapFilter);
  return list.filter(s => typeof s.lat === 'number' && typeof s.lng === 'number');
}
function vMap(t) {
  const pins = mapPins(t);
  const chip = (k, label) => `<button class="chip" data-act="mapFilter" data-f="${k}" aria-pressed="${S.mapFilter === k}">${label}</button>`;
  return `<header class="top"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>${t.uid && t.uid !== S.uid ? esc(nameOf(t.uid)) + "'s map" : t.uid ? 'My map' : 'Map'}</h1></header>
  ${t.uid ? '' : `<div class="chips">${chip('all', 'Everyone')}${chip('mine', 'Mine')}${chip('friends', 'Friends')}</div>`}
  <div class="mapwrap"><div id="map" role="region" aria-label="Map of where photos were taken"></div>
  ${pins.length ? '' : `<p class="note mapnote">No pins yet. Photos with a location show up here. When you save an animal, tap Use my location if it isn't on the map.</p>`}</div>`;
}
function dropMap() {
  if (!MAP) return;
  try { mapView[MAP._fmKey] = { c: MAP.getCenter(), z: MAP.getZoom() }; MAP.remove(); } catch {}
  MAP = null;
}
const mapKey = t => (t.uid || '') + ':' + S.mapFilter + ':' + (t.focus || '');
// Pins are only redrawn when the set of sightings changes, so an open popup stays open while photos load.
function drawPins(t, first) {
  const pins = mapPins(t), sig = pins.map(s => s.id).join(',');
  if (!first && sig === MAP._sig) { for (const s of pins) { const m = MAP._mk[s.id], img = m && m.getElement() && m.getElement().querySelector('img'); const src = thumb(s.path); if (img && img.getAttribute('src') !== src) img.src = src; } return pins; }
  MAP._sig = sig; MAP._mk = {}; MAP._pins.clearLayers();
  // friends' pins are rounded to a grid, so several can land on one point: fan them out in a small circle
  const spot = new Map(); for (const s of pins) { const k = s.lat.toFixed(4) + ',' + s.lng.toFixed(4); const a = spot.get(k) || []; a.push(s.id); spot.set(k, a); }
  for (const s of pins) {
    const same = spot.get(s.lat.toFixed(4) + ',' + s.lng.toFixed(4)), n = same.length, i = same.indexOf(s.id);
    const r = n > 1 ? Math.min(40, 20 + n * 3) : 0, ang = n > 1 ? (2 * Math.PI * i) / n - Math.PI / 2 : 0, dx = Math.round(r * Math.cos(ang)), dy = Math.round(r * Math.sin(ang));
    const c = colorOf((profOf(s.owner) || {}).card_color, 'moss');
    const icon = L.divIcon({ className: 'pin', html: `<span class="pinimg" style="border-color:${c.key === 'almond' ? '#B3A887' : c.bg}"><img src="${esc(thumb(s.path))}" alt=""${fp(s)}></span>`, iconSize: [46, 54], iconAnchor: [23 - dx, 54 - dy], popupAnchor: [dx, -50 + dy] });
    const m = L.marker([s.lat, s.lng], { icon, title: s.name, keyboard: true, alt: s.name }).addTo(MAP._pins); MAP._mk[s.id] = m;
    const box = document.createElement('div'); box.className = 'pop';
    box.innerHTML = `<b>${esc(s.name)}</b><span>${esc(nameOf(s.owner))} · ${esc(shortDate(s.takenAt || s.createdAt))}</span>${s.place ? `<span>${esc(s.place)}</span>` : ''}<button type="button">Open card</button>`;
    box.querySelector('button').addEventListener('click', () => push({ type: 'card', uid: s.owner, id: s.id }));
    m.bindPopup(box, { closeButton: false });
    if (first && t.focus === s.id) setTimeout(() => { try { m.openPopup(); } catch {} }, 60);
  }
  return pins;
}
function initMap(t) {
  const el = $('#map', app); if (!el || !window.L) return;
  const key = mapKey(t);
  MAP = L.map(el, { zoomControl: false, attributionControl: true });
  MAP._fmKey = key; MAP._pins = L.layerGroup().addTo(MAP);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(MAP);
  L.control.zoom({ position: 'bottomright' }).addTo(MAP);
  const pins = drawPins(t, true), pts = pins.map(s => [s.lat, s.lng]);
  const saved = mapView[key], focus = pins.find(s => s.id === t.focus);
  if (saved) MAP.setView(saved.c, saved.z, { animate: false });
  else if (focus) MAP.setView([focus.lat, focus.lng], 15, { animate: false });
  else if (pts.length) MAP.fitBounds(pts, { padding: [50, 50], maxZoom: 14, animate: false });
  else MAP.setView([-25.5, 134], 4, { animate: false });
}

// ---------- actions ----------
let lastTap = { id: null, at: 0 }, pressT = null, pressAt = null, pressFired = false;
app.addEventListener('click', e => {
  if (pressFired) { const hit = e.target.closest('.bub[data-mid]'); const was = pressFired; pressFired = false; if (hit && hit.dataset.mid === was) { e.preventDefault(); e.stopImmediatePropagation(); return; } }
  if (S.reactFor && !e.target.closest('.rbar')) { S.reactFor = null; if (!e.target.closest('[data-act]')) { render(); return; } }
  const b = e.target.closest('.bub[data-mid]');
  if (b && !e.target.closest('[data-act]')) {
    const now = Date.now();
    if (lastTap.id === b.dataset.mid && now - lastTap.at < 350) { lastTap = { id: null, at: 0 }; openReact(b.dataset.mid); }
    else lastTap = { id: b.dataset.mid, at: now };
    return;
  }
}, true);
// long-press a message to react
app.addEventListener('pointerdown', e => {
  const b = e.target.closest('.bub[data-mid]'); clearTimeout(pressT); pressFired = false; if (!b) return;
  pressAt = { x: e.clientX, y: e.clientY };
  pressT = setTimeout(() => { pressFired = b.dataset.mid; openReact(b.dataset.mid); if (navigator.vibrate) navigator.vibrate(10); }, 450);
});
app.addEventListener('pointermove', e => { if (pressAt && Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y) > 10) clearTimeout(pressT); });
['pointerup', 'pointercancel'].forEach(t => app.addEventListener(t, () => { clearTimeout(pressT); pressAt = null; setTimeout(() => { pressFired = false; }, 400); }));
app.addEventListener('contextmenu', e => { if (e.target.closest('.bub[data-mid]')) e.preventDefault(); });
function openReact(mid) { S.reactFor = mid; S.stickers = false; render(); }
let tapAt = { id: '', at: 0 };
// a light tap felt in the hand: iPhone (Safari 18+) gives one when a switch toggles; Android uses vibrate
let hapticEl = null;
function haptic() {
  try { if (navigator.vibrate) { navigator.vibrate(12); return; }
    if (!hapticEl) { hapticEl = document.createElement('label'); hapticEl.className = 'hap'; hapticEl.setAttribute('aria-hidden', 'true'); hapticEl.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hapticEl); }
    hapticEl.click(); } catch {}
}
// the like moment: a heart (or a gold star for a super like) pops over the photo or button, outside the screen
// so a refresh underneath can't cut it short
function celebrate(el, kind, small) {
  const box = (el.querySelector('img') || el).getBoundingClientRect();
  const fx = document.createElement('div'); fx.className = 'pop ' + kind + (small ? ' small' : ''); fx.setAttribute('aria-hidden', 'true');
  fx.style.left = (box.left + box.width / 2) + 'px'; fx.style.top = (box.top + box.height / 2) + 'px';
  const icon = kind === 'super' ? I.star : I.heart, size = small ? 40 : 96;
  fx.innerHTML = `<i class="ring"></i>${kind === 'super' ? '<i class="sp"></i>'.repeat(8) : ''}<span class="ic">${sv(icon, size, 1.6)}</span>`;
  document.body.appendChild(fx); setTimeout(() => fx.remove(), 1100);
  haptic();
}
// count the like on screen straight away; the server catches up underneath
function likeNow(id, isSuper) {
  S.myLikes.set(id, !!isSuper);
  const c = S.likeCounts[id] || { likes: 0, supers: 0 }; S.likeCounts[id] = isSuper ? { ...c, supers: c.supers + 1 } : { ...c, likes: c.likes + 1 };
  if (S.left) S.left = isSuper ? { ...S.left, super: Math.max(0, S.left.super - 1) } : { ...S.left, like: Math.max(0, S.left.like - 1) };
}
function superHold(el, id) {
  holdDone = id; el.classList.remove('holding');
  if (S.myLikes.has(id)) return toast(S.myLikes.get(id) ? 'You already super liked this' : 'You already liked this. Take it back on the card to super like instead.');
  if (!S.left || S.left.super <= 0) return toast("You've used today's super like. It's back at midnight.");
  celebrate(el, 'super'); likeNow(id, true); holdRenders(1000);
  const cap = el.querySelector('.capr'); if (cap) { const c = S.likeCounts[id]; cap.innerHTML = likeIcons(c, true) + cap.innerHTML.replace(/^[\s\S]*?(#\d+)$/, '$1'); cap.querySelectorAll('.lk').forEach(x => x.classList.add('bump')); }
  giveLike(id, true, true);
}
let shT = null, holdAt = null, holdEl = null, holdDone = null;
let nSw = null;
app.addEventListener('touchstart', e => { const w = e.target.closest('.nwrap'); nSw = w && e.touches.length === 1 ? { w, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!nSw) return; const t = e.changedTouches[0], dx = t.clientX - nSw.x, dy = t.clientY - nSw.y, k = nSw.w.dataset.nk; nSw = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { S.nOpen = S.nOpen && S.nOpen.k === k ? null : { k, dir: dx > 0 ? 'r' : 'l' }; render(); }
}, { passive: true });
app.addEventListener('pointerdown', e => {
  const f = e.target.closest('.post .frame'); clearTimeout(shT); if (holdEl) holdEl.classList.remove('holding'); holdEl = null;
  if (!f || f.dataset.uid === S.uid || !isFriend(f.dataset.uid)) return;
  holdAt = { x: e.clientX, y: e.clientY }; holdEl = f;
  shT = setTimeout(() => { if (holdEl === f) f.classList.add('holding'); shT = setTimeout(() => superHold(f, f.dataset.id), 1700); }, 300);
});
app.addEventListener('pointermove', e => { if (holdAt && holdEl && Math.hypot(e.clientX - holdAt.x, e.clientY - holdAt.y) > 10) { clearTimeout(shT); holdEl.classList.remove('holding'); holdEl = null; } });
['pointerup', 'pointercancel'].forEach(t => app.addEventListener(t, () => { clearTimeout(shT); if (holdEl) holdEl.classList.remove('holding'); holdEl = null; holdAt = null; }));
app.addEventListener('contextmenu', e => { if (e.target.closest('.post .frame')) e.preventDefault(); });
function dblLike(el, id) {
  celebrate(el, 'like');
  if (S.myLikes.has(id)) return;
  if (!S.left || S.left.like <= 0) return toast('No likes left today. They come back at midnight.');
  likeNow(id, false); holdRenders(1000);
  const cap = el.querySelector('.capr'); if (cap) { const c = S.likeCounts[id]; cap.innerHTML = likeIcons(c, true) + cap.innerHTML.replace(/^[\s\S]*?(#\d+)$/, '$1'); cap.querySelector('.lk')?.classList.add('bump'); }
  giveLike(id, false, true);
}
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  const a = el.dataset.act;
  if (a === 'closeSheet') { if (e.target === el || el.tagName === 'BUTTON') { S.sheet = null; render(); } return; }
  if (el.tagName === 'A') e.preventDefault();
  const d = el.dataset;
  (({
    camera: () => { S.sheet = 'camera'; render(); },
    tab: () => go(d.tab),
    pop: () => pop(),
    messages: () => push({ type: 'messages' }),
    notifs: () => { const since = notifSeen(); markNotifsSeen(); push({ type: 'notifs', since }); },
    settings: () => push({ type: 'settings' }),
    help: () => push({ type: 'help' }),
    nDel: () => hideNotif(d.k),
    revealGone: () => { S.reveal = null; render(); },
    chat: () => openChat(d.uid),
    react: () => setReaction(d.id, d.e),
    copyMsg: () => copyMsg(d.id),
    changePass: () => { S.auth.err = ''; push({ type: 'password' }); },
    sortOpen: () => { S.sheet = 'sort'; render(); },
    sortPick: () => { S.sort = d.k; try { localStorage.setItem('fm-isort', d.k); } catch {} S.sheet = null; render(); },
    stack: () => push({ type: 'stack', uid: d.uid, key: d.key }),
    pushToggle: () => togglePush(),
    like: () => { if (el.disabled) return; celebrate(el, d.super ? 'super' : 'like', true); giveLike(d.id, !!d.super); },
    unlike: () => takeBack(d.id),
    delComment: () => delComment(d.id),
    replyCancel: () => { S.replyTo = null; render(); },
    cardMenu: () => { S.menuFor = d.id; S.delArm = null; S.sheet = 'cardmenu'; render(); },
    nickOpen: () => { S.sheet = 'nick'; render(); setTimeout(() => $('#nickIn')?.focus(), 50); },
    nickSave: () => saveNick(($('#nickIn')?.value || '').trim()),
    nickClear: () => saveNick(''),
    fold: () => { try { localStorage.setItem('fm-open-' + d.k, isOpen(d.k) ? '0' : '1'); } catch {} render(); },
    replyComment: () => replyComment(d.id),
    viewPhoto: () => openViewer(d.src, d.fx, d.fy),
    closeViewer: () => closeViewer(),
    moreFeed: () => { S.feedLimit = (S.feedLimit || 80) + 80; render(); },
    burnAsk: () => { S.burn = { uid: d.uid, secret: !!d.secret }; S.sheet = 'burn'; S.reactFor = null; render(); },
    burnNow: () => burnChat(),
    map: () => push({ type: 'map' }),
    mapOf: () => push({ type: 'map', uid: d.uid }),
    mapAt: () => push({ type: 'map', uid: d.uid, focus: d.id }),
    mapFilter: () => { S.mapFilter = d.f; render(); },
    policy: () => push({ type: 'policy', uid: d.uid || '' }),
    secret: () => openSecret(d.uid),
    secretMove: () => setUpKey(d.uid, true),
    profile: () => d.uid === S.uid ? go('me') : openProfile(d.uid),
    card: () => {
      const post = el.closest('.post');
      if (!post) { const box = el.closest('.cards, .grid3, .stackgrid, .top3');
        const list = box ? [...box.querySelectorAll('[data-act=card], [data-act=stack]')].map(b => b.dataset.id).filter(Boolean) : null;
        return push({ type: 'card', uid: d.uid, id: d.id, list: list && list.length > 1 ? [...new Set(list)] : null }); }
      if (holdDone === d.id) { holdDone = null; return; } // that press was a super like
      if (d.uid === S.uid || !isFriend(d.uid)) return push({ type: 'card', uid: d.uid, id: d.id });
      if (tapAt.id === d.id && Date.now() - tapAt.at < 320) { clearTimeout(tapAt.t); tapAt = { id: '', at: 0 }; return dblLike(el, d.id); }
      clearTimeout(tapAt.t); tapAt = { id: d.id, at: Date.now(), t: setTimeout(() => { tapAt = { id: '', at: 0 }; push({ type: 'card', uid: d.uid, id: d.id }); }, 320) };
    },
    cat: () => push({ type: 'cat', key: d.key }),
    flip: () => { S.flipped = !S.flipped; const f = $('.flip', app); if (f) { f.classList.toggle('on', S.flipped); setTimeout(() => render(), 560); } else render(); },
    delete: () => delSighting(d.id),
    capDiscard: () => { discardCap(); pop(); },
    fixOpen: () => { S.cap.fixOpen = true; render(); setTimeout(() => $('#fix')?.focus(), 30); },
    fixGo: () => fixLookup(),
    capSave: () => saveCap(),
    useLoc: () => locate(S.cap),
    locClear: () => { if (S.cap) { S.cap.loc = null; S.cap.locErr = ''; render(); } },
    avatar: () => { const a2 = (S.profile && S.profile.avatar) || {}; S.avDraft = { ...a2 }; push({ type: 'avatar' }); },
    avIcon: () => { S.avDraft = { ...S.avDraft, type: 'icon', icon: d.icon, preview: null, blob: null, path: null }; render(); },
    avColor: () => { S.avDraft = { ...S.avDraft, avatar_color: d.k }; render(); },
    cardColor: () => { S.avDraft = { ...S.avDraft, card_color: d.k }; render(); },
    nightToggle: () => setNight(!document.documentElement.classList.contains('night')),
    avSave: () => saveAvatar(),
    t3open: () => { S.top3Draft = [...((S.profile && S.profile.top3) || [])].filter(id => mineList().some(s => s.id === id)); S.sheet = 'top3'; render(); },
    t3toggle: () => { const l = S.top3Draft; const i = l.indexOf(d.id); if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(d.id); else toast('Three is the limit. Tap one to drop it.'); render(); },
    t3save: () => saveTop3(),
    addFriend: () => addFriend(),
    addUid: () => addFriendName(S.prof[d.uid] && S.prof[d.uid].username),
    accept: () => acceptFriend(d.uid),
    decline: () => removeFriendship(d.uid, 'Request declined'),
    cancelReq: () => removeFriendship(d.uid, 'Request cancelled'),
    unfriend: () => { if (S.delArm !== 'f' + d.uid) { S.delArm = 'f' + d.uid; render(); return; } S.delArm = null; removeFriendship(d.uid, 'Removed ' + nameOf(d.uid)).then(() => pop()); },
    invite: () => invite(),
    obIcon: () => { S.obName = $('#ob-user')?.value || ''; S.obIcon = d.icon; render(); },
    obSave: () => onboard(),
    stickers: () => { S.stickers = !S.stickers; render(); },
    sendSticker: () => { S.stickers = false; const t = topScreen(); if (t.type === 'secret') sendSecret(t.uid, { s: d.key }); else sendMsg(t.uid, { sticker: d.key }); },
    tipGone: () => { S.tipGone = true; localStorage.setItem('fm-tip', '1'); render(); },
    authMode: () => { S.auth = { ...S.auth, mode: d.mode, err: '', info: '', email: $('#au-email')?.value || S.auth.email }; render(true); },
    signOut: () => signOut(),
    deleteAccount: () => deleteAccount()
  })[a] || (window.PD_EXT && PD_EXT.acts[a] && (() => PD_EXT.acts[a](d, el, e))))?.();
});
app.addEventListener('click', e => { const t = e.target.closest('a[data-tab]'); if (t) { e.preventDefault(); go(t.dataset.tab); } });
let lastSent = { key: '', at: 0 };
app.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.dataset.form;
  if (f === 'auth') authSubmit();
  if (f === 'comment') { const inp = $('#ctext'); const body = (inp?.value || '').trim(); if (!body) return; inp.value = ''; growMsg(inp); postComment(e.target.dataset.id, body.slice(0, 500), e.target.dataset.reply || null); }
  if (f === 'newpass') newPassSubmit();
  if (f === 'chat' || f === 'secret') {
    const inp = $('#msgtext'); const body = (inp?.value || '').trim(); if (!body) return; inp.value = ''; growMsg(inp);
    const key = f + ':' + e.target.dataset.uid + ':' + body;
    if (lastSent.key === key && Date.now() - lastSent.at < 2000) return;
    lastSent = { key, at: Date.now() };
    // iPhone keyboards can put back the word that was mid-typing after the box is cleared
    setTimeout(() => { const i2 = $('#msgtext'); if (i2 && i2.value.trim() === body) { i2.value = ''; growMsg(i2); } }, 60);
    if (f === 'chat') sendMsg(e.target.dataset.uid, { body }); else sendSecret(e.target.dataset.uid, { t: body });
  }
});
app.addEventListener('input', e => {
  if (e.target.id === 'search') { S.q = e.target.value; const m = $('#idxbody'); if (m) { const tmp = document.createElement('div'); tmp.innerHTML = vIndex(); m.innerHTML = $('#idxbody', tmp).innerHTML; } }
  if (e.target.id === 'fix' && S.cap) S.cap.fix = e.target.value;
  if (e.target.id === 'where' && S.cap) { S.cap.place = e.target.value; S.cap.placeTyped = true; }
  if (e.target.id === 'adduser') S.addErr = '';
  if (e.target.id === 'note') queueNote(e.target.dataset.id, e.target.value);
  if (e.target.id === 'msgtext' || e.target.id === 'ctext') growMsg(e.target);
  if (e.target.id === 'nickCap' && S.cap) S.cap.nick = e.target.value;
  if (e.target.id === 'unameIn') S.avDraft = { ...S.avDraft, username: e.target.value };
  if (e.target.id === 'ctext') { const n = e.target.value.length, el = $('#ccount'); if (el) el.textContent = n > 400 ? `${n}/500` : ''; }
});
app.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'msgtext' && !e.shiftKey && !e.isComposing) { e.preventDefault(); const f = e.target.form; if (f) { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); } return; }
  if (e.target.id === 'adduser') { e.preventDefault(); addFriend(); }
  if (e.target.id === 'fix') { e.preventDefault(); fixLookup(); }
  if (e.target.id === 'ob-user') { e.preventDefault(); onboard(); }
});
app.addEventListener('scroll', e => { const l = e.target; if (l.classList && l.classList.contains('chatlog')) { const v = l.scrollHeight - l.scrollTop - l.clientHeight < 80 ? 'yes' : 'no'; l.dataset.stick = v; logStick[app.dataset.key] = v; } }, true);

// file inputs live outside #app so re-renders don't drop them
$('#camIn').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) startCapture(f, true); });
$('#libIn').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) startCapture(f, false); });
$('#avIn').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const b = await shrink(f, 600, .85); S.avDraft = { ...S.avDraft, type: 'photo', blob: b, preview: URL.createObjectURL(b) }; render(); } catch { toast("That photo couldn't be opened."); } });
$('#msgIn').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; const t = topScreen(); if (!f || !t || t.type !== 'chat') return;
  try { const b = await shrink(f, 1400, .82); sendMsg(t.uid, { blob: b }); } catch { toast("That photo couldn't be opened."); } });

// ---------- sign in ----------
const authMsg = e => {
  const m = (e && e.message) || '';
  if (/invalid login/i.test(m)) return "That email and password don't match.";
  if (/already registered|already exists/i.test(m)) return 'That email already has an account. Sign in instead.';
  if (/email not confirmed/i.test(m)) return 'Check your email and tap the link to confirm your account first.';
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a few minutes and try again.';
  if (/password/i.test(m)) return m;
  return "That didn't work. Check your connection and try again.";
};
async function authSubmit() {
  const a = S.auth, email = ($('#au-email')?.value || '').trim(), pass = $('#au-pass')?.value || '';
  a.email = email; a.err = ''; a.info = '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { a.err = 'Type the email you want to use.'; render(true); return; }
  if (a.mode !== 'reset' && pass.length < 8) { a.err = 'Passwords are at least 8 characters.'; render(true); return; }
  a.busy = true; render(true);
  try {
    if (a.mode === 'signin') { const { error } = await sb.auth.signInWithPassword({ email, password: pass }); if (error) throw error; }
    else if (a.mode === 'signup') {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (data && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('already registered');
      if (!data.session) { a.mode = 'signin'; a.info = 'Nearly there. Check your email and tap the link to confirm, then sign in.'; }
    } else {
      try { localStorage.setItem('fm-reset-at', String(Date.now())); } catch {}
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
      a.info = 'If that email has an account, a reset link is on its way.';
    }
  } catch (e) { a.err = authMsg(e); }
  a.busy = false; render(true);
}
async function newPassSubmit() {
  const pass = $('#np-pass')?.value || '';
  if (pass.length < 8) { S.auth.err = 'Passwords are at least 8 characters.'; render(true); return; }
  S.passBusy = true; render(true);
  const { error } = await sb.auth.updateUser({ password: pass });
  S.passBusy = false;
  if (error) { S.auth.err = authMsg(error); render(true); return; }
  S.auth.err = ''; toast('Password saved');
  if (S.phase === 'newpass') {
    // finished the reset: tidy the address and carry on into the app
    RECOVERY = false; try { localStorage.removeItem('fm-reset-at'); } catch {}
    history.replaceState(null, '', location.pathname + '#feed');
    const sess = S.recoverySession; S.recoverySession = null; S.phase = 'ready';
    if (sess) { started = null; startSession(sess); } else render(true);
  } else pop();
}
async function signOut() { await pushOff(true).catch(() => {}); await sb.auth.signOut(); }
async function deleteAccount() {
  if (S.delArm !== 'acct') { S.delArm = 'acct'; render(); return; }
  S.delArm = null; toast('Deleting your account');
  try {
    const list = async (bucket, prefix) => { const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000 }); if (error) throw error; return data || []; };
    const files = [];
    for (const f of await list('photos', S.uid)) if (f.id) files.push(S.uid + '/' + f.name);
    for (const peer of await list('photos', 'm/' + S.uid)) if (!peer.id) for (const f of await list('photos', `m/${S.uid}/${peer.name}`)) if (f.id) files.push(`m/${S.uid}/${peer.name}/${f.name}`);
    for (const m of [...S.msgs.values()].flat()) if (m.recipient === S.uid && m.photo_path) files.push(m.photo_path);
    for (let i = 0; i < files.length; i += 100) { const { error } = await sb.storage.from('photos').remove(files.slice(i, i + 100)); if (error) throw error; }
    const av = (await list('avatars', S.uid)).filter(f => f.id).map(f => S.uid + '/' + f.name);
    if (av.length) await sb.storage.from('avatars').remove(av);
    const { error } = await sb.rpc('delete_me'); if (error) throw error;
    await idbDo('readwrite', st => st.delete('secret-' + S.uid)).catch(() => {});
    await sb.auth.signOut().catch(() => {});
    endSession(); toast('Your account is deleted');
  } catch { toast("That didn't finish. Try again, or contact us."); }
}

// ---------- notes (private) ----------
const noteTimers = {};
function queueNote(id, text) {
  S.notes[id] = text; clearTimeout(noteTimers[id]);
  noteTimers[id] = setTimeout(async () => {
    const { error } = await sb.from('sighting_notes').upsert({ sighting_id: id, note: text.slice(0, 2000), updated_at: new Date().toISOString() });
    delete noteTimers[id];
    if (error) toast("Your note didn't save. Try again.");
  }, 900);
}

// ---------- photos ----------
async function shrink(file, max, q) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', q));
    blob.w = c.width; blob.h = c.height;
    return blob;
  } finally { URL.revokeObjectURL(url); }
}
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
function readExif(buf) {
  try {
    const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return {};
    let o = 2;
    while (o < v.byteLength - 10) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
      if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) break;
      o += 2 + len;
    }
  } catch {}
  return {};
}
function parseTiff(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
  const ifd = p => { const n = u16(p), out = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; out[u16(e)] = { count: u32(e + 4), off: e + 8 }; } return out; };
  const ascii = en => { const off = en.count > 4 ? t + u32(en.off) : en.off; let s = ''; for (let i = 0; i < en.count - 1; i++) s += String.fromCharCode(v.getUint8(off + i)); return s; };
  const rats = en => { const off = t + u32(en.off), a = []; for (let i = 0; i < en.count; i++) a.push(u32(off + i * 8) / u32(off + i * 8 + 4)); return a; };
  const r = {}, i0 = ifd(t + u32(t + 4));
  const when = s => { const m = /(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null; };
  if (i0[0x8769]) { const ex = ifd(t + u32(i0[0x8769].off)); const dt = ex[0x9003] || ex[0x9004]; if (dt) r.taken = when(ascii(dt)); }
  if (!r.taken && i0[0x0132]) r.taken = when(ascii(i0[0x0132]));
  if (i0[0x8825]) { const g = ifd(t + u32(i0[0x8825].off));
    if (g[2] && g[4]) { const la = rats(g[2]), lo = rats(g[4]);
      let lat = la[0] + la[1] / 60 + la[2] / 3600, lng = lo[0] + lo[1] / 60 + lo[2] / 3600;
      if (g[1] && String.fromCharCode(v.getUint8(g[1].off)) === 'S') lat = -lat;
      if (g[3] && String.fromCharCode(v.getUint8(g[3].off)) === 'W') lng = -lng;
      if (isFinite(lat) && isFinite(lng) && (lat || lng)) { r.lat = +lat.toFixed(5); r.lng = +lng.toFixed(5); } } }
  if (!(r.taken > 0 && r.taken < Date.now() + 864e5)) delete r.taken;
  return r;
}

// ---------- location ----------
function locate(c) {
  if (!c) return;
  if (!navigator.geolocation) { c.locErr = "This phone can't share its location."; render(); return; }
  c.locBusy = true; c.locErr = ''; render();
  navigator.geolocation.getCurrentPosition(p => {
    if (S.cap !== c) return;
    c.locBusy = false; c.loc = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }; render(); placeName(c);
  }, err => {
    if (S.cap !== c) return;
    c.locBusy = false; c.locErr = err && err.code === 1 ? 'Location is switched off for Purrdex.' : "Couldn't find your location."; render();
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}
const STATES = { 'New South Wales': 'NSW', 'Queensland': 'QLD', 'Victoria': 'VIC', 'Tasmania': 'TAS', 'South Australia': 'SA', 'Western Australia': 'WA', 'Northern Territory': 'NT', 'Australian Capital Territory': 'ACT' };
async function placeName(c) {
  if (!c.loc || c.placeTyped || c.place) return;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=en-AU&lat=${c.loc.lat}&lon=${c.loc.lng}`);
    const j = await r.json(), a = j.address || {};
    const spot = a.suburb || a.town || a.village || a.city_district || a.city || a.hamlet || a.county || '';
    const st = STATES[a.state] || a.state || a.country || '';
    if (S.cap === c && !c.placeTyped && !c.place && spot) { c.place = [spot, st].filter(Boolean).join(', ').slice(0, 80); render(); }
  } catch {}
}

// ---------- identify ----------
const pct = v => typeof v === 'number' && isFinite(v) ? Math.round(Math.max(0, Math.min(100, v)) * 10) / 10 : null;
function cleanId(r, typed) {
  if (!r || typeof r !== 'object' || r.animal === false || !r.name) return { animal: false };
  const str = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
  const cat = CAT[r.category] ? r.category : 'other';
  const match = CAT[cat].items.find(i => low(i[0]) === low(r.match) || low(i[0]) === low(r.name));
  return { animal: true, name: str(r.name, 60) || str(typed, 60), scientific: str(r.scientific, 80), category: cat, match: match ? match[0] : null,
    origin: str(r.origin, 400), fact: str(r.fact, 400), confidence: typed ? 0 : Math.max(0, Math.min(100, Number(r.confidence) || 0)),
    focus_x: pct(r.focus_x), focus_y: pct(r.focus_y) };
}
async function identify(c, typed) {
  c.status = 'id'; render();
  try {
    const body = { image: await b64(c.small), w: c.small.w, h: c.small.h };
    if (typed) body.typed = typed;
    const { data, error } = await sb.functions.invoke('identify', { body });
    if (S.cap !== c) return;
    if (error) { let code = ''; try { code = (await error.context.json()).error; } catch {} throw Object.assign(new Error('id'), { code }); }
    const prev = c.id; c.id = cleanId(data, typed); c.typed = !!typed; c.status = 'done';
    if (c.id.focus_x == null && prev && prev.focus_x != null) { c.id.focus_x = prev.focus_x; c.id.focus_y = prev.focus_y; }
  } catch (e) {
    if (S.cap !== c) return;
    c.status = 'error';
    c.err = e.code === 'daily_limit' ? "You've hit today's limit for animal IDs. Type it in below." : e.code === 'busy' ? 'Lots of lookups right now. Try again soon, or type it in.' : "Couldn't identify it. Type it in below.";
    if (typed) { // still let them save what they typed
      c.id = cleanId({ name: typed[0].toUpperCase() + typed.slice(1), category: 'other' }, typed); c.typed = true; c.status = 'done';
    }
  }
  render();
}
async function startCapture(file, fromCamera) {
  S.sheet = null;
  if (S.cap) discardCap();
  const c = { status: 'prep', place: '', fix: '', loc: null };
  S.cap = c;
  if (!topScreen() || topScreen().type !== 'capture') push({ type: 'capture' }); else render(true);
  try {
    c.exif = readExif(await file.slice(0, 256 * 1024).arrayBuffer());
    c.big = await shrink(file, 1600, .85);
    c.small = await shrink(file, 1024, .8);
    c.thumb = await shrink(file, 480, .76).catch(() => null);
    c.preview = URL.createObjectURL(c.big);
  } catch { toast("That photo couldn't be opened. Try another."); S.cap = null; pop(); return; }
  if (c.exif.lat != null) { c.loc = { lat: c.exif.lat, lng: c.exif.lng }; placeName(c); }
  else if (fromCamera) locate(c);
  identify(c);
}
function discardCap() { const c = S.cap; if (!c) return; if (c.preview && !c.kept) URL.revokeObjectURL(c.preview); S.cap = null; }
async function fixLookup() {
  const c = S.cap; if (!c) return;
  const typedNow = $('#fix')?.value; document.activeElement?.blur?.();
  const typed = (typedNow || c.fix || '').trim();
  if (!typed) { toast('Type the animal first.'); return; }
  c.fix = typed; c.fixOpen = false;
  return identify(c, typed);
}
async function saveCap() {
  const c = S.cap; if (!c || !c.id || !c.id.animal || c.saving) return;
  c.saving = true; c.place = ($('#where')?.value ?? c.place).trim(); render();
  try {
    const path = `${S.uid}/${uuid()}.jpg`;
    const up = await sb.storage.from('photos').upload(path, c.big, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (up.error) throw up.error;
    if (c.thumb) { sb.storage.from('photos').upload(thumbOf(path), c.thumb, { contentType: 'image/jpeg', cacheControl: '31536000' }).catch(() => {}); URLS.set(thumbOf(path), { url: c.preview, exp: Date.now() + 3600 * 1000 }); }
    const r = c.id, now = new Date();
    const row = { name: r.name, scientific: r.scientific || null, cat: r.category, match: r.match, origin: r.origin || null, fact: r.fact || null,
      photo_path: path, place: c.place.slice(0, 80) || null, taken_at: new Date((c.exif && c.exif.taken) || now).toISOString(),
      lat: c.loc ? c.loc.lat : null, lng: c.loc ? c.loc.lng : null };
    if (r.focus_x != null && r.focus_y != null) { row.focus_x = r.focus_x; row.focus_y = r.focus_y; }
    const nick = (($('#nickCap')?.value ?? c.nick) || '').trim().slice(0, 30); if (nick) row.nickname = nick;
    let { data, error } = await sb.from('sightings').insert(row).select().single();
    if (error && row.nickname && /nickname|column|schema cache/i.test(error.message || '')) { delete row.nickname; ({ data, error } = await sb.from('sightings').insert(row).select().single()); }
    if (error && row.focus_x != null && /focus_|column|schema cache/i.test(error.message || '')) { // database not updated yet: save without the focus point
      delete row.focus_x; delete row.focus_y; ({ data, error } = await sb.from('sightings').insert(row).select().single());
    }
    if (error) { sb.storage.from('photos').remove([path]); throw error; }
    URLS.set(path, { url: c.preview, exp: Date.now() + 3600 * 1000 }); c.kept = true;
    const s = toS(data);
    if (!S.all.some(x => x.id === s.id)) S.all.unshift(s);
    const isNew = mineList().filter(x => low(x.name) === low(r.name)).length === 1;
    if (s.rarity !== 'common') { S.reveal = s.id; setTimeout(() => { if (S.reveal === s.id) { S.reveal = null; render(); } }, 2600); }
    S.cap = null; S.stack.pop(); S.stack.push({ type: 'card', uid: S.uid, id: s.id }); S.flipped = false; render(true);
    toast(isNew ? 'New to your index: ' + r.name : 'Saved another ' + r.name);
    if (s.lat != null) { s.lat = row.lat; s.lng = row.lng; s.exact = true; S.spots.set(s.id, { lat: row.lat, lng: row.lng }); }
  } catch (e) {
    c.saving = false; render();
    toast("That didn't save. Check your connection and try again.");
  }
}
async function saveNick(v) {
  const id = S.menuFor, c = S.all.find(x => x.id === id); if (!c) return;
  const { error } = await sb.from('sightings').update({ nickname: v.slice(0, 30) || null }).eq('id', id);
  if (error) { toast(/nickname|column|schema cache/i.test(error.message || '') ? 'Nicknames need the database update (schema.sql).' : "The nickname didn't save. Try again."); return; }
  c.nickname = v.slice(0, 30); S.sheet = null; document.activeElement?.blur(); render(); toast(v ? 'Nickname saved' : 'Nickname removed');
}
async function delSighting(id) {
  if (S.delArm !== id) { S.delArm = id; render(); setTimeout(() => { if (S.delArm === id) { S.delArm = null; render(); } }, 4000); return; }
  const s = S.all.find(x => x.id === id); if (!s) return;
  const { error } = await sb.from('sightings').delete().eq('id', id);
  if (error) { toast("That didn't delete. Try again."); return; }
  sb.storage.from('photos').remove([s.path, thumbOf(s.path)].filter(Boolean));
  S.all = S.all.filter(x => x.id !== id);
  if (S.profile && (S.profile.top3 || []).includes(id)) saveProfile({ top3: S.profile.top3.filter(x => x !== id) }).catch(() => {});
  S.delArm = null; S.sheet = null; pop(); toast('Deleted ' + s.name);
}

// ---------- profile ----------
async function saveProfile(patch) {
  const { data, error } = await sb.from('profiles').update(patch).eq('id', S.uid).select().single();
  if (error) throw error;
  S.profile = data; render();
}
async function saveTop3() { try { await saveProfile({ top3: [...S.top3Draft] }); S.sheet = null; render(); } catch { toast("Your top 3 didn't save. Try again."); } }
async function saveAvatar() {
  const d = S.avDraft || {};
  const un = ($('#unameIn')?.value ?? d.username ?? '').trim().toLowerCase().replace(/^@/, ''), oldName = (S.profile && S.profile.username) || '';
  S.unameErr = '';
  if (un && un !== oldName && !validName(un)) { S.unameErr = 'Use 3 to 20 letters, numbers, dots or underscores.'; S.avDraft = { ...d, username: un }; render(true); return; }
  S.avSaving = true; S.avDraft = { ...d, username: un }; render();
  try {
    let avatar = { type: 'icon', icon: d.icon || 'koala' };
    if (d.type === 'photo') {
      if (d.blob) { const path = `${S.uid}/${uuid()}.jpg`; const up = await sb.storage.from('avatars').upload(path, d.blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (up.error) throw up.error; avatar = { type: 'photo', path }; }
      else avatar = { type: 'photo', path: d.path };
    }
    const old = S.profile && S.profile.avatar;
    if (un && un !== oldName) {
      const { error } = await sb.from('profiles').update({ username: un }).eq('id', S.uid);
      if (error) { S.avSaving = false; S.unameErr = /duplicate|unique|23505/i.test((error.message || '') + (error.code || '')) ? 'That username is taken. Try another.' : "Your username didn't save. Try again."; render(true); return; }
      S.profile = { ...S.profile, username: un }; S.prof[S.uid] = S.profile;
    }
    const colours = {}; if (d.avatar_color) colours.avatar_color = d.avatar_color === 'none' ? null : d.avatar_color; if (d.card_color) colours.card_color = d.card_color;
    try { await saveProfile({ avatar, ...colours }); }
    catch (e) { if (!Object.keys(colours).length || !/avatar_color|card_color|column|schema cache/i.test((e && e.message) || '')) throw e; await saveProfile({ avatar }); toast('Colours need the latest database update (schema.sql).'); }
    if (old && old.type === 'photo' && old.path && old.path !== avatar.path) sb.storage.from('avatars').remove([old.path]);
    S.avSaving = false; pop();
  } catch { S.avSaving = false; render(); toast("Your picture didn't save. Try again."); }
}
const validName = n => /^[a-z0-9._]{3,20}$/.test(n) && !/^\.+$/.test(n);
async function onboard() {
  const name = low($('#ob-user')?.value).replace(/^@/, '');
  S.obName = name; document.activeElement?.blur?.();
  if (!validName(name)) { S.obErr = 'Use 3 to 20 letters, numbers, dots or underscores.'; render(true); return; }
  S.obErr = ''; const btn = $('[data-act=obSave]'); if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  const { data, error } = await sb.from('profiles').insert({ id: S.uid, username: name, avatar: { type: 'icon', icon: S.obIcon || 'koala' } }).select().single();
  if (error) { S.obErr = error.code === '23505' ? '@' + name + ' is taken. Try another.' : "That didn't save. Try again."; render(true); return; }
  S.profile = data; await loadAll(); go('feed');
}

// ---------- friends ----------
async function addFriend() {
  const name = low($('#adduser')?.value).replace(/^@/, '');
  document.activeElement?.blur?.();
  if (!name) return;
  if (!validName(name)) { S.addErr = 'Usernames use letters, numbers, dots or underscores.'; render(); return; }
  if (await addFriendName(name)) { const inp = $('#adduser'); if (inp) inp.value = ''; }
}
async function addFriendName(name) {
  if (!name) return false;
  const { data, error } = await sb.rpc('add_friend', { target_username: name });
  if (error) { S.addErr = "Couldn't send that. Try again."; render(); return false; }
  const msg = { not_found: "There's no one called @" + name + '. Check the spelling.', self: "That's you.", already: "You're already friends with @" + name + '.', too_many: 'You have a lot of requests waiting. Cancel some first.' }[data];
  if (msg) { S.addErr = msg; render(); return false; }
  S.addErr = ''; await loadFriends(); await loadSightings();
  toast(data === 'accepted' ? "You're now friends with @" + name : 'Friend request sent to @' + name);
  return true;
}
async function acceptFriend(uid) {
  const { data, error } = await sb.rpc('accept_friend', { from_user: uid });
  if (error || !data) { toast("Couldn't accept that. Try again."); return; }
  await loadFriends(); await loadSightings(); toast("You're now friends with " + nameOf(uid));
}
async function removeFriendship(uid, msg) {
  const { error } = await sb.from('friendships').delete().or(`and(requester.eq.${S.uid},addressee.eq.${uid}),and(requester.eq.${uid},addressee.eq.${S.uid})`);
  if (error) { toast("That didn't work. Try again."); return; }
  S.all = S.all.filter(s => s.owner !== uid);
  await loadFriends(); toast(msg);
}
async function invite() {
  const text = `Add me on Purrdex, the animal spotting app. I'm @${S.profile.username}.`;
  const url = location.origin + location.pathname;
  try { if (navigator.share) { await navigator.share({ title: 'Purrdex', text, url }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Invite copied. Paste it to a friend.'); } catch { toast(url); }
}
async function openProfile(uid) {
  push({ type: 'profile', uid });
  if (!S.prof[uid]) { await loadProfiles([uid]); render(); }
}

// ---------- messages ----------
function addTo(map, m) {
  const peer = peerOf(m), list = map.get(peer) || [];
  const i = list.findIndex(x => x.id === m.id);
  if (i >= 0) list[i] = { ...list[i], ...m, sending: false, failed: false }; else list.push(m);
  list.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  map.set(peer, list);
}
async function openChat(uid) {
  S.stickers = false;
  const t = topScreen();
  if (t && t.type === 'chat') replaceTop({ type: 'chat', uid }); else push({ type: 'chat', uid });
  if (!S.prof[uid]) { await loadProfiles([uid]); render(); }
  loadChat(uid); loadReactions().then(render);
  markRead('messages', S.msgs, uid);
}
async function markRead(table, map, uid) {
  const list = map.get(uid) || [];
  if (!list.some(m => m.recipient === S.uid && !m.read_at)) return;
  const now = new Date().toISOString();
  list.forEach(m => { if (m.recipient === S.uid && !m.read_at) m.read_at = now; });
  render();
  await sb.from(table).update({ read_at: now }).eq('sender', uid).eq('recipient', S.uid).is('read_at', null);
}
async function sendMsg(uid, { body, sticker, blob }) {
  const id = uuid();
  const m = { id, sender: S.uid, recipient: uid, body: body || null, sticker: sticker || null, photo_path: null, created_at: new Date().toISOString(), sending: true };
  if (blob) { m.preview = URL.createObjectURL(blob); m.photo_path = `m/${S.uid}/${uid}/${uuid()}.jpg`; }
  addTo(S.msgs, m); render();
  try {
    if (blob) { const up = await sb.storage.from('photos').upload(m.photo_path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (up.error) throw up.error; URLS.set(m.photo_path, { url: m.preview, exp: Date.now() + 3600 * 1000 }); }
    const { data, error } = await sb.from('messages').insert({ id, recipient: uid, body: m.body, sticker: m.sticker, photo_path: m.photo_path }).select().single();
    if (error) throw error;
    addTo(S.msgs, { ...data, preview: m.preview });
    notify('message', data.id);
  } catch { m.sending = false; m.failed = true; toast("That message didn't send. Check your connection."); }
  render();
}

// ---------- copy a message ----------
async function copyMsg(id) {
  S.reactFor = null;
  const t = topScreen(); let body = '';
  if (t && t.type === 'secret') body = (SEC.plain.get(id) || {}).body || '';
  else { for (const list of S.msgs.values()) { const m = list.find(x => x.id === id); if (m) { body = m.body || ''; break; } } }
  render();
  if (!body) return;
  try { await navigator.clipboard.writeText(body); toast('Copied'); }
  catch { const ta = document.createElement('textarea'); ta.value = body; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied'); } catch { toast("Couldn't copy that one."); } ta.remove(); }
}

// ---------- full-size photo viewer ----------
function openViewer(src, fx, fy) { if (!src) return; S.view = { src }; S.sheet = 'viewer'; history.pushState({ fm: S.stack.length, sheet: 1 }, '', location.hash); render(); }
function closeViewer() { if (S.sheet !== 'viewer') return; if (history.state && history.state.sheet) history.back(); else { S.sheet = null; render(); } }

// ---------- reactions ----------
async function setReaction(mid, e) {
  if (!EMOJI.includes(e)) return;
  try { localStorage.setItem('fm-reacted', '1'); } catch {}
  S.reactFor = null;
  const t = topScreen();
  if (t && t.type === 'secret') { const v = (secretReacts(t.uid).get(mid) || {})[S.uid]; sendSecret(t.uid, { r: v === e ? '' : e, to: mid }); render(); return; }
  const r = { ...(S.reacts.get(mid) || {}) }, before = r[S.uid];
  if (before === e) delete r[S.uid]; else r[S.uid] = e;
  S.reacts.set(mid, r); render();
  let { data, error } = await sb.rpc('set_reaction', { p_message: mid, p_emoji: before === e ? '' : e });
  if (error && /set_reaction|function|schema cache/i.test(error.message || '')) { // database not updated yet: the older way
    ({ error } = await (before === e ? sb.from('message_reactions').delete().eq('message_id', mid).eq('user_id', S.uid)
      : before ? sb.from('message_reactions').update({ emoji: e }).eq('message_id', mid).eq('user_id', S.uid)
      : sb.from('message_reactions').insert({ message_id: mid, emoji: e }))); data = 'ok'; }
  if (!error && data !== 'ok') error = { message: String(data) };
  if (error) { const back = { ...(S.reacts.get(mid) || {}) }; if (before) back[S.uid] = before; else delete back[S.uid]; S.reacts.set(mid, back); toast("That reaction didn't save. Try again."); render(); }
}
function secretReacts(uid) {
  const out = new Map();
  for (const m of S.secret.get(uid) || []) { const v = SEC.plain.get(m.id); if (v && v.react) { const r = out.get(v.react.to) || {}; r[m.sender] = v.react.r || null; out.set(v.react.to, r); } }
  return out;
}
async function loadReactions() {
  const { data, error } = await sb.from('message_reactions').select('*').limit(5000);
  if (error) return;
  S.reacts = new Map();
  for (const r of data) { const o = S.reacts.get(r.message_id) || {}; o[r.user_id] = r.emoji; S.reacts.set(r.message_id, o); }
}

// ---------- burn a chat (deletes it for both people) ----------
async function burnChat() {
  const b = S.burn; if (!b || b.busy) return;
  b.busy = true; render();
  try {
    if (!b.secret) {
      // photos first, while the messages still say where they are
      const { data: rows, error: e1 } = await sb.from('messages').select('*').or(`and(sender.eq.${S.uid},recipient.eq.${b.uid}),and(sender.eq.${b.uid},recipient.eq.${S.uid})`).limit(5000);
      if (e1) throw e1;
      const paths = (rows || []).map(m => m.photo_path).filter(Boolean);
      for (let i = 0; i < paths.length; i += 100) await sb.storage.from('photos').remove(paths.slice(i, i + 100));
      paths.forEach(pth => URLS.delete(pth));
    }
    const { data: ids, error } = await sb.rpc('burn_chat', { other: b.uid, secret: b.secret });
    if (error) throw error;
    forgetIds(b.secret ? 'secret' : 'msgs', ids || []);
    (b.secret ? S.secret : S.msgs).delete(b.uid);
    S.sheet = null; S.burn = null; toast('Chat burned'); render();
  } catch { b.busy = false; toast("The chat didn't burn. Check your connection and try again."); render(); }
}
// drop deleted messages from this phone (after a burn, here or on the other phone)
function forgetIds(kind, ids) {
  const gone = new Set(ids.map(String)), map = kind === 'secret' ? S.secret : S.msgs, peers = new Set();
  for (const [peer, list] of map) { const left = list.filter(m => !gone.has(String(m.id))); if (left.length !== list.length) { peers.add(peer); map.set(peer, left); } }
  for (const id of gone) { S.reacts.delete(id); SEC.plain.delete(id); }
  return peers;
}
let goneQ = { msgs: [], secret: [] }, goneT = null;
function onDeleted(kind, p) {
  const row = (p.old && p.old.id) ? p.old : p.new; if (!row || !row.id) return;
  goneQ[kind].push(row.id); clearTimeout(goneT);
  goneT = setTimeout(() => {
    const t = topScreen(), q = goneQ; goneQ = { msgs: [], secret: [] };
    const hit = [...forgetIds('msgs', q.msgs)].map(u => ['chat', u]).concat([...forgetIds('secret', q.secret)].map(u => ['secret', u]));
    if (t && hit.some(([k, u]) => k === t.type && u === t.uid) && !((t.type === 'secret' ? S.secret : S.msgs).get(t.uid) || []).length) toast('This chat was burned');
    render();
  }, 250);
}

// ---------- secret chat crypto ----------
// Each phone makes an ECDH P-256 key pair. The private key is stored on the phone (IndexedDB) and can't be exported.
// Two friends' keys give a shared AES-256-GCM key (via HKDF). Messages are encrypted before upload.
const SEC = { state: 'idle', priv: null, pub: null, kid: null, keys: new Map(), plain: new Map(), code: {} };
const te = new TextEncoder(), td = new TextDecoder();
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('fieldmark', 1); r.onupgradeneeded = () => r.result.createObjectStore('keys'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbDo(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('keys', mode); const q = fn(tx.objectStore('keys')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); }
const kidOf = async jwk => hex(await crypto.subtle.digest('SHA-256', te.encode(jwk.x + '.' + jwk.y))).slice(0, 16);
async function loadMyKey() {
  const rec = await idbDo('readonly', st => st.get('secret-' + S.uid));
  if (rec && rec.priv) { SEC.priv = rec.priv; SEC.pub = rec.pub; SEC.kid = rec.kid; }
}
async function setUpKey(uid, force) {
  try {
    const published = S.profile.secret_key;
    // Secret chat lives on one phone at a time. If it's set up somewhere else, ask before moving it here.
    if (!force && published && published.kid && published.kid !== SEC.kid) { SEC.state = 'move'; render(); return; }
    if (!SEC.priv) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
      const j = await crypto.subtle.exportKey('jwk', kp.publicKey);
      const pub = { kty: 'EC', crv: 'P-256', x: j.x, y: j.y }; const kid = await kidOf(pub);
      await idbDo('readwrite', st => st.put({ priv: kp.privateKey, pub, kid }, 'secret-' + S.uid));
      SEC.priv = kp.privateKey; SEC.pub = pub; SEC.kid = kid; SEC.keys.clear(); SEC.plain.clear();
    }
    if (!published || published.kid !== SEC.kid) await saveProfile({ secret_key: { ...SEC.pub, kid: SEC.kid } });
    SEC.state = 'ready';
    if (uid) await loadSecret(uid);
    render();
  } catch (e) { SEC.state = 'error'; render(); }
}
async function pairKey(theirJwk) {
  const id = SEC.kid + ':' + theirJwk.kid;
  if (SEC.keys.has(id)) return SEC.keys.get(id);
  const theirPub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: theirJwk.x, y: theirJwk.y }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirPub }, SEC.priv, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  const salt = te.encode([SEC.kid, theirJwk.kid].sort().join(':'));
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('fieldmark secret chat v1') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  SEC.keys.set(id, key);
  return key;
}
const aad = m => te.encode([m.sender, m.recipient, m.sender_kid, m.recipient_kid].join('|'));
async function safetyCode(uid) {
  const theirs = S.prof[uid] && S.prof[uid].secret_key; if (!theirs || !SEC.kid) return;
  const h = hex(await crypto.subtle.digest('SHA-256', te.encode([SEC.kid, theirs.kid].sort().join(':'))));
  SEC.code[uid] = (parseInt(h.slice(0, 12), 16) % 1e12).toString().padStart(12, '0').replace(/(\d{4})(?=\d)/g, '$1 ');
}
function plainOf(v) {
  if (typeof v.to === 'string') return { react: { to: v.to, r: EMOJI.includes(v.r) ? v.r : null } };
  return { body: typeof v.t === 'string' ? v.t.slice(0, 2000) : '', sticker: typeof v.s === 'string' ? v.s : null };
}
async function decryptOne(m) {
  if (SEC.plain.has(m.id)) return;
  const peer = peerOf(m), theirs = S.prof[peer] && S.prof[peer].secret_key;
  const myKid = m.sender === S.uid ? m.sender_kid : m.recipient_kid, theirKid = m.sender === S.uid ? m.recipient_kid : m.sender_kid;
  if (!SEC.priv || myKid !== SEC.kid || !theirs || theirs.kid !== theirKid) return;
  try {
    const key = await pairKey(theirs);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(m.iv), additionalData: aad(m) }, key, fromB64(m.ct));
    const v = JSON.parse(td.decode(pt));
    SEC.plain.set(m.id, plainOf(v));
  } catch {}
}
async function loadSecret(uid) {
  const { data } = await sb.from('secret_messages').select('*').or(`and(sender.eq.${S.uid},recipient.eq.${uid}),and(sender.eq.${uid},recipient.eq.${S.uid})`).order('created_at', { ascending: true }).limit(500);
  const keep = (S.secret.get(uid) || []).filter(m => m.sending || m.failed);
  S.secret.set(uid, []);
  for (const m of [...(data || []), ...keep]) addTo(S.secret, m);
  await Promise.all((S.secret.get(uid) || []).map(decryptOne));
  await safetyCode(uid);
  const t = topScreen(); if (t && t.type === 'secret' && t.uid === uid) markRead('secret_messages', S.secret, uid);
  render();
}
async function openSecret(uid) {
  if (!uid || !isFriend(uid)) { toast("That's everything in the privacy policy."); return; }
  S.stickers = false;
  await loadProfiles([uid], true);
  push({ type: 'secret', uid });
  if (!window.crypto || !crypto.subtle || !window.indexedDB) { SEC.state = 'error'; render(); return; }
  if (SEC.state !== 'ready') { SEC.state = 'busy'; render(); if (!SEC.priv) await loadMyKey().catch(() => {}); await setUpKey(uid, false); }
  else await loadSecret(uid);
}
async function sendSecret(uid, payload) {
  const theirs = S.prof[uid] && S.prof[uid].secret_key;
  if (SEC.state !== 'ready' || !theirs) return;
  const id = uuid();
  const m = { id, sender: S.uid, recipient: uid, sender_kid: SEC.kid, recipient_kid: theirs.kid, created_at: new Date().toISOString(), sending: true };
  SEC.plain.set(id, plainOf(payload));
  try {
    const key = await pairKey(theirs), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(m) }, key, te.encode(JSON.stringify(payload)));
    Object.assign(m, { iv: toB64(iv), ct: toB64(ct) });
    addTo(S.secret, m); render();
    const { data, error } = await sb.from('secret_messages').insert({ id, recipient: uid, sender_kid: m.sender_kid, recipient_kid: m.recipient_kid, iv: m.iv, ct: m.ct }).select().single();
    if (error) throw error;
    addTo(S.secret, data);
  } catch { m.sending = false; m.failed = true; addTo(S.secret, m); toast("That didn't send. Check your connection."); }
  render();
}

// ---------- loading ----------
async function loadProfiles(ids, refresh) {
  ids = [...new Set(ids)].filter(id => id && id !== S.uid && (refresh || !S.prof[id]));
  if (!ids.length) return;
  const { data } = await sb.from('profiles').select('*').in('id', ids);
  for (const p of data || []) S.prof[p.id] = p;
}
async function loadFriends() {
  const { data, error } = await sb.from('friendships').select('*');
  if (error) return;
  S.friendRows = data;
  const other = f => f.requester === S.uid ? f.addressee : f.requester;
  S.friends = data.filter(f => f.status === 'accepted').map(other);
  S.incoming = data.filter(f => f.status === 'pending' && f.addressee === S.uid).map(f => f.requester);
  S.outgoing = data.filter(f => f.status === 'pending' && f.requester === S.uid).map(f => f.addressee);
  await loadProfiles(data.map(other), true);
  render();
}
async function loadSightings() {
  const { data, error } = await sb.from('sightings').select('*').order('created_at', { ascending: false }).limit(1500);
  if (error) return;
  S.all = data.map(toS); S.loaded = true;
  for (const x of S.all) if (x.counted) S.likeCounts[x.id] = { likes: x.likes, supers: x.supers };
  await loadSpots();
  loadLikes().then(render);
  await loadProfiles(S.all.map(s => s.owner));
  render();
}
// your own exact spots (friends only ever get the rounded location)
async function loadSpots() {
  const { data, error } = await sb.from('sighting_spots').select('*').limit(5000);
  if (!error && data) { S.spots = new Map(data.map(p => [p.sighting_id, { lat: p.lat, lng: p.lng }])); }
  for (const s of S.all) { const p = S.spots.get(s.id); if (p && s.owner === S.uid) { s.lat = p.lat; s.lng = p.lng; s.exact = true; } }
}
async function loadNotes() {
  const { data } = await sb.from('sighting_notes').select('sighting_id,note');
  for (const n of data || []) if (!noteTimers[n.sighting_id]) S.notes[n.sighting_id] = n.note;
}
async function loadMessages() {
  const { data, error } = await sb.from('messages').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) return;
  const keep = new Map(); for (const [k, list] of S.msgs) keep.set(k, list.filter(m => m.sending || m.failed));
  S.msgs = keep;
  for (const m of data) addTo(S.msgs, m);
  await loadReactions();
  await loadProfiles([...S.msgs.keys()]);
  const t = topScreen(); if (t && t.type === 'chat') markRead('messages', S.msgs, t.uid);
  render();
}
// the app loads the newest messages across all chats at start; opening a chat also loads that chat's own history
async function loadChat(uid) {
  const { data, error } = await sb.from('messages').select('*').or(`and(sender.eq.${S.uid},recipient.eq.${uid}),and(sender.eq.${uid},recipient.eq.${S.uid})`).order('created_at', { ascending: false }).limit(500);
  if (error || !data) return;
  for (const m of data) addTo(S.msgs, m);
  render();
}
async function loadSecretUnread() {
  const { data } = await sb.from('secret_messages').select('*').eq('recipient', S.uid).is('read_at', null).limit(200);
  for (const m of data || []) addTo(S.secret, m);
}
async function loadAll() { await Promise.all([loadFriends(), loadSightings(), loadNotes(), loadMessages(), loadSecretUnread(), loadComments()]); }

let chan = null, sightT = null, likeT = null, comT = null;
function listen() {
  if (chan) sb.removeChannel(chan);
  chan = sb.channel('fm-' + S.uid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'recipient=eq.' + S.uid }, p => {
      const m = p.new; addTo(S.msgs, m);
      const t = topScreen();
      if (t && t.type === 'chat' && t.uid === m.sender && document.visibilityState === 'visible') markRead('messages', S.msgs, m.sender);
      else { loadProfiles([m.sender]).then(() => { toast('New message from ' + nameOf(m.sender)); render(); }); }
      render();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'secret_messages', filter: 'recipient=eq.' + S.uid }, async p => {
      const m = p.new; addTo(S.secret, m); await decryptOne(m);
      const t = topScreen();
      if (t && t.type === 'secret' && t.uid === m.sender && document.visibilityState === 'visible') markRead('secret_messages', S.secret, m.sender);
      render();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, p => {
      const del = p.eventType === 'DELETE', r = del ? ((p.old && p.old.message_id) ? p.old : p.new) : p.new; if (!r || !r.message_id) return;
      const o = { ...(S.reacts.get(r.message_id) || {}) };
      if (del) delete o[r.user_id]; else o[r.user_id] = r.emoji;
      S.reacts.set(r.message_id, o); render();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, p => {
      const r = p.new; if (p.eventType === 'INSERT' && r && r.user_id && r.user_id !== S.uid) { const s = S.all.find(x => x.id === r.sighting_id); if (s && s.owner === S.uid) loadProfiles([r.user_id]).then(() => toast(`${nameOf(r.user_id)} ${r.super ? 'super liked' : 'liked'} your ${s.name}`)); }
      clearTimeout(likeT); likeT = setTimeout(() => loadLikes().then(render), 300);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, p => {
      const r = p.new; if (p.eventType === 'INSERT' && r && r.author && r.author !== S.uid) { const s = S.all.find(x => x.id === r.sighting_id); if (s && s.owner === S.uid) loadProfiles([r.author]).then(() => toast(`${nameOf(r.author)} commented on your ${s.name}`)); }
      clearTimeout(comT); comT = setTimeout(() => loadComments().then(render), 300);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, p => onDeleted('msgs', p))
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'secret_messages' }, p => onDeleted('secret', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () => { loadFriends(); clearTimeout(sightT); sightT = setTimeout(loadSightings, 400); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sightings' }, p => {
      // a like only changes the counts on one card: update that card instead of reloading every sighting
      const r = p && p.new, i = r && r.id ? S.all.findIndex(x => x.id === r.id) : -1;
      if (p && p.eventType === 'UPDATE' && i >= 0 && typeof r.like_count === 'number') { S.all[i].likes = r.like_count; S.all[i].supers = r.super_count || 0; S.likeCounts[r.id] = { likes: S.all[i].likes, supers: S.all[i].supers }; render(); return; }
      clearTimeout(sightT); sightT = setTimeout(loadSightings, 400); })
    .subscribe();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !S.uid || !S.profile) return;
  loadAll(); if (window.PD_EXT) PD_EXT.refresh(); const t = topScreen(); if (t && t.type === 'secret' && SEC.state === 'ready') loadSecret(t.uid);
});

// ---------- boot ----------
let started = null;
async function startSession(session) {
  const uid = session.user.id;
  if (RECOVERY) { S.recoverySession = session; S.phase = 'newpass'; render(true); return; }
  if (started === uid) return;
  started = uid; S.uid = uid; S.email = session.user.email || ''; S.phase = 'ready'; S.profileLoaded = false; clearStack(); render(true);
  const { data } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
  S.profile = data || null; S.profileLoaded = true;
  const h = location.hash.slice(1); if (TABS.includes(h)) S.tab = h;
  render(true);
  loadMyKey().catch(() => {});
  if (S.profile) await loadAll();
  listen();
  if (window.PD_EXT) PD_EXT.start();
  pushCheck();
  const open = new URLSearchParams(location.search).get('open');
  if (open) { history.replaceState(history.state, '', location.pathname + location.hash); openFrom(open); }
}
function endSession() {
  if (window.PD_EXT) PD_EXT.stop();
  started = null; if (chan) { sb.removeChannel(chan); chan = null; }
  Object.assign(S, { uid: null, profile: null, profileLoaded: false, prof: {}, all: [], loaded: false, notes: {}, friends: [], incoming: [], outgoing: [], msgs: new Map(), secret: new Map(), reacts: new Map(), reactFor: null, burn: null, likeCounts: {}, myLikes: new Map(), likesOn: new Map(), left: null, comments: new Map(), spots: new Map(), push: null, stack: [], tab: 'feed', cap: null, sheet: null }); clearStack();
  Object.assign(SEC, { state: 'idle', priv: null, pub: null, kid: null, keys: new Map(), plain: new Map(), code: {} });
  S.auth = { mode: 'signin', email: '', err: '', info: '', busy: false };
  S.phase = 'auth'; render(true);
}
function boot() {
  if (!sb) { S.phase = 'config'; render(); return; }
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') RECOVERY = true;
    if (RECOVERY && session && session.user) { S.recoverySession = session; S.phase = 'newpass'; S.auth.err = ''; render(true); return; }
    if (session && session.user) setTimeout(() => startSession(session), 0);
    else if (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') endSession();
  });
}
// Keep the whole app inside the part of the screen you can see. On iPhone the keyboard covers the bottom of the
// page and Safari scrolls the page up, which pushed the top bar off screen; this sizes the app to the visible area instead.
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    if (Math.abs(vv.scale - 1) > 0.01) { app.style.height = ''; app.style.bottom = ''; app.style.transform = ''; return; }
    app.style.bottom = 'auto'; app.style.height = vv.height + 'px'; app.style.transform = vv.offsetTop ? `translateY(${vv.offsetTop}px)` : '';
    const log = $('.chatlog', app); if (log && log.dataset.stick !== 'no') log.scrollTop = log.scrollHeight;
  };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
// shared with duel.js (the card battle), which adds its own screens through window.PD_EXT
window.PD = { S, sb, $, esc, sv, I, doodle, render, push, pop, replaceTop, topScreen, go, toast, thumb, photo, fp, nameOf, profOf, avatarHtml,
  species, mineList, listOf, isFriend, notify, holdRenders, haptic, loadProfiles, low, pad, numbers, cardStyle, cardCls, RARITY, CAT };
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
boot();
}
