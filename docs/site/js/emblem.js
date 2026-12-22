// The emblem in Live: its shards drift apart, lean away from the pointer and burst when pressed.
import { kit } from './kit.js';

export default function emblem(button) {
  const { doc, on, add, still, stop } = kit(button), svg = button.querySelector('svg');
  const parts = [...svg.querySelector('[data-pieces]').children].map((el, i) => {
    const [cx, cy] = el.dataset.c.split(' ').map(Number), dx = cx - 626, dy = cy - 626, d = Math.hypot(dx, dy), core = d < 5;
    return { el, cx, cy, d, ux: core ? 0 : dx / d, uy: core ? 0 : dy / d, out: core ? 0 : 22 + d * 0.05, spin: core ? 0 : (i % 2 ? 1 : -1) * (3 + (i * 7) % 5), x: 0, y: 0, vx: 0, vy: 0 };
  });
  let mouse = null, frame = 0;
  const draw = () => parts.forEach((q) => { const far = (q.x * q.ux + q.y * q.uy) / 40; q.el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${(far * q.spin).toFixed(2)} ${q.cx} ${q.cy})`); });
  const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
  const burst = (power) => { parts.forEach((q) => { q.vx += q.ux * power * (0.6 + q.d / 600); q.vy += q.uy * power * (0.6 + q.d / 600); }); wake(); };
  function step() {
    let busy = false;
    for (const q of parts) {
      let fx = (q.ux * q.out - q.x) * 0.045, fy = (q.uy * q.out - q.y) * 0.045;
      if (mouse) { const dx = q.cx + q.x - mouse.x, dy = q.cy + q.y - mouse.y, d = Math.hypot(dx, dy) || 1; if (d < 230) { const s = (1 - d / 230) * 6; fx += dx / d * s; fy += dy / d * s; } }
      q.vx = (q.vx + fx) * 0.86; q.vy = (q.vy + fy) * 0.86; q.x += q.vx; q.y += q.vy;
      if (Math.abs(q.vx) + Math.abs(q.vy) > 0.04) busy = true;
    }
    draw(); frame = 0; if (busy) wake();
  }
  add(() => { cancelAnimationFrame(frame); parts.forEach((q) => q.el.removeAttribute('transform')); });
  if (still) { parts.forEach((q) => { q.x = q.ux * q.out; q.y = q.uy * q.out; }); draw(); return stop; }
  on(doc, 'pointermove', (e) => { const r = svg.getBoundingClientRect(), k = 920 / r.width; mouse = { x: (e.clientX - r.left) * k + 166, y: (e.clientY - r.top) * k + 166 }; wake(); }, { passive: true });
  on(doc.documentElement, 'pointerleave', () => { mouse = null; wake(); });
  on(button, 'click', () => burst(34));
  burst(26);
  return stop;
}
