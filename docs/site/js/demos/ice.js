// Living ice. Floes that part around the pointer. Draws only while something moves and the canvas is on screen.
// It is built out of sight before the page changes, so it is only built again for another size or other colours.
import { kit } from '../kit.js';

export default function ice(el, live = true) {
  const { doc, add, on, still, themed, stop } = kit(el);
  if (!live) return;
  const cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv); add(() => cv.remove());
  const c = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, F = [], built = '', raf = 0, seen = true, m = { x: -9999, y: -9999, px: 0, py: 0, on: 0 }, last = 0; add(() => cancelAnimationFrame(raf));
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cut = (poly, px, py, nx, ny) => { const o = [], s = (q) => (q[0] - px) * nx + (q[1] - py) * ny; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], x = s(a), y = s(b); if (x <= 0) o.push(a); if (x * y < 0) { const t = x / (x - y); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  const trace = (g, p, k = 0.2) => { g.beginPath(); p.forEach((a, i) => { const b = p[(i + 1) % p.length], z = p[(i + p.length - 1) % p.length]; const s = [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k], e = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; i ? g.lineTo(...s) : g.moveTo(...s); g.quadraticCurveTo(a[0], a[1], e[0], e[1]); }); g.closePath(); };
  function build() {
    const b = el.getBoundingClientRect(), dark = !!doc.documentElement.dataset.theme?.endsWith('dark'), now = [b.width, b.height, dark].join(); if (!b.width || !b.height || now === built) return; built = now; W = b.width; H = b.height; dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const col = dark ? ['#1c549f', '#123c80', '#5fa3ee', '#071c46'] : ['#e2fdfe', '#b2eff6', '#ffffff', '#5cc5da'];
    seed = 7; const D = W < 700 ? 104 : 158, pts = []; for (let y = -1; y * D * 0.88 < H + D; y++) for (let x = -1; x * D < W + D; x++) pts.push([x * D + (y % 2 ? D / 2 : 0) + (r() - 0.5) * D * 0.62, y * D * 0.88 + (r() - 0.5) * D * 0.55]);
    F = pts.map((p) => { let q = [[p[0] - D * 1.4, p[1] - D * 1.4], [p[0] + D * 1.4, p[1] - D * 1.4], [p[0] + D * 1.4, p[1] + D * 1.4], [p[0] - D * 1.4, p[1] + D * 1.4]]; const gap = 4 + r() * 5;
      pts.forEach((o) => { const dx = o[0] - p[0], dy = o[1] - p[1], d = Math.hypot(dx, dy); if (!d || d > D * 2.6) return; q = cut(q, (p[0] + o[0]) / 2 - dx / d * gap, (p[1] + o[1]) / 2 - dy / d * gap, dx / d, dy / d); });
      if (q.length < 3) return null; const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs) - 8, y0 = Math.min(...ys) - 8, w = Math.max(...xs) - x0 + 10, h2 = Math.max(...ys) - y0 + 16, s = doc.createElement('canvas'); s.width = Math.ceil(w * dpr); s.height = Math.ceil(h2 * dpr); const g = s.getContext('2d'); g.scale(dpr, dpr); g.translate(-x0, -y0);
      g.save(); g.translate(0, 7); trace(g, q); g.fillStyle = col[3]; g.fill(); g.restore(); trace(g, q); const l = g.createLinearGradient(x0, y0, x0 + w * 0.7, y0 + h2); l.addColorStop(0, col[0]); l.addColorStop(1, col[1]); g.fillStyle = l; g.fill(); g.save(); g.clip(); g.globalAlpha = dark ? 0.16 : 0.5; g.strokeStyle = col[2]; g.lineWidth = 1; for (let k = 0; k < 3; k++) { let x = x0 + r() * w, y = y0 + r() * h2; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 3; n++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = dark ? 0.7 : 1; trace(g, q); g.lineWidth = 3; g.stroke(); g.restore();
      return { s, w, h: h2, ox: x0 - p[0], oy: y0 - p[1], x: p[0], y: p[1], dx: 0, dy: 0, a: 0, vx: 0, vy: 0, va: 0, z: 0.5 + r() * 0.9 }; }).filter(Boolean); wake();
  }
  function step(t) {
    const dt = Math.min(2, (t - last) / 16.7 || 1); last = t; let e = 0; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    F.forEach((f) => { const x = f.x - m.x, y = f.y - m.y, d = Math.hypot(x, y) || 1, R = W < 700 ? 170 : 270, k = m.on ? Math.max(0, 1 - d / R) : 0, p = k * k * 46 * f.z, tx = x / d * p + m.px * 16 * f.z, ty = y / d * p + m.py * 12 * f.z, ta = k * 0.16 * (x > 0 ? 1 : -1) * f.z;
      f.vx = (f.vx + (tx - f.dx) * 0.045 * dt) * 0.86; f.vy = (f.vy + (ty - f.dy) * 0.045 * dt) * 0.86; f.va = (f.va + (ta - f.a) * 0.04 * dt) * 0.86; f.dx += f.vx * dt; f.dy += f.vy * dt; f.a += f.va * dt; e += Math.abs(f.vx) + Math.abs(f.vy) + Math.abs(f.va) * 40;
      c.save(); c.translate(f.x + f.dx, f.y + f.dy); c.rotate(f.a); c.drawImage(f.s, f.ox, f.oy, f.w, f.h); c.restore(); });
    raf = seen && e > F.length * 0.01 ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(step); } };
  if (!still) { on(window, 'pointermove', (e) => { const b = cv.getBoundingClientRect(); m.x = e.clientX - b.left; m.y = e.clientY - b.top; m.px = e.clientX / innerWidth * 2 - 1; m.py = e.clientY / innerHeight * 2 - 1; m.on = m.y > -80 && m.y < H + 80 ? 1 : 0; wake(); }, { passive: true }); on(doc.documentElement, 'pointerleave', () => { m.on = 0; m.px = m.py = 0; wake(); }); }
  const io = new IntersectionObserver((x) => { seen = x[0].isIntersecting; wake(); }); io.observe(el); add(() => io.disconnect());
  const ro = new ResizeObserver(build); ro.observe(el); add(() => ro.disconnect()); themed(build);
  return stop;
}
