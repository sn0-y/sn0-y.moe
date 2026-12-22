// Honeypot. A trap channel, and a perceptual hash (32 x 32 grey, 64 lowest frequencies, one bit each) that still matches a changed picture.
// Both pictures are drawn here. The scam is made up.
import { kit } from '../kit.js';

export default function honeypot(el, live = true) {
  const { doc, on, stop } = kit(el);
  const W = 320, H = 200, LIMIT = 10;
  const st = { pic: 'scam', where: 'general', fx: live ? {} : { shrink: 1, colour: 1 }, sent: !live };
  const mk = (w, h2) => { const c = doc.createElement('canvas'); c.width = w; c.height = h2; return c; };
  const scam = mk(W, H), nice = mk(W, H);
  (() => { const g = scam.getContext('2d'), l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#1b1036'); l.addColorStop(1, '#5a2a9c'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(250, 88, 46, 0, 7); g.fill(); g.fillStyle = '#c98f12'; g.beginPath(); g.arc(250, 88, 34, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.fillRect(244, 66, 12, 44);
    g.fillStyle = '#fff'; g.font = '800 34px Geologica, sans-serif'; g.fillText('FREE', 22, 62); g.fillText('COINS', 22, 98); g.font = '500 14px Geologica, sans-serif'; g.fillText('Today only. Enter code', 22, 124);
    g.fillStyle = '#2ee6a0'; g.fillRect(22, 144, 150, 34); g.fillStyle = '#0a2b1e'; g.font = '700 16px Geologica, sans-serif'; g.fillText('CLAIM NOW', 50, 167);
    const n = nice.getContext('2d'); n.fillStyle = '#bfeaf2'; n.fillRect(0, 0, W, H); n.fillStyle = '#eefcff'; n.fillRect(0, 132, W, 68); n.fillStyle = '#7fb9d6'; n.beginPath(); n.moveTo(0, 134); n.lineTo(70, 60); n.lineTo(120, 112); n.lineTo(190, 40); n.lineTo(320, 134); n.fill();
    n.fillStyle = '#12233f'; n.beginPath(); n.ellipse(96, 140, 26, 38, 0, 0, 7); n.fill(); n.fillStyle = '#fff'; n.beginPath(); n.ellipse(96, 150, 17, 27, 0, 0, 7); n.fill(); n.fillStyle = '#ff9f43'; n.beginPath(); n.moveTo(88, 122); n.lineTo(104, 122); n.lineTo(96, 131); n.fill(); n.fillStyle = '#fff'; n.fillRect(86, 110, 5, 5); n.fillRect(101, 110, 5, 5); })();
  // Perceptual hash: shrink to 32 x 32 grey, keep the 64 lowest frequencies, one bit each.
  const N = 32, cos = Array.from({ length: 9 }, (_, u) => Array.from({ length: N }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / 64)));
  const hash = (c) => { const s = mk(N, N), q = s.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; const half = mk(128, 128), hq = half.getContext('2d'); hq.imageSmoothingQuality = 'high'; hq.drawImage(c, 0, 0, 128, 128); q.drawImage(half, 0, 0, N, N);
    const d = q.getImageData(0, 0, N, N).data, g = Array.from({ length: N * N }, (_, i) => d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114), f = [];
    for (let a = 1; a < 9; a++) for (let b = 1; b < 9; b++) { let t = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t += g[y * N + x] * cos[a][y] * cos[b][x]; f.push(t); }
    const m = [...f].sort((a, b) => a - b), mid = (m[31] + m[32]) / 2; return f.map((n) => (n > mid ? 1 : 0)); };
  const known = hash(scam);
  const rooms = [['general', 'general'], ['trap', 'do-not-post-here']];
  el.innerHTML = '<div class="hp"><div class="hp__l"><canvas width="' + W + '" height="' + H + '" role="img"></canvas>'
    + (live ? '<div class="ctl"><p class="q" id="hp-p">A hacked account posts</p><div class="s-chips" role="group" aria-labelledby="hp-p"><button type="button" class="s-chip" data-pic="scam">A known scam</button><button type="button" class="s-chip" data-pic="nice">A normal picture</button></div></div><div class="ctl"><p class="q" id="hp-f">Try to disguise it</p><div class="s-chips" role="group" aria-labelledby="hp-f">' + [['shrink', 'Shrink'], ['colour', 'Recolour'], ['blur', 'Blur'], ['scribble', 'Scribble'], ['crop', 'Crop'], ['flip', 'Mirror']].map((f) => '<button type="button" class="s-chip" data-fx="' + f[0] + '">' + f[1] + '</button>').join('') + '</div></div><div class="ctl"><p class="q" id="hp-w">Where?</p><div class="s-chips" role="group" aria-labelledby="hp-w">' + rooms.map((r) => '<button type="button" class="s-chip" data-room="' + r[0] + '"># ' + r[1] + '</button>').join('') + '</div></div>' : '')
    + '</div><div class="hp__r"><div class="hp__grids"><div><p class="q">Known scam</p><div class="bits" data-g="a" aria-hidden="true"></div></div><div><p class="q">This picture</p><div class="bits" data-g="b" aria-hidden="true"></div></div></div><p class="hp__d"></p><p class="verdict heading" role="status"></p><ul class="hp__log"></ul></div></div>';
  const cv = el.querySelector('canvas'), c = cv.getContext('2d');
  const ga = el.querySelector('[data-g=a]'), gb = el.querySelector('[data-g=b]');
  ga.innerHTML = gb.innerHTML = '<i></i>'.repeat(64);
  known.forEach((b, i) => { ga.children[i].dataset.v = b; });
  function draw() {
    const src = st.pic === 'scam' ? scam : nice, f = st.fx; let s = src;
    if (f.shrink) { const q = mk(80, 50); q.getContext('2d').drawImage(s, 0, 0, 80, 50); s = q; }
    const pre = []; if (f.colour) pre.push('hue-rotate(80deg) contrast(.85)'); if (f.blur) pre.push('blur(3px)');
    c.save(); c.clearRect(0, 0, W, H); c.filter = pre.join(' ') || 'none'; if (f.flip) { c.translate(W, 0); c.scale(-1, 1); }
    const k = f.crop ? 0.14 : 0; c.drawImage(s, s.width * k, s.height * k, s.width * (1 - 2 * k), s.height * (1 - 2 * k), 0, 0, W, H); c.restore();
    if (f.scribble) { c.strokeStyle = '#ff4d6d'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, 170); c.bezierCurveTo(120, 60, 170, 210, 290, 40); c.stroke(); }
    const got = hash(cv), d = got.reduce((a, b, i) => a + (b !== known[i] ? 1 : 0), 0);
    got.forEach((b, i) => { gb.children[i].dataset.v = b; gb.children[i].dataset.x = b !== known[i] ? 'yes' : 'no'; });
    const trap = st.where === 'trap', hit = d <= LIMIT;
    cv.setAttribute('aria-label', st.pic === 'scam' ? 'Made-up scam picture offering free coins' : 'Drawing of a penguin on ice');
    el.querySelector('.hp__d').innerHTML = '<strong>' + d + '</strong> of 64 squares differ. ' + (hit ? 'Close enough to be the same picture.' : 'Too different to be the known scam.');
    el.querySelector('.verdict').textContent = trap ? 'Caught by the trap channel' : hit ? 'Caught by its picture' : st.pic === 'nice' ? 'Left alone' : 'Slipped past the picture check';
    el.querySelector('.hp__log').innerHTML = (trap ? ['No real member posts there, so anything in it is suspect', 'Message deleted, account muted, staff told'] : hit ? ['Message deleted in every channel it was posted to', 'Account muted, staff told'] : st.pic === 'nice' ? ['The message stays up'] : ['That is why there is a trap channel too. Try posting it there']).map((l) => '<li>' + l + '</li>').join('');
    el.querySelectorAll('[data-pic]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pic === st.pic)));
    el.querySelectorAll('[data-fx]').forEach((x) => x.setAttribute('aria-pressed', String(!!f[x.dataset.fx])));
    el.querySelectorAll('[data-room]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.room === st.where)));
  }
  on(el, 'click', (e) => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.pic) st.pic = x.dataset.pic; if (x.dataset.fx) st.fx[x.dataset.fx] = st.fx[x.dataset.fx] ? 0 : 1; if (x.dataset.room) st.where = x.dataset.room; draw(); });
  draw(); if (doc.fonts) doc.fonts.ready.then(() => { if (el.isConnected) draw(); });
  return stop;
}
