'use strict';
/* Inkdeck — handwritten flashcards.
   Everything lives in this one file: storage, drawing, and the five screens
   (folders, folder, card viewer, editor, study). */
(() => {

/* ======================================================================
   Constants
   ====================================================================== */

// Cards are drawn in a fixed 1000×600 "logical" space (a 5×3 index card),
// so strokes look the same at any screen size.
const W = 1000, H = 600;
const PAPER = '#FFFEF9', RULE = '#BCD0EC', MARGIN = '#E2545C';

// Apple system colors
const FOLDER_COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#FF2D55', '#AF52DE', '#5856D6', '#30B0C7', '#8E8E93'];
const INKS = [
  { c: '#1C1C1E', n: 'Black' }, { c: '#007AFF', n: 'Blue' }, { c: '#FF3B30', n: 'Red' },
  { c: '#28A745', n: 'Green' }, { c: '#AF52DE', n: 'Purple' },
];
const HIGHLIGHTS = [
  { c: '#FFD60A', n: 'Yellow' }, { c: '#7BE495', n: 'Green' }, { c: '#FF8FB1', n: 'Pink' }, { c: '#7CC8FF', n: 'Blue' },
];
// Paper templates. A side's `paper` is one of these ids, or a hybrid:
// { split: 'h' | 'v', a: id, b: id } (top/bottom or left/right halves).
const PAPERS = [
  { id: 'blank', n: 'Plain' },
  { id: 'index', n: 'Index card' },
  { id: 'lined-wide', n: 'Lined · wide' },
  { id: 'lined-narrow', n: 'Lined · narrow' },
  { id: 'grid-wide', n: 'Squared · wide' },
  { id: 'grid-narrow', n: 'Squared · narrow' },
  { id: 'dots', n: 'Dotted' },
];
const DEFAULT_PAPER = { front: 'index', back: 'blank' };
const SIZES = [{ w: 3, n: 'Fine' }, { w: 6, n: 'Medium' }, { w: 12, n: 'Bold' }];

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  flip: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  highlighter: '<path d="M9 15l-3 5h6l1-2"/><path d="M9 15l2 3 9-9-5-5-9 9z"/>',
  eraser: '<path d="M8 20h12"/><path d="M5 15l9-9 5 5-8 8H8z"/><path d="M10 10l5 5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  paste: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
  duplicate: '<rect x="4" y="7" width="12" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v10M10 13.5h0M10 11v5M7.5 13.5h5"/>',
  move: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M10 13h6M13 10l3 3-3 3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  study: '<rect x="3" y="6" width="14" height="10" rx="1.5"/><path d="M7 19h12a2 2 0 0 0 2-2V9"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  select: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  rename: '<path d="M4 20h16M6 16l9-9 3 3-9 9H6z"/>',
  lasso: '<path d="M8.5 17.6C5.2 16.6 3 14.5 3 12c0-3.9 4-7 9-7s9 3.1 9 7-4 7-9 7c-.9 0-1.8-.1-2.6-.3" stroke-dasharray="2.6 2.8"/><circle cx="7.5" cy="18.5" r="1.7"/><path d="M7 20.2c-.3 1 .2 1.8 1.2 1.8"/>',
  paper: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M4 12.5h16M4 17h16M9.5 3v18M14.5 3v18" stroke-width="1.2"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M10 2.5h4M12 2.5v3.5M18.5 6.5l1.5-1.5"/>',
  timer: '<path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 5.5 9 9s-9 4-9 9M16.5 3c0 5-9 5.5-9 9s9 4 9 9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  minus: '<path d="M5 12h14"/>',
  crown: '<path d="M3 8.5l4.5 3.5L12 5l4.5 7L21 8.5 19.2 18H4.8z" fill="currentColor" stroke-width="1.6"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  box: '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  flame: '<path d="M12 2.5c1.2 3.8 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.5 1.1-4.1 2.6-5.4.2 1.8 1 2.9 2.1 3.4C10.9 8.6 10.4 5.6 12 2.5z" fill="currentColor"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="16" cy="10" r="1.3" fill="currentColor"/>',
};

/* ======================================================================
   Tiny helpers
   ====================================================================== */

const $ = (s, r = document) => r.querySelector(s);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Element builder: h('button', {class: 'btn', onclick: fn}, 'Label')
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const icon = name => h('span', { html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`, style: 'display:contents' });

function btn(label, iconName, kind, onclick, extra = {}) {
  return h('button', { class: `btn ${kind || 'ghost'}${iconName && label ? ' has-icon' : ''}`, onclick, type: 'button', ...extra },
    iconName ? icon(iconName) : null,
    label ? h('span', { class: extra.hideLabel ? 'lbl-hide' : null }, label) : null);
}
// A titled row of option buttons. Deliberately a <div>, not a <label>: Safari passes taps
// inside a <label> on to its first button, which made every row snap back to its first option.
function optRow(title, control) {
  return h('div', { class: 'opt', role: 'group', 'aria-label': title }, h('span', null, title), control);
}

function iconBtn(name, label, onclick, cls = '') {
  return h('button', { class: `icon-btn ${cls}`, type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
}

// A color well: the rainbow ring opens the device's own color picker (on iPad, Apple's grid /
// spectrum / sliders picker). onLive fires while dragging, onDone once a color is chosen.
function colorWell(value, selected, onLive, onDone, label = 'Custom color') {
  const input = h('input', { type: 'color', class: 'well-input', value: value.toLowerCase(), 'aria-label': label, title: label });
  const el = h('span', { class: 'swatch well', style: `--c:${value}`, 'aria-pressed': String(selected) }, input);
  input.addEventListener('input', () => { el.style.setProperty('--c', input.value); el.setAttribute('aria-pressed', 'true'); onLive?.(input.value); });
  input.addEventListener('change', () => onDone(input.value));
  return el;
}
const sameColor = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// Remembers the last few custom colors (per palette) so they show up as swatches.
function rememberColor(key, color, presets) {
  if (presets.some(c => sameColor(c, color))) return;
  S.prefs[key] = [color.toLowerCase(), ...(S.prefs[key] || []).filter(c => !sameColor(c, color))].slice(0, 4);
  savePrefs();
}
const recentColors = (key, presets) => (S.prefs[key] || []).filter(c => !presets.some(p => sameColor(p, c)));

let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

function timeAgo(ts) {
  if (!ts) return '';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const hrs = Math.round(m / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const d = Math.round(hrs / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

/* ======================================================================
   Storage (IndexedDB, with an in-memory fallback)
   ====================================================================== */

const Store = {
  db: null,
  async open() {
    this.db = await new Promise(res => {
      try {
        const rq = indexedDB.open('inkdeck', 1);
        rq.onupgradeneeded = () => {
          const d = rq.result;
          for (const n of ['folders', 'cards', 'meta']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' });
        };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = rq.onblocked = () => res(null);
      } catch { res(null); }
    });
    try { navigator.storage?.persist?.(); } catch {}
    return !!this.db;
  },
  run(name, mode, fn) {
    if (!this.db) return Promise.resolve(null);
    return new Promise(res => {
      try {
        const t = this.db.transaction(name, mode);
        const r = fn(t.objectStore(name));
        t.oncomplete = () => res(r ? r.result : null);
        t.onerror = t.onabort = () => res(null);
      } catch { res(null); }
    });
  },
  all(n) { return this.run(n, 'readonly', s => s.getAll()).then(r => r || []); },
  get(n, id) { return this.run(n, 'readonly', s => s.get(id)); },
  put(n, o) { Cloud.noteWrite(n, o.id); return this.run(n, 'readwrite', s => s.put(o)); },
  del(n, id) { Cloud.noteWrite(n, id); return this.run(n, 'readwrite', s => s.delete(id)); },
};

// inkSlots / hlSlots are the saved colour circles (like GoodNotes); inkIdx / hlIdx is the one in use.
const PREF_DEFAULTS = {
  tool: 'pen', size: 1, pencilOnly: false, penSeen: false, order: 'shuffle', first: 'front', thinkFirst: false,
  inkSlots: INKS.map(c => c.c), inkIdx: 0, hlSlots: HIGHLIGHTS.map(c => c.c), hlIdx: 0,
  defaultPaper: DEFAULT_PAPER,
};
function loadPrefs() {
  const fresh = JSON.parse(JSON.stringify(PREF_DEFAULTS));
  try { return { ...fresh, ...JSON.parse(localStorage.getItem('inkdeck-prefs') || '{}') }; }
  catch { return fresh; }
}
const slotKeys = tool => (tool === 'hl' ? ['hlSlots', 'hlIdx', HIGHLIGHTS] : ['inkSlots', 'inkIdx', INKS]);
function currentColor(tool) {
  const [sk, ik] = slotKeys(tool);
  const slots = S.prefs[sk];
  return slots[Math.min(S.prefs[ik], slots.length - 1)] || '#1C1C1E';
}
function savePrefs() { try { localStorage.setItem('inkdeck-prefs', JSON.stringify(S.prefs)); } catch {} }

/* ======================================================================
   App state + data operations
   ====================================================================== */

const S = {
  folders: [],
  cards: new Map(),
  view: { name: 'home' },
  sel: null,          // Set of selected card ids while selecting in a folder
  clip: null,         // { ids: [...] } — cards copied, waiting to be pasted
  study: null,        // the running study session
  prefs: loadPrefs(),
  onKey: null,
  cleanup: [],
  modalClose: null,
};

const folderById = id => S.folders.find(f => f.id === id);
const cardsIn = fid => [...S.cards.values()].filter(c => c.folderId === fid).sort((a, b) => a.created - b.created);
const sortedFolders = () => [...S.folders].sort((a, b) => a.created - b.created);
const copyPaper = p => (typeof p === 'object' && p ? { ...p } : p);
const emptySide = paper => ({ strokes: [], img: null, paper: copyPaper(paper) });
// Cards made before templates existed have no `paper`: front was an index card, back was plain.
const paperOf = (side, which) => side.paper || DEFAULT_PAPER[which];
const samePaper = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// A card is "tricky" when you've got it wrong at least twice in its last 6 tries.
// Getting it right TRICKY_CLEAR times in a row takes it off the list.
const TRICKY_CLEAR = 3;
function isTricky(c) {
  const s = c.stats || {};
  if ((s.wrong || 0) < 2 || (s.streak || 0) >= TRICKY_CLEAR) return false;
  const hist = s.hist || [];
  return hist.length ? hist.slice(-6).filter(x => !x).length >= 2 : s.last === 'wrong';
}
const trickyIn = folderIds => folderIds.flatMap(cardsIn).filter(isTricky);

// Crowns for a right answer: less for a card you already knew last time,
// a bonus for "super hard" cards (missed SUPER_HARD_MISSES+ times and not yet cleared).
const KNOWN_CROWNS = 2, SUPER_HARD_MISSES = 5, SUPER_HARD_BONUS = 5;
function isSuperHard(c) {
  const s = c.stats || {};
  return (s.wrong || 0) >= SUPER_HARD_MISSES && (s.streak || 0) < TRICKY_CLEAR;
}
function crownsFor(c) {
  const s = c.stats || {};
  const knewIt = s.streak !== undefined ? s.streak > 0 : s.last === 'right';
  return (knewIt ? KNOWN_CROWNS : CROWNS_PER_CARD) + (isSuperHard(c) ? SUPER_HARD_BONUS : 0);
}
const isBlank = c => !c.front.strokes.length && !c.front.img && !c.back.strokes.length && !c.back.img;

function newCard(folderId) {
  const d = S.prefs.defaultPaper || DEFAULT_PAPER;
  const c = { id: uid(), folderId, front: emptySide(d.front), back: emptySide(d.back), created: Date.now(), updated: Date.now(), stats: {} };
  S.cards.set(c.id, c);
  return c;
}
function saveCard(c) { Store.put('cards', c); }

// Copies a card into a folder. Strokes are immutable objects, so a shallow copy of the arrays is enough.
let cloneTick = 0;
function cloneCard(c, folderId) {
  const copy = {
    id: uid(), folderId,
    front: { ...c.front, strokes: c.front.strokes.slice(), paper: copyPaper(paperOf(c.front, 'front')) },
    back: { ...c.back, strokes: c.back.strokes.slice(), paper: copyPaper(paperOf(c.back, 'back')) },
    created: Date.now() + (cloneTick++ % 1000), updated: Date.now(), stats: {},
  };
  S.cards.set(copy.id, copy);
  saveCard(copy);
  return copy;
}

function createFolder(name, color) {
  const f = { id: uid(), name, color, created: Date.now() };
  S.folders.push(f);
  Store.put('folders', f);
  return f;
}
function deleteCards(ids) {
  for (const id of ids) { S.cards.delete(id); Store.del('cards', id); }
}
function deleteFolder(f) {
  deleteCards(cardsIn(f.id).map(c => c.id));
  S.folders = S.folders.filter(x => x.id !== f.id);
  Store.del('folders', f.id);
}
function duplicateFolder(f) {
  const nf = createFolder(`${f.name} (copy)`, f.color);
  for (const c of cardsIn(f.id)) cloneCard(c, nf.id);
  return nf;
}
function moveCards(ids, folderId) {
  for (const id of ids) {
    const c = S.cards.get(id);
    if (c) { c.folderId = folderId; c.created = Date.now() + (cloneTick++ % 1000); saveCard(c); }
  }
}

/* ======================================================================
   Drawing: one card side onto a canvas
   ====================================================================== */

const imgCache = new Map();
function getImg(src, onReady) {
  let e = imgCache.get(src);
  if (!e) {
    const im = new Image();
    e = { im, ok: false, waiting: [] };
    im.onload = () => { e.ok = true; e.waiting.splice(0).forEach(f => f()); };
    im.src = src;
    imgCache.set(src, e);
  }
  if (e.ok) return e.im;
  if (onReady) e.waiting.push(onReady);
  return null;
}

// The front of an index card has a red header line and blue rules; the back is blank.
function renderSide(ctx, side, which, pw, ph, again, skip) {
  ctx.setTransform(pw / W, 0, 0, ph / H, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawPaper(ctx, paperOf(side, which));
  if (side.img) {
    const im = getImg(side.img, again);
    if (im) {
      const s = Math.min(W / im.naturalWidth, H / im.naturalHeight);
      const iw = im.naturalWidth * s, ih = im.naturalHeight * s;
      ctx.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih);
    }
  }
  for (const s of side.strokes) if (!skip || !skip.has(s)) drawStroke(ctx, s);
}

function drawPaper(ctx, spec) {
  if (typeof spec === 'string') return drawPattern(ctx, spec, 0, 0, W, H);
  const v = spec.split === 'v';
  drawPattern(ctx, spec.a, 0, 0, v ? W / 2 : W, v ? H : H / 2);
  drawPattern(ctx, spec.b, v ? W / 2 : 0, v ? 0 : H / 2, W, H);
  ctx.strokeStyle = '#AEB7C6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (v) { ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); } else { ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); }
  ctx.stroke();
}

// Patterns sit on one card-wide grid, so the two halves of a hybrid line up.
function drawPattern(ctx, id, x0, y0, x1, y1) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  const hLines = (first, gap, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (let y = first; y < H - 4; y += gap) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.stroke();
  };
  if (id === 'index') {
    hLines(168, 54, RULE, 1.6);
    ctx.strokeStyle = MARGIN; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x0, 112); ctx.lineTo(x1, 112); ctx.stroke();
  } else if (id === 'lined-wide') hLines(75, 60, RULE, 1.6);
  else if (id === 'lined-narrow') hLines(48, 38, RULE, 1.4);
  else if (id === 'grid-wide' || id === 'grid-narrow') {
    const gap = id === 'grid-wide' ? 50 : 25;
    ctx.strokeStyle = '#CFDBEF'; ctx.lineWidth = id === 'grid-wide' ? 1.4 : 1.1; ctx.beginPath();
    for (let x = gap; x < W; x += gap) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
    for (let y = gap; y < H; y += gap) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.stroke();
  } else if (id === 'dots') {
    ctx.fillStyle = '#A3B4D3';
    for (let x = 30; x < W; x += 30) for (let y = 30; y < H; y += 30) {
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// A stroke is { t: 'pen'|'hl', c: color, w: base width, p: [x, y, pressure, x, y, pressure, ...] }.
// Pen strokes are drawn as smoothed curves whose width follows the pen pressure.
function drawStroke(ctx, s) {
  const p = s.p, n = p.length / 3;
  if (!n) return;
  const X = i => p[i * 3], Y = i => p[i * 3 + 1], P = i => p[i * 3 + 2];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = s.c;
  if (s.t === 'hl') {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.globalCompositeOperation = 'multiply';
    ctx.lineWidth = s.w * 3.4;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    if (n === 1) ctx.lineTo(X(0) + 0.1, Y(0));
    for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    if (n > 1) ctx.lineTo(X(n - 1), Y(n - 1));
    ctx.stroke();
    ctx.restore();
    return;
  }
  const width = pr => s.w * (0.35 + 1.15 * pr);
  if (n === 1) {
    ctx.fillStyle = s.c;
    ctx.beginPath(); ctx.arc(X(0), Y(0), width(P(0)) / 2, 0, Math.PI * 2); ctx.fill();
    return;
  }
  let sx = X(0), sy = Y(0);
  let mx = (X(0) + X(1)) / 2, my = (Y(0) + Y(1)) / 2;
  ctx.lineWidth = width(P(0));
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.stroke();
  sx = mx; sy = my;
  for (let i = 1; i < n - 1; i++) {
    mx = (X(i) + X(i + 1)) / 2; my = (Y(i) + Y(i + 1)) / 2;
    ctx.lineWidth = width(P(i));
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(X(i), Y(i), mx, my); ctx.stroke();
    sx = mx; sy = my;
  }
  ctx.lineWidth = width(P(n - 1));
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(X(n - 1), Y(n - 1)); ctx.stroke();
}

function strokeHit(s, x, y, r) {
  const rr = (r + s.w * (s.t === 'hl' ? 1.7 : 0.7)) ** 2;
  for (let i = 0; i < s.p.length; i += 3) {
    const dx = s.p[i] - x, dy = s.p[i + 1] - y;
    if (dx * dx + dy * dy < rr) return true;
  }
  return false;
}

/* ---------- lasso geometry ---------- */

function strokesBounds(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) {
    const r = s.w * (s.t === 'hl' ? 1.7 : 0.8);
    for (let i = 0; i < s.p.length; i += 3) {
      x0 = Math.min(x0, s.p[i] - r); x1 = Math.max(x1, s.p[i] + r);
      y0 = Math.min(y0, s.p[i + 1] - r); y1 = Math.max(y1, s.p[i + 1] + r);
    }
  }
  return { x0, y0, x1, y1 };
}
const inBounds = (b, x, y, pad) => x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad;

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// A stroke is picked when at least half of it lies inside the lasso loop.
function lassoPick(strokes, poly) {
  return strokes.filter(s => {
    let inside = 0;
    for (let i = 0; i < s.p.length; i += 3) if (inPolygon(s.p[i], s.p[i + 1], poly)) inside++;
    return inside > 0 && inside * 2 >= s.p.length / 3;
  });
}

const SELECT_BLUE = '#007AFF';
function drawSelectionBox(ctx, b) {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setLineDash([10, 7]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = SELECT_BLUE;
  ctx.strokeRect(b.x0 - 10, b.y0 - 10, b.x1 - b.x0 + 20, b.y1 - b.y0 + 20);
  ctx.restore();
}
function drawLassoPath(ctx, pts) {
  if (pts.length < 4) return;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 122, 255, .07)';
  ctx.fill();
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = SELECT_BLUE;
  ctx.stroke();
  ctx.restore();
}

// Small static picture of one side (used in grids and folders).
function thumb(card, which = 'front') {
  const cv = h('canvas', { width: 500, height: 300, 'aria-hidden': 'true' });
  const draw = () => renderSide(cv.getContext('2d'), card[which], which, 500, 300, draw);
  draw();
  return cv;
}

/* ======================================================================
   Drawing pad (editor canvas): Apple Pencil, mouse, finger
   ====================================================================== */

function makePad(canvas, api) {
  const ctx = canvas.getContext('2d');
  let pid = null, mode = null, cur = null, base = null, raf = 0, erased = false;
  let lasso = null, start = null, delta = [0, 0];

  function fit() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const d = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round(r.width * d), hh = Math.round(w * H / W);
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    redraw();
    api.resized?.();
  }
  function redraw() {
    renderSide(ctx, api.side(), api.which(), canvas.width, canvas.height, redraw);
    const sel = api.selection();
    if (sel.size) drawSelectionBox(ctx, strokesBounds([...sel]));
  }
  // Everything that doesn't change during this gesture, rendered once.
  function takeBase(skip) {
    base = base || document.createElement('canvas');
    base.width = canvas.width; base.height = canvas.height;
    renderSide(base.getContext('2d'), api.side(), api.which(), base.width, base.height, null, skip);
  }
  function frame() {
    raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (mode === 'draw' && cur) drawStroke(ctx, cur);
    else if (mode === 'lasso') drawLassoPath(ctx, lasso);
    else if (mode === 'move') {
      const sel = [...api.selection()];
      ctx.translate(delta[0], delta[1]);
      sel.forEach(s => drawStroke(ctx, s));
      drawSelectionBox(ctx, strokesBounds(sel));
    }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const point = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  };
  const pressure = e => (e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5);
  const overSelection = (x, y) => {
    const sel = api.selection();
    return sel.size > 0 && inBounds(strokesBounds([...sel]), x, y, 24);
  };

  canvas.addEventListener('pointerdown', e => {
    // There is only one Pencil: if it touches down while an older stroke never got its "lifted"
    // event (iPadOS drops it when a resting hand starts a gesture), finish that stroke first.
    if (pid !== null && e.pointerType === 'pen' && e.pointerId !== pid) end({ pointerId: pid });
    if (pid !== null) return;
    if (e.pointerType === 'pen' && !S.prefs.penSeen) {
      S.prefs.penSeen = true; S.prefs.pencilOnly = true; savePrefs();
      api.penDetected();
    }
    const [x, y] = point(e);
    const tool = api.tool ? api.tool() : S.prefs.tool;
    // Palm rejection: with "Pencil only" on, a finger may still drag a lasso selection.
    if (e.pointerType === 'touch' && S.prefs.pencilOnly && !(tool === 'lasso' && overSelection(x, y))) { e.preventDefault(); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    pid = e.pointerId;

    if (tool === 'eraser') {
      mode = 'erase';
      api.eraseBegin();
      erased = api.eraseAt(x, y);
      return;
    }
    if (tool === 'lasso') {
      if (overSelection(x, y)) {
        mode = 'move'; start = [x, y]; delta = [0, 0];
        api.moveBegin();
        takeBase(api.selection());
      } else {
        api.select([]);
        mode = 'lasso'; lasso = [x, y];
        takeBase();
      }
      schedule();
      return;
    }
    mode = 'draw';
    cur = { t: tool === 'hl' ? 'hl' : 'pen', c: currentColor(tool), w: SIZES[S.prefs.size].w, p: [x, y, pressure(e)] };
    takeBase();
    schedule();
  });

  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of (list.length ? list : [e])) {
      const [x, y] = point(ev);
      if (mode === 'erase') { erased = api.eraseAt(x, y) || erased; continue; }
      if (mode === 'move') { delta = [x - start[0], y - start[1]]; continue; }
      if (mode === 'lasso') {
        const n = lasso.length;
        if ((x - lasso[n - 2]) ** 2 + (y - lasso[n - 1]) ** 2 > 9) lasso.push(x, y);
        continue;
      }
      const p = cur.p, n = p.length;
      const dx = x - p[n - 3], dy = y - p[n - 2];
      if (dx * dx + dy * dy < 1) continue;
      p.push(x, y, p[n - 1] * 0.55 + pressure(ev) * 0.45);
    }
    if (mode !== 'erase') schedule();
  });

  const end = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    const m = mode; mode = null;
    if (m === 'erase') return api.eraseEnd(erased);
    if (m === 'lasso') {
      const pts = lasso; lasso = null;
      return api.select(pts.length >= 6 ? lassoPick(api.side().strokes, pts) : []);
    }
    if (m === 'move') {
      const d = delta; delta = [0, 0];
      return api.moveEnd(d);
    }
    const s = cur; cur = null;
    if (s) {
      s.p = s.p.map((v, i) => (i % 3 === 2 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10));
      api.stroke(s);
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);

  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  return { redraw, destroy: () => ro.disconnect() };
}

// Palm rejection outside the writing area. With "Pencil only" on, while writing a card or a study answer:
// a touch that rests (a hand, not a tap) or happens while the Pencil is busy doesn't press buttons,
// and the page doesn't scroll or select text under the Pencil.
const Palm = {
  penAt: 0, down: new Map(), lastUp: null,
  active() { return S.prefs.pencilOnly && (S.view.name === 'edit' || (S.view.name === 'study' && S.study?.think)); },
  init() {
    const pen = () => { this.penAt = Date.now(); };
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') pen();
      else if (e.pointerType === 'touch') this.down.set(e.pointerId, Date.now());
    }, true);
    document.addEventListener('pointermove', e => { if (e.pointerType === 'pen') pen(); }, true);
    document.addEventListener('pointerup', e => {
      if (e.pointerType === 'pen') { pen(); this.lastUp = null; return; }
      if (e.pointerType !== 'touch') { this.lastUp = null; return; }
      const start = this.down.get(e.pointerId) || Date.now();
      this.down.delete(e.pointerId);
      this.lastUp = { start, end: Date.now() };
    }, true);
    document.addEventListener('pointercancel', e => this.down.delete(e.pointerId), true);
    document.addEventListener('click', e => {
      const t = this.lastUp;
      this.lastUp = null;
      if (!t || !this.active() || e.target.closest?.('.overlay')) return;
      const resting = t.end - t.start > 450;                 // a hand lying on the screen, not a tap
      const whileWriting = this.penAt >= t.start - 700;      // the Pencil was busy around this touch
      if (resting || whileWriting) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    // No scrolling or zooming under the Pencil while writing.
    document.addEventListener('touchmove', e => { if (this.active() && !e.target.closest?.('.overlay, .tray-list, .shop-tabs')) e.preventDefault(); }, { passive: false });
  },
};

// Press-and-hold (or right-click) on an element. Swallows the click that follows a hold.
function longPress(el, fn) {
  let t = 0, held = false;
  const cancel = () => clearTimeout(t);
  el.addEventListener('pointerdown', () => { cancel(); held = false; t = setTimeout(() => { held = true; fn(); }, 550); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, cancel);
  el.addEventListener('contextmenu', e => { e.preventDefault(); cancel(); if (!held) { held = true; fn(); } });
  el.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

/* ======================================================================
   Flip card (viewer + study)
   ====================================================================== */

function flipCard() {
  const cA = h('canvas'), cB = h('canvas');
  const lA = h('span', { class: 'face-label' }), lB = h('span', { class: 'face-label' });
  const inner = h('div', { class: 'flip-inner' }, h('div', { class: 'face' }, cA, lA), h('div', { class: 'face face-b' }, cB, lB));
  const el = h('div', { class: 'flip', tabindex: '0', role: 'button', 'aria-label': 'Flashcard. Tap to flip.' }, inner);
  let card = null, first = 'front', flipped = false;
  const other = w => (w === 'front' ? 'back' : 'front');

  function draw() {
    if (!card) return;
    const d = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round((el.clientWidth || 600) * d), hh = Math.round(w * H / W);
    for (const [cv, side] of [[cA, first], [cB, other(first)]]) {
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      renderSide(cv.getContext('2d'), card[side], side, w, hh, draw);
    }
    lA.textContent = first; lB.textContent = other(first);
  }
  const ro = new ResizeObserver(draw);
  ro.observe(el);

  const api = {
    el,
    get flipped() { return flipped; },
    onflip: null,
    flip() {
      flipped = !flipped;
      el.classList.toggle('flipped', flipped);
      api.onflip?.(flipped);
    },
    set(c, firstSide = 'front') {
      card = c; first = firstSide; flipped = false;
      el.classList.add('instant');
      el.classList.remove('flipped');
      void el.offsetWidth;
      el.classList.remove('instant');
      draw();
      api.onflip?.(false);
    },
    destroy: () => ro.disconnect(),
  };
  el.addEventListener('click', () => api.flip());
  el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); api.flip(); } });
  return api;
}

/* ======================================================================
   Modals
   ====================================================================== */

function modal({ title, body, actions = [], onClose }) {
  const ov = h('div', { class: 'overlay' });
  let done = false;
  const close = val => {
    if (done) return;
    done = true;
    ov.remove();
    S.modalClose = null;
    onClose?.(val);
  };
  const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('h2', null, title), body,
    actions.length ? h('div', { class: 'modal-actions' },
      actions.map(a => btn(a.label, a.icon, a.kind || 'ghost', () => a.run(close), a.disabled ? { disabled: true } : {}))) : null);
  ov.append(box);
  ov.addEventListener('click', e => { if (e.target === ov) close(null); });
  document.body.append(ov);
  S.modalClose = () => close(null);
  setTimeout(() => (box.querySelector('input') || box.querySelector('.modal-actions .btn:last-child') || box.querySelector('button'))?.focus(), 40);
  return close;
}

function ask(title, message, okLabel, danger) {
  return new Promise(res => modal({
    title, body: h('p', null, message), onClose: v => res(!!v),
    actions: [{ label: 'Cancel', run: c => c(false) }, { label: okLabel, kind: danger ? 'danger' : 'primary', run: c => c(true) }],
  }));
}

function actionSheet(title, items) {
  modal({
    title,
    body: h('div', { class: 'list' }, items.filter(Boolean).map(it =>
      h('button', { type: 'button', class: it.danger ? 'danger' : null, onclick: () => { S.modalClose?.(); it.run(); } }, icon(it.icon), it.label))),
    actions: [{ label: 'Cancel', run: c => c(null) }],
  });
}

function folderForm({ title, name = '', color = FOLDER_COLORS[(S.folders.length) % FOLDER_COLORS.length], ok = 'Create' }) {
  return new Promise(res => {
    let picked = color;
    const input = h('input', { class: 'input', id: 'folder-name', value: name, placeholder: 'e.g. Biology – Cells', maxlength: '60', autocomplete: 'off' });
    const choices = [...FOLDER_COLORS, ...recentColors('recentFolder', FOLDER_COLORS)];
    if (!choices.some(c => sameColor(c, picked))) choices.push(picked);
    const sw = choices.map(c => h('button', {
      type: 'button', class: 'swatch', style: `--c:${c}`, 'aria-label': 'Folder color', 'aria-pressed': String(sameColor(c, picked)),
      onclick: e => { picked = c; sw.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); },
    }));
    const well = colorWell(picked, false,
      live => { picked = live; sw.forEach(b => b.setAttribute('aria-pressed', 'false')); },
      done => { picked = done; rememberColor('recentFolder', done, FOLDER_COLORS); },
      'Custom folder color');
    sw.push(well);
    const submit = close => { const v = input.value.trim(); if (!v) { input.focus(); return; } close({ name: v, color: picked }); };
    let closeFn;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(closeFn); });
    closeFn = modal({
      title,
      body: h('div', { style: 'display:grid;gap:16px' },
        h('label', { class: 'field', for: 'folder-name' }, 'Name', input),
        h('div', { class: 'field' }, 'Color', h('div', { class: 'colors' }, sw))),
      onClose: res,
      actions: [{ label: 'Cancel', run: c => c(null) }, { label: ok, kind: 'primary', run: submit }],
    });
  });
}

function pickFolder(title, excludeId) {
  return new Promise(res => {
    const list = sortedFolders().filter(f => f.id !== excludeId);
    let closeFn;
    const body = h('div', { class: 'list' },
      list.map(f => h('button', { type: 'button', onclick: () => closeFn(f.id) },
        h('span', { class: 'dot', style: `--c:${f.color}` }), h('span', { style: 'flex:1' }, f.name),
        h('span', { class: 'muted', style: 'font-size:13px' }, cardsIn(f.id).length))),
      h('button', { type: 'button', onclick: async () => { closeFn(null); const r = await folderForm({ title: 'New folder' }); res(r ? createFolder(r.name, r.color).id : null); } },
        icon('plus'), 'New folder…'));
    closeFn = modal({ title, body, onClose: v => { if (v !== null) res(v); else if (v === null && !body.dataset.creating) res(null); } });
    // A "New folder…" choice resolves via its own promise, so ignore the null close it causes.
    body.lastChild.addEventListener('click', () => { body.dataset.creating = '1'; }, { capture: true });
  });
}

/* ======================================================================
   Navigation
   ====================================================================== */

function render() {
  S.cleanup.splice(0).forEach(f => f());
  S.onKey = null;
  const v = S.view;
  const views = { home: viewHome, house: viewHouse, room: viewRoom, library: viewLibrary, folder: viewFolder, view: viewViewer, edit: viewEditor, study: viewStudy };
  const node = (views[v.name] || viewLibrary)(v);
  $('#app').replaceChildren(node);
  document.body.classList.toggle('has-selbar', !!S.sel);
}
function go(v) {
  S.view = v;
  if (v.name !== 'folder') S.sel = null;
  render();
  window.scrollTo(0, 0);
}

function topbar({ back, title, actions = [] }) {
  return h('header', { class: 'top' }, h('div', { class: 'top-in' },
    h('div', { class: 'top-left' }, back ? btn(back.label, 'back', 'plain back', back.go, { 'aria-label': `Back to ${back.label}`, hideLabel: true }) : null),
    h('div', { class: 'top-title' }, title ? h('h1', null, title) : null),
    h('div', { class: 'top-actions' }, actions)));
}

/* ======================================================================
   Screen: folders
   ====================================================================== */

function viewLibrary() {
  const total = S.cards.size;
  const main = h('main', { class: 'main' },
    h('div', { class: 'page-head' },
      h('div', null, h('h1', null, 'Folders'), h('p', { class: 'muted' }, `${plural(S.folders.length, 'folder')} · ${plural(total, 'card')}`))),
    clipNote(),
    h('div', { class: 'folder-grid' },
      sortedFolders().map(folderTile),
      h('button', { class: 'folder-new', type: 'button', onclick: newFolder }, icon('plus'), 'New folder')));
  return h('div', null,
    topbar({ back: { label: 'Home', go: () => go({ name: 'home' }) }, title: 'Flashcards', actions: [
      crownChip(),
      total ? btn('Study all', 'study', 'soft', () => studySetup(S.folders.map(f => f.id), 'All folders'), { hideLabel: true }) : null,
      btn('New folder', 'plus', 'primary', newFolder, { hideLabel: true }),
    ] }),
    main);
}

function folderTile(f) {
  const cards = cardsIn(f.id);
  const studied = Math.max(0, ...cards.map(c => c.stats?.at || 0));
  return h('div', { class: 'folder', style: `--tab:${f.color}` },
    h('button', { class: 'folder-main', type: 'button', 'aria-label': `Open ${f.name}`, onclick: () => go({ name: 'folder', id: f.id }) },
      h('span', { class: 'f-back' }),
      cards.length > 1 ? h('span', { class: 'f-peek f-peek2' }) : null,
      cards.length ? h('span', { class: 'f-peek' }, thumb(cards[0])) : null,
      h('span', { class: 'f-front' })),
    h('div', { class: 'f-row' },
      h('div', { class: 'f-caption' },
        h('span', { class: 'f-name' }, f.name),
        h('span', { class: 'f-meta' }, plural(cards.length, 'card') + (studied ? ` · ${timeAgo(studied)}` : ''))),
      iconBtn('more', `Options for ${f.name}`, () => folderMenu(f), 'f-more')));
}

function clipNote() {
  if (!S.clip) return null;
  const n = S.clip.ids.filter(id => S.cards.has(id)).length;
  if (!n) return null;
  return h('div', { class: 'clip-note' }, h('span', null, icon('paste')),
    h('span', { style: 'flex:1;min-width:0' }, `${plural(n, 'card')} copied. Open a folder and tap Paste.`),
    iconBtn('x', 'Clear copied cards', () => { S.clip = null; render(); }, 'circle'));
}

async function newFolder() {
  const r = await folderForm({ title: 'New folder' });
  if (!r) return;
  const f = createFolder(r.name, r.color);
  go({ name: 'folder', id: f.id });
}

function folderMenu(f) {
  const n = cardsIn(f.id).length;
  actionSheet(f.name, [
    { icon: 'rename', label: 'Rename or recolor', run: () => editFolder(f) },
    n ? { icon: 'study', label: 'Study this folder', run: () => studySetup([f.id], f.name) } : null,
    { icon: 'duplicate', label: 'Duplicate folder', run: () => { const nf = duplicateFolder(f); toast(`Created “${nf.name}”`); render(); } },
    n ? { icon: 'copy', label: `Copy all ${plural(n, 'card')}`, run: () => { S.clip = { ids: cardsIn(f.id).map(c => c.id) }; toast(`Copied ${plural(n, 'card')}. Open a folder and tap Paste.`); render(); } } : null,
    { icon: 'trash', label: 'Delete folder', danger: true, run: async () => {
      if (await ask(`Delete “${f.name}”?`, n ? `This also deletes its ${plural(n, 'card')}. You can't undo this.` : 'The folder is empty.', 'Delete folder', true)) {
        deleteFolder(f);
        if (S.view.name === 'folder') go({ name: 'library' }); else render();
        toast('Folder deleted');
      }
    } },
  ]);
}

