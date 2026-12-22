// The sheets under the ice in Live. Each one moves aside for the pointer and rocks when the page scrolls, then rests.
// That they pass at their own speed while the page scrolls is CSS, so this never touches the scrolling.
import { kit } from './kit.js';

export default function deep(el) {
  const { doc, on, add, still, stop } = kit(el);
  if (still) return stop;
  const sheets = [...el.querySelectorAll('.sheet')].map((sheet, i) => {
    const near = 1.4 - parseFloat(getComputedStyle(sheet).getPropertyValue('--d'));
    return { sheet, near, way: i % 2 ? 1 : -1, seen: false, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, cx: 0, cy: 0, reach: 1 };
  });
  let frame = 0, last = 0, mouse = null, rock = 0, top = scrollY;
  const measure = () => { const base = el.getBoundingClientRect().top + scrollY; sheets.forEach((s) => { s.cx = s.sheet.offsetLeft + s.sheet.offsetWidth / 2; s.cy = base + s.sheet.offsetTop + s.sheet.offsetHeight / 2; s.reach = s.sheet.offsetWidth * 0.85; }); };
  function step(now) {
    const dt = Math.min(2, (now - last) / 16.7 || 1), drag = 0.9 ** dt; last = now; frame = 0; rock *= 0.9 ** dt;
    let busy = Math.abs(rock) > 0.01;
    for (const s of sheets) {
      if (!s.seen) continue;
      let tx = 0, ty = 0, ta = rock * s.way * s.near;
      if (mouse) {
        const dx = s.cx - mouse.x, dy = s.cy - mouse.y - scrollY, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / s.reach);
        tx = (dx / d * k * 95 - mouse.lean * 36) * s.near; ty = dy / d * k * 75 * s.near; ta += k * 5 * Math.sign(dx) * s.near;
      }
      s.vx = (s.vx + (tx - s.x) * 0.018 * dt) * drag; s.vy = (s.vy + (ty - s.y) * 0.018 * dt) * drag; s.va = (s.va + (ta - s.a) * 0.02 * dt) * drag;
      s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt;
      if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.va) * 8 > 0.03) busy = true;
      s.sheet.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${s.a.toFixed(2)}deg)`;
    }
    if (busy) wake();
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
  on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; mouse = { x: e.clientX, y: e.clientY, lean: e.clientX / innerWidth * 2 - 1 }; wake(); }, { passive: true });
  on(doc.documentElement, 'pointerleave', () => { mouse = null; wake(); });
  on(window, 'scroll', () => { rock = Math.max(-5, Math.min(5, rock + (scrollY - top) * 0.012)); top = scrollY; wake(); }, { passive: true });
  const io = new IntersectionObserver((list) => { list.forEach((x) => { sheets.find((s) => s.sheet === x.target).seen = x.isIntersecting; }); wake(); });
  sheets.forEach((s) => io.observe(s.sheet)); add(() => io.disconnect());
  const ro = new ResizeObserver(measure); ro.observe(el); add(() => ro.disconnect());
  add(() => { cancelAnimationFrame(frame); sheets.forEach((s) => { s.sheet.style.transform = ''; }); });
  return stop;
}
