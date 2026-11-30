'use strict';
/* Inkdeck house: the pixel-art furniture catalogue and everything that draws the house.
   Every sprite is drawn with plain rectangles on a tiny canvas (1 unit = 1 pixel)
   and scaled up with crisp, unsmoothed pixels. To add an item, add an entry to CATALOG. */
(() => {

const ROOM_W = 200, ROOM_H = 130, WALL = 52;   // a room is 200×130 pixels; the top 52 rows are wall
const OL = '#3D2B22';                           // outline brown
const WOOD = '#B07A4F';

/* ---------- colour helpers ---------- */

function rgb(hex) {
  let s = String(hex).replace('#', '');
  if (s.length === 3) s = s.split('').map(c => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// amt > 0 mixes towards white, amt < 0 towards black
const shade = (hex, amt) => toHex(rgb(hex).map(v => (amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

/* ---------- drawing pen ---------- */

function pen(ctx) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const box = (x, y, w, h, f, o = OL) => { r(x, y, w, h, o); if (w > 2 && h > 2) r(x + 1, y + 1, w - 2, h - 2, f); };
  const ell = (cx, cy, rx, ry, c) => {
    for (let y = -ry; y <= ry; y++) {
      const w = ry ? Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))) : rx;
      r(cx - w, cy + y, w * 2 + 1, 1, c);
    }
  };
  const disc = (cx, cy, rad, c) => ell(cx, cy, rad, rad, c);
  const pattern = (x, y, rows, c) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') r(x + i, y + j, 1, 1, c); }));
  const heart = (x, y, c) => pattern(x, y, ['.X.X.', 'XXXXX', '.XXX.', '..X..'], c);
  const star = (x, y, c) => pattern(x, y, ['.X.', 'XXX', '.X.'], c);
  return { ctx, r, box, ell, disc, pattern, heart, star };
}

/* ---------- shared pieces ---------- */

// Night-sky window with optional curtains / arch / extra panes.
function windowArt(g, w, h, c, o) {
  const frame = o.curtain ? (o.frame || '#F4F1EA') : c;
  const curtain = o.curtain ? c : null;
  const inset = curtain ? 4 : 0;
  const x0 = inset, ww = w - inset * 2, top = curtain ? 3 : 0;
  const gh = h - top - 3;
  if (o.arch) {
    const R = Math.floor(ww / 2);
    g.ell(x0 + R, top + R, R, R, OL);
    g.ell(x0 + R, top + R, R - 1, R - 1, frame);
    g.ell(x0 + R, top + R, R - 3, R - 3, '#4B4592');
    g.box(x0, top + R, ww, gh - R, frame);
    g.r(x0 + 2, top + R, ww - 4, gh - R - 2, '#4B4592');
    g.r(x0 + 2, top + R + (gh - R) / 2, ww - 4, (gh - R) / 2 - 2, '#5F57A8');
  } else {
    g.box(x0, top, ww, gh, frame);
    g.r(x0 + 2, top + 2, ww - 4, gh - 4, '#4B4592');
    g.r(x0 + 2, top + 2 + Math.floor((gh - 4) / 2), ww - 4, Math.ceil((gh - 4) / 2), '#5F57A8');
  }
  for (let i = 0; i < ww * gh / 40; i++) {
    const hx = hash(i + w, h + i * 3);
    const sx = x0 + 3 + hx % Math.max(1, ww - 6), sy = top + 3 + (hx >> 8) % Math.max(1, gh - 6);
    if (o.arch) {  // keep stars inside the round top
      const R = Math.floor(ww / 2), dx = sx - (x0 + R), dy = sy - (top + R);
      if (dy < 0 && dx * dx + dy * dy > (R - 4) ** 2) continue;
    }
    g.r(sx, sy, 1, 1, i % 3 ? '#FFFFFF' : '#FFE9A8');
  }
  const cols = o.cols || 1, rows = o.rows || 1;
  for (let i = 1; i < cols; i++) g.r(x0 + Math.round(ww * i / cols), top + 1, 1, gh - 2, frame);
  for (let i = 1; i < rows; i++) g.r(x0 + 1, top + Math.round(gh * i / rows), ww - 2, 1, frame);
  g.box(x0 - 1 < 0 ? 0 : x0 - 1, h - 4, ww + (x0 ? 2 : 0), 4, shade(frame, -0.1));
  if (curtain) {
    g.r(0, 0, w, 4, shade(curtain, -0.2));
    g.r(0, 0, w, 1, OL);
    for (const cx of [0, w - 6]) {
      g.box(cx, 2, 6, h - 3, curtain);
      g.r(cx + 2, 3, 1, h - 5, shade(curtain, -0.18));
      g.r(cx + 4, 3, 1, h - 5, shade(curtain, 0.25));
    }
  }
}

// Bed frame + mattress + pillow. Returns the blanket area for the design to fill.
function bedBase(g, w, h, head, frame, pillow = '#FFFFFF') {
  g.box(0, 0, w, 10, head);
  g.r(2, 2, w - 4, 1, shade(head, 0.25));
  g.box(0, 8, w, h - 8, frame);
  g.r(2, 9, w - 4, h - 12, '#F7F7F2');
  g.box(5, 10, w - 10, 7, pillow, '#B8C2D0');
  g.r(6, 11, w - 12, 1, shade(pillow, 0.5));
  const b = { x: 1, y: 19, w: w - 2, h: h - 19 };
  return b;
}
function blanket(g, b, c) {
  g.box(b.x, b.y, b.w, b.h, c, shade(c, -0.45));
  g.r(b.x + 1, b.y + 1, b.w - 2, 2, shade(c, 0.35));
}

/* ---------- the catalogue ----------
   place: 'small' (goes anywhere, drawn on top), 'floor', 'wall', 'rug'
   tint:  default colour; players can recolour any item that has one */

const CATALOG = [
  // ---- little things ----
  { id: 'pens', name: 'Pen cup', cat: 'small', price: 20, w: 8, h: 10, place: 'small', tint: '#7FB3D5', draw(g, c) {
    g.r(1, 0, 1, 5, '#E2545C'); g.r(3, 1, 1, 4, '#2D7DD2'); g.r(5, 0, 1, 5, '#F2C14E');
    g.box(0, 4, 7, 6, c); g.r(1, 5, 5, 1, shade(c, 0.3));
  } },
  { id: 'paper', name: 'Paper stack', cat: 'small', price: 20, w: 12, h: 6, place: 'small', tint: '#FFFFFF', draw(g, c) {
    g.box(0, 1, 12, 5, shade(c, -0.04), '#9AA3B0'); g.box(1, 0, 10, 5, c, '#9AA3B0');
    g.r(2, 2, 6, 1, '#C9D3E0'); g.r(2, 3, 7, 1, '#C9D3E0');
  } },
  { id: 'notebook', name: 'Notebook', cat: 'small', price: 25, w: 10, h: 7, place: 'small', tint: '#E2545C', draw(g, c) {
    g.box(0, 0, 10, 7, c); g.r(1, 1, 2, 5, shade(c, -0.25)); g.r(4, 2, 4, 2, '#FFFFFF');
  } },
  { id: 'mug', name: 'Mug', cat: 'small', price: 25, w: 9, h: 8, place: 'small', tint: '#F4F1EA', draw(g, c) {
    g.box(0, 1, 7, 7, c); g.r(1, 1, 5, 1, '#6B4226');
    g.r(7, 2, 2, 1, OL); g.r(8, 3, 1, 2, OL); g.r(7, 5, 2, 1, OL);
  } },
  { id: 'candle', name: 'Candle', cat: 'small', price: 30, w: 5, h: 10, place: 'small', tint: '#FFF4D6', draw(g, c) {
    g.r(1, 1, 3, 2, '#FF9500'); g.r(2, 0, 1, 2, '#FFD60A'); g.r(2, 3, 1, 1, OL); g.box(0, 4, 5, 6, c);
  } },
  { id: 'plant-s', name: 'Little plant', cat: 'small', price: 35, w: 9, h: 11, place: 'small', tint: '#C8693F', draw(g, c) {
    g.disc(4, 4, 4, '#3E8E41'); g.disc(4, 3, 3, '#4CAF50'); g.r(2, 2, 1, 1, '#7BD389'); g.r(5, 1, 1, 1, '#7BD389');
    g.box(1, 6, 7, 5, c); g.r(2, 7, 5, 1, shade(c, -0.25));
  } },
  { id: 'alarm', name: 'Alarm clock', cat: 'small', price: 40, w: 11, h: 11, place: 'small', tint: '#F7A8C4', draw(g, c) {
    g.disc(2, 1, 1, OL); g.disc(8, 1, 1, OL);
    g.disc(5, 5, 4, OL); g.disc(5, 5, 3, c); g.disc(5, 5, 2, '#FFFFFF');
    g.r(5, 3, 1, 3, OL); g.r(5, 5, 2, 1, OL); g.r(2, 10, 1, 1, OL); g.r(8, 10, 1, 1, OL);
  } },
  { id: 'books', name: 'Book stack', cat: 'small', price: 40, w: 12, h: 9, place: 'small', tint: '#8E5BB5', draw(g, c) {
    g.box(0, 6, 12, 3, '#5B7DB1'); g.r(10, 7, 1, 1, '#FFFFFF');
    g.box(1, 3, 10, 3, '#E8A33D'); g.r(9, 4, 1, 1, '#FFFFFF');
    g.box(0, 0, 11, 3, c); g.r(9, 1, 1, 1, '#FFFFFF');
  } },
  { id: 'desklamp', name: 'Desk lamp', cat: 'small', price: 60, w: 11, h: 14, place: 'small', tint: '#4F6D7A', draw(g, c) {
    g.r(2, 0, 7, 1, OL); g.r(1, 1, 9, 5, OL); g.r(3, 1, 5, 1, c); g.r(2, 2, 7, 3, c); g.r(2, 5, 7, 1, '#FFE9A8');
    g.r(5, 6, 1, 6, OL); g.box(2, 12, 7, 2, c);
  } },
  { id: 'crystal', name: 'Crystal ball', cat: 'small', price: 90, w: 11, h: 11, place: 'small', tint: '#B39DDB', draw(g, c) {
    g.disc(5, 4, 4, OL); g.disc(5, 4, 3, c); g.r(3, 2, 2, 1, '#FFFFFF'); g.r(3, 3, 1, 1, '#FFFFFF'); g.box(1, 8, 9, 3, '#5D4037');
  } },
  { id: 'teddy', name: 'Teddy bear', cat: 'pets', price: 90, w: 11, h: 13, place: 'small', tint: '#C69C6D', draw(g, c) {
    g.disc(2, 2, 2, shade(c, -0.25)); g.disc(8, 2, 2, shade(c, -0.25));
    g.ell(5, 9, 4, 3, c); g.ell(5, 9, 2, 2, shade(c, 0.3)); g.disc(5, 4, 3, c);
    g.r(4, 3, 1, 1, OL); g.r(6, 3, 1, 1, OL); g.r(5, 5, 1, 1, OL);
  } },
  { id: 'ghost', name: 'Ghost plush', cat: 'pets', price: 100, w: 11, h: 12, place: 'small', tint: '#7FB3D5', draw(g, c) {
    g.disc(5, 5, 5, '#C9D3E0'); g.disc(5, 5, 4, '#FFFFFF'); g.r(1, 5, 9, 6, '#FFFFFF'); g.r(0, 5, 1, 6, '#C9D3E0'); g.r(10, 5, 1, 6, '#C9D3E0');
    g.r(1, 11, 2, 1, '#C9D3E0'); g.r(5, 11, 2, 1, '#C9D3E0'); g.r(9, 11, 1, 1, '#C9D3E0');
    g.r(3, 5, 1, 2, OL); g.r(7, 5, 1, 2, OL);
    g.r(6, 0, 2, 2, c); g.r(9, 0, 2, 2, c); g.r(8, 1, 1, 1, shade(c, -0.3));
  } },
  { id: 'phone', name: 'Phone', cat: 'small', price: 120, w: 6, h: 9, place: 'small', tint: '#7FB3D5', draw(g, c) {
    g.box(0, 0, 6, 9, '#2B2B2B'); g.r(1, 1, 4, 6, c); g.r(2, 7, 2, 1, '#666666');
  } },
  { id: 'laptop', name: 'Laptop', cat: 'small', price: 180, w: 16, h: 11, place: 'small', tint: '#8FB8DE', draw(g, c) {
    g.box(1, 0, 14, 8, '#2E3440'); g.r(2, 1, 12, 6, c); g.r(3, 2, 4, 1, shade(c, 0.4));
    g.box(0, 8, 16, 3, '#B0B7C3'); g.r(6, 9, 4, 1, '#8A93A0');
  } },

  // ---- walls & windows ----
  { id: 'poster', name: 'Poster', cat: 'wall', price: 40, w: 12, h: 16, place: 'wall', tint: '#F6BFD4', draw(g, c) {
    g.box(0, 0, 12, 16, '#FFFFFF', '#9AA3B0'); g.r(1, 1, 10, 5, c); g.r(1, 6, 10, 4, '#B39DDB'); g.r(1, 10, 10, 5, '#5B7DB1');
  } },
  { id: 'picture', name: 'Framed picture', cat: 'wall', price: 60, w: 18, h: 14, place: 'wall', tint: '#8A5A38', draw(g, c) {
    g.box(0, 0, 18, 14, c); g.r(2, 2, 14, 10, '#BFE3F0'); g.disc(12, 5, 1, '#FFD60A');
    g.pattern(2, 6, ['......X.......', '.....XXX......', '..X.XXXXX..X..', '.XXXXXXXXXXXX.', 'XXXXXXXXXXXXXX'], '#6BAA75');
    g.r(2, 11, 14, 1, '#4E8A5B');
  } },
  { id: 'wallclock', name: 'Wall clock', cat: 'wall', price: 70, w: 13, h: 14, place: 'wall', tint: '#F7A8C4', draw(g, c) {
    g.box(1, 0, 4, 4, c); g.box(8, 0, 4, 4, c);
    g.disc(6, 7, 6, OL); g.disc(6, 7, 5, c); g.disc(6, 7, 3, '#FFFFFF'); g.r(6, 5, 1, 3, OL); g.r(6, 7, 2, 1, OL);
  } },
  { id: 'shelf', name: 'Wall shelf', cat: 'wall', price: 80, w: 24, h: 11, place: 'wall', tint: WOOD, draw(g, c) {
    g.box(2, 1, 3, 7, '#E2545C'); g.box(5, 2, 3, 6, '#5B7DB1'); g.box(8, 0, 3, 8, '#E8A33D');
    g.disc(19, 3, 3, '#4CAF50'); g.box(17, 4, 5, 4, '#C8693F');
    g.box(0, 8, 24, 3, c);
  } },
  { id: 'lights', name: 'Fairy lights', cat: 'wall', price: 90, w: 44, h: 8, place: 'wall', tint: '#FFD60A', draw(g, c) {
    const cols = [c, '#FF8FB1', '#7CC8FF', '#7BE495'];
    for (let x = 0; x < 44; x++) g.r(x, Math.round(1 + 3 * Math.sin(Math.PI * (x % 22) / 22)), 1, 1, '#5A4A3A');
    for (let x = 2, i = 0; x < 43; x += 5, i++) {
      const y = Math.round(1 + 3 * Math.sin(Math.PI * (x % 22) / 22));
      g.r(x, y + 1, 2, 3, cols[i % 4]); g.r(x, y + 1, 1, 1, '#FFFFFF');
    }
  } },
  { id: 'mirror', name: 'Mirror', cat: 'wall', price: 120, w: 12, h: 22, place: 'wall', tint: '#E8C46A', draw(g, c) {
    g.box(0, 0, 12, 22, c); g.r(2, 2, 8, 18, '#CFE6EE'); g.r(3, 4, 1, 6, '#FFFFFF'); g.r(4, 3, 1, 3, '#FFFFFF');
  } },
  { id: 'win-s', name: 'Small window', cat: 'wall', price: 60, w: 16, h: 17, place: 'wall', tint: '#F4F1EA', draw(g, c) { windowArt(g, 16, 17, c, { cols: 2, rows: 2 }); } },
  { id: 'win-c', name: 'Window with curtains', cat: 'wall', price: 140, w: 28, h: 24, place: 'wall', tint: '#F7A8C4', draw(g, c) { windowArt(g, 28, 24, c, { curtain: true, frame: '#8A5A38', cols: 2 }); } },
  { id: 'win-l', name: 'Large window', cat: 'wall', price: 260, w: 36, h: 30, place: 'wall', tint: '#B39DDB', draw(g, c) { windowArt(g, 36, 30, c, { curtain: true, cols: 2, rows: 2 }); } },
  { id: 'win-a', name: 'Arched window', cat: 'wall', price: 380, w: 24, h: 34, place: 'wall', tint: '#8A5A38', draw(g, c) { windowArt(g, 24, 34, c, { arch: true, rows: 2 }); } },
  { id: 'win-p', name: 'Panorama window', cat: 'wall', price: 480, w: 60, h: 30, place: 'wall', tint: '#7FB3D5', draw(g, c) { windowArt(g, 60, 30, c, { curtain: true, cols: 4 }); } },

  // ---- furniture ----
  { id: 'stool', name: 'Stool', cat: 'furniture', price: 50, w: 10, h: 11, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(1, 4, 2, 7, shade(c, -0.2)); g.box(7, 4, 2, 7, shade(c, -0.2)); g.box(0, 0, 10, 5, c); g.r(1, 1, 8, 1, shade(c, 0.25));
  } },
  { id: 'chair', name: 'Chair', cat: 'furniture', price: 80, w: 12, h: 20, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(1, 0, 10, 11, c); g.r(3, 3, 6, 1, shade(c, -0.25)); g.r(3, 6, 6, 1, shade(c, -0.25));
    g.box(1, 14, 2, 6, shade(c, -0.2)); g.box(9, 14, 2, 6, shade(c, -0.2)); g.box(0, 10, 12, 5, shade(c, 0.15));
  } },
  { id: 'plant-b', name: 'Big plant', cat: 'furniture', price: 70, w: 14, h: 25, place: 'floor', tint: '#E9E2D0', draw(g, c) {
    g.disc(7, 6, 5, '#2E7D32'); g.disc(4, 9, 4, '#3E8E41'); g.disc(10, 9, 4, '#3E8E41'); g.disc(7, 11, 4, '#4CAF50');
    g.r(5, 4, 1, 1, '#7BD389'); g.r(9, 8, 1, 1, '#7BD389'); g.r(3, 8, 1, 1, '#7BD389');
    g.box(3, 16, 8, 9, c); g.r(4, 17, 6, 1, shade(c, -0.15));
  } },
  { id: 'nightstand', name: 'Nightstand', cat: 'furniture', price: 90, w: 16, h: 15, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(0, 3, 16, 12, c); g.box(0, 0, 16, 4, shade(c, 0.15)); g.r(1, 9, 14, 1, OL); g.r(7, 6, 2, 1, OL); g.r(7, 12, 2, 1, OL);
  } },
  { id: 'floorlamp', name: 'Floor lamp', cat: 'furniture', price: 110, w: 11, h: 33, place: 'floor', tint: '#F4D58D', draw(g, c) {
    g.r(1, 0, 9, 1, OL); g.r(0, 1, 11, 8, OL); g.r(1, 1, 9, 7, c); g.r(2, 1, 7, 1, shade(c, 0.35)); g.r(1, 8, 9, 1, '#FFF1C1');
    g.r(5, 9, 1, 21, OL); g.box(2, 30, 7, 3, '#4A4A4A');
  } },
  { id: 'beanbag', name: 'Bean bag', cat: 'furniture', price: 120, w: 18, h: 12, place: 'floor', tint: '#E2545C', draw(g, c) {
    g.ell(9, 7, 8, 4, OL); g.ell(9, 7, 7, 3, c); g.ell(8, 6, 4, 2, shade(c, 0.25));
  } },
  { id: 'desk', name: 'Desk', cat: 'furniture', price: 160, w: 32, h: 17, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(1, 4, 4, 13, c); g.box(27, 4, 4, 13, c); g.box(18, 4, 10, 7, c); g.r(22, 7, 2, 1, OL);
    g.box(0, 0, 32, 5, shade(c, 0.15)); g.r(1, 1, 30, 1, shade(c, 0.35));
  } },
  { id: 'dresser', name: 'Dresser', cat: 'furniture', price: 200, w: 26, h: 19, place: 'floor', tint: '#E8D5B9', draw(g, c) {
    g.box(0, 3, 26, 16, c); g.box(0, 0, 26, 4, shade(c, 0.15));
    g.r(1, 8, 24, 1, shade(c, -0.4)); g.r(1, 13, 24, 1, shade(c, -0.4));
    for (const y of [5, 10, 15]) { g.r(6, y, 3, 1, OL); g.r(17, y, 3, 1, OL); }
  } },
  { id: 'armchair', name: 'Armchair', cat: 'furniture', price: 200, w: 19, h: 18, place: 'floor', tint: '#E8A33D', draw(g, c) {
    g.box(3, 0, 13, 10, c); g.r(5, 2, 9, 1, shade(c, 0.25));
    g.r(2, 15, 2, 3, OL); g.r(15, 15, 2, 3, OL);
    g.box(0, 8, 19, 8, shade(c, -0.08)); g.box(0, 5, 4, 11, shade(c, 0.1)); g.box(15, 5, 4, 11, shade(c, 0.1));
  } },
  { id: 'cat', name: 'Cat', cat: 'pets', price: 200, w: 13, h: 12, place: 'floor', tint: '#6E6E78', draw(g, c) {
    g.r(11, 3, 1, 6, c); g.r(10, 3, 1, 1, c);
    g.ell(6, 8, 5, 3, c); g.r(3, 11, 2, 1, shade(c, -0.3)); g.r(8, 11, 2, 1, shade(c, -0.3));
    g.r(1, 0, 2, 2, c); g.r(5, 0, 2, 2, c); g.disc(4, 4, 3, c);
    g.r(3, 4, 1, 1, '#FFD60A'); g.r(5, 4, 1, 1, '#FFD60A'); g.r(4, 5, 1, 1, '#F7A8C4');
  } },
  { id: 'bookshelf', name: 'Bookshelf', cat: 'furniture', price: 220, w: 20, h: 32, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(0, 0, 20, 32, c); g.r(2, 2, 16, 28, shade(c, -0.4));
    const cols = ['#E2545C', '#5B7DB1', '#E8A33D', '#7BC67E', '#8E5BB5', '#F2D16B', '#F4F1EA'];
    [10, 20, 30].forEach((base, s) => {
      for (let x = 2, i = s * 2; x < 17; i++) {
        const bw = 2 + (hash(i, s) % 2), bh = 5 + (hash(s, i) % 3);
        if (x + bw > 18) break;
        g.r(x, base - bh, bw, bh, cols[i % cols.length]); x += bw + (i % 4 === 3 ? 1 : 0);
      }
    });
    g.r(1, 10, 18, 2, c); g.r(1, 20, 18, 2, c);
  } },
  { id: 'wardrobe', name: 'Wardrobe', cat: 'furniture', price: 320, w: 24, h: 38, place: 'floor', tint: '#C9A27A', draw(g, c) {
    g.box(0, 3, 24, 35, c); g.box(0, 0, 24, 4, shade(c, 0.15)); g.r(12, 4, 1, 33, OL);
    for (const [x, y, w, h] of [[2, 6, 8, 11], [15, 6, 7, 11], [2, 21, 8, 13], [15, 21, 7, 13]]) g.r(x, y, w, h, shade(c, 0.12));
    g.r(10, 18, 1, 3, OL); g.r(14, 18, 1, 3, OL); g.r(2, 37, 2, 1, OL); g.r(20, 37, 2, 1, OL);
  } },
  { id: 'sofa', name: 'Sofa', cat: 'furniture', price: 300, w: 36, h: 19, place: 'floor', tint: '#7FA7D9', draw(g, c) {
    g.box(3, 0, 30, 10, c); g.r(18, 1, 1, 8, shade(c, -0.25)); g.r(5, 2, 26, 1, shade(c, 0.25));
    g.r(2, 16, 2, 3, OL); g.r(32, 16, 2, 3, OL);
    g.box(0, 8, 36, 8, shade(c, -0.08)); g.r(18, 9, 1, 6, shade(c, -0.3));
    g.box(0, 5, 6, 11, shade(c, 0.1)); g.box(30, 5, 6, 11, shade(c, 0.1));
  } },
  { id: 'tv', name: 'TV', cat: 'furniture', price: 400, w: 32, h: 26, place: 'floor', tint: '#3B7DD8', draw(g, c) {
    g.box(3, 17, 26, 9, WOOD); g.r(4, 21, 24, 1, OL); g.r(15, 22, 2, 1, OL);
    g.box(1, 0, 30, 17, '#22252B'); g.r(3, 2, 26, 13, c); g.r(5, 3, 6, 1, shade(c, 0.45)); g.r(5, 4, 3, 1, shade(c, 0.45));
  } },
  { id: 'fireplace', name: 'Fireplace', cat: 'furniture', price: 450, w: 34, h: 28, place: 'floor', tint: '#B5523B', draw(g, c) {
    g.box(0, 3, 34, 25, c);
    for (let y = 6, k = 0; y < 27; y += 3, k++) {
      g.r(1, y, 32, 1, shade(c, -0.25));
      for (let x = 2 + (k % 2) * 3; x < 33; x += 6) g.r(x, y - 2, 1, 2, shade(c, -0.25));
    }
    g.box(8, 11, 18, 17, '#2A1A14');
    g.ell(17, 23, 6, 3, '#FF9500'); g.ell(17, 22, 4, 3, '#FFB300'); g.ell(17, 23, 2, 2, '#FFD60A');
    g.r(11, 26, 12, 2, '#6B4226');
    g.box(0, 0, 34, 4, '#8A5A38'); g.r(1, 1, 32, 1, shade('#8A5A38', 0.3));
  } },
  { id: 'piano', name: 'Piano', cat: 'furniture', price: 500, w: 34, h: 27, place: 'floor', tint: '#1E1E24', draw(g, c) {
    g.box(2, 20, 3, 7, c); g.box(29, 20, 3, 7, c);
    g.box(0, 0, 34, 20, c); g.r(2, 2, 30, 1, shade(c, 0.3));
    g.box(13, 4, 8, 7, '#FFFFFF', '#9AA3B0'); g.r(14, 6, 6, 1, '#C9D3E0'); g.r(14, 8, 5, 1, '#C9D3E0');
    g.box(2, 13, 30, 5, '#FFFFFF', '#9AA3B0');
    for (let x = 5; x < 31; x += 3) g.r(x, 14, 1, 3, '#C9D3E0');
    for (let x = 4, i = 0; x < 31; x += 3, i++) if (i % 7 !== 2 && i % 7 !== 6) g.r(x, 13, 2, 2, '#111111');
  } },

  // ---- beds (fancier designs cost more) ----
  { id: 'bed-simple', name: 'Simple bed', cat: 'beds', price: 80, w: 30, h: 40, place: 'floor', tint: '#7FB3D5', draw(g, c) {
    blanket(g, bedBase(g, 30, 40, WOOD, shade(WOOD, -0.15)), c);
  } },
  { id: 'bed-patch', name: 'Patchwork bed', cat: 'beds', price: 150, w: 30, h: 40, place: 'floor', tint: '#E8A33D', draw(g, c) {
    const b = bedBase(g, 30, 40, shade(WOOD, 0.1), shade(WOOD, -0.1));
    blanket(g, b, c);
    const tones = [c, shade(c, 0.4), '#F4F1EA', shade(c, -0.15)];
    for (let y = b.y + 3, j = 0; y < b.y + b.h - 1; y += 4, j++)
      for (let x = b.x + 1, i = 0; x < b.x + b.w - 1; x += 4, i++)
        g.r(x, y, Math.min(4, b.x + b.w - 1 - x), Math.min(4, b.y + b.h - 1 - y), tones[(i + j * 2) % 4]);
  } },
  { id: 'bed-hearts', name: 'Heart quilt bed', cat: 'beds', price: 240, w: 32, h: 42, place: 'floor', tint: '#F2A7C3', draw(g, c) {
    const b = bedBase(g, 32, 42, '#F4F1EA', '#D9CFC2');
    blanket(g, b, c);
    for (let y = b.y + 5, j = 0; y < b.y + b.h - 5; y += 7, j++)
      for (let x = b.x + 2 + (j % 2) * 5; x < b.x + b.w - 6; x += 10) g.heart(x, y, shade(c, 0.5));
  } },
  { id: 'bed-stars', name: 'Starry night bed', cat: 'beds', price: 320, w: 32, h: 42, place: 'floor', tint: '#2F3A6B', draw(g, c) {
    const b = bedBase(g, 32, 42, '#E8C46A', shade('#E8C46A', -0.3), '#FFF4D6');
    blanket(g, b, c);
    g.disc(b.x + b.w - 7, b.y + 7, 3, '#FFE9A8'); g.disc(b.x + b.w - 6, b.y + 6, 2, c);
    for (let i = 0; i < 9; i++) {
      const hx = hash(i, 7);
      g.star(b.x + 2 + hx % (b.w - 12), b.y + 4 + (hx >> 6) % (b.h - 8), i % 2 ? '#FFD60A' : '#FFFFFF');
    }
  } },
  { id: 'bed-canopy', name: 'Canopy bed', cat: 'beds', price: 500, w: 38, h: 52, place: 'floor', tint: '#B39DDB', draw(g, c) {
    g.box(0, 2, 3, 50, '#8A5A38'); g.box(35, 2, 3, 50, '#8A5A38');
    const ctx = g.ctx; ctx.save(); ctx.translate(3, 10);
    const b = bedBase(g, 32, 42, '#8A5A38', '#6B4226', '#FFF4D6');
    blanket(g, b, c);
    g.box(b.x + 2, b.y + 4, b.w - 4, b.h - 6, shade(c, -0.2), '#E8C46A');
    for (let y = b.y + 7; y < b.y + b.h - 4; y += 6)
      for (let x = b.x + 5; x < b.x + b.w - 5; x += 6) g.pattern(x, y, ['.X.', 'X.X', '.X.'], '#E8C46A');
    ctx.restore();
    g.box(0, 0, 38, 7, c); g.r(1, 1, 36, 1, shade(c, 0.35));
    for (let x = 2; x < 36; x += 6) g.ell(x + 2, 7, 3, 1, c);
    for (const x of [3, 31]) { g.r(x, 7, 4, 26, shade(c, 0.15)); g.r(x + 1, 8, 1, 24, shade(c, -0.15)); g.r(x, 31, 4, 2, '#E8C46A'); }
  } },

  // ---- clothes ----
  { id: 'coatrack', name: 'Coat rack', cat: 'clothes', price: 110, w: 14, h: 32, place: 'floor', tint: '#5B7DB1', draw(g, c) {
    g.r(6, 2, 2, 28, '#6B4226'); g.r(3, 4, 8, 1, '#6B4226'); g.box(3, 29, 8, 3, '#6B4226');
    g.box(2, 5, 10, 17, c); g.r(6, 6, 2, 15, shade(c, -0.2)); g.r(4, 10, 1, 1, '#F2D16B'); g.r(4, 14, 1, 1, '#F2D16B');
    g.box(4, 0, 6, 3, '#E2545C'); g.r(3, 2, 8, 1, '#B4323A');
  } },
  { id: 'rail', name: 'Clothes rail', cat: 'clothes', price: 180, w: 32, h: 28, place: 'floor', tint: '#F7A8C4', draw(g, c) {
    g.r(1, 0, 30, 2, OL); g.r(1, 0, 2, 27, OL); g.r(29, 0, 2, 27, OL); g.r(0, 26, 5, 2, OL); g.r(27, 26, 5, 2, OL);
    [c, '#7FB3D5', '#F2D16B', '#7BC67E', '#B39DDB'].forEach((col, i) => {
      const x = 4 + i * 5;
      g.r(x + 2, 2, 1, 1, OL);
      g.box(x, 3, 5, i === 2 ? 17 : 12, col);
      g.r(x + 1, 4, 3, 1, shade(col, 0.35));
    });
  } },
  { id: 'dress', name: 'Party dress', cat: 'clothes', price: 350, w: 14, h: 32, place: 'floor', tint: '#E57FA6', draw(g, c) {
    g.r(6, 24, 2, 6, OL); g.box(3, 29, 8, 3, '#4A4A4A');
    g.disc(7, 1, 1, '#C9B79C');
    g.box(4, 3, 6, 9, c); g.r(5, 4, 4, 1, shade(c, 0.35));
    for (let i = 0; i < 13; i++) {
      const hw = 3 + Math.round(i * 0.3);
      g.r(7 - hw - 1, 11 + i, 1, 1, OL); g.r(7 + hw, 11 + i, 1, 1, OL);
      g.r(7 - hw, 11 + i, hw * 2, 1, i === 12 ? OL : c);
    }
    for (const [x, y] of [[5, 15], [9, 18], [6, 20], [8, 13]]) g.r(x, y, 1, 1, '#FFFFFF');
  } },

  // ---- rugs ----
  { id: 'rug-round', name: 'Round rug', cat: 'rugs', price: 60, w: 31, h: 15, place: 'rug', tint: '#E8A0BF', draw(g, c) {
    g.ell(15, 7, 15, 7, shade(c, -0.25)); g.ell(15, 7, 14, 6, c); g.ell(15, 7, 10, 4, shade(c, 0.25)); g.ell(15, 7, 6, 2, c);
  } },
  { id: 'rug-stripe', name: 'Striped rug', cat: 'rugs', price: 90, w: 40, h: 18, place: 'rug', tint: '#7FB3D5', draw(g, c) {
    g.box(0, 0, 40, 18, c, shade(c, -0.3)); g.r(2, 4, 36, 2, shade(c, 0.4)); g.r(2, 12, 36, 2, shade(c, 0.4)); g.r(2, 8, 36, 2, shade(c, -0.15));
  } },
  { id: 'rug-magic', name: 'Magic circle rug', cat: 'rugs', price: 160, w: 41, h: 21, place: 'rug', tint: '#8E2F3A', draw(g, c) {
    g.ell(20, 10, 20, 10, shade(c, -0.4)); g.ell(20, 10, 19, 9, c);
    g.ell(20, 10, 15, 7, '#E8C46A'); g.ell(20, 10, 14, 6, c); g.ell(20, 10, 8, 4, '#E8C46A'); g.ell(20, 10, 7, 3, c);
    g.star(19, 9, '#E8C46A'); g.r(5, 10, 3, 1, '#E8C46A'); g.r(33, 10, 3, 1, '#E8C46A');
  } },

  // ---- more little things ----
  { id: 'sticky', name: 'Sticky notes', cat: 'small', price: 20, w: 9, h: 8, place: 'small', tint: '#F2D16B', draw(g, c) {
    g.box(0, 2, 7, 6, shade(c, -0.12)); g.box(2, 0, 7, 6, c); g.r(3, 2, 4, 1, shade(c, -0.35)); g.r(3, 4, 3, 1, shade(c, -0.35));
  } },
  { id: 'cactus', name: 'Cactus', cat: 'small', price: 30, w: 7, h: 11, place: 'small', tint: '#E8A33D', draw(g, c) {
    g.box(0, 2, 2, 4, '#4CAF50', '#2E7D32'); g.box(5, 3, 2, 4, '#4CAF50', '#2E7D32'); g.box(2, 0, 3, 8, '#4CAF50', '#2E7D32');
    g.r(3, 0, 1, 1, '#FF8FB1'); g.box(1, 7, 5, 4, c);
  } },
  { id: 'flowers', name: 'Vase of flowers', cat: 'small', price: 45, w: 9, h: 13, place: 'small', tint: '#7FB3D5', draw(g, c) {
    g.r(3, 5, 1, 4, '#4CAF50'); g.r(5, 4, 1, 5, '#4CAF50');
    g.disc(2, 3, 2, '#FF8FB1'); g.disc(6, 2, 2, '#F2D16B'); g.disc(4, 5, 2, '#B39DDB');
    g.r(2, 3, 1, 1, '#FFFFFF'); g.r(6, 2, 1, 1, '#E8A33D'); g.r(4, 5, 1, 1, '#FFFFFF');
    g.box(2, 8, 5, 5, c); g.r(3, 9, 1, 2, shade(c, 0.4));
  } },
  { id: 'headphones', name: 'Headphones', cat: 'small', price: 70, w: 11, h: 9, place: 'small', tint: '#2B2B2B', draw(g, c) {
    g.r(2, 0, 7, 2, OL); g.r(1, 1, 1, 4, OL); g.r(9, 1, 1, 4, OL); g.r(3, 1, 5, 1, c);
    g.box(0, 4, 4, 5, c); g.box(7, 4, 4, 5, c); g.r(1, 5, 1, 3, shade(c, 0.35)); g.r(8, 5, 1, 3, shade(c, 0.35));
  } },
  { id: 'snowglobe', name: 'Snow globe', cat: 'small', price: 75, w: 9, h: 11, place: 'small', tint: '#B5523B', draw(g, c) {
    g.disc(4, 4, 4, OL); g.disc(4, 4, 3, '#CFE6EE');
    g.r(4, 2, 1, 5, '#2E7D32'); g.r(3, 4, 3, 1, '#2E7D32'); g.r(2, 6, 5, 1, '#2E7D32');
    g.r(2, 2, 1, 1, '#FFFFFF'); g.r(6, 3, 1, 1, '#FFFFFF'); g.r(5, 1, 1, 1, '#FFFFFF');
    g.box(1, 8, 7, 3, c);
  } },
  { id: 'globe', name: 'Desk globe', cat: 'small', price: 110, w: 11, h: 14, place: 'small', tint: '#8A5A38', draw(g, c) {
    g.disc(5, 5, 5, OL); g.disc(5, 5, 4, '#5DADE2');
    g.r(3, 3, 3, 2, '#6BAA75'); g.r(6, 6, 2, 2, '#6BAA75'); g.r(2, 6, 2, 1, '#6BAA75'); g.r(3, 2, 1, 1, '#FFFFFF');
    g.r(5, 10, 1, 2, c); g.box(2, 12, 7, 2, c);
  } },
  { id: 'radio', name: 'Retro radio', cat: 'small', price: 130, w: 14, h: 10, place: 'small', tint: '#E8A33D', draw(g, c) {
    g.r(11, 0, 1, 3, OL); g.box(0, 2, 14, 8, c);
    g.r(2, 4, 5, 4, shade(c, -0.3));
    for (let y = 5; y < 8; y += 2) for (let x = 3; x < 7; x += 2) g.r(x, y, 1, 1, shade(c, -0.55));
    g.r(9, 4, 3, 2, '#F4F1EA'); g.r(10, 4, 1, 2, '#E2545C'); g.r(9, 7, 1, 1, OL); g.r(11, 7, 1, 1, OL);
  } },
  { id: 'tablet', name: 'Tablet & pencil', cat: 'small', price: 150, w: 14, h: 10, place: 'small', tint: '#8FB8DE', draw(g, c) {
    g.box(0, 0, 12, 9, '#2B2B2B'); g.r(1, 1, 10, 7, c); g.r(3, 4, 4, 1, '#FFFFFF'); g.r(4, 6, 5, 1, '#FFFFFF');
    g.r(12, 1, 1, 8, '#F4F1EA'); g.r(12, 9, 1, 1, OL);
  } },
  { id: 'trophy', name: 'Study trophy', cat: 'small', price: 250, w: 11, h: 13, place: 'small', tint: '#E8C46A', draw(g, c) {
    g.r(0, 1, 2, 1, c); g.r(0, 1, 1, 3, c); g.r(9, 1, 2, 1, c); g.r(10, 1, 1, 3, c);
    g.box(2, 0, 7, 6, c); g.r(5, 2, 1, 2, '#FFFFFF'); g.r(4, 3, 3, 1, '#FFFFFF');
    g.r(5, 6, 1, 3, shade(c, -0.25)); g.box(2, 9, 7, 4, '#6B4226'); g.r(4, 10, 3, 1, c);
  } },

  // ---- more furniture ----
  { id: 'sidetable', name: 'Round side table', cat: 'furniture', price: 70, w: 14, h: 15, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(6, 4, 3, 9, c); g.box(3, 13, 8, 2, c); g.ell(7, 2, 6, 2, OL); g.ell(7, 2, 5, 1, shade(c, 0.2));
  } },
  { id: 'deskchair', name: 'Desk chair', cat: 'furniture', price: 140, w: 14, h: 21, place: 'floor', tint: '#2B2B2B', draw(g, c) {
    g.box(3, 0, 8, 10, c); g.r(4, 1, 6, 1, shade(c, 0.3));
    g.r(6, 14, 2, 4, '#6E6E78'); g.r(1, 18, 12, 1, '#6E6E78'); g.r(1, 19, 2, 2, OL); g.r(6, 19, 2, 2, OL); g.r(11, 19, 2, 2, OL);
    g.box(1, 10, 12, 4, shade(c, 0.12));
  } },
  { id: 'easel', name: 'Painting easel', cat: 'furniture', price: 150, w: 16, h: 26, place: 'floor', tint: '#7FB3D5', draw(g, c) {
    g.r(2, 4, 1, 22, '#8A5A38'); g.r(13, 4, 1, 22, '#8A5A38'); g.r(7, 0, 2, 24, '#8A5A38');
    g.box(1, 2, 14, 12, '#FFFFFF'); g.r(2, 3, 12, 10, c); g.disc(10, 6, 2, '#FFD60A'); g.r(2, 10, 12, 3, '#7BC67E');
    g.r(1, 14, 14, 1, '#6B4226');
  } },
  { id: 'record', name: 'Record player', cat: 'furniture', price: 190, w: 18, h: 18, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(0, 6, 18, 12, c); g.r(1, 11, 16, 1, OL);
    g.r(2, 12, 1, 5, '#E2545C'); g.r(3, 12, 1, 5, '#2B2B2B'); g.r(4, 12, 1, 5, '#7FB3D5'); g.r(5, 12, 1, 5, '#F2D16B');
    g.box(1, 2, 16, 5, '#4A4A4A'); g.ell(7, 4, 4, 1, '#111111'); g.r(7, 4, 1, 1, '#E2545C');
    g.r(13, 2, 1, 3, '#C9D3E0'); g.r(11, 4, 2, 1, '#C9D3E0');
  } },
  { id: 'telescope', name: 'Telescope', cat: 'furniture', price: 260, w: 16, h: 26, place: 'floor', tint: '#5B7DB1', draw(g, c) {
    for (let i = 0; i < 13; i++) { g.r(7 - Math.round(i * 0.45), 12 + i, 1, 1, OL); g.r(8 + Math.round(i * 0.45), 12 + i, 1, 1, OL); }
    g.r(7, 11, 2, 14, OL);
    for (let i = 0; i < 10; i++) g.r(1 + i, 10 - i, 5, 3, i === 0 ? OL : c);
    g.r(3, 8, 6, 1, shade(c, 0.35)); g.r(11, 0, 4, 3, shade(c, -0.35)); g.r(0, 11, 2, 2, OL);
  } },
  { id: 'aquarium', name: 'Fish tank', cat: 'furniture', price: 280, w: 26, h: 24, place: 'floor', tint: '#5DADE2', draw(g, c) {
    g.box(1, 14, 24, 10, WOOD); g.r(12, 15, 1, 8, OL);
    g.box(0, 0, 26, 15, '#CFE6EE'); g.r(1, 3, 24, 11, c); g.r(1, 3, 24, 1, shade(c, 0.45)); g.r(1, 12, 24, 2, '#E9D8A6');
    g.r(3, 6, 1, 6, '#3E8E41'); g.r(4, 8, 1, 4, '#3E8E41'); g.r(21, 5, 1, 7, '#3E8E41'); g.r(22, 8, 1, 4, '#3E8E41');
    g.r(8, 6, 3, 2, '#FF9500'); g.r(11, 6, 1, 2, '#FF9500'); g.r(8, 6, 1, 1, OL);
    g.r(15, 9, 3, 2, '#FF8FB1'); g.r(18, 9, 1, 2, '#FF8FB1'); g.r(15, 9, 1, 1, OL);
    g.r(12, 4, 1, 1, '#FFFFFF'); g.r(13, 5, 1, 1, '#FFFFFF');
  } },
  { id: 'eggchair', name: 'Hanging egg chair', cat: 'furniture', price: 340, w: 20, h: 34, place: 'floor', tint: '#F4F1EA', draw(g, c) {
    g.r(10, 0, 1, 6, OL); g.r(10, 28, 1, 4, OL); g.box(6, 31, 9, 3, '#4A4A4A');
    g.ell(10, 17, 9, 11, OL); g.ell(10, 17, 8, 10, '#C9A27A');
    for (let y = 9; y < 27; y += 3) { const hw = Math.round(8 * Math.sqrt(Math.max(0, 1 - ((y - 17) / 10) ** 2))); g.r(10 - hw + 1, y, hw * 2 - 1, 1, '#B08A60'); }
    g.ell(10, 18, 6, 7, '#8E6A45'); g.ell(10, 21, 5, 3, c); g.r(7, 20, 3, 1, shade(c, 0.5));
  } },
  { id: 'grandclock', name: 'Grandfather clock', cat: 'furniture', price: 360, w: 12, h: 36, place: 'floor', tint: '#8A5A38', draw(g, c) {
    g.box(0, 0, 12, 36, c); g.r(1, 1, 10, 1, shade(c, -0.25));
    g.disc(6, 7, 4, OL); g.disc(6, 7, 3, '#F4F1EA'); g.r(6, 5, 1, 3, OL); g.r(6, 7, 2, 1, OL);
    g.box(3, 14, 6, 16, shade(c, -0.4)); g.r(6, 15, 1, 10, '#E8C46A'); g.disc(6, 26, 2, '#E8C46A');
    g.r(1, 32, 10, 1, shade(c, -0.3));
  } },
  { id: 'arcade', name: 'Arcade machine', cat: 'furniture', price: 480, w: 18, h: 34, place: 'floor', tint: '#5856D6', draw(g, c) {
    g.box(0, 0, 18, 34, c); g.r(1, 1, 16, 4, '#FFD60A'); g.r(3, 2, 12, 2, '#FF2D55');
    g.box(2, 6, 14, 10, '#111111'); g.r(3, 7, 12, 8, '#2E3A8C'); g.r(5, 9, 2, 2, '#FFD60A'); g.r(10, 11, 2, 2, '#7BE495'); g.r(12, 8, 1, 1, '#FFFFFF');
    g.box(1, 16, 16, 5, shade(c, 0.2)); g.r(5, 15, 1, 3, OL); g.disc(5, 15, 1, '#E2545C'); g.r(10, 18, 2, 1, '#FF2D55'); g.r(13, 18, 2, 1, '#7CC8FF');
    g.r(1, 22, 16, 1, shade(c, -0.3)); g.r(8, 25, 2, 3, '#E8C46A');
  } },

  // ---- more beds ----
  { id: 'bed-futon', name: 'Floor futon', cat: 'beds', price: 60, w: 30, h: 26, place: 'floor', tint: '#E8A33D', draw(g, c) {
    g.box(0, 2, 30, 24, '#F4F1EA'); g.box(4, 0, 22, 7, '#FFFFFF', '#B8C2D0');
    g.box(1, 9, 28, 17, c, shade(c, -0.45)); g.r(2, 10, 26, 2, shade(c, 0.35)); g.r(2, 16, 26, 1, shade(c, -0.15)); g.r(2, 21, 26, 1, shade(c, -0.15));
  } },
  { id: 'bed-cloud', name: 'Cloud bed', cat: 'beds', price: 380, w: 34, h: 42, place: 'floor', tint: '#B9D7F2', draw(g, c) {
    g.disc(6, 6, 5, OL); g.disc(17, 5, 6, OL); g.disc(28, 6, 5, OL); g.r(1, 6, 32, 6, OL);
    g.disc(6, 6, 4, '#FFFFFF'); g.disc(17, 5, 5, '#FFFFFF'); g.disc(28, 6, 4, '#FFFFFF'); g.r(2, 7, 30, 4, '#FFFFFF');
    g.box(0, 10, 34, 32, '#E8EEF6'); g.r(2, 11, 30, 28, '#F7F7F2'); g.box(6, 12, 22, 7, '#FFFFFF', '#B8C2D0');
    g.box(1, 21, 32, 21, c, shade(c, -0.45)); g.r(2, 22, 30, 2, shade(c, 0.35));
    for (const [x, y] of [[5, 27], [19, 31], [9, 36], [24, 25]]) { g.disc(x, y, 2, '#FFFFFF'); g.disc(x + 3, y, 2, '#FFFFFF'); g.r(x, y, 4, 2, '#FFFFFF'); }
    g.star(27, 34, '#FFD60A'); g.star(14, 26, '#FFD60A');
  } },
  { id: 'bed-bunk', name: 'Bunk bed', cat: 'beds', price: 420, w: 32, h: 52, place: 'floor', tint: '#E2545C', draw(g, c) {
    g.box(0, 0, 3, 52, WOOD); g.box(29, 0, 3, 52, WOOD); g.r(3, 3, 26, 2, WOOD);
    g.box(3, 10, 26, 10, shade(WOOD, -0.15)); g.r(4, 11, 24, 2, '#F7F7F2'); g.box(5, 7, 8, 5, '#FFFFFF', '#B8C2D0'); g.box(13, 8, 15, 5, c);
    g.box(3, 36, 26, 12, shade(WOOD, -0.15)); g.r(4, 37, 24, 3, '#F7F7F2'); g.box(5, 33, 8, 5, '#FFFFFF', '#B8C2D0'); g.box(13, 34, 15, 6, '#7FB3D5');
    g.r(24, 20, 1, 16, OL); g.r(27, 20, 1, 16, OL); for (const y of [23, 27, 31]) g.r(24, y, 4, 1, OL);
  } },

  // ---- more for the walls ----
  { id: 'calendar', name: 'Calendar', cat: 'wall', price: 35, w: 11, h: 13, place: 'wall', tint: '#E2545C', draw(g, c) {
    g.box(0, 1, 11, 12, '#FFFFFF', '#9AA3B0'); g.r(1, 2, 9, 3, c); g.r(3, 0, 1, 2, OL); g.r(7, 0, 1, 2, OL);
    for (let y = 6; y < 12; y += 2) for (let x = 2; x < 10; x += 2) g.r(x, y, 1, 1, '#9AA3B0');
    g.r(6, 8, 1, 1, c);
  } },
  { id: 'wreath', name: 'Wreath', cat: 'wall', price: 50, w: 14, h: 14, place: 'wall', tint: '#3E8E41', draw(g, c) {
    g.disc(7, 6, 6, shade(c, -0.3)); g.disc(7, 6, 5, c);
    g.ctx.clearRect(5, 4, 5, 5); g.ctx.clearRect(6, 3, 3, 7); g.ctx.clearRect(4, 5, 7, 3);
    g.r(3, 4, 1, 1, '#E2545C'); g.r(10, 8, 1, 1, '#E2545C'); g.r(9, 2, 1, 1, '#E2545C'); g.r(2, 8, 1, 1, '#F2D16B');
    g.r(5, 11, 4, 2, '#E2545C'); g.r(5, 13, 1, 1, '#E2545C'); g.r(8, 13, 1, 1, '#E2545C');
  } },
  { id: 'bunting', name: 'Bunting flags', cat: 'wall', price: 60, w: 44, h: 10, place: 'wall', tint: '#F7A8C4', draw(g, c) {
    const cols = [c, '#F2D16B', '#7FB3D5', '#7BC67E'];
    const sag = x => Math.round(1 + 2 * Math.sin(Math.PI * x / 43));
    for (let x = 0; x < 44; x++) g.r(x, sag(x), 1, 1, '#5A4A3A');
    for (let x = 2, i = 0; x < 40; x += 6, i++) {
      const y = sag(x + 2) + 1, col = cols[i % 4];
      g.r(x, y, 5, 2, col); g.r(x + 1, y + 2, 3, 2, col); g.r(x + 2, y + 4, 1, 2, col);
    }
  } },
  { id: 'plant-hang', name: 'Hanging plant', cat: 'wall', price: 85, w: 14, h: 20, place: 'wall', tint: '#E9E2D0', draw(g, c) {
    g.r(7, 0, 1, 2, OL); g.r(5, 1, 5, 1, '#C9A27A'); g.r(4, 2, 1, 6, '#C9A27A'); g.r(10, 2, 1, 6, '#C9A27A');
    g.r(3, 12, 1, 6, '#3E8E41'); g.r(11, 12, 1, 7, '#3E8E41'); g.r(7, 13, 1, 5, '#3E8E41');
    for (const [x, y] of [[2, 14], [4, 16], [10, 15], [12, 17], [6, 15], [8, 17]]) g.r(x, y, 1, 1, '#7BD389');
    g.box(3, 8, 9, 5, c); g.disc(5, 8, 2, '#4CAF50'); g.disc(9, 8, 2, '#4CAF50');
  } },
  { id: 'whiteboard', name: 'Study whiteboard', cat: 'wall', price: 140, w: 30, h: 19, place: 'wall', tint: '#B0B7C3', draw(g, c) {
    g.box(0, 0, 30, 17, c); g.r(1, 1, 28, 15, '#FFFFFF');
    g.r(3, 3, 10, 1, '#2D47C8'); g.r(3, 5, 14, 1, '#2D47C8'); g.r(3, 7, 8, 1, '#E2545C'); g.r(3, 10, 6, 1, '#2D47C8');
    g.r(19, 12, 2, 3, '#1E8050'); g.r(22, 9, 2, 6, '#1E8050'); g.r(25, 5, 2, 10, '#1E8050');
    g.r(2, 17, 26, 2, shade(c, -0.2)); g.r(6, 17, 3, 1, '#E2545C'); g.r(10, 17, 3, 1, '#2D47C8');
  } },
  { id: 'cuckoo', name: 'Cuckoo clock', cat: 'wall', price: 160, w: 14, h: 22, place: 'wall', tint: WOOD, draw(g, c) {
    for (let i = 0; i < 6; i++) g.r(6 - i, i, 2 + 2 * i, 1, shade(c, -0.3));
    g.box(2, 6, 10, 10, c); g.r(6, 7, 2, 2, '#2B2B2B'); g.r(7, 8, 1, 1, '#F2D16B');
    g.disc(7, 12, 2, '#F4F1EA'); g.r(7, 11, 1, 2, OL);
    g.r(5, 16, 1, 3, OL); g.r(9, 16, 1, 2, OL); g.r(4, 19, 3, 3, '#8A5A38'); g.r(8, 18, 3, 3, '#8A5A38');
  } },
  { id: 'win-round', name: 'Round window', cat: 'wall', price: 200, w: 20, h: 20, place: 'wall', tint: '#8A5A38', draw(g, c) {
    g.disc(10, 10, 9, OL); g.disc(10, 10, 8, c); g.disc(10, 10, 6, '#4B4592');
    g.r(5, 11, 11, 4, '#5F57A8'); g.ctx.clearRect(0, 0, 0, 0);
    g.disc(13, 7, 1, '#FFE9A8'); g.r(7, 6, 1, 1, '#FFFFFF'); g.r(6, 12, 1, 1, '#FFFFFF');
    g.r(4, 10, 13, 1, c); g.r(10, 4, 1, 13, c);
  } },
  { id: 'neon', name: 'Neon moon sign', cat: 'wall', price: 220, w: 16, h: 16, place: 'wall', tint: '#FFD60A', draw(g, c) {
    g.disc(8, 8, 7, shade(c, 0.78)); g.disc(8, 8, 6, c); g.disc(11, 6, 5, shade(c, 0.78));
    g.star(1, 1, c); g.star(12, 12, c);
  } },
  { id: 'win-stained', name: 'Stained glass window', cat: 'wall', price: 450, w: 22, h: 32, place: 'wall', tint: '#5D4037', draw(g, c) {
    g.ell(11, 11, 10, 10, OL); g.ell(11, 11, 9, 9, c); g.box(1, 11, 21, 19, c);
    g.ell(11, 11, 7, 7, '#7FB3D5'); g.r(4, 11, 15, 17, '#7FB3D5');
    g.r(4, 14, 7, 7, '#E2545C'); g.r(12, 14, 7, 7, '#F2D16B'); g.r(4, 22, 7, 6, '#7BC67E'); g.r(12, 22, 7, 6, '#B39DDB');
    g.disc(11, 8, 3, '#FF8FB1'); g.disc(11, 8, 1, '#F2D16B');
    g.r(11, 4, 1, 24, OL); g.r(4, 13, 15, 1, OL); g.r(4, 21, 15, 1, OL);
    g.box(0, 28, 22, 4, shade(c, -0.1));
  } },

  // ---- more clothes ----
  { id: 'hoodie', name: 'Hoodie on a hook', cat: 'clothes', price: 60, w: 14, h: 16, place: 'wall', tint: '#B39DDB', draw(g, c) {
    g.r(6, 0, 2, 2, OL); g.box(4, 1, 6, 4, shade(c, -0.15));
    g.box(1, 4, 12, 12, c); g.r(0, 5, 1, 9, shade(c, -0.2)); g.r(13, 5, 1, 9, shade(c, -0.2));
    g.r(4, 11, 6, 3, shade(c, -0.15)); g.r(6, 5, 1, 3, '#FFFFFF'); g.r(8, 5, 1, 3, '#FFFFFF');
  } },
  { id: 'sneakers', name: 'Sneakers', cat: 'clothes', price: 70, w: 14, h: 6, place: 'small', tint: '#E2545C', draw(g, c) {
    for (const x of [0, 7]) { g.box(x, 0, 6, 5, c); g.r(x, 4, 6, 2, '#FFFFFF'); g.r(x + 1, 1, 2, 1, '#FFFFFF'); g.r(x, 5, 6, 1, OL); }
  } },
  { id: 'hatstand', name: 'Hat stand', cat: 'clothes', price: 130, w: 14, h: 30, place: 'floor', tint: '#E8A33D', draw(g, c) {
    g.r(6, 4, 2, 24, '#6B4226'); g.box(3, 27, 8, 3, '#6B4226');
    g.r(8, 9, 2, 12, '#7BC67E'); g.r(8, 9, 4, 2, '#7BC67E'); g.disc(3, 12, 2, '#7FB3D5'); g.r(3, 9, 1, 1, '#FFFFFF');
    g.ell(7, 4, 6, 1, c); g.box(4, 0, 6, 4, c); g.r(4, 3, 6, 1, '#E2545C');
  } },
  { id: 'gown', name: 'Ball gown', cat: 'clothes', price: 480, w: 18, h: 34, place: 'floor', tint: '#7FB3D5', draw(g, c) {
    g.r(8, 26, 2, 5, OL); g.box(5, 31, 8, 3, '#4A4A4A'); g.disc(9, 1, 1, '#C9B79C');
    g.box(6, 3, 6, 8, c); g.r(7, 4, 4, 1, shade(c, 0.35)); g.r(6, 10, 6, 1, '#E8C46A');
    for (let i = 0; i < 18; i++) {
      const hw = 3 + Math.round(i * 0.3), tier = i % 6 === 5;
      g.r(9 - hw - 1, 11 + i, 1, 1, OL); g.r(9 + hw, 11 + i, 1, 1, OL);
      g.r(9 - hw, 11 + i, hw * 2, 1, i === 17 ? OL : tier ? shade(c, -0.2) : c);
    }
    for (const [x, y] of [[6, 14], [11, 17], [4, 22], [13, 24], [8, 20], [9, 26]]) g.r(x, y, 1, 1, '#FFFFFF');
  } },

  // ---- more rugs ----
  { id: 'rug-checker', name: 'Checker rug', cat: 'rugs', price: 110, w: 40, h: 18, place: 'rug', tint: '#E8A33D', draw(g, c) {
    g.box(0, 0, 40, 18, shade(c, -0.3));
    for (let y = 1, j = 0; y < 17; y += 4, j++) for (let x = 1, i = 0; x < 39; x += 4, i++) g.r(x, y, Math.min(4, 39 - x), Math.min(4, 17 - y), (i + j) % 2 ? c : '#F4F1EA');
  } },
  { id: 'rug-heart', name: 'Heart rug', cat: 'rugs', price: 120, w: 31, h: 21, place: 'rug', tint: '#FF8FB1', draw(g, c) {
    const heart = (col, d) => {
      g.ell(9, 6, 8 - d, 5 - d, col); g.ell(21, 6, 8 - d, 5 - d, col);
      for (let y = 6; y <= 20 - d; y++) { const hw = Math.round((15 - d) * (1 - (y - 6) / (14 - d))); g.r(15 - hw, y, hw * 2 + 1, 1, col); }
    };
    heart(shade(c, -0.35), 0); heart(c, 1); g.heart(13, 7, shade(c, 0.5));
  } },
  { id: 'rug-rainbow', name: 'Rainbow rug', cat: 'rugs', price: 200, w: 41, h: 20, place: 'rug', tint: '#FF8FB1', draw(g, c) {
    g.ell(20, 19, 20, 19, shade(c, -0.35));
    [c, '#F2D16B', '#7BE495', '#7FB3D5', '#B39DDB'].forEach((col, i) => g.ell(20, 19, 19 - i * 3, 18 - i * 3, col));
    g.ell(20, 19, 4, 3, '#FFFFFF');
  } },

  // ---- pets & plushies ----
  { id: 'frog', name: 'Frog plush', cat: 'pets', price: 70, w: 11, h: 10, place: 'small', tint: '#7BC67E', draw(g, c) {
    g.ell(5, 6, 5, 3, shade(c, -0.3)); g.ell(5, 6, 4, 2, c);
    g.disc(2, 2, 2, c); g.disc(8, 2, 2, c); g.r(2, 2, 1, 1, OL); g.r(8, 2, 1, 1, OL);
    g.r(4, 7, 3, 1, '#E2545C'); g.r(2, 6, 1, 1, '#FF8FB1'); g.r(8, 6, 1, 1, '#FF8FB1');
  } },
  { id: 'bunny', name: 'Bunny plush', cat: 'pets', price: 80, w: 9, h: 14, place: 'small', tint: '#F4F1EA', draw(g, c) {
    g.box(2, 0, 2, 6, c, shade(c, -0.25)); g.box(5, 0, 2, 6, c, shade(c, -0.25)); g.r(2, 1, 1, 3, '#F7A8C4'); g.r(6, 1, 1, 3, '#F7A8C4');
    g.ell(4, 11, 3, 2, shade(c, -0.25)); g.disc(4, 7, 3, shade(c, -0.25)); g.disc(4, 7, 2, c); g.ell(4, 11, 2, 1, c);
    g.r(3, 7, 1, 1, OL); g.r(5, 7, 1, 1, OL); g.r(4, 8, 1, 1, '#F7A8C4');
  } },
  { id: 'fishbowl', name: 'Goldfish bowl', cat: 'pets', price: 90, w: 11, h: 11, place: 'small', tint: '#FF9500', draw(g, c) {
    g.disc(5, 6, 5, '#9AA3B0'); g.disc(5, 6, 4, '#7FB3D5'); g.r(2, 2, 7, 2, '#CFE6EE'); g.r(2, 1, 7, 1, '#9AA3B0');
    g.r(2, 7, 1, 3, '#3E8E41'); g.r(4, 6, 3, 2, c); g.r(7, 5, 1, 4, c); g.r(4, 6, 1, 1, OL); g.r(3, 4, 1, 1, '#FFFFFF');
  } },
  { id: 'catbed', name: 'Cat bed', cat: 'pets', price: 110, w: 18, h: 9, place: 'floor', tint: '#B39DDB', draw(g, c) {
    g.ell(9, 5, 8, 3, OL); g.ell(9, 5, 7, 2, c); g.ell(9, 4, 5, 1, shade(c, 0.45));
  } },
  { id: 'dog', name: 'Puppy', cat: 'pets', price: 220, w: 15, h: 12, place: 'floor', tint: '#C69C6D', draw(g, c) {
    g.r(13, 4, 1, 3, c); g.r(14, 3, 1, 2, c);
    g.ell(8, 8, 5, 3, c); g.r(4, 10, 1, 2, shade(c, -0.3)); g.r(11, 10, 1, 2, shade(c, -0.3));
    g.disc(4, 4, 3, c); g.r(1, 2, 2, 4, shade(c, -0.3)); g.r(5, 1, 2, 3, shade(c, -0.3));
    g.r(0, 5, 2, 2, shade(c, 0.25)); g.r(0, 5, 1, 1, OL); g.r(3, 4, 1, 1, OL); g.r(3, 7, 4, 1, '#E2545C');
  } },
  { id: 'parrot', name: 'Parrot on a perch', cat: 'pets', price: 260, w: 14, h: 28, place: 'floor', tint: '#E2545C', draw(g, c) {
    g.r(6, 10, 2, 15, '#8A5A38'); g.box(3, 25, 8, 3, '#8A5A38'); g.r(2, 10, 10, 1, '#6B4226');
    g.r(8, 8, 2, 5, '#F2D16B'); g.ell(7, 6, 3, 4, c); g.ell(8, 6, 2, 3, '#7FB3D5'); g.disc(7, 2, 2, c);
    g.r(4, 2, 2, 1, '#F2D16B'); g.r(6, 1, 1, 1, OL);
  } },

  // ---- kitchen ----
  { id: 'fruitbowl', name: 'Fruit bowl', cat: 'kitchen', price: 35, w: 12, h: 8, place: 'small', tint: '#7FB3D5', draw(g, c) {
    g.disc(3, 3, 2, '#E2545C'); g.disc(6, 2, 2, '#F2D16B'); g.disc(9, 3, 2, '#7BC67E'); g.r(6, 0, 1, 1, '#6B4226');
    g.r(0, 4, 12, 1, OL); g.r(1, 5, 10, 2, c); g.r(2, 7, 8, 1, OL); g.r(0, 5, 1, 1, OL); g.r(11, 5, 1, 1, OL);
  } },
  { id: 'kettle', name: 'Kettle', cat: 'kitchen', price: 40, w: 10, h: 10, place: 'small', tint: '#E2545C', draw(g, c) {
    g.r(4, 0, 2, 1, OL); g.r(3, 1, 4, 1, OL); g.r(9, 4, 1, 2, OL); g.r(8, 5, 1, 1, OL);
    g.ell(5, 6, 4, 3, OL); g.ell(5, 6, 3, 2, c); g.r(3, 5, 1, 1, '#FFFFFF');
  } },
  { id: 'cake', name: 'Cake', cat: 'kitchen', price: 55, w: 10, h: 10, place: 'small', tint: '#F7A8C4', draw(g, c) {
    g.r(0, 9, 10, 1, '#C9D3E0'); g.box(1, 4, 8, 5, '#F4E0C0'); g.box(1, 3, 8, 3, c); g.r(2, 6, 1, 1, c); g.r(6, 6, 1, 1, c);
    g.r(4, 1, 1, 2, '#7FB3D5'); g.r(4, 0, 1, 1, '#FFD60A'); g.r(7, 4, 1, 1, '#E2545C');
  } },
  { id: 'coffee', name: 'Coffee machine', cat: 'kitchen', price: 150, w: 10, h: 12, place: 'small', tint: '#B5523B', draw(g, c) {
    g.box(0, 0, 10, 12, c); g.r(2, 2, 6, 3, '#2B2B2B'); g.r(7, 3, 1, 1, '#7BE495'); g.r(2, 7, 6, 1, shade(c, -0.3));
    g.box(3, 8, 4, 3, '#FFFFFF'); g.r(4, 8, 2, 1, '#6B4226');
  } },
  { id: 'counter', name: 'Kitchen counter', cat: 'kitchen', price: 200, w: 28, h: 18, place: 'floor', tint: '#7FA7D9', draw(g, c) {
    g.box(0, 3, 28, 15, c); g.r(9, 4, 1, 13, shade(c, -0.3)); g.r(18, 4, 1, 13, shade(c, -0.3));
    g.r(7, 9, 1, 2, OL); g.r(11, 9, 1, 2, OL); g.r(20, 9, 1, 2, OL);
    g.box(0, 0, 28, 4, '#E8E3DA'); g.r(14, 1, 8, 2, '#9AA3B0'); g.r(18, 0, 1, 1, OL);
  } },
  { id: 'dining', name: 'Dining table', cat: 'kitchen', price: 250, w: 34, h: 17, place: 'floor', tint: WOOD, draw(g, c) {
    g.box(2, 6, 3, 11, c); g.box(29, 6, 3, 11, c);
    g.box(0, 0, 34, 6, shade(c, 0.15)); g.r(1, 1, 32, 1, shade(c, 0.35)); g.r(11, 2, 12, 3, '#E8A0BF');
  } },
  { id: 'stove', name: 'Stove', cat: 'kitchen', price: 280, w: 22, h: 24, place: 'floor', tint: '#E8E3DA', draw(g, c) {
    g.box(0, 0, 22, 5, shade(c, -0.12)); g.r(3, 2, 2, 1, OL); g.r(8, 2, 2, 1, OL); g.r(13, 2, 2, 1, OL);
    g.box(0, 4, 22, 20, c); g.ell(6, 6, 3, 1, '#2B2B2B'); g.ell(16, 6, 3, 1, '#2B2B2B');
    g.r(5, 9, 12, 1, '#9AA3B0'); g.box(2, 10, 18, 11, '#2B2B2B'); g.r(4, 12, 14, 6, '#6E3B1F'); g.r(5, 13, 4, 1, '#FF9500');
  } },
  { id: 'fridge', name: 'Fridge', cat: 'kitchen', price: 300, w: 18, h: 34, place: 'floor', tint: '#F4F1EA', draw(g, c) {
    g.box(0, 0, 18, 34, c); g.r(1, 12, 16, 1, shade(c, -0.35));
    g.r(14, 4, 1, 6, '#9AA3B0'); g.r(14, 15, 1, 8, '#9AA3B0');
    g.r(4, 4, 2, 2, '#E2545C'); g.r(7, 6, 2, 2, '#7FB3D5'); g.box(3, 16, 5, 6, '#F2D16B'); g.r(4, 18, 3, 1, shade('#F2D16B', -0.4));
  } },
];
const ITEMS = Object.fromEntries(CATALOG.map(i => [i.id, i]));