async function editFolder(f) {
  const r = await folderForm({ title: 'Edit folder', name: f.name, color: f.color, ok: 'Save' });
  if (!r) return;
  f.name = r.name; f.color = r.color;
  Store.put('folders', f);
  render();
}

/* ======================================================================
   Screen: one folder
   ====================================================================== */

function viewFolder(v) {
  const f = folderById(v.id);
  if (!f) { S.view = { name: 'library' }; return viewLibrary(); }
  const cards = cardsIn(f.id);
  const clipN = S.clip ? S.clip.ids.filter(id => S.cards.has(id)).length : 0;

  const addCard = () => { const c = newCard(f.id); go({ name: 'edit', id: c.id, isNew: true }); };
  const actions = S.sel ? [] : [
    clipN ? btn(`Paste ${clipN}`, 'paste', 'ghost', () => paste(f), { hideLabel: true, 'aria-label': `Paste ${plural(clipN, 'card')}` }) : null,
    cards.length ? btn('Select', 'select', 'ghost', () => { S.sel = new Set(); render(); }, { hideLabel: true }) : null,
    cards.length ? btn('Study', 'study', 'soft', () => studySetup([f.id], f.name)) : null,
    btn('New card', 'plus', 'primary', addCard, { hideLabel: true }),
  ];

  const head = h('div', { class: 'page-head', style: `--tab:${f.color}` },
    h('div', { style: 'min-width:0' },
      h('h1', null, h('span', { class: 'chip-color' }), f.name),
      h('p', { class: 'muted' }, plural(cards.length, 'card'))),
    S.sel ? null : iconBtn('more', 'Folder options', () => folderMenu(f)));

  const tricky = cards.filter(isTricky);
  const trickyNote = tricky.length && !S.sel ? h('div', { class: 'tricky-note' },
    h('span', { class: 'tricky-icon' }, icon('target')),
    h('div', { class: 'tricky-text' },
      h('b', null, `${plural(tricky.length, 'tricky card')}`),
      h('span', null, `You've got ${tricky.length === 1 ? 'this' : 'these'} wrong at least twice recently. Get one right ${TRICKY_CLEAR} times in a row and it's no longer tricky.`)),
    btn('Practise tricky cards', 'target', 'primary', () => studySetup([f.id], f.name, 'tricky'))) : null;

  const body = cards.length
    ? h('div', { class: 'card-grid' }, cards.map((c, i) => cardTile(c, i)))
    : h('div', { class: 'empty' },
        icon('study'),
        h('h2', null, 'No cards yet'),
        h('p', null, clipN ? 'Write a new card, or paste the cards you copied.' : 'Write your first card. The front is the question, the back is the answer.'),
        h('div', { class: 'controls' },
          clipN ? btn(`Paste ${plural(clipN, 'card')}`, 'paste', 'ghost', () => paste(f)) : null,
          btn('New card', 'plus', 'primary', addCard)));

  return h('div', null,
    topbar({ back: { label: 'Folders', go: () => go({ name: 'library' }) }, title: S.sel ? 'Select cards' : '', actions }),
    h('main', { class: 'main' }, head, trickyNote, body),
    S.sel ? selectionBar(f, cards) : null);
}

