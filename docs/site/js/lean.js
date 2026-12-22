// The emblem in Frozen: it leans as one piece when the pointer, a finger or the scrolling moves, then rests.
// Its glint and drift at the start are CSS. In Live, emblem.js moves its pieces instead.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Returns a function that stands the emblem up straight, for when Live takes over. */
export function lean(emblem, screen) {
  const el = emblem.querySelector('.lean'), at = { x: 0, y: 0, r: 0 }, to = { x: 0, y: 0, r: 0 }, speed = { x: 0, y: 0, r: 0 };
  let frame = 0, last = 0, seen = false, top = scrollY;
  const awake = () => seen && !calm.matches && document.documentElement.dataset.theme?.startsWith('frozen');
  function step(now) {
    const dt = Math.min(2, (now - last) / 16.7 || 1); last = now; frame = 0;
    let moves = false;
    to.r *= 0.9 ** dt;
    for (const k of ['x', 'y', 'r']) {
      speed[k] = (speed[k] + (to[k] - at[k]) * 0.05 * dt) * 0.84 ** dt; at[k] += speed[k] * dt;
      if (Math.abs(speed[k]) > 0.01 || Math.abs(to[k] - at[k]) > 0.05) moves = true;
    }
    if (moves && awake()) { el.style.transform = `perspective(900px) rotateX(${at.y.toFixed(2)}deg) rotateY(${at.x.toFixed(2)}deg) rotate(${at.r.toFixed(2)}deg)`; frame = requestAnimationFrame(step); }
    else if (!awake()) rest();
  }
  const wake = () => { if (!frame && awake()) { last = performance.now(); frame = requestAnimationFrame(step); } };
  addEventListener('pointermove', (e) => {
    const box = screen.getBoundingClientRect(), over = e.clientY > box.top && e.clientY < box.bottom;
    to.x = over ? (e.clientX / innerWidth - 0.5) * 34 : 0; to.y = over ? (0.5 - e.clientY / innerHeight) * 26 : 0; wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { to.x = to.y = 0; wake(); });
  // Only reads how far the page went. It never holds the scrolling up.
  addEventListener('scroll', () => { to.r = Math.max(-16, Math.min(16, to.r + (scrollY - top) * 0.06)); top = scrollY; wake(); }, { passive: true });
  const rest = () => { cancelAnimationFrame(frame); frame = 0; for (const k in at) at[k] = to[k] = speed[k] = 0; el.style.transform = ''; };
  calm.addEventListener('change', rest);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(el);
  return rest;
}