// Sprites are drawn small and shown bigger in the room: dw × dh is an item's size in room pixels.
// Furniture gets the biggest boost so beds, sofas and big plants feel life-sized next to the walls.
const PLACE_SCALE = { floor: 1.6, rug: 1.6, wall: 1.3, small: 1.3 };
for (const def of CATALOG) {
  const k = def.scale || PLACE_SCALE[def.place];
  def.dw = Math.round(def.w * k); def.dh = Math.round(def.h * k);
}

const CATEGORIES = [
  ['small', 'Little things'], ['furniture', 'Furniture'], ['beds', 'Beds'],
  ['wall', 'Walls & windows'], ['clothes', 'Clothes'], ['rugs', 'Rugs'],
  ['pets', 'Pets & plushies'], ['kitchen', 'Kitchen'],
];

/* ---------- floors & wallpaper ---------- */

const FLOORS = [
  { id: 'planks', name: 'Planks', price: 0 },
  { id: 'wide', name: 'Wide planks', price: 60 },
  { id: 'carpet', name: 'Carpet', price: 80 },
  { id: 'tiles', name: 'Checker tiles', price: 120 },
  { id: 'parquet', name: 'Parquet', price: 150 },
];
const WALLPAPERS = [
  { id: 'plain', name: 'Plain', price: 0 },
  { id: 'stripes', name: 'Stripes', price: 60 },
  { id: 'dots', name: 'Polka dots', price: 80 },
  { id: 'hearts', name: 'Hearts', price: 120 },
  { id: 'stars', name: 'Stars', price: 140 },
  { id: 'panel', name: 'Wood panels', price: 180 },
];
const FLOOR_COLORS = [
  ['Oak', '#B98A5E'], ['Honey', '#D9A066'], ['Birch', '#E3C9A0'], ['Walnut', '#7A4E33'],
  ['Cherry', '#9C4A3A'], ['Ebony', '#4A3A33'], ['Grey wash', '#A8A39A'], ['Rose', '#D9A3AE'],
];
const WALL_COLORS = [
  ['Cream', '#EFE6D8'], ['Blush', '#F1E3EC'], ['Lilac', '#E2DCF0'], ['Sky', '#DCE9F2'],
  ['Mint', '#DDEEE3'], ['Butter', '#F5EBC4'], ['Sage', '#B9C9AE'], ['Night', '#3A3F5C'],
];
const TINTS = ['#E2545C', '#F7A8C4', '#E8A33D', '#F2D16B', '#7BC67E', '#7FB3D5', '#5B7DB1', '#B39DDB', '#F4F1EA', '#6E6E78', '#8A5A38', '#2B2B2B'];