function cardTile(c, i) {
  const selecting = !!S.sel, selected = selecting && S.sel.has(c.id);
  const last = c.stats?.last;
  return h('div', { class: 'tile' + (selected ? ' selected' : '') },
    h('button', {
      class: 'tile-main', type: 'button', 'aria-label': `Card ${i + 1}`, 'aria-pressed': selecting ? String(selected) : null,
      onclick: () => {
        if (!selecting) return go({ name: 'view', folderId: c.folderId, id: c.id });
        selected ? S.sel.delete(c.id) : S.sel.add(c.id);
        render();
      },
    }, thumb(c), selecting ? h('span', { class: 'tick' }, icon('check')) : null),
    h('div', { class: 'tile-foot' },
      h('span', { class: 'tile-num' }, `Card ${i + 1}`),
      isSuperHard(c) ? h('span', { class: 'pill superhard', title: `Missed ${c.stats.wrong} times. +${SUPER_HARD_BONUS} bonus crowns when you get it right.` }, icon('flame'), 'Super hard')
        : isTricky(c) ? h('span', { class: 'pill tricky', title: `Wrong ${c.stats.wrong} times. Get it right ${TRICKY_CLEAR} times in a row to clear it.` }, 'Tricky')
        : last ? h('span', { class: `pill ${last}` }, last === 'right' ? 'Knew it' : 'Missed') : null,
      selecting ? null : iconBtn('more', `Options for card ${i + 1}`, () => cardMenu(c), 'tile-more')));
}

function cardMenu(c) {
  const f = folderById(c.folderId);
  actionSheet('Card options', [
    { icon: 'edit', label: 'Edit', run: () => go({ name: 'edit', id: c.id }) },
    { icon: 'duplicate', label: 'Duplicate here', run: () => { cloneCard(c, c.folderId); toast('Card duplicated'); render(); } },
    { icon: 'copy', label: 'Copy (paste into any folder)', run: () => { S.clip = { ids: [c.id] }; toast('Card copied. Open a folder and tap Paste.'); render(); } },
    { icon: 'move', label: 'Copy to folder…', run: async () => {
      const to = await pickFolder('Copy to folder', null);
      if (to) { cloneCard(c, to); toast(`Copied to “${folderById(to).name}”`); render(); }
    } },
    { icon: 'folder', label: 'Move to folder…', run: async () => {
      const to = await pickFolder('Move to folder', f?.id);
      if (to) { moveCards([c.id], to); toast(`Moved to “${folderById(to).name}”`); render(); }
    } },
    { icon: 'trash', label: 'Delete card', danger: true, run: async () => {
      if (await ask('Delete this card?', 'You can\'t undo this.', 'Delete', true)) {
        deleteCards([c.id]);
        if (S.view.name === 'view') go({ name: 'folder', id: c.folderId }); else render();
        toast('Card deleted');
      }
    } },
  ]);
}

function paste(f) {
  const ids = S.clip.ids.filter(id => S.cards.has(id));
  for (const id of ids) cloneCard(S.cards.get(id), f.id);
  toast(`Pasted ${plural(ids.length, 'card')} into “${f.name}”`);
  render();
}

function selectionBar(f, cards) {
  const ids = () => [...S.sel];
  const n = S.sel.size;
  const done = () => { S.sel = null; render(); };
  return h('div', { class: 'selbar' }, h('div', { class: 'selbar-in' },
    h('span', { class: 'selbar-count' }, `${n} selected`),
    btn(n === cards.length ? 'None' : 'All', null, 'plain', () => {
      S.sel = n === cards.length ? new Set() : new Set(cards.map(c => c.id)); render();
    }),
    btn('Copy', 'copy', 'ghost', () => { S.clip = { ids: ids() }; toast(`Copied ${plural(n, 'card')}. Open a folder and tap Paste.`); done(); }, { disabled: !n, hideLabel: true }),
    btn('Copy to…', 'move', 'ghost', async () => {
      const to = await pickFolder('Copy to folder', null);
      if (to) { ids().forEach(id => cloneCard(S.cards.get(id), to)); toast(`Copied ${plural(n, 'card')} to “${folderById(to).name}”`); done(); }
    }, { disabled: !n, hideLabel: true }),
    btn('Move to…', 'folder', 'ghost', async () => {
      const to = await pickFolder('Move to folder', f.id);
      if (to) { moveCards(ids(), to); toast(`Moved ${plural(n, 'card')} to “${folderById(to).name}”`); done(); }
    }, { disabled: !n, hideLabel: true }),
    btn('Delete', 'trash', 'danger', async () => {
      if (await ask(`Delete ${plural(n, 'card')}?`, 'You can\'t undo this.', 'Delete', true)) { deleteCards(ids()); toast(`Deleted ${plural(n, 'card')}`); done(); }
    }, { disabled: !n, hideLabel: true }),
    btn('Done', null, 'primary', done)));
}

/* ======================================================================
   Screen: card viewer (browse a folder, flip cards)
   ====================================================================== */

function viewViewer(v) {
  const f = folderById(v.folderId);
  const cards = cardsIn(v.folderId);
  if (!f || !cards.length) { S.view = { name: 'library' }; return viewLibrary(); }
  let i = Math.max(0, cards.findIndex(c => c.id === v.id));

  const fc = flipCard();
  S.cleanup.push(fc.destroy);
  const counter = h('span', { class: 'counter' });
  const flipBtn = btn('Flip', 'flip', 'primary big', () => fc.flip());
  const prev = iconBtn('left', 'Previous card', () => show(i - 1));
  const next = iconBtn('right', 'Next card', () => show(i + 1));

  function show(k) {
    i = (k + cards.length) % cards.length;
    v.id = cards[i].id;
    fc.set(cards[i], 'front');
    fc.el.classList.remove('deal'); void fc.el.offsetWidth; fc.el.classList.add('deal');
    counter.textContent = `${i + 1} / ${cards.length}`;
  }
  show(i);

  S.onKey = e => {
    if (e.key === ' ') { e.preventDefault(); fc.flip(); }
    else if (e.key === 'ArrowRight') show(i + 1);
    else if (e.key === 'ArrowLeft') show(i - 1);
  };

  return h('div', null,
    topbar({
      back: { label: f.name, go: () => go({ name: 'folder', id: f.id }) },
      actions: [
        btn('Edit', 'edit', 'ghost', () => go({ name: 'edit', id: cards[i].id }), { hideLabel: true }),
        btn('More', 'more', 'ghost', () => cardMenu(cards[i]), { hideLabel: true }),
      ],
    }),
    h('main', { class: 'main' }, h('div', { class: 'stage' },
      fc.el,
      h('div', { class: 'controls' }, prev, counter, flipBtn, next),
      h('p', { class: 'hint' }, 'Tap the card or press ', h('span', { class: 'kbd' }, 'Space'), ' to flip. Arrow keys move between cards.'))));
}

/* ======================================================================
   Screen: editor (handwrite front + back)
   ====================================================================== */

