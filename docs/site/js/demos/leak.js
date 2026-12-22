// Leak tracing. Each copy hides one tester's pattern: a touch lighter or darker per 12 px cell. The reader compares a
// leaked copy with the original and sees whose pattern is left over. Written for this site; not a client's method.
import { kit } from '../kit.js';

export default function leak(el, live = true) {
  const { doc, on, stop } = kit(el);
  const W = 480, H = 288, C = 12, CX = W / C, CY = H / C;
  const names = ['Amna', 'Bilal', 'Chen', 'Dana'];
  const st = { who: 2, fx: live ? {} : { shrink: 1, compress: 1 }, peek: false };
  const mk = () => { const c = doc.createElement('canvas'); c.width = W; c.height = H; return c; };
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // The picture: made up for this site, nobody's game.
  const orig = mk(), o = orig.getContext('2d', { willReadFrequently: true });
  (() => {
    const r = rng(11), g = o.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d2350'); g.addColorStop(0.55, '#2f7fb0'); g.addColorStop(1, '#b9ecf2'); o.fillStyle = g; o.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { o.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6) + ')'; o.fillRect(r() * W, r() * 130, 1.6, 1.6); }
    for (let k = 0; k < 3; k++) { o.beginPath(); for (let x = 0; x <= W; x += 6) o.lineTo(x, 60 + k * 22 + Math.sin(x / 52 + k * 1.7) * 16); for (let x = W; x >= 0; x -= 6) o.lineTo(x, 104 + k * 20 + Math.sin(x / 60 + k) * 14); o.fillStyle = ['rgba(120,255,226,.17)', 'rgba(120,200,255,.16)', 'rgba(190,170,255,.13)'][k]; o.fill(); }
    o.fillStyle = '#eafcff'; o.beginPath(); o.arc(372, 58, 22, 0, 7); o.fill();
    const ridge = (y, amp, col, seed) => { const q = rng(seed); let yy = y; o.beginPath(); o.moveTo(0, H); for (let x = 0; x <= W + 24; x += 24) { yy = y - q() * amp; o.lineTo(x, yy); } o.lineTo(W, H); o.closePath(); o.fillStyle = col; o.fill(); };
    ridge(170, 66, '#3b6f9f', 5); ridge(206, 54, '#27507f', 8); ridge(240, 34, '#d6f3f7', 21);
    o.fillStyle = '#122a55'; o.beginPath(); o.moveTo(210, 226); o.lineTo(216, 112); o.lineTo(232, 78); o.lineTo(248, 112); o.lineTo(254, 226); o.closePath(); o.fill();
    o.fillStyle = '#7ff0ff'; o.fillRect(228, 126, 8, 20); o.fillRect(228, 164, 8, 14); o.beginPath(); o.arc(232, 72, 7, 0, 7); o.fill();
    o.fillStyle = '#f4fdff'; for (let i = 0; i < 9; i++) { const x = r() * W, y = 238 + r() * 34, s = 12 + r() * 26; o.beginPath(); o.moveTo(x, y); o.lineTo(x + s, y - s * 0.5); o.lineTo(x + s * 1.7, y); o.lineTo(x + s, y + 7); o.closePath(); o.fill(); }
    o.fillStyle = '#0b1c3f'; o.fillRect(286, 214, 7, 22); o.beginPath(); o.arc(289.5, 209, 6, 0, 7); o.fill();
  })();
  const base = o.getImageData(0, 0, W, H).data;
  // One hidden pattern per tester: every 12 px cell gets a touch lighter or darker.
  const pats = names.map((_, i) => { const r = rng(900 + i * 77); return Float32Array.from({ length: CX * CY }, () => (r() < 0.5 ? -1 : 1)); });
  const cells = (d) => { const a = new Float32Array(CX * CY); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; a[((y / C) | 0) * CX + ((x / C) | 0)] += d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114; } return a.map((n) => n / (C * C)); };
  const baseCells = cells(base);
  el.innerHTML = '<div class="lk"><div class="lk__pic"><canvas width="' + W + '" height="' + H + '" role="img" aria-label="Night scene with an ice tower, marked for one tester"></canvas></div><div class="lk__side">'
    + (live ? '<div class="ctl"><p class="q" id="lk-who">Who leaks it?</p><div class="s-chips" role="group" aria-labelledby="lk-who">' + names.map((n, i) => '<button type="button" class="s-chip" data-who="' + i + '">' + n + '</button>').join('') + '</div></div><div class="ctl"><p class="q" id="lk-fx">Now try to hide it</p><div class="s-chips" role="group" aria-labelledby="lk-fx">' + [['shrink', 'Shrink'], ['compress', 'Compress'], ['colour', 'Recolour'], ['crop', 'Crop']].map((f) => '<button type="button" class="s-chip" data-fx="' + f[0] + '">' + f[1] + '</button>').join('') + '<button type="button" class="s-chip" data-peek="1">Show the mark</button></div></div>' : '')
    + '<div><p class="verdict heading" role="status"></p><ul class="bars">' + names.map((n) => '<li><span>' + n + '</span><i><b></b></i><em></em></li>').join('') + '</ul></div></div></div>';
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), tmp = mk(), t = tmp.getContext('2d', { willReadFrequently: true });
  let run = 0;
  const jpeg = (c, q) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(c); im.src = c.toDataURL('image/jpeg', q); });
  async function draw() {
    const me = ++run, id = t.createImageData(W, H), p = pats[st.who];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, m = 2 * p[((y / C) | 0) * CX + ((x / C) | 0)]; for (let c = 0; c < 3; c++) id.data[k + c] = base[k + c] + m; id.data[k + 3] = 255; }
    t.putImageData(id, 0, 0);
    let src = tmp;
    if (st.fx.colour) { const c = mk(), q = c.getContext('2d'); q.filter = 'contrast(.8) brightness(1.12) sepia(.45)'; q.drawImage(src, 0, 0); src = c; }
    if (st.fx.shrink) { const s = doc.createElement('canvas'); s.width = W * 0.3; s.height = H * 0.3; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, s.width, s.height); src = s; }
    if (st.fx.compress) src = await jpeg(src, 0.35);
    if (me !== run) return;
    cx.imageSmoothingQuality = 'high'; cx.clearRect(0, 0, W, H);
    const box = st.fx.crop ? [132, 60, 216, 168] : [0, 0, W, H];
    cx.save(); cx.beginPath(); cx.rect(...box); cx.clip(); cx.drawImage(src, 0, 0, W, H); cx.restore();
    // Read it back: compare with the original, then see whose pattern fits what is left over.
    const got = cells(cx.getImageData(0, 0, W, H).data), ins = [];
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) if (i * C >= box[0] && (i + 1) * C <= box[0] + box[2] && j * C >= box[1] && (j + 1) * C <= box[1] + box[3]) ins.push(j * CX + i);
    let sx = 0, sy = 0, sxx = 0, sxy = 0; ins.forEach((k) => { sx += baseCells[k]; sy += got[k]; sxx += baseCells[k] ** 2; sxy += baseCells[k] * got[k]; });
    const n = ins.length, g = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - g * sx) / n, res = ins.map((k) => got[k] - g * baseCells[k] - b), len = Math.sqrt(res.reduce((a, r) => a + r * r, 0)) || 1;
    const fit = pats.map((q) => Math.max(0, ins.reduce((a, k, i) => a + res[i] * q[k], 0) / (len * Math.sqrt(n))));
    const top = fit.indexOf(Math.max(...fit));
    el.querySelectorAll('.bars li').forEach((li, i) => { li.dataset.on = i === top ? 'yes' : 'no'; li.querySelector('b').style.transform = 'scaleX(' + fit[i].toFixed(3) + ')'; li.querySelector('em').textContent = Math.round(fit[i] * 100) + '%'; });
    el.querySelector('.verdict').textContent = fit[top] > 0.2 ? 'It was ' + names[top] + "'s copy" : 'Too little left to be sure';
    if (st.peek) { const d = cx.getImageData(0, 0, W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (!d.data[k + 3]) continue; const m = p[((j / C) | 0) * CX + ((i / C) | 0)] * 46; for (let c = 0; c < 3; c++) d.data[k + c] = d.data[k + c] * 0.55 + 90 + m; } cx.putImageData(d, 0, 0); }
    el.querySelectorAll('[data-who]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.who === st.who)));
    el.querySelectorAll('[data-fx]').forEach((x) => x.setAttribute('aria-pressed', String(!!st.fx[x.dataset.fx])));
    const pk = el.querySelector('[data-peek]'); if (pk) pk.setAttribute('aria-pressed', String(st.peek));
  }
  on(el, 'click', (e) => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.who) st.who = +x.dataset.who; if (x.dataset.fx) st.fx[x.dataset.fx] = st.fx[x.dataset.fx] ? 0 : 1; if (x.dataset.peek) st.peek = !st.peek; draw(); });
  draw();
  return stop;
}