function drawWallpaper(g, id, c, x0 = 0, y0 = 0, w = ROOM_W, h = WALL) {
  g.r(x0, y0, w, h, c);
  const d = shade(c, -0.08);
  if (id === 'stripes') for (let x = 0; x < w; x += 10) g.r(x0 + x, y0, 5, h, d);
  if (id === 'dots') for (let y = 4, j = 0; y < h - 6; y += 8, j++) for (let x = (j % 2) * 5 + 2; x < w - 1; x += 10) g.r(x0 + x, y0 + y, 2, 2, shade(c, -0.14));
  if (id === 'hearts') for (let y = 4, j = 0; y < h - 9; y += 12, j++) for (let x = (j % 2) * 9 + 3; x < w - 5; x += 18) g.heart(x0 + x, y0 + y, shade(c, -0.12));
  if (id === 'stars') for (let y = 3, j = 0; y < h - 8; y += 11, j++) for (let x = (j % 2) * 8 + 4; x < w - 3; x += 16) g.star(x0 + x, y0 + y, c === '#3A3F5C' || rgb(c)[0] < 100 ? '#F2D16B' : shade(c, -0.15));
  if (id === 'panel') {
    const top = Math.round(h * 0.5);
    g.r(x0, y0 + top, w, h - top, shade(c, -0.16));
    g.r(x0, y0 + top - 2, w, 2, shade(c, -0.32));
    for (let x = 3; x < w - 14; x += 20) { g.r(x0 + x, y0 + top + 3, 16, 1, shade(c, -0.3)); g.r(x0 + x, y0 + top + 4, 1, h - top - 10, shade(c, -0.3)); }
  }
}