function viewEditor(v) {
  const card = S.cards.get(v.id);
  if (!card) { S.view = { name: 'library' }; return viewLibrary(); }
  const f = folderById(card.folderId);
  const E = { which: v.which || 'front', undo: [], redo: [], sel: new Set() };
  const side = () => card[E.which];
  let saveTimer = 0;

  const canvas = h('canvas', { class: 'pad', 'aria-label': 'Writing area' });
  const sheet = h('div', { class: 'sheet' }, canvas);
  const selPop = h('div', { class: 'selpop', hidden: true, role: 'toolbar', 'aria-label': 'Selection' });
  const sheetWrap = h('div', { class: 'sheet-wrap' }, sheet, selPop);
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Card side' });
  const toolbarSlot = h('div');
  const fileInput = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => { insertImage(e.target.files[0]); e.target.value = ''; } });

  const pad = makePad(canvas, {
    side, which: () => E.which,
    stroke: s => { snapshot(); side().strokes.push(s); changed(); },
    eraseBegin: () => snapshot(),
    eraseAt: (x, y) => {
      const s = side(), before = s.strokes.length;
      s.strokes = s.strokes.filter(st => !strokeHit(st, x, y, 14));
      if (s.strokes.length !== before) { pad.redraw(); return true; }
      return false;
    },
    eraseEnd: any => { if (any) changed(); else { E.undo.pop(); drawToolbar(); } },
    penDetected: () => { drawToolbar(); toast('Apple Pencil detected: fingers won\'t draw now. Turn off “Pencil only” to draw with a finger.'); },
    selection: () => E.sel,
    select: list => { E.sel = new Set(list); pad.redraw(); drawSelPop(); },
    moveBegin: () => { selPop.hidden = true; },
    moveEnd: ([dx, dy]) => {
      if (Math.hypot(dx, dy) < 0.5) { pad.redraw(); drawSelPop(); return; }
      snapshot();
      const r = v => Math.round(v * 10) / 10;
      replaceSelected(st => ({ ...st, p: st.p.map((val, i) => (i % 3 === 0 ? r(val + dx) : i % 3 === 1 ? r(val + dy) : val)) }));
      changed();
    },
    resized: () => drawSelPop(),
  });
  S.cleanup.push(pad.destroy, () => { clearTimeout(saveTimer); saveCard(card); });

  function snapshot() {
    E.undo.push({ which: E.which, strokes: side().strokes.slice(), img: side().img, paper: side().paper });
    if (E.undo.length > 150) E.undo.shift();
    E.redo = [];
  }
  // Swap the selected strokes for new versions (strokes are never edited in place, so undo stays correct).
  function replaceSelected(fn) {
    const next = new Set();
    side().strokes = side().strokes.map(st => { if (!E.sel.has(st)) return st; const n = fn(st); next.add(n); return n; });
    E.sel = next;
  }
  function clearSel() {
    if (!E.sel.size) return;
    E.sel = new Set();
    selPop.hidden = true;
    pad.redraw();
  }
  function restore(from, to) {
    clearSel();
    const u = from.pop();
    if (!u) return;
    const s = card[u.which];
    to.push({ which: u.which, strokes: s.strokes.slice(), img: s.img, paper: s.paper });
    s.strokes = u.strokes; s.img = u.img; s.paper = u.paper;
    if (u.which !== E.which) setSide(u.which, false);
    changed();
  }
  function changed() {
    card.updated = Date.now();
    pad.redraw();
    drawToolbar();
    drawSelPop();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveCard(card), 300);
  }
  function setSide(which, animate = true) {
    if (which === E.which) return;
    clearSel();
    const swap = () => { E.which = which; pad.redraw(); drawSeg(); };
    if (!animate || reduceMotion() || !sheet.animate) return swap();
    sheet.animate([{ transform: 'perspective(1600px) rotateY(0)' }, { transform: 'perspective(1600px) rotateY(90deg)' }], { duration: 160, easing: 'ease-in' })
      .finished.then(() => {
        swap();
        sheet.animate([{ transform: 'perspective(1600px) rotateY(-90deg)' }, { transform: 'perspective(1600px) rotateY(0)' }], { duration: 200, easing: 'ease-out' });
      });
  }
  const flip = () => setSide(E.which === 'front' ? 'back' : 'front');

  function drawSeg() {
    seg.replaceChildren(...['front', 'back'].map(w => h('button', {
      type: 'button', 'aria-pressed': String(E.which === w), onclick: () => setSide(w),
    }, w === 'front' ? 'Front · question' : 'Back · answer')));
  }

  /* ----- paper templates ----- */
  function paperPreview(spec) {
    const cv = h('canvas', { width: 240, height: 144, 'aria-hidden': 'true' });
    const ctx = cv.getContext('2d');
    ctx.setTransform(240 / W, 0, 0, 144 / H, 0, 0);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    drawPaper(ctx, spec);
    return cv;
  }
  function openPaper() {
    let target = E.which;                      // 'front' | 'back' | 'both'
    const body = h('div', { class: 'paper-sheet' });
    const sidesFor = () => (target === 'both' ? ['front', 'back'] : [target]);
    const current = () => paperOf(card[target === 'both' ? E.which : target], target === 'both' ? E.which : target);
    let hybrid = typeof current() === 'object' ? { ...current() } : { split: 'h', a: 'lined-wide', b: 'grid-narrow' };
    const apply = spec => {
      snapshot();
      for (const w of sidesFor()) card[w].paper = copyPaper(spec);
      changed();
      draw();
    };
    const choice = (spec, label) => h('button', {
      type: 'button', class: 'paper-opt', 'aria-pressed': String(samePaper(current(), spec)), onclick: () => apply(spec),
    }, paperPreview(spec), h('span', null, label));
    const select = (key, val) => h('select', {
      class: 'input', 'aria-label': key === 'a' ? (hybrid.split === 'v' ? 'Left half' : 'Top half') : (hybrid.split === 'v' ? 'Right half' : 'Bottom half'),
      onchange: e => { hybrid[key] = e.target.value; apply({ ...hybrid }); },
    }, PAPERS.map(p => h('option', { value: p.id, selected: p.id === val }, p.n)));
    function draw() {
      const cur = current();
      const isHybrid = typeof cur === 'object';
      if (isHybrid) hybrid = { ...cur };
      const d = S.prefs.defaultPaper || DEFAULT_PAPER;
      const isDefault = samePaper(paperOf(card.front, 'front'), d.front) && samePaper(paperOf(card.back, 'back'), d.back);
      const seg = h('div', { class: 'seg' }, [['front', 'Front'], ['back', 'Back'], ['both', 'Both sides']].map(([val, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(target === val), onclick: () => { target = val; draw(); } }, label)));
      body.replaceChildren(
        optRow('Change paper on', seg),
        h('div', { class: 'paper-grid' },
          PAPERS.map(p => choice(p.id, p.n)),
          h('button', { type: 'button', class: 'paper-opt', 'aria-pressed': String(isHybrid), onclick: () => apply({ ...hybrid }) },
            paperPreview(hybrid), h('span', null, 'Hybrid'))),
        isHybrid ? h('div', { class: 'hybrid' },
          optRow('Split',
            h('div', { class: 'seg' }, [['h', 'Top & bottom'], ['v', 'Left & right']].map(([val, label]) =>
              h('button', { type: 'button', 'aria-pressed': String(hybrid.split === val), onclick: () => { hybrid.split = val; apply({ ...hybrid }); } }, label)))),
          h('div', { class: 'hybrid-row' },
            h('label', { class: 'opt' }, h('span', null, hybrid.split === 'v' ? 'Left' : 'Top'), select('a', hybrid.a)),
            h('label', { class: 'opt' }, h('span', null, hybrid.split === 'v' ? 'Right' : 'Bottom'), select('b', hybrid.b)))) : null,
        h('div', { class: 'default-row' },
          h('p', null, isDefault ? 'This card uses your default paper.' : 'New cards start with your default paper.'),
          btn(isDefault ? 'Default' : 'Set as default', isDefault ? 'check' : null, 'ghost', () => {
            S.prefs.defaultPaper = { front: copyPaper(paperOf(card.front, 'front')), back: copyPaper(paperOf(card.back, 'back')) };
            savePrefs();
            toast('New cards will use this paper');
            draw();
          }, isDefault ? { disabled: true } : {})));
    }
    draw();
    modal({ title: 'Paper', body, actions: [{ label: 'Done', kind: 'primary', run: c => c() }] });
  }

  /* ----- lasso selection menu: recolour, duplicate, delete ----- */
  function recolor(c) {
    snapshot();
    replaceSelected(st => ({ ...st, c }));
    changed();
  }
  function duplicateSel() {
    snapshot();
    const copies = side().strokes.filter(st => E.sel.has(st)).map(st => ({ ...st, p: st.p.map((val, i) => (i % 3 === 2 ? val : val + 24)) }));
    side().strokes.push(...copies);
    E.sel = new Set(copies);
    changed();
  }
  function deleteSel() {
    snapshot();
    side().strokes = side().strokes.filter(st => !E.sel.has(st));
    E.sel = new Set();
    selPop.hidden = true;
    changed();
  }
  function drawSelPop() {
    if (!E.sel.size) { selPop.hidden = true; return; }
    const sel = [...E.sel];
    const shared = sel.every(st => sameColor(st.c, sel[0].c)) ? sel[0].c : null;
    const slots = S.prefs.inkSlots;
    const popTool = (ic, label, fn, cls = '') => h('button', { type: 'button', class: `tool ${cls}`, 'aria-label': label, title: label, onclick: fn }, icon(ic));
    selPop.replaceChildren(
      h('div', { class: 'tgroup' },
        slots.map(c => h('button', { type: 'button', class: 'swatch', style: `--c:${c}`, 'aria-label': `Recolour ${c}`, title: 'Recolour', 'aria-pressed': String(!!shared && sameColor(shared, c)), onclick: () => recolor(c) })),
        colorWell(shared || slots[0], false, null, recolor, 'Recolour with a custom colour')),
      h('span', { class: 'tsep' }),
      h('div', { class: 'tgroup' },
        popTool('duplicate', 'Duplicate', duplicateSel),
        popTool('trash', 'Delete', deleteSel, 'danger')));
    selPop.hidden = false;
    // Sit just above the selection, or below it when there's no room above.
    const b = strokesBounds(sel), k = sheet.clientWidth / W;
    const pw = selPop.offsetWidth, ph = selPop.offsetHeight;
    let top = sheet.offsetTop + (b.y0 - 14) * k - ph - 6;
    if (top < 0) top = sheet.offsetTop + (b.y1 + 14) * k + 6;
    const left = Math.max(0, Math.min(sheetWrap.clientWidth - pw, sheet.offsetLeft + ((b.x0 + b.x1) / 2) * k - pw / 2));
    selPop.style.top = `${top}px`;
    selPop.style.left = `${left}px`;
  }

  /* ----- colour circles (GoodNotes style) ----- */
  // Tap a circle to use it; tap the one in use again to change its colour; hold to remove it.
  function slotRow() {
    const p = S.prefs;
    const [sk, ik, defaults] = slotKeys(p.tool);
    const slots = p[sk];
    const idx = Math.min(p[ik], slots.length - 1);
    const menu = i => actionSheet('Colour', [
      slots.length > 1 ? { icon: 'trash', label: 'Remove this colour', danger: true, run: () => {
        slots.splice(i, 1);
        if (p[ik] > i || p[ik] >= slots.length) p[ik] = Math.max(0, p[ik] - 1);
        savePrefs(); drawToolbar();
      } } : null,
      { icon: 'undo', label: 'Reset to the original colours', run: () => { p[sk] = defaults.map(c => c.c); p[ik] = 0; savePrefs(); drawToolbar(); } },
    ]);
    const items = slots.map((c, i) => {
      if (i === idx) {
        const input = h('input', { type: 'color', class: 'well-input', value: c.toLowerCase(), 'aria-label': 'Change this colour', title: 'Tap to change this colour · hold to remove' });
        const el = h('span', { class: 'swatch slot', style: `--c:${c}`, 'aria-pressed': 'true' }, input);
        input.addEventListener('input', () => { slots[i] = input.value; el.style.setProperty('--c', input.value); });
        input.addEventListener('change', () => { slots[i] = input.value; savePrefs(); drawToolbar(); });
        longPress(el, () => menu(i));
        return el;
      }
      const b = h('button', {
        type: 'button', class: 'swatch slot', style: `--c:${c}`, 'aria-pressed': 'false',
        'aria-label': `Colour ${i + 1}`, title: 'Tap to use · tap again to change · hold to remove',
        onclick: () => {
          p[ik] = i; savePrefs(); drawToolbar();
          if (!p.slotTip) { p.slotTip = true; savePrefs(); toast('Tip: tap the colour you\'re using again to change it.'); }
        },
      });
      longPress(b, () => menu(i));
      return b;
    });
    if (slots.length < 12) {
      const add = colorWell(currentColor(p.tool), false, null, c => {
        slots.push(c); p[ik] = slots.length - 1; savePrefs(); drawToolbar();
        toast('Colour saved to your palette');
      }, 'Add a colour');
      add.classList.add('add');
      items.push(add);
    }
    return h('div', { class: 'tgroup slots' }, items);
  }

  function drawToolbar() {
    const p = S.prefs;
    const set = (k, val) => { p[k] = val; savePrefs(); drawToolbar(); };
    const tool = (id, ic, label) => h('button', {
      type: 'button', class: 'tool', 'aria-label': label, title: label, 'aria-pressed': String(p.tool === id),
      onclick: () => { if (id !== 'lasso') clearSel(); set('tool', id); },
    }, icon(ic));
    const s = side();
    const hint = text => h('span', { class: 'muted', style: 'font-size:13px;padding:0 6px' }, text);
    const drawing = p.tool === 'pen' || p.tool === 'hl';
    toolbarSlot.replaceChildren(h('div', { class: 'toolbar', role: 'toolbar', 'aria-label': 'Writing tools' },
      h('div', { class: 'tgroup' },
        tool('pen', 'pen', 'Pen'), tool('hl', 'highlighter', 'Highlighter'), tool('eraser', 'eraser', 'Eraser'), tool('lasso', 'lasso', 'Lasso: select, move and recolour')),
      h('span', { class: 'tsep' }),
      p.tool === 'eraser' ? hint('Swipe over a stroke to erase it') : null,
      p.tool === 'lasso' ? hint('Draw a loop around words to select them, then drag to move') : null,
      drawing ? slotRow() : null,
      drawing ? h('div', { class: 'tgroup' }, SIZES.map((sz, k) => h('button', {
        type: 'button', class: 'size', 'aria-label': sz.n, title: sz.n, 'aria-pressed': String(p.size === k), onclick: () => set('size', k),
      }, h('i', { style: `width:${4 + k * 4}px;height:${4 + k * 4}px` })))) : null,
      h('span', { class: 'tsep' }),
      h('div', { class: 'tgroup' },
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Undo', title: 'Undo', disabled: !E.undo.length, onclick: () => restore(E.undo, E.redo) }, icon('undo')),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Redo', title: 'Redo', disabled: !E.redo.length, onclick: () => restore(E.redo, E.undo) }, icon('redo')),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Paper', title: 'Paper', onclick: openPaper }, icon('paper')),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Add picture', title: 'Add picture', onclick: () => fileInput.click() }, icon('image')),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Clear this side', title: 'Clear this side', disabled: !s.strokes.length && !s.img,
          onclick: () => { clearSel(); snapshot(); s.strokes = []; s.img = null; changed(); toast('Side cleared. Undo brings it back.'); } }, icon('trash'))),
      h('span', { class: 'tsep' }),
      h('button', { type: 'button', class: 'toggle', 'aria-pressed': String(p.pencilOnly), title: 'Only the Apple Pencil or stylus draws, so your palm can rest on the screen', onclick: () => set('pencilOnly', !p.pencilOnly) },
        h('span', { class: 'sw' }), 'Pencil only')));
  }

  function insertImage(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 1400 / im.naturalWidth, 840 / im.naturalHeight);
      const c = h('canvas', { width: Math.round(im.naturalWidth * s), height: Math.round(im.naturalHeight * s) });
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      snapshot();
      side().img = c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
      changed();
    };
    im.onerror = () => toast('That file couldn\'t be opened as a picture.');
    im.src = url;
  }

  function finish(then) {
    clearTimeout(saveTimer);
    if (isBlank(card) && v.isNew) {
      deleteCards([card.id]);
    } else saveCard(card);
    then();
  }
  const saveAndNew = () => finish(() => {
    if (isBlank(card)) { toast('Write something first'); S.cards.set(card.id, card); return; }
    const c = newCard(card.folderId);
    toast('Card saved');
    go({ name: 'edit', id: c.id, isNew: true });
  });

  S.onKey = e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? restore(E.redo, E.undo) : restore(E.undo, E.redo); }
    else if (E.sel.size && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); deleteSel(); }
    else if (e.key === 'Escape') clearSel();
  };

  drawSeg();
  drawToolbar();
  const pos = cardsIn(card.folderId).findIndex(c => c.id === card.id) + 1;
  return h('div', { class: 'writing-page' },
    topbar({
      back: { label: 'Done', go: () => finish(() => go({ name: 'folder', id: card.folderId })) },
      title: v.isNew ? 'New card' : `Card ${pos}`,
      actions: [btn('Paper', 'paper', 'ghost', openPaper, { hideLabel: true }), btn('Flip', 'flip', 'ghost', flip, { hideLabel: true }), btn('Save & new', 'plus', 'primary', saveAndNew, { hideLabel: true })],
    }),
    h('main', { class: 'main', style: 'padding-top:16px' },
      h('div', { class: 'ed-head' }, seg),
      sheetWrap, toolbarSlot, fileInput));
}

/* ======================================================================
   Study mode
   ====================================================================== */