function drawFloor(g, id, c, x0 = 0, y0 = WALL, w = ROOM_W, h = ROOM_H - WALL) {
  g.r(x0, y0, w, h, c);
  const seam = shade(c, -0.3);
  if (id === 'planks' || id === 'wide') {
    const rowH = id === 'wide' ? 12 : 8, len = id === 'wide' ? 50 : 32;
    for (let y = 0, row = 0; y < h; y += rowH, row++) {
      for (let x = -((row * 13) % len); x < w; x += len) {
        const tone = [0, -0.05, 0.05, -0.09][hash(x + 500, row) % 4];
        g.r(x0 + Math.max(0, x), y0 + y, Math.min(len, w - Math.max(0, x)) - (x < 0 ? -x : 0), Math.min(rowH, h - y), shade(c, tone));
        if (x > 0) g.r(x0 + x, y0 + y, 1, Math.min(rowH, h - y), seam);
        const gx = x + 6 + hash(x, row) % 18;
        if (gx > 0 && gx < w - 6) g.r(x0 + gx, y0 + y + 3, 5, 1, shade(c, -0.12));
      }
      g.r(x0, y0 + y, w, 1, seam);
    }
  } else if (id === 'parquet') {
    for (let y = 0, row = 0; y < h; y += 5, row++)
      for (let x = 0, col = 0; x < w; x += 10, col++) {
        g.r(x0 + x, y0 + y, 10, Math.min(5, h - y), shade(c, (col + row) % 2 ? 0.08 : -0.08));
        g.r(x0 + x + 9, y0 + y, 1, Math.min(5, h - y), seam);
        g.r(x0 + x, y0 + y, 10, 1, shade(c, -0.2));
      }
  } else if (id === 'tiles') {
    for (let y = 0, row = 0; y < h; y += 10, row++)
      for (let x = 0, col = 0; x < w; x += 10, col++) if ((col + row) % 2) g.r(x0 + x, y0 + y, 10, Math.min(10, h - y), shade(c, 0.45));
  } else if (id === 'carpet') {
    for (let i = 0; i < w * h / 6; i++) {
      const hx = hash(i, 11);
      g.r(x0 + hx % w, y0 + (hx >> 9) % h, 1, 1, shade(c, i % 2 ? 0.1 : -0.1));
    }
  }
}

function drawRoomBg(ctx, room) {
  const g = pen(ctx);
  drawWallpaper(g, room.wall, room.wallColor);
  g.r(0, WALL - 5, ROOM_W, 5, shade(room.wallColor, -0.3));
  g.r(0, WALL - 5, ROOM_W, 1, shade(room.wallColor, -0.45));
  g.r(0, WALL - 3, ROOM_W, 1, shade(room.wallColor, -0.15));
  drawFloor(g, room.floor, room.floorColor);
  g.r(0, WALL, ROOM_W, 1, shade(room.floorColor, -0.5));
}

/* ---------- sprites, layering, whole-room renders ---------- */

const spriteCache = new Map();
function renderSprite(itemId, color) {
  const def = ITEMS[itemId];
  if (!def) return null;
  const key = itemId + '|' + (color || def.tint || '');
  let cv = spriteCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = def.w; cv.height = def.h;
    def.draw(pen(cv.getContext('2d')), color || def.tint);
    spriteCache.set(key, cv);
  }
  return cv;
}

// Rugs lie lowest, then wall things, then floor furniture by how far forward its feet are, then small things.
function zOf(inst) {
  const def = ITEMS[inst.item];
  if (!def) return 0;
  const feet = Math.round(inst.y + def.dh);
  return { rug: 1, wall: 2, floor: 10 + feet, small: 300 + feet }[def.place];
}