function studySetup(folderIds, title, which = 'all') {
  const pool = folderIds.flatMap(cardsIn);
  if (!pool.length) return toast('There are no cards to study yet.');
  const missed = pool.filter(c => c.stats?.last === 'wrong');
  const tricky = pool.filter(isTricky);
  const o = { order: S.prefs.order, first: S.prefs.first, which: which === 'tricky' && !tricky.length ? 'all' : which, think: S.prefs.thinkFirst ? 'on' : 'off' };

  const segment = (key, options) => {
    const el = h('div', { class: 'seg', role: 'group' });
    const draw = () => el.replaceChildren(...options.map(([val, label, disabled]) =>
      h('button', { type: 'button', 'aria-pressed': String(o[key] === val), disabled: !!disabled, onclick: () => { o[key] = val; draw(); } }, label)));
    draw();
    return el;
  };

  modal({
    title: `Study ${title}`,
    body: h('div', { style: 'display:grid;gap:14px' },
      optRow('Cards', segment('which', [['all', `All ${pool.length}`], ['missed', `Missed (${missed.length})`, !missed.length], ['tricky', `Tricky (${tricky.length})`, !tricky.length]])),
      optRow('Order', segment('order', [['shuffle', 'Shuffled'], ['inorder', 'In order']])),
      optRow('Show first', segment('first', [['front', 'Front'], ['back', 'Back']])),
      optRow('Before the answer', segment('think', [['off', 'Just flip'], ['on', 'Write my answer first']])),
      h('p', { class: 'study-tip' }, icon('crown'),
        `+${CROWNS_PER_CARD} for every card you get right (+${KNOWN_CROWNS} if you knew it last time too), +${SUPER_HARD_BONUS} extra for super hard cards, and +${FOLDER_BONUS} if you finish all the cards in one go.`)),
    actions: [
      { label: 'Cancel', run: c => c() },
      { label: 'Start', icon: 'study', kind: 'primary', run: c => {
        c();
        S.prefs.order = o.order; S.prefs.first = o.first; S.prefs.thinkFirst = o.think === 'on'; savePrefs();
        const chosen = o.which === 'missed' ? missed : o.which === 'tricky' ? tricky : pool;
        startStudy(chosen.map(x => x.id), { order: o.order, first: o.first, think: o.think === 'on', title: o.which === 'tricky' ? `tricky cards · ${title}` : title, folderIds });
      } },
    ],
  });
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function startStudy(ids, opts) {
  const queue = opts.order === 'shuffle' ? shuffle(ids.slice()) : ids.slice();
  S.study = {
    ...opts, ids, queue, pos: 0, graded: new Set(), knew: new Set(), missed: new Set(), mastered: 0, earned: 0,
    phase: null, scratch: null, trickyAtStart: ids.filter(id => isTricky(S.cards.get(id))),
    // Does this round hold every card in its folder(s)? Finishing one earns the folder bonus.
    full: ids.length > 0 && opts.folderIds.flatMap(cardsIn).every(c => ids.includes(c.id)), bonus: 0,
  };
  go({ name: 'study' });
}

function exitStudy() {
  const st = S.study;
  go(st && st.folderIds.length === 1 ? { name: 'folder', id: st.folderIds[0] } : { name: 'library' });
}

function viewStudy() {
  const st = S.study;
  if (!st) { S.view = { name: 'library' }; return viewLibrary(); }
  st.queue = st.queue.filter(id => S.cards.has(id));
  const total = st.ids.filter(id => S.cards.has(id)).length;
  // Finished every card in the folder: add the bonus before the top bar shows the crown count.
  if (st.pos >= st.queue.length && st.full && !st.bonus) {
    st.bonus = FOLDER_BONUS;
    st.earned += FOLDER_BONUS;
    House.earn(FOLDER_BONUS);
    setTimeout(() => { const el = document.querySelector('.earned'); if (el) crownBurst(el, FOLDER_BONUS); }, 350);
  }
  const header = topbar({ back: { label: 'End', go: exitStudy }, title: `Studying ${st.title}`, actions: [crownChip()] });

  if (st.pos >= st.queue.length) return h('div', null, header, h('main', { class: 'main' }, studySummary(st, total)));

  const card = S.cards.get(st.queue[st.pos]);
  const fc = flipCard();
  S.cleanup.push(fc.destroy);
  fc.el.classList.add('deal');

  let gradeRow;   // the Again / Got it buttons (the crown burst rises from them)
  const superHard = isSuperHard(card);
  const hardPop = superHard ? h('div', { class: 'hard-pop', role: 'status' },
    h('span', { class: 'hard-flame' }, icon('flame')),
    h('div', { class: 'hard-text' },
      h('b', null, 'Super hard!'),
      h('span', null, `You've missed this one ${card.stats.wrong} times. Get it right for +${SUPER_HARD_BONUS} bonus crowns.`)),
    h('button', { type: 'button', class: 'hard-close', 'aria-label': 'Hide', onclick: e => e.currentTarget.parentElement.remove() }, icon('x'))) : null;
  const grade = ok => {
    if (ok) {
      const n = crownsFor(card);
      House.earn(n);
      st.earned = (st.earned || 0) + n;
      crownBurst(gradeRow.lastChild, n);
      if (superHard) toast(`You cracked a super hard card! +${SUPER_HARD_BONUS} bonus crowns`);
    }
    if (!st.graded.has(card.id)) {
      st.graded.add(card.id);
      (ok ? st.knew : st.missed).add(card.id);
      const s = card.stats || {};
      card.stats = {
        right: (s.right || 0) + (ok ? 1 : 0), wrong: (s.wrong || 0) + (ok ? 0 : 1), last: ok ? 'right' : 'wrong', at: Date.now(),
        hist: [...(s.hist || []), ok ? 1 : 0].slice(-10),     // 1 = right, 0 = wrong, newest last
        streak: ok ? (s.streak || 0) + 1 : 0,                  // right answers in a row
      };
      saveCard(card);
    }
    if (ok) st.mastered++;
    else st.queue.push(card.id);   // missed cards come back at the end of the round
    st.pos++;
    st.phase = null; st.scratch = null;
    render();
  };

  const progress = () => [
    h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(st.mastered) },
      h('span', { style: `width:${total ? (st.mastered / total) * 100 : 0}%` })),
    h('p', { class: 'hint', style: 'font-variant-numeric:tabular-nums' }, `${st.mastered} of ${total} learned · ${plural(st.queue.length - st.pos, 'card')} to go`)];
  if (st.think) {
    const gradeBtns = h('div', { class: 'grade' },
      btn('Again', 'x', 'danger big', () => grade(false)),
      btn('Got it', 'check', 'good big', () => grade(true)));
    gradeRow = gradeBtns;
    return h('div', { class: 'writing-page' }, header, hardPop, h('main', { class: 'main' }, h('div', { class: 'stage' },
      ...progress(), thinkStage(st, card, gradeBtns))));
  }

  const flipRow = h('div', { class: 'grade' }, btn('Flip', 'flip', 'primary big', () => fc.flip()));
  gradeRow = h('div', { class: 'grade', hidden: true },
    btn('Again', 'x', 'danger big', () => grade(false)),
    btn('Got it', 'check', 'good big', () => grade(true)));
  fc.onflip = flipped => { if (flipped) { flipRow.hidden = true; gradeRow.hidden = false; } };
  fc.set(card, st.first);

  S.onKey = e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fc.flip(); }
    else if (!gradeRow.hidden && (e.key === '1' || e.key === 'ArrowLeft')) grade(false);
    else if (!gradeRow.hidden && (e.key === '2' || e.key === 'ArrowRight')) grade(true);
  };

  return h('div', null, header, hardPop,
    h('main', { class: 'main' }, h('div', { class: 'stage' },
      ...progress(),
      fc.el, flipRow, gradeRow,
      h('p', { class: 'hint' }, h('span', { class: 'kbd' }, 'Space'), ' flip · ', h('span', { class: 'kbd' }, '1'), ' again · ', h('span', { class: 'kbd' }, '2'), ' got it'))));
}

// "Write my answer first": the question beside a blank space to write in, then your answer beside the real one.
function thinkStage(st, card, gradeBtns) {
  const q = st.first, a = q === 'front' ? 'back' : 'front';
  st.scratch = st.scratch || { strokes: [], img: null, paper: 'blank' };
  const sc = st.scratch;
  const col = (caption, el) => h('div', { class: 'think-col' }, h('p', { class: 'think-cap' }, caption), el);

  if (st.phase !== 'compare') {
    const question = flipCard();
    question.set(card, q);
    question.el.classList.add('static');
    question.el.removeAttribute('role'); question.el.removeAttribute('tabindex');
    let tool = 'pen';
    const canvas = h('canvas', { class: 'pad', 'aria-label': 'Write your answer here' });
    const sheet = h('div', { class: 'sheet think-sheet' }, canvas);
    const tools = h('div', { class: 'think-tools', role: 'toolbar', 'aria-label': 'Writing tools' });
    const pad = makePad(canvas, {
      side: () => sc, which: () => 'scratch', tool: () => tool,
      stroke: s => { sc.strokes.push(s); pad.redraw(); drawTools(); },
      eraseBegin() {},
      eraseAt: (x, y) => {
        const n = sc.strokes.length;
        sc.strokes = sc.strokes.filter(t => !strokeHit(t, x, y, 14));
        if (sc.strokes.length !== n) { pad.redraw(); return true; }
        return false;
      },
      eraseEnd: () => drawTools(),
      penDetected() {}, selection: () => new Set(), select() {}, moveBegin() {}, moveEnd() {},
    });
    S.cleanup.push(pad.destroy, question.destroy);
    const toolBtn = (id, ic, label) => h('button', { type: 'button', class: 'tool', 'aria-label': label, title: label, 'aria-pressed': String(tool === id), onclick: () => { tool = id; drawTools(); } }, icon(ic));
    function drawTools() {
      tools.replaceChildren(
        toolBtn('pen', 'pen', 'Pen'), toolBtn('eraser', 'eraser', 'Eraser'),
        h('span', { class: 'tsep' }),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Undo', title: 'Undo', disabled: !sc.strokes.length, onclick: () => { sc.strokes.pop(); pad.redraw(); drawTools(); } }, icon('undo')),
        h('button', { type: 'button', class: 'tool', 'aria-label': 'Clear', title: 'Clear', disabled: !sc.strokes.length, onclick: () => { sc.strokes = []; pad.redraw(); drawTools(); } }, icon('trash')));
    }
    drawTools();
    const next = () => { st.phase = 'compare'; render(); };
    S.onKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); next(); } };
    return h('div', { class: 'think' },
      h('div', { class: 'think-grid' }, col('Question', question.el), col('Your answer', sheet)),
      tools,
      h('div', { class: 'grade' }, btn('Next: check the answer', 'right', 'primary big', next)),
      h('p', { class: 'hint' }, 'Write or sketch what you remember, or just think it through. Then tap Next to compare.'));
  }

  const mine = h('canvas', { width: 1000, height: 600, class: 'think-mine', 'aria-label': 'What you wrote' });
  renderSide(mine.getContext('2d'), sc, 'scratch', 1000, 600);
  const yours = h('div', { class: 'sheet think-sheet' }, mine,
    sc.strokes.length ? null : h('span', { class: 'think-empty' }, 'You didn\'t write anything this time'));
  const answer = flipCard();
  answer.set(card, a);
  S.cleanup.push(answer.destroy);
  S.onKey = e => {
    if (e.key === '1' || e.key === 'ArrowLeft') gradeBtns.firstChild.click();
    else if (e.key === '2' || e.key === 'ArrowRight') gradeBtns.lastChild.click();
  };
  return h('div', { class: 'think' },
    h('div', { class: 'think-grid' }, col('Your answer', yours), col('Answer · tap to see the question', answer.el)),
    h('p', { class: 'hint' }, 'How close were you?'),
    gradeBtns);
}

function studySummary(st, total) {
  const knew = [...st.knew].filter(id => S.cards.has(id)).length;
  const missedIds = [...st.missed].filter(id => S.cards.has(id));
  const pct = total ? Math.round((knew / total) * 100) : 0;
  return h('div', { class: 'summary' },
    h('p', { class: 'muted' }, 'Round complete'),
    h('div', { class: 'score' }, `${knew}`, h('small', null, ` / ${total}`)),
    h('h2', null, pct === 100 ? 'You knew every card on the first try.' : `You knew ${pct}% on the first try.`),
    h('p', { class: 'muted' }, missedIds.length ? `${plural(missedIds.length, 'card')} needed another look. They're marked “Missed” in the folder.` : 'Nothing to review.'),
    st.earned ? h('p', { class: 'earned' }, icon('crown'), `You earned ${st.earned} crowns`) : null,
    st.bonus ? h('p', { class: 'bonus' }, `Including a +${st.bonus} bonus for finishing the whole ${st.folderIds.length > 1 ? 'set of folders' : 'folder'}`) : null,
    (() => {
      const cleared = (st.trickyAtStart || []).filter(id => S.cards.has(id) && !isTricky(S.cards.get(id))).length;
      const left = trickyIn(st.folderIds).length;
      if (!cleared && !left) return null;
      return h('p', { class: 'tricky-sum' }, icon('target'),
        [cleared ? `${plural(cleared, 'card')} no longer tricky.` : null, left ? `${plural(left, 'tricky card')} left.` : null].filter(Boolean).join(' '));
    })(),
    h('div', { class: 'controls', style: 'margin-top:8px' },
      missedIds.length ? btn(`Review the ${missedIds.length} I missed`, 'flip', 'primary', () => startStudy(missedIds, { ...st, order: 'shuffle' })) : null,
      btn('Study again', 'study', 'soft', () => startStudy(st.ids.filter(id => S.cards.has(id)), st)),
      trickyIn(st.folderIds).length ? btn('Practise tricky cards', 'target', 'soft', () => startStudy(trickyIn(st.folderIds).map(c => c.id), { ...st, order: 'shuffle', title: `tricky cards · ${st.title.replace(/^tricky cards · /, '')}` })) : null,
      st.earned ? btn('Spend them in your house', 'bag', 'soft', () => go({ name: 'house' })) : null,
      btn('Done', null, 'ghost', exitStudy)),
    missedIds.length ? h('div', { class: 'card-grid' }, missedIds.map(id => h('div', { class: 'tile' },
      h('div', { class: 'tile-main', style: 'cursor:default' }, thumb(S.cards.get(id), st.first))))) : null);
}

/* ======================================================================
   Game: crowns, the house and its rooms
   ====================================================================== */

const HX = window.InkHouse;
const CROWNS_PER_CARD = 5;
const FOLDER_BONUS = 10;   // extra crowns for finishing a round of every card in the folder
const ROOMS = [   // top to bottom, as they stack in the house
  { id: 'attic', level: 'Top floor' },
  { id: 'bedroom', level: 'First floor' },
  { id: 'living', level: 'Ground floor' },
];
const ROOF_COLORS = [['Brick', '#8E3B46'], ['Slate', '#4A4A55'], ['Blue', '#5B7DB1'], ['Moss', '#3E8E41'], ['Lilac', '#9C86C9'], ['Honey', '#D9963A'], ['Rose', '#D97B93'], ['Brown', '#6B4226']];
const OUTSIDE_COLORS = [['Sand', '#E9C9A0'], ['Chalk', '#F4F1EA'], ['Sky', '#C9D9E8'], ['Pink', '#E8C4CF'], ['Sage', '#D5E3C8'], ['Wood', '#B07A4F'], ['Stone', '#9AA3B0']];

const House = {
  d: null, timer: 0,
  fresh(crowns = 100) {   // 100 is a welcome gift so the shop can be tried right away
    return {
      id: 'house', crowns,
      roofColor: '#8E3B46', outsideColor: '#E9C9A0',
      owned: { floor: ['planks'], wall: ['plain'] },
      rooms: {
        attic: { name: 'Attic study', floor: 'planks', floorColor: '#7A4E33', wall: 'plain', wallColor: '#EFE6D8' },
        bedroom: { name: 'Bedroom', floor: 'planks', floorColor: '#D9A066', wall: 'plain', wallColor: '#F1E3EC' },
        living: { name: 'Living room', floor: 'planks', floorColor: '#B98A5E', wall: 'plain', wallColor: '#DDEEE3' },
      },
      // Each item you own: in a room (room id) or in storage (room: null).
      items: [
        { uid: uid(), item: 'bed-simple', room: 'bedroom', x: 110, y: 58, flip: false, color: null },
        { uid: uid(), item: 'win-s', room: 'bedroom', x: 40, y: 12, flip: false, color: null },
      ],
    };
  },
  async load() {
    const d = await Store.get('meta', 'house');
    this.d = d && d.rooms ? d : this.fresh();
    // Items are shown bigger than they used to be: nudge anything that now pokes out back inside its room.
    let moved = false;
    for (const i of this.d.items) {
      if (!i.room || !HX.ITEMS[i.item]) continue;
      const [x, y] = HX.clampPos(i.item, i.x, i.y);
      if (x !== i.x || y !== i.y) { [i.x, i.y] = [x, y]; moved = true; }
    }
    // Saved quietly: opening the app isn't a change that should win over another device's newer house.
    if (!d || moved) Cloud.quiet(() => Store.put('meta', this.d));
  },
  save() { clearTimeout(this.timer); this.timer = setTimeout(() => Store.put('meta', this.d), 250); },
  inRoom(id) { return this.d.items.filter(i => i.room === id); },
  stored() { return this.d.items.filter(i => !i.room); },
  earn(n) { this.d.crowns += n; this.save(); updateCrowns(true); },
  spend(n) {
    if (this.d.crowns < n) return false;
    this.d.crowns -= n; this.save(); updateCrowns();
    return true;
  },
};