function renderRoom(ctx, room, items) {
  drawRoomBg(ctx, room);
  for (const inst of [...items].sort((a, b) => zOf(a) - zOf(b))) {
    const sp = renderSprite(inst.item, inst.color);
    if (!sp) continue;
    const def = ITEMS[inst.item];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (inst.flip) { ctx.translate(Math.round(inst.x) * 2 + def.dw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(sp, Math.round(inst.x), Math.round(inst.y), def.dw, def.dh);
    ctx.restore();
  }
}

// Where an item may stand: wall things on the wall, furniture with its feet on the floor.
function clampPos(itemId, x, y) {
  const def = ITEMS[itemId];
  const cl = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  x = cl(x, 0, ROOM_W - def.dw);
  if (def.place === 'wall') y = cl(y, 1, Math.max(1, WALL - 4 - def.dh));
  else if (def.place === 'rug') y = cl(y, WALL + 2, ROOM_H - def.dh);
  else if (def.place === 'floor') y = cl(y, Math.max(0, WALL + 8 - def.dh), ROOM_H - def.dh);
  else y = cl(y, 1, ROOM_H - def.dh);
  return [x, y];
}
function defaultPos(itemId) {
  const def = ITEMS[itemId];
  const x = (ROOM_W - def.dw) / 2;
  const y = def.place === 'wall' ? (WALL - 4 - def.dh) / 2 : def.place === 'rug' ? 100 - def.dh / 2 : 112 - def.dh;
  return clampPos(itemId, x, y);
}

/* ---------- the house outside ---------- */

const HOUSE_W = 220, STOREY_H = 136, ROOF_H = 64, GROUND_H = 22;

function drawRoof(ctx, color) {
  const g = pen(ctx);
  g.box(152, 6, 14, 30, '#B5523B'); g.r(150, 4, 18, 4, '#8E3B2A');
  for (let y = 10; y < 34; y += 4) g.r(153, y, 12, 1, '#8E3B2A');
  for (let y = 8; y < ROOF_H; y++) {
    const half = Math.round((y - 8) / (ROOF_H - 8) * 112);
    const row = Math.floor((y - 8) / 5);
    g.r(110 - half, y, half * 2, 1, shade(color, row % 2 ? -0.08 : 0.04));
    if ((y - 8) % 5 === 0) g.r(110 - half, y, half * 2, 1, shade(color, -0.3));
    g.r(110 - half - 1, y, 2, 1, OL); g.r(110 + half - 1, y, 2, 1, OL);
  }
  g.r(0, ROOF_H - 2, HOUSE_W, 2, OL);
  g.disc(110, 40, 8, OL); g.disc(110, 40, 7, '#F4F1EA'); g.disc(110, 40, 5, '#4B4592');
  g.r(105, 40, 11, 1, '#F4F1EA'); g.r(110, 35, 1, 11, '#F4F1EA'); g.r(107, 37, 1, 1, '#FFFFFF');
}

function drawStorey(ctx, room, items, outside) {
  const g = pen(ctx);
  g.r(0, 0, HOUSE_W, STOREY_H, outside);
  for (const x of [0, HOUSE_W - 10]) {
    g.r(x, 0, 10, STOREY_H, outside);
    g.r(x, 0, 1, STOREY_H, OL); g.r(x + 9, 0, 1, STOREY_H, OL);
    for (let y = 6; y < STOREY_H; y += 12) g.r(x + 1, y, 8, 1, shade(outside, -0.2));
  }
  const room0 = document.createElement('canvas');
  room0.width = ROOM_W; room0.height = ROOM_H;
  renderRoom(room0.getContext('2d'), room, items);
  ctx.drawImage(room0, 10, 0);
  g.r(0, ROOM_H, HOUSE_W, STOREY_H - ROOM_H, '#6B4226');
  g.r(0, ROOM_H, HOUSE_W, 1, OL); g.r(0, ROOM_H + 2, HOUSE_W, 1, '#8A5A38');
}

function drawGround(ctx) {
  const g = pen(ctx);
  g.r(0, 0, HOUSE_W, GROUND_H, '#9C6B43');
  g.r(0, 0, HOUSE_W, 7, '#7BC67E');
  for (let x = 0; x < HOUSE_W; x += 3) g.r(x, 7, 2, 1 + hash(x, 1) % 2, '#5DAE6E');
  for (let i = 0; i < 18; i++) { const hx = hash(i, 4); g.r(hx % HOUSE_W, 1 + (hx >> 8) % 4, 1, 1, ['#F7A8C4', '#FFD60A', '#FFFFFF'][i % 3]); }
  for (let i = 0; i < 30; i++) { const hx = hash(i, 9); g.r(hx % HOUSE_W, 10 + (hx >> 8) % 10, 2, 1, '#86593A'); }
}

window.InkHouse = {
  ROOM_W, ROOM_H, WALL, HOUSE_W, STOREY_H, ROOF_H, GROUND_H,
  CATALOG, ITEMS, CATEGORIES, FLOORS, WALLPAPERS, FLOOR_COLORS, WALL_COLORS, TINTS,
  shade, pen, renderSprite, renderRoom, drawRoomBg, drawFloor, drawWallpaper, zOf, clampPos, defaultPos,
  drawRoof, drawStorey, drawGround,
};
})();