function crownChip() {
  return h('span', { class: 'crowns', title: `Crowns: earn ${CROWNS_PER_CARD} for every card you get right` },
    icon('crown'), h('span', { class: 'crown-count' }, String(House.d.crowns)));
}
function updateCrowns(bump) {
  document.querySelectorAll('.crown-count').forEach(el => {
    el.textContent = House.d.crowns;
    if (bump) { el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump'); }
  });
}
// The little "+5" that floats up when you earn crowns.
function crownBurst(anchor, n) {
  const r = anchor.getBoundingClientRect();
  const el = h('div', { class: 'crown-burst', style: `left:${r.left + r.width / 2}px;top:${r.top}px` }, icon('crown'), `+${n}`);
  document.body.append(el);
  setTimeout(() => el.remove(), 1100);
}

// A sprite scaled up by a whole number so its pixels stay square, fitting inside a box.
function spriteFit(itemId, color, box) {
  const s = HX.renderSprite(itemId, color);
  const k = Math.max(1, Math.floor(Math.min(box / s.width, box / s.height)));
  const c = h('canvas', { width: s.width, height: s.height, class: 'pixel', style: `width:${s.width * k}px;height:${s.height * k}px` });
  c.getContext('2d').drawImage(s, 0, 0);
  return c;
}

// The house as one picture. `only` limits it to some rooms (the home screen shows your best-furnished one).
function houseCanvas(only) {
  const rooms = only ? ROOMS.filter(r => only.includes(r.id)) : ROOMS;
  const c = h('canvas', { width: HX.HOUSE_W, height: HX.ROOF_H + rooms.length * HX.STOREY_H + HX.GROUND_H, class: 'pixel', 'aria-hidden': 'true' });
  const ctx = c.getContext('2d');
  HX.drawRoof(ctx, House.d.roofColor);
  rooms.forEach((r, i) => {
    ctx.save(); ctx.translate(0, HX.ROOF_H + i * HX.STOREY_H);
    HX.drawStorey(ctx, House.d.rooms[r.id], House.inRoom(r.id), House.d.outsideColor);
    ctx.restore();
  });
  ctx.translate(0, HX.ROOF_H + rooms.length * HX.STOREY_H);
  HX.drawGround(ctx);
  return c;
}

/* ---------- Screen: home ---------- */

function viewHome() {
  const hour = new Date().getHours();
  const greet = hour < 5 ? 'Up late?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const placed = House.d.items.filter(i => i.room).length;
  const best = [...ROOMS].sort((a, b) => House.inRoom(b.id).length - House.inRoom(a.id).length)[0].id;
  return h('div', null,
    topbar({ actions: [crownChip(), accountButton(), btn('Settings', 'gear', 'ghost', openSettings, { hideLabel: true })] }),
    h('main', { class: 'main' },
      h('div', { class: 'page-head' }, h('div', null, h('p', { class: 'muted' }, greet), h('h1', null, 'Inkdeck'))),
      h('div', { class: 'home-grid' },
        h('button', { class: 'home-card', type: 'button', onclick: () => go({ name: 'library' }) },
          h('span', { class: 'home-art cards-art', 'aria-hidden': 'true' }, h('span'), h('span'), h('span')),
          h('span', { class: 'home-text' },
            h('span', { class: 'home-title' }, 'Flashcards'),
            h('span', { class: 'home-meta' }, `${plural(S.folders.length, 'folder')} · ${plural(S.cards.size, 'card')}`),
            h('span', { class: 'home-note' }, icon('crown'), `+${CROWNS_PER_CARD} crowns for every card you get right`))),
        h('button', { class: 'home-card', type: 'button', onclick: () => go({ name: 'house' }) },
          h('span', { class: 'home-art house-art' }, houseCanvas([best])),
          h('span', { class: 'home-text' },
            h('span', { class: 'home-title' }, 'My house'),
            h('span', { class: 'home-meta' }, `${ROOMS.length} rooms · ${plural(placed, 'thing')} placed`),
            h('span', { class: 'home-note' }, icon('crown'), `You have ${House.d.crowns} crowns to spend`))))));
}

/* ---------- Screen: the house ---------- */

function viewHouse() {
  const roof = h('canvas', { width: HX.HOUSE_W, height: HX.ROOF_H, class: 'pixel', 'aria-hidden': 'true' });
  HX.drawRoof(roof.getContext('2d'), House.d.roofColor);
  const ground = h('canvas', { width: HX.HOUSE_W, height: HX.GROUND_H, class: 'pixel', 'aria-hidden': 'true' });
  HX.drawGround(ground.getContext('2d'));
  const storeys = ROOMS.map(r => {
    const room = House.d.rooms[r.id], n = House.inRoom(r.id).length;
    const c = h('canvas', { width: HX.HOUSE_W, height: HX.STOREY_H, class: 'pixel', 'aria-hidden': 'true' });
    HX.drawStorey(c.getContext('2d'), room, House.inRoom(r.id), House.d.outsideColor);
    return h('button', { type: 'button', class: 'storey', 'aria-label': `Enter ${room.name}`, onclick: () => go({ name: 'room', id: r.id }) },
      c,
      h('span', { class: 'storey-tag' }, h('b', null, room.name), h('span', null, `${r.level} · ${plural(n, 'thing')}`)),
      h('span', { class: 'storey-enter' }, 'Enter', icon('right')));
  });
  return h('div', null,
    topbar({ back: { label: 'Home', go: () => go({ name: 'home' }) }, title: 'My house',
      actions: [crownChip(), btn('Outside', 'palette', 'ghost', openOutside, { hideLabel: true })] }),
    h('main', { class: 'main' },
      h('div', { class: 'house-scene' }, h('div', { class: 'house' }, roof, storeys, ground)),
      h('p', { class: 'hint house-hint' }, `Tap a floor to decorate it. Every card you get right earns ${CROWNS_PER_CARD} crowns.`),
      h('div', { class: 'controls' }, btn('Study to earn crowns', 'study', 'soft', () => go({ name: 'library' })))));
}

function colorChoices(list, value, onPick, onLive) {
  return h('div', { class: 'colors' },
    list.map(([n, c]) => h('button', { type: 'button', class: 'swatch', style: `--c:${c}`, title: n, 'aria-label': n, 'aria-pressed': String(sameColor(value, c)), onclick: () => onPick(c) })),
    colorWell(value, !list.some(([, c]) => sameColor(c, value)), onLive, onPick, 'Custom colour'));
}

function openOutside() {
  const body = h('div', { class: 'settings' });
  const set = (k, c) => { House.d[k] = c; House.save(); render(); draw(); };
  function draw() {
    body.replaceChildren(
      h('p', { class: 'settings-head' }, 'Roof'),
      h('div', { class: 'sgroup' }, colorChoices(ROOF_COLORS, House.d.roofColor, c => set('roofColor', c))),
      h('p', { class: 'settings-head' }, 'Outside walls'),
      h('div', { class: 'sgroup' }, colorChoices(OUTSIDE_COLORS, House.d.outsideColor, c => set('outsideColor', c))));
  }
  draw();
  modal({ title: 'Outside', body, actions: [{ label: 'Done', kind: 'primary', run: c => c() }] });
}

/* ---------- Screen: one room ---------- */

function viewRoom(v) {
  const meta = ROOMS.find(r => r.id === v.id);
  if (!meta) { S.view = { name: 'house' }; return viewHouse(); }
  const room = House.d.rooms[v.id];
  let selected = null, drag = null;
  // Trying something before buying it: { kind: 'item', inst, list, idx } or { kind: 'floor' | 'wall', list, idx }.
  // Nothing in a preview is saved until it's bought.
  let preview = null;

  const bg = h('canvas', { width: HX.ROOM_W, height: HX.ROOM_H, class: 'room-bg pixel', 'aria-hidden': 'true' });
  const stage = h('div', { class: 'room-stage' }, bg);
  const pop = h('div', { class: 'selpop item-pop', hidden: true, role: 'toolbar', 'aria-label': 'Selected item' });
  const wrap = h('div', { class: 'room-wrap' }, stage, pop);
  const tray = h('div', { class: 'tray' });
  const pbar = h('div', { class: 'preview-bar', hidden: true, role: 'region', 'aria-label': 'Preview' });
  const els = new Map();
  const isPreview = inst => !!preview && preview.inst === inst;

  const drawBg = () => HX.drawRoomBg(bg.getContext('2d'),
    preview && preview.kind !== 'item' ? { ...room, [preview.kind]: preview.list[preview.idx].id } : room);

  function place(inst) {
    const def = HX.ITEMS[inst.item];
    let el = els.get(inst.uid);
    if (!el) {
      el = h('canvas', { class: 'room-item pixel', width: def.w, height: def.h, role: 'button', 'aria-label': def.name });
      attachDrag(el, inst);
      els.set(inst.uid, el);
      stage.append(el);
    }
    if (el.dataset.color !== String(inst.color)) {
      const ctx = el.getContext('2d');
      ctx.clearRect(0, 0, def.w, def.h);
      ctx.drawImage(HX.renderSprite(inst.item, inst.color), 0, 0);
      el.dataset.color = String(inst.color);
    }
    el.style.left = `${inst.x / HX.ROOM_W * 100}%`;
    el.style.top = `${inst.y / HX.ROOM_H * 100}%`;
    el.style.width = `${def.dw / HX.ROOM_W * 100}%`;
    el.style.zIndex = HX.zOf(inst);
    el.style.transform = inst.flip ? 'scaleX(-1)' : '';
    el.classList.toggle('selected', selected === inst);
    el.classList.toggle('previewing', isPreview(inst));
  }
  function drawItems() {
    const shown = preview?.inst ? [...House.inRoom(v.id), preview.inst] : House.inRoom(v.id);
    for (const [id, el] of els) if (!shown.some(i => i.uid === id)) { el.remove(); els.delete(id); }
    shown.forEach(place);
  }
  function select(inst) {
    const prev = selected;
    selected = inst;
    if (prev && prev.room === v.id) place(prev);
    if (inst) place(inst);
    drawPop();
  }

  function attachDrag(el, inst) {
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      select(inst);
      try { el.setPointerCapture(e.pointerId); } catch {}
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: inst.x, oy: inst.y, k: HX.ROOM_W / stage.clientWidth, moved: false };
    });
    el.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = (e.clientX - drag.sx) * drag.k, dy = (e.clientY - drag.sy) * drag.k;
      if (!drag.moved && Math.hypot(dx, dy) < 1.5) return;
      drag.moved = true;
      pop.hidden = true;
      [inst.x, inst.y] = HX.clampPos(inst.item, drag.ox + dx, drag.oy + dy);
      place(inst);
    });
    const end = e => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      House.save();
      drawPop();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  stage.addEventListener('pointerdown', e => { if (e.target === stage || e.target === bg) select(null); });

  function drawPop() {
    if (!selected) { pop.hidden = true; return; }
    const inst = selected, def = HX.ITEMS[inst.item], cur = inst.color || def.tint;
    const trying = isPreview(inst);
    const recolor = c => { inst.color = c; place(inst); if (!trying) House.save(); drawPop(); };
    const popTool = (ic, label, fn, cls = '') => h('button', { type: 'button', class: `tool ${cls}`, 'aria-label': label, title: label, onclick: fn }, icon(ic));
    pop.replaceChildren(...[
      h('span', { class: 'pop-name' }, def.name),
      def.tint ? h('div', { class: 'tgroup pop-colors' },
        HX.TINTS.slice(0, 8).map(c => h('button', { type: 'button', class: 'swatch', style: `--c:${c}`, 'aria-label': 'Recolour', 'aria-pressed': String(sameColor(cur, c)), onclick: () => recolor(c) })),
        colorWell(cur, false, c => { inst.color = c; place(inst); }, recolor, 'Custom colour')) : null,
      h('span', { class: 'tsep' }),
      h('div', { class: 'tgroup' },
        popTool('flip', 'Flip', () => { inst.flip = !inst.flip; place(inst); if (!trying) House.save(); }),
        trying ? null : popTool('box', 'Put in storage', () => {
          inst.room = null; House.save(); select(null); drawItems(); drawTray();
          toast(`${def.name} is in storage`);
        }),
        popTool('check', 'Done', () => select(null))),
    ].filter(Boolean));
    pop.hidden = false;
    const k = stage.clientWidth / HX.ROOM_W;
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    // Above the item; else below it; else over the top of the room, so it never covers the controls underneath.
    let top = stage.offsetTop + inst.y * k - ph - 8;
    if (top < 0) top = stage.offsetTop + (inst.y + def.dh) * k + 8;
    if (top + ph > stage.offsetTop + stage.clientHeight) top = stage.offsetTop + 6;
    const left = Math.max(0, Math.min(wrap.clientWidth - pw, stage.offsetLeft + (inst.x + def.dw / 2) * k - pw / 2));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;
  }

  /* ----- preview: try things in the room before buying ----- */
  function previewItem(def) {
    const list = HX.CATALOG.filter(i => i.cat === def.cat).sort((a, b) => a.price - b.price);
    const old = preview?.inst, oldDef = old && HX.ITEMS[old.item];
    const inst = { uid: `preview-${uid()}`, item: def.id, room: v.id, x: 0, y: 0, flip: !!old?.flip, color: null };
    // While browsing, keep the new thing standing where the last one stood.
    [inst.x, inst.y] = oldDef && oldDef.place === def.place
      ? HX.clampPos(def.id, old.x + oldDef.dw / 2 - def.dw / 2, old.y + oldDef.dh - def.dh)
      : HX.defaultPos(def.id);
    if (preview && preview.kind !== 'item') { preview = null; drawBg(); }
    preview = { kind: 'item', inst, list, idx: list.indexOf(def) };
    drawItems(); select(inst); drawPreviewBar();
  }
  function previewFinish(kind, f) {
    const list = kind === 'floor' ? HX.FLOORS : HX.WALLPAPERS;
    if (preview?.inst) { if (isPreview(selected)) selected = null; preview = null; drawItems(); }
    preview = { kind, list, idx: list.indexOf(f) };
    select(null); drawBg(); drawPreviewBar();
  }
  function browse(step) {
    const idx = (preview.idx + step + preview.list.length) % preview.list.length;
    if (preview.kind === 'item') previewItem(preview.list[idx]);
    else previewFinish(preview.kind, preview.list[idx]);
  }
  function endPreview() {
    if (!preview) return;
    if (isPreview(selected)) selected = null;
    preview = null;
    pop.hidden = true;
    drawBg(); drawItems(); drawPreviewBar();
  }
  function useFinish(f) {
    room[preview.kind] = f.id;
    House.save();
    preview = null;
    drawBg(); drawPreviewBar();
  }
  function buyPreview() {
    const it = preview.list[preview.idx];
    if (!House.spend(it.price)) return;
    if (preview.kind === 'item') {
      const inst = { ...preview.inst, uid: uid(), room: v.id };   // keeps the spot, colour and flip you chose
      House.d.items.push(inst);
      House.save();
      selected = null; preview = null;
      drawItems(); select(inst); drawPreviewBar();
      toast(`You bought ${it.name}.`);
    } else {
      House.d.owned[preview.kind].push(it.id);
      toast(`You bought ${it.name}. It works in every room.`);
      useFinish(it);
    }
  }
  function drawPreviewBar() {
    if (!preview) { pbar.hidden = true; return; }
    const it = preview.list[preview.idx], isItem = preview.kind === 'item';
    const owned = !isItem && House.d.owned[preview.kind].includes(it.id);
    const can = House.d.crowns >= it.price;
    const what = isItem ? HX.CATEGORIES.find(c => c[0] === it.cat)[1] : preview.kind === 'floor' ? 'Floor' : 'Wallpaper';
    pbar.replaceChildren(
      h('span', { class: 'pv-label' }, icon('eye'), 'Preview'),
      h('div', { class: 'pv-browse' },
        iconBtn('left', `Previous ${what.toLowerCase()}`, () => browse(-1), 'circle'),
        h('div', { class: 'pv-name' }, h('b', null, it.name), h('span', null, `${what} · ${preview.idx + 1} of ${preview.list.length}`)),
        iconBtn('right', `Next ${what.toLowerCase()}`, () => browse(1), 'circle')),
      h('div', { class: 'pv-actions' },
        !can && !owned ? h('span', { class: 'pv-need' }, `${it.price - House.d.crowns} more needed`) : null,
        btn('Cancel', null, 'ghost', endPreview),
        owned ? btn('Use it', 'check', 'primary', () => useFinish(it))
              : btn(String(it.price), 'crown', `${can ? 'primary' : 'ghost'} pv-buy`, buyPreview,
                  can ? { 'aria-label': `Buy ${it.name} for ${it.price} crowns` } : { disabled: true, 'aria-label': `${it.name} costs ${it.price} crowns` })));
    pbar.hidden = false;
  }

  function putInRoom(inst) {
    inst.room = v.id;
    [inst.x, inst.y] = HX.defaultPos(inst.item);
    House.save();
    drawItems(); drawTray(); select(inst);
  }
  function drawTray() {
    const stored = House.stored();
    tray.replaceChildren(stored.length
      ? h('div', { class: 'tray-in' },
          h('p', { class: 'settings-head' }, 'In storage · tap to place'),
          h('div', { class: 'tray-list' }, stored.map(inst => h('button', { type: 'button', class: 'tray-item', onclick: () => putInRoom(inst) },
            spriteFit(inst.item, inst.color, 44), h('span', null, HX.ITEMS[inst.item].name)))))
      : h('p', { class: 'hint' }, 'Drag things to move them. Tap one to recolour, flip or put it in storage.'));
  }

  const shop = () => openShop(def => {
    endPreview();
    const inst = { uid: uid(), item: def.id, room: null, x: 0, y: 0, flip: false, color: null };
    House.d.items.push(inst);
    putInRoom(inst);
    toast(`You bought ${def.name}. Drag it where you like.`);
  }, previewItem);
  const style = () => openRoomStyle(room, meta, () => { drawBg(); titleEl.textContent = room.name; }, previewFinish);

  S.onKey = e => {
    if (e.key === 'Escape') { if (preview) endPreview(); else select(null); }
    else if (preview && e.key === 'ArrowRight') browse(1);
    else if (preview && e.key === 'ArrowLeft') browse(-1);
  };
  const ro = new ResizeObserver(() => drawPop());
  ro.observe(stage);
  S.cleanup.push(() => ro.disconnect());

  drawBg(); drawItems(); drawTray();
  const header = topbar({
    back: { label: 'House', go: () => go({ name: 'house' }) }, title: room.name,
    actions: [btn('Room style', 'palette', 'ghost', style, { hideLabel: true }), btn('Shop', 'bag', 'primary', shop)],
  });
  const titleEl = header.querySelector('.top-title h1');
  const bar = h('div', { class: 'room-bar' }, h('span', { class: 'muted' }, meta.level), crownChip());
  return h('div', null, header, h('main', { class: 'main room-main' }, bar, wrap, pbar, tray));
}

/* ---------- Shop ---------- */

function openShop(onBuy, onPreview) {
  let cat = S.shopCat || 'small';
  const body = h('div', { class: 'shop' });
  let close;
  function draw() {
    const crowns = House.d.crowns;
    body.replaceChildren(
      h('div', { class: 'shop-head' }, h('span', { class: 'muted' }, 'You have'), crownChip(),
        h('span', { class: 'muted shop-tip' }, '· Tap Try to see anything in your room first')),
      h('div', { class: 'shop-tabs', role: 'tablist' }, HX.CATEGORIES.map(([id, label]) =>
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(cat === id), onclick: () => { cat = S.shopCat = id; draw(); } }, label))),
      h('div', { class: 'shop-grid' }, HX.CATALOG.filter(i => i.cat === cat).sort((a, b) => a.price - b.price).map(def => {
        const can = crowns >= def.price;
        const owned = House.d.items.filter(i => i.item === def.id).length;
        const tryIt = () => { close(); onPreview(def); };
        return h('div', { class: 'shop-item' },
          h('button', { type: 'button', class: 'shop-art', 'aria-label': `Try ${def.name} in your room`, title: 'Try it in your room', onclick: tryIt }, spriteFit(def.id, null, 68)),
          h('span', { class: 'shop-name' }, def.name),
          h('div', { class: 'shop-btns' },
            h('button', { type: 'button', class: 'btn ghost shop-try', 'aria-label': `Try ${def.name} in your room`, onclick: tryIt }, icon('eye'), 'Try'),
            h('button', {
              type: 'button', class: `btn ${can ? 'primary' : 'ghost'} shop-buy`, disabled: !can, 'aria-label': `Buy ${def.name} for ${def.price} crowns`,
              onclick: () => { if (House.spend(def.price)) { close(); onBuy(def); } },
            }, icon('crown'), String(def.price))),
          h('span', { class: 'shop-note' }, can ? (owned ? `You have ${owned}` : '') : `${def.price - crowns} more needed`));
      })));
  }
  draw();
  close = modal({ title: 'Shop', body, actions: [{ label: 'Close', run: c => c() }] });
}

/* ---------- Room style: floor, wallpaper, colours, name ---------- */

function openRoomStyle(room, meta, onChange, onPreview) {
  const body = h('div', { class: 'settings' });
  const name = h('input', { class: 'input', id: 'room-name', value: room.name, maxlength: '30', autocomplete: 'off' });
  name.addEventListener('change', () => { room.name = name.value.trim() || room.name; House.save(); onChange(); });

  function finishGrid(kind, list, key) {
    return h('div', { class: 'finish-grid' }, list.map(f => {
      const owned = House.d.owned[kind].includes(f.id), using = room[key] === f.id;
      const cv = h('canvas', { width: 60, height: 30, class: 'pixel', 'aria-hidden': 'true' });
      const g = HX.pen(cv.getContext('2d'));
      if (kind === 'floor') HX.drawFloor(g, f.id, room.floorColor, 0, 0, 60, 30);
      else HX.drawWallpaper(g, f.id, room.wallColor, 0, 0, 60, 30);
      return h('button', {
        type: 'button', class: 'finish', 'aria-pressed': String(using),
        'aria-label': owned ? `Use ${f.name}` : `Try ${f.name} in your room (${f.price} crowns)`,
        onclick: () => {
          if (!owned) { S.modalClose?.(); onPreview(kind, f); return; }   // see it in the room before buying
          room[key] = f.id; House.save(); onChange(); draw();
        },
      }, cv, h('span', null, f.name),
        h('small', null, using ? 'In use' : owned ? 'Owned' : h('span', { class: 'price' }, icon('crown'), String(f.price), h('span', { class: 'try' }, '· Try'))));
    }));
  }
  const colorRow = (list, key) => colorChoices(list, room[key],
    c => { room[key] = c; House.save(); onChange(); draw(); },
    c => { room[key] = c; onChange(); });

  function draw() {
    body.replaceChildren(
      h('label', { class: 'field', for: 'room-name' }, 'Room name', name),
      h('p', { class: 'settings-head' }, 'Floor'),
      h('div', { class: 'sgroup' }, finishGrid('floor', HX.FLOORS, 'floor'), h('p', { class: 'sub' }, 'Floor colour'), colorRow(HX.FLOOR_COLORS, 'floorColor')),
      h('p', { class: 'settings-head' }, 'Walls'),
      h('div', { class: 'sgroup' }, finishGrid('wall', HX.WALLPAPERS, 'wall'), h('p', { class: 'sub' }, 'Wall colour'), colorRow(HX.WALL_COLORS, 'wallColor')),
      h('p', { class: 'settings-foot' }, 'Tap a pattern you don\'t own to try it in your room first. Patterns you buy work in every room. Colours are free.'));
  }
  draw();
  modal({ title: `${meta.level} style`, body, actions: [{ label: 'Done', kind: 'primary', run: c => c() }] });
}

/* ======================================================================
   Backup (export / import)
   ====================================================================== */

async function saveFile(name, text) {
  try {
    if (window.claude?.use) {
      const d = await window.claude.use('downloads');
      if (d) { await d.save({ filename: name, data: text }); return; }
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    document.body.append(a); a.click(); a.remove();
  } catch (e) {
    if (e?.code !== 'declined') toast('The backup couldn\'t be saved here.');
  }
}

function openBackup() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => importFile(e.target.files[0]) });
  modal({
    title: 'Backup',
    body: h('div', { style: 'display:grid;gap:12px' },
      h('p', null, 'Your cards are saved on this device only. Download a backup now and then, and use it to move your cards to another device.'),
      input),
    actions: [
      { label: 'Restore from file', icon: 'upload', run: c => { c(); input.click(); } },
      { label: 'Download backup', icon: 'download', kind: 'primary', run: c => {
        c();
        const data = { app: 'inkdeck', version: 1, exported: new Date().toISOString(), folders: S.folders, cards: [...S.cards.values()] };
        saveFile(`inkdeck-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data));
      } },
    ],
  });
  document.body.lastChild.append(input);
}

async function importFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'inkdeck' || !Array.isArray(data.folders) || !Array.isArray(data.cards)) throw new Error('format');
    for (const f of data.folders) { if (!folderById(f.id)) S.folders.push(f); else Object.assign(folderById(f.id), f); Store.put('folders', f); }
    for (const c of data.cards) { S.cards.set(c.id, c); Store.put('cards', c); }
    toast(`Restored ${plural(data.folders.length, 'folder')} and ${plural(data.cards.length, 'card')}`);
    go({ name: 'library' });
  } catch {
    toast('That file isn\'t an Inkdeck backup.');
  }
}

/* ======================================================================
   Sample deck (first launch only — delete it any time)
   ====================================================================== */

function writtenText(text, color) {
  const c = h('canvas', { width: W, height: H });
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 104;
  ctx.font = `500 ${size}px Caveat, "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
  while (ctx.measureText(text).width > 860 && size > 56) { size -= 6; ctx.font = `500 ${size}px Caveat, "Segoe Print", "Bradley Hand", cursive`; }
  ctx.translate(W / 2, 340);
  ctx.rotate(-0.025);
  ctx.fillText(text, 0, 0);
  return c.toDataURL('image/png');
}

async function seedSample() {
  try { await Promise.race([document.fonts.load('500 80px Caveat'), new Promise(r => setTimeout(r, 1500))]); } catch {}
  const f = createFolder('Spanish · sample', FOLDER_COLORS[0]);
  f.sample = true;
  Store.put('folders', f);
  const pairs = [['el perro', 'the dog'], ['la manzana', 'the apple'], ['¿Dónde está la biblioteca?', 'Where is the library?'], ['tener hambre', 'to be hungry'], ['mañana', 'tomorrow / morning']];
  pairs.forEach(([q, a], i) => {
    const c = newCard(f.id);
    c.created += i;
    c.front.img = writtenText(q, '#1C1C1E');
    c.back.img = writtenText(a, '#007AFF');
    saveCard(c);
  });
}

/* ======================================================================
   Clock: a small stopwatch / timer that sits in a corner
   ====================================================================== */

const TIMER_PRESETS = [5, 10, 15, 20, 25, 30, 45, 60];
const CLOCK_DEFAULTS = {
  mode: 'stopwatch',            // 'off' | 'stopwatch' | 'timer'
  side: 'left', autoStart: true, sound: true, duration: 25 * 60,
  sw: { running: false, since: 0, acc: 0 },
  tm: { running: false, since: 0, acc: 0, done: false },
};

// "12:05" or "1:02:09"
function fmtTime(ms, roundUp) {
  const total = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const hrs = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, sec = String(total % 60).padStart(2, '0');
  return hrs ? `${hrs}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

// Times are stored as timestamps, so the clock keeps counting across screens, reloads and the app being in the background.
const Clock = {
  st: null, pill: null, pop: null, open: false, audio: null,

  load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('inkdeck-clock') || '{}'); } catch {}
    const d = JSON.parse(JSON.stringify(CLOCK_DEFAULTS));
    this.st = { ...d, ...saved, sw: { ...d.sw, ...saved.sw }, tm: { ...d.tm, ...saved.tm } };
    if (this.st.autoStart) this.st.sw = { running: true, since: Date.now(), acc: 0 };   // counts from when you opened the app
    this.save();
  },
  save() { try { localStorage.setItem('inkdeck-clock', JSON.stringify(this.st)); } catch {} },
  isTimer() { return this.st.mode === 'timer'; },
  active() { return this.isTimer() ? this.st.tm : this.st.sw; },
  elapsed(o) { return o.acc + (o.running ? Date.now() - o.since : 0); },
  remaining() { return Math.max(0, this.st.duration * 1000 - this.elapsed(this.st.tm)); },
  text() { return this.isTimer() ? fmtTime(this.remaining(), true) : fmtTime(this.elapsed(this.st.sw)); },

  start() {
    const o = this.active();
    if (this.isTimer() && (o.done || this.remaining() <= 0)) { o.acc = 0; o.done = false; }
    if (!o.running) { o.running = true; o.since = Date.now(); }
    this.unlockAudio();
    this.changed();
  },
  pause() {
    const o = this.active();
    if (o.running) { o.acc += Date.now() - o.since; o.running = false; }
    this.changed();
  },
  reset() { Object.assign(this.active(), { running: false, acc: 0, done: false }); this.changed(); },
  setDuration(min) {
    this.st.duration = Math.round(Math.min(600, Math.max(1, min)) * 60);
    Object.assign(this.st.tm, { running: false, acc: 0, done: false });
    this.changed();
  },
  set(key, value) { this.st[key] = value; this.changed(); },
  changed() { this.save(); this.mount(); },

  tick() {
    if (this.isTimer() && this.st.tm.running && this.remaining() <= 0) this.finish();
    this.update();
  },
  finish() {
    Object.assign(this.st.tm, { running: false, acc: this.st.duration * 1000, done: true });
    this.save();
    toast('Time\'s up');
    if (this.st.sound) this.chime();
    try { navigator.vibrate?.([200, 100, 200]); } catch {}
    this.mount();
  },
  // Browsers only allow sound after a tap, so the audio is switched on when you press Start.
  unlockAudio() {
    try { this.audio = this.audio || new (window.AudioContext || window.webkitAudioContext)(); this.audio.resume?.(); } catch {}
  },
  chime() {
    const a = this.audio;
    if (!a) return;
    [880, 1108.7, 1318.5].forEach((f, i) => {
      const t = a.currentTime + i * 0.22, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + 0.75);
    });
  },

  mount() {
    if (!this.pill) {
      this.iconEl = h('span', { class: 'clock-icon' });
      this.timeEl = h('span', { class: 'clock-time' });
      this.pill = h('button', { type: 'button', class: 'clock-pill', onclick: () => (this.open ? this.close() : this.show()) }, this.iconEl, this.timeEl);
      this.pop = h('div', { class: 'clock-pop', hidden: true, role: 'dialog', 'aria-label': 'Clock' });
      document.body.append(this.pill, this.pop);
      document.addEventListener('pointerdown', e => {
        if (this.open && !this.pop.contains(e.target) && !this.pill.contains(e.target)) this.close();
      }, true);
      setInterval(() => this.tick(), 250);
    }
    this.pill.hidden = this.st.mode === 'off';
    this.pill.dataset.side = this.pop.dataset.side = this.st.side;
    this.iconEl.replaceChildren(icon(this.isTimer() ? 'timer' : 'stopwatch'));
    if (this.st.mode === 'off') this.close();
    else if (this.open) this.drawPop();
    this.update();
  },
  update() {
    if (!this.pill) return;
    const o = this.active(), t = this.text(), done = this.isTimer() && this.st.tm.done;
    this.timeEl.textContent = t;
    this.pill.classList.toggle('paused', !o.running && !done);
    this.pill.classList.toggle('done', done);
    this.pill.setAttribute('aria-label', `${this.isTimer() ? 'Timer' : 'Stopwatch'} ${t}${o.running ? '' : ', paused'}. Tap for controls.`);
    if (this.open && this.popTime) this.popTime.textContent = t;
  },
  show() { this.open = true; this.pop.hidden = false; this.drawPop(); },
  close() { this.open = false; if (this.pop) this.pop.hidden = true; },
  drawPop() {
    const timer = this.isTimer(), o = this.active();
    this.popTime = h('div', { class: 'clock-big' }, this.text());
    const mins = this.st.duration / 60;
    this.pop.replaceChildren(...[
      h('div', { class: 'seg' }, [['stopwatch', 'Stopwatch'], ['timer', 'Timer']].map(([m, l]) =>
        h('button', { type: 'button', 'aria-pressed': String(this.st.mode === m), onclick: () => this.set('mode', m) }, l))),
      this.popTime,
      timer ? h('div', { class: 'clock-presets' }, TIMER_PRESETS.map(m =>
        h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mins === m), onclick: () => this.setDuration(m) }, `${m} min`))) : null,
      h('div', { class: 'clock-actions' },
        btn('Reset', 'undo', 'ghost', () => this.reset(), (!o.acc && !o.running && !o.done) ? { disabled: true } : {}),
        o.running ? btn('Pause', 'pause', 'primary', () => this.pause())
                  : btn(timer && o.done ? 'Restart' : o.acc ? 'Resume' : 'Start', 'play', 'primary', () => this.start())),
      h('button', { type: 'button', class: 'clock-link', onclick: () => { this.close(); openSettings(); } }, 'Clock settings'),
    ].filter(Boolean));
  },
};

/* ======================================================================
   Accounts: sign in with Supabase and keep cards, folders and the house in the account
   ====================================================================== */

// Every change is saved on the device first, then uploaded in the background.
// `dirty` remembers what still has to be uploaded (with the time of the change),
// so edits made offline or while signed out are sent later.
// On download, the newer copy of each card, folder or house wins.
const SYNC_TABLE = 'inkdeck_items';
const KIND_OF_STORE = { cards: 'card', folders: 'folder' };

const Cloud = {
  sb: null, user: null, status: 'off', error: '', lastSync: 0, timer: 0,
  applying: false, pulling: false, pushing: false,
  sync: { id: 'sync', userId: null, dirty: {} },
  onChange: null,   // redraws the account sheet while it's open

  enabled() {
    const c = window.INKDECK_CONFIG || {};
    return !!(c.supabaseUrl && c.supabaseKey && window.supabase?.createClient);
  },
  async init() {
    if (!this.enabled()) return;
    const saved = await Store.get('meta', 'sync');
    if (saved) this.sync = { id: 'sync', userId: saved.userId || null, dirty: saved.dirty || {} };
    const c = window.INKDECK_CONFIG;
    this.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    try {
      const { data } = await this.sb.auth.getSession();
      this.user = data.session?.user || null;
    } catch { this.user = null; }
    this.sb.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      if ((u?.id || null) === (this.user?.id || null)) return;
      this.user = u;
      if (u) this.pull(true); else this.setStatus('signed-out');
    });
    this.setStatus(this.user ? 'syncing' : 'signed-out');
    if (this.user) this.pull();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.user) this.pull(); });
    window.addEventListener('online', () => { if (this.user) this.push(); });
  },

  /* ----- remembering local changes ----- */
  key: (kind, id) => `${kind}:${id}`,
  kindOf(store, id) { return KIND_OF_STORE[store] || (store === 'meta' && id === 'house' ? 'house' : null); },
  noteWrite(store, id) {
    const kind = this.kindOf(store, id);
    if (!kind || this.applying || !this.enabled()) return;
    this.sync.dirty[this.key(kind, id)] = Date.now();
    this.saveSync();
    this.schedule();
  },
  saveSync() { this.quiet(() => Store.put('meta', this.sync)); },
  quiet(fn) { this.applying = true; try { fn(); } finally { this.applying = false; } },   // a local save that isn't uploaded
  schedule() {
    if (!this.user) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 1200);
  },
  localData(kind, id) {
    if (kind === 'card') return S.cards.get(id) || null;
    if (kind === 'folder') return folderById(id) || null;
    if (kind === 'house') return House.d;
    return null;
  },

  /* ----- applying what comes from the account ----- */
  applyRow(row) {
    this.applying = true;
    try {
      if (row.kind === 'card') {
        if (row.deleted || !row.data) { S.cards.delete(row.id); Store.del('cards', row.id); }
        else { S.cards.set(row.id, row.data); Store.put('cards', row.data); }
      } else if (row.kind === 'folder') {
        S.folders = S.folders.filter(f => f.id !== row.id);
        if (row.deleted || !row.data) Store.del('folders', row.id);
        else { S.folders.push(row.data); Store.put('folders', row.data); }
      } else if (row.kind === 'house' && row.data?.rooms) {
        House.d = row.data;
        Store.put('meta', House.d);
      }
    } finally { this.applying = false; }
  },
  wipeLocal() {
    this.applying = true;
    try {
      for (const id of S.cards.keys()) Store.del('cards', id);
      for (const f of S.folders) Store.del('folders', f.id);
      S.cards.clear(); S.folders = [];
    } finally { this.applying = false; }
    this.sync.dirty = {};
  },
  dropSample() {
    const sample = S.folders.filter(f => f.sample || f.name === 'Spanish · sample');
    this.applying = true;
    try {
      for (const f of sample) {
        for (const c of cardsIn(f.id)) { S.cards.delete(c.id); Store.del('cards', c.id); delete this.sync.dirty[this.key('card', c.id)]; }
        Store.del('folders', f.id);
        delete this.sync.dirty[this.key('folder', f.id)];
      }
      S.folders = S.folders.filter(f => !sample.includes(f));
    } finally { this.applying = false; }
  },
  markAllLocal(skipSample) {
    const now = Date.now();
    const sampleIds = new Set(S.folders.filter(f => f.sample || f.name === 'Spanish · sample').map(f => f.id));
    for (const f of S.folders) if (!(skipSample && sampleIds.has(f.id))) this.sync.dirty[this.key('folder', f.id)] = now;
    for (const c of S.cards.values()) if (!(skipSample && sampleIds.has(c.folderId))) this.sync.dirty[this.key('card', c.id)] = now;
  },

  /* ----- download, then upload ----- */
  async pull(justSignedIn) {
    if (!this.user || this.pulling) return;
    this.pulling = true;
    this.setStatus('syncing');
    try {
      const rows = [];
      for (let from = 0; ; from += 500) {
        const { data, error } = await this.sb.from(SYNC_TABLE).select('kind,id,data,deleted,updated')
          .order('kind').order('id').range(from, from + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) break;
      }
      const mine = this.sync.userId === this.user.id;
      let note = '';
      if (!mine) {
        const hasCards = rows.some(r => r.kind !== 'house' && !r.deleted);
        const houseRow = rows.find(r => r.kind === 'house' && !r.deleted && r.data?.rooms);
        if (this.sync.userId) this.wipeLocal();          // the cards on this device belong to another account
        else {
          if (hasCards) this.dropSample();               // the account already has cards: no second sample deck
          this.markAllLocal(hasCards);                   // first sign-in here: bring this device's cards along
        }
        if (houseRow) delete this.sync.dirty[this.key('house', 'house')];   // the account's house wins over this device's
        else {
          // A new account starts its house from scratch, with no crowns.
          House.d = House.fresh(0);
          Store.put('meta', House.d);
          note = 'New account: your house starts fresh with 0 crowns.';
        }
        this.sync.userId = this.user.id;
        this.saveSync();
      }
      for (const row of rows) {
        const k = this.key(row.kind, row.id), local = this.sync.dirty[k];
        if (local && local >= Number(row.updated)) continue;   // the copy on this device is newer
        delete this.sync.dirty[k];
        this.applyRow(row);
      }
      this.saveSync();
      if (!mine && !S.folders.length && !S.cards.size) await seedSample();
      render();
      updateCrowns();
      if (justSignedIn || !mine) toast(note || 'Signed in. Your cards and house are saved to your account.');
      this.pulling = false;
      await this.push();
    } catch (e) {
      this.pulling = false;
      this.fail(e);
    }
  },
  async push() {
    if (!this.user || this.pushing || this.pulling) return;
    const stamps = { ...this.sync.dirty };
    const keys = Object.keys(stamps);
    if (!keys.length) { this.lastSync = Date.now(); this.setStatus('synced'); return; }
    this.pushing = true;
    this.setStatus('syncing');
    try {
      const rows = keys.map(k => {
        const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1);
        const data = this.localData(kind, id);
        return { user_id: this.user.id, kind, id, data, deleted: !data, updated: stamps[k] };
      });
      for (let i = 0; i < rows.length; i += 20) {
        const { error } = await this.sb.from(SYNC_TABLE).upsert(rows.slice(i, i + 20));
        if (error) throw error;
      }
      for (const k of keys) if (this.sync.dirty[k] === stamps[k]) delete this.sync.dirty[k];   // unless changed again meanwhile
      this.saveSync();
      this.lastSync = Date.now();
      this.pushing = false;
      this.setStatus('synced');
      if (Object.keys(this.sync.dirty).length) this.schedule();
    } catch (e) {
      this.pushing = false;
      this.fail(e);
    }
  },
  fail(e) {
    this.error = e?.message || String(e);
    this.setStatus(navigator.onLine === false ? 'offline' : 'error');
    if (navigator.onLine !== false) { clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 30000); }
  },

  /* ----- signing in and out ----- */
  async signIn(email, password) {
    const { error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },
  async signUp(email, password) {
    const { data, error } = await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
    return !!data.session;   // false: the account first has to be confirmed by email
  },
  async signOut() {
    await this.push();
    await this.sb.auth.signOut();
    this.user = null;
    this.setStatus('signed-out');
    toast('Signed out. Your cards stay on this iPad.');
    render();
  },

  setStatus(s) {
    this.status = s;
    document.querySelectorAll('.account-btn').forEach(b => { b.dataset.status = s; });
    this.onChange?.();
  },
  statusText() {
    switch (this.status) {
      case 'syncing': return 'Saving to your account…';
      case 'synced': return `Saved to your account${this.lastSync ? ` · ${timeAgo(this.lastSync)}` : ''}`;
      case 'offline': return 'Offline. Changes upload when you\'re back online.';
      case 'error': return 'Couldn\'t reach your account. Trying again soon.';
      default: return 'Not signed in';
    }
  },
};

function accountButton() {
  if (!Cloud.enabled()) return null;
  const b = btn(Cloud.user ? 'Account' : 'Sign in', 'person', 'ghost', openAccount, { hideLabel: true });
  b.classList.add('account-btn');
  b.dataset.status = Cloud.status;
  return b;
}

// Plain-language versions of Supabase's sign-in errors.
function authMessage(e) {
  const m = (e?.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'That email and password don\'t match. Check both and try again.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first: open the link we sent you, then sign in.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'There\'s already an account with this email. Sign in instead.';
  if (m.includes('password') && m.includes('6')) return 'The password needs at least 6 characters.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries in a short time. Wait a few minutes, then try again.';
  if (m.includes('fetch') || m.includes('network')) return 'No connection to the internet. Try again when you\'re online.';
  return e?.message || 'Something went wrong. Try again.';
}

function openAccount() {
  const body = h('div', { class: 'settings account' });
  let mode = 'in', busy = false, message = '', isError = false;
  const email = h('input', { class: 'input', id: 'account-email', type: 'email', autocomplete: 'email', placeholder: 'you@example.com', autocapitalize: 'off' });
  const password = h('input', { class: 'input', id: 'account-password', type: 'password', autocomplete: 'current-password', placeholder: 'At least 6 characters' });

  async function submit() {
    const e = email.value.trim(), p = password.value;
    if (!e || !p) { message = 'Enter your email and a password.'; isError = true; return draw(); }
    busy = true; message = ''; draw();
    try {
      if (mode === 'in') {
        await Cloud.signIn(e, p);
        S.modalClose?.();
        return;
      }
      const signedIn = await Cloud.signUp(e, p);
      if (signedIn) { S.modalClose?.(); return; }
      mode = 'in';
      message = `Almost done: we sent a confirmation email to ${e}. Open the link in it, then sign in here.`;
      isError = false;
    } catch (err) {
      message = authMessage(err); isError = true;
    }
    busy = false;
    draw();
  }

  function draw() {
    if (Cloud.user) {
      body.replaceChildren(
        h('div', { class: 'sgroup' },
          h('div', { class: 'srow' }, h('div', { class: 'srow-text' }, h('span', null, Cloud.user.email), h('small', null, Cloud.statusText())))),
        h('p', { class: 'settings-foot' }, 'Your cards, folders and house are saved to your account, so you can sign in on another device and carry on.'),
        h('div', { class: 'controls' },
          btn('Save now', 'upload', 'soft', () => Cloud.pull()),
          btn('Sign out', null, 'danger', async () => { S.modalClose?.(); await Cloud.signOut(); })));
      return;
    }
    password.setAttribute('autocomplete', mode === 'in' ? 'current-password' : 'new-password');
    body.replaceChildren(
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Sign in or create an account' },
        h('button', { type: 'button', 'aria-pressed': String(mode === 'in'), onclick: () => { mode = 'in'; message = ''; draw(); } }, 'Sign in'),
        h('button', { type: 'button', 'aria-pressed': String(mode === 'up'), onclick: () => { mode = 'up'; message = ''; draw(); } }, 'Create account')),
      h('label', { class: 'field', for: 'account-email' }, 'Email', email),
      h('label', { class: 'field', for: 'account-password' }, 'Password', password),
      message ? h('p', { class: `account-msg${isError ? ' error' : ''}`, role: isError ? 'alert' : 'status' }, message) : null,
      h('button', { type: 'button', class: 'btn primary big account-go', disabled: busy, onclick: submit },
        busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'),
      h('p', { class: 'settings-foot' }, mode === 'up'
        ? 'A new account starts with your cards from this iPad and a fresh house with 0 crowns.'
        : 'Signed in, everything you do is saved to your account.'));
  }
  for (const el of [email, password]) el.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  Cloud.onChange = () => { if (body.isConnected && !busy) draw(); };
  draw();
  modal({ title: Cloud.user ? 'Account' : 'Sign in to Inkdeck', body, onClose: () => { Cloud.onChange = null; },
    actions: [{ label: 'Close', run: c => c() }] });
}

/* ======================================================================
   Settings
   ====================================================================== */

function openSettings() {
  const st = Clock.st;
  const body = h('div', { class: 'settings' });
  const set = (k, v) => { Clock.set(k, v); draw(); };
  const row = (label, control, sub) => h('div', { class: 'srow' },
    h('div', { class: 'srow-text' }, h('span', null, label), sub ? h('small', null, sub) : null), control);
  const toggle = (on, label, fn) => h('button', { type: 'button', class: 'toggle', 'aria-pressed': String(on), 'aria-label': label, onclick: fn }, h('span', { class: 'sw' }));
  const segm = (k, opts) => h('div', { class: 'seg' }, opts.map(([val, label]) =>
    h('button', { type: 'button', 'aria-pressed': String(st[k] === val), onclick: () => set(k, val) }, label)));

  function draw() {
    const mins = Math.round(st.duration / 60);
    const minutes = h('input', { class: 'input mins', id: 'timer-minutes', type: 'number', inputmode: 'numeric', min: '1', max: '600', value: String(mins), 'aria-label': 'Timer length in minutes' });
    minutes.addEventListener('change', () => { const v = parseInt(minutes.value, 10); if (v > 0) { Clock.setDuration(v); draw(); } });
    body.replaceChildren(
      h('p', { class: 'settings-head' }, 'Clock'),
      h('div', { class: 'sgroup' },
        row('Show in the corner', segm('mode', [['off', 'Off'], ['stopwatch', 'Stopwatch'], ['timer', 'Timer']])),
        st.mode === 'off' ? null : row('Corner', segm('side', [['left', 'Left'], ['right', 'Right']])),
        row('Start the stopwatch when Inkdeck opens', toggle(st.autoStart, 'Start the stopwatch automatically', () => set('autoStart', !st.autoStart)), 'Shows how long you\'ve been studying'),
        row('Timer length', h('div', { class: 'stepper' },
          h('button', { type: 'button', class: 'icon-btn circle', 'aria-label': '5 minutes less', onclick: () => { Clock.setDuration(Math.max(1, mins - 5)); draw(); } }, icon('minus')),
          minutes, h('span', { class: 'muted' }, 'min'),
          h('button', { type: 'button', class: 'icon-btn circle', 'aria-label': '5 minutes more', onclick: () => { Clock.setDuration(mins + 5); draw(); } }, icon('plus')))),
        row('Sound when the timer ends', toggle(st.sound, 'Sound when the timer ends', () => set('sound', !st.sound)))),
      h('p', { class: 'settings-foot' }, 'Tap the clock in the corner to start, pause or reset it.'),
      h('p', { class: 'settings-head' }, 'Studying'),
      h('div', { class: 'sgroup' },
        row('Write my answer before flipping', toggle(S.prefs.thinkFirst, 'Write my answer before flipping', () => { S.prefs.thinkFirst = !S.prefs.thinkFirst; savePrefs(); draw(); }),
          'Adds a blank space to gather your thoughts, then shows your answer next to the real one')),
      h('p', { class: 'settings-foot' }, `Cards you get wrong at least twice recently are marked Tricky. Get one right ${TRICKY_CLEAR} times in a row to clear it.`),
      Cloud.enabled() ? h('p', { class: 'settings-head' }, 'Account') : null,
      Cloud.enabled() ? h('div', { class: 'sgroup' },
        h('button', { type: 'button', class: 'srow srow-btn', onclick: () => { S.modalClose?.(); openAccount(); } },
          h('span', { class: 'srow-text' }, h('span', null, Cloud.user ? Cloud.user.email : 'Sign in'),
            h('small', null, Cloud.user ? Cloud.statusText() : 'Save your cards and house to your account')),
          icon('right'))) : null,
      h('p', { class: 'settings-head' }, 'Your cards'),
      h('div', { class: 'sgroup' },
        h('button', { type: 'button', class: 'srow srow-btn', onclick: () => { S.modalClose?.(); openBackup(); } },
          h('span', null, 'Backup and restore'), icon('right'))));
  }
  draw();
  modal({ title: 'Settings', body, actions: [{ label: 'Done', kind: 'primary', run: c => c() }] });
}

/* ======================================================================
   Boot
   ====================================================================== */

const SPLASH_ART = '<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="14" y="36" width="68" height="44" rx="4" fill="#FFFEF9" stroke="#3D2B22" stroke-width="3"/><path d="M15 50h66" stroke="#E2545C" stroke-width="2.5"/><path d="M15 60h66M15 69h66" stroke="#BCD0EC" stroke-width="2"/><path d="M26 66c4-7 6 2 10-2s5-7 8-1 4 4 8-1" fill="none" stroke="#007AFF" stroke-width="3" stroke-linecap="round"/><path d="M28 30l7 6 13-17 13 17 7-6-3 12H31z" fill="#F5B400" stroke="#9A6B00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="16" r="3" fill="#F5B400" stroke="#9A6B00" stroke-width="2"/></svg>';

// Safari can still pick text with a double tap on some elements: clear any selection outside text fields.
document.addEventListener('selectionchange', () => {
  const el = document.activeElement;
  if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
  const sel = window.getSelection?.();
  if (sel && !sel.isCollapsed) sel.removeAllRanges();
});
document.addEventListener('dblclick', e => { if (!e.target.closest?.('input, textarea')) e.preventDefault(); });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.modalClose) { S.modalClose(); return; }
  if (e.key === 'Escape' && Clock.open) { Clock.close(); return; }
  if (S.modalClose || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && S.sel) { S.sel = null; render(); return; }
  S.onKey?.(e);
});

async function boot() {
  const splash = h('div', { class: 'splash', 'aria-label': 'Loading Inkdeck' }, h('div', { class: 'splash-in' },
    h('div', { class: 'splash-logo', html: SPLASH_ART }), h('div', { class: 'splash-name' }, 'Inkdeck'), h('div', { class: 'splash-bar' }, h('span'))));
  document.body.append(splash);
  const t0 = Date.now();
  const saved = await Store.open();
  S.folders = await Store.all('folders');
  for (const c of await Store.all('cards')) S.cards.set(c.id, c);
  const seeded = await Store.get('meta', 'seeded');
  if (!seeded && !S.folders.length) {
    await seedSample();
    Store.put('meta', { id: 'seeded' });
  }
  await House.load();
  Clock.load();
  Palm.init();
  await Cloud.init();
  render();
  await new Promise(r => setTimeout(r, Math.max(0, (reduceMotion() ? 300 : 1100) - (Date.now() - t0))));
  splash.classList.add('out');
  setTimeout(() => splash.remove(), 450);
  Clock.mount();
  if (!saved) toast('This browser isn\'t letting Inkdeck save. Cards will be lost when you close it.');
  if ('serviceWorker' in navigator && document.documentElement.classList.contains('pwa') && /^https:|^http:\/\/localhost/.test(location.href)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();

})();

