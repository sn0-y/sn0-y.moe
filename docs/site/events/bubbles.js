// Bubbles under the ice. They rise on their own and give way to the pointer and to scrolling.
export function startBubbles(fell) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.className = 'bubbles'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  let W, H, frame = 0, last = 0, scrolled = scrollY, push = 0, color;
  const pointer = { x: -999, y: -999 };
  const size = () => { const k = Math.min(devicePixelRatio, 1.5); W = innerWidth; H = innerHeight; canvas.width = W * k; canvas.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0); };
  const ink = () => { const s = getComputedStyle(document.documentElement); color = [s.getPropertyValue('--surface'), s.getPropertyValue('--link'), document.documentElement.dataset.theme.endsWith('-dark')]; };
  size(); ink();
  const born = (burst, x = Math.random() * W, y = Math.random() * H) => ({ x, y, r: 2 + Math.random() ** 3 * 17, p: Math.random() * 7, vx: burst ? (Math.random() - 0.5) * 420 : 0, vy: burst ? -Math.random() * 380 : 0, burst });
  const all = Array.from({ length: Math.min(34, W / 34) }, () => born(false));
  const burst = n => { for (let i = 0; i < n; i++) all.push(born(true, W * 0.69 + (Math.random() - 0.5) * 160, 90 + Math.random() * 120)); };
  burst(fell ? 90 : 34);
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    push += (scrollY - scrolled) * 2.2; scrolled = scrollY; push *= 0.86;
    ctx.clearRect(0, 0, W, H);
    for (let i = all.length - 1; i >= 0; i--) {
      const b = all[i], dx = b.x - pointer.x, dy = b.y - pointer.y, near = Math.hypot(dx, dy);
      if (near < 130 && near > 0) { const f = (130 - near) * 9 * dt; b.vx += (dx / near) * f; b.vy += (dy / near) * f; }
      b.vx *= 0.96; b.vy *= 0.96;
      b.x += (b.vx + Math.sin(now / 900 + b.p) * 9) * dt; b.y += (b.vy - 16 - b.r * 3.2 - push * (0.4 + b.r / 14)) * dt;
      if (b.y < -30) { if (b.burst) { all.splice(i, 1); continue; } b.y = H + 20; b.x = Math.random() * W; }
      if (b.y > H + 40) b.y = -20;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7);
      ctx.globalAlpha = color[2] ? 0.14 : 0.3; ctx.fillStyle = color[2] ? color[1] : color[0]; ctx.fill();
      ctx.globalAlpha = color[2] ? 0.5 : 0.55; ctx.strokeStyle = color[1]; ctx.lineWidth = 1; ctx.stroke();
      if (b.r > 5) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.66, 3.6, 4.6); ctx.globalAlpha = 0.9; ctx.strokeStyle = color[2] ? '#fff' : color[0]; ctx.lineWidth = 1.6; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  }
  const wake = () => { cancelAnimationFrame(frame); if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const watch = new MutationObserver(ink); watch.observe(document.documentElement, { attributes: true });
  const gone = new AbortController(), on = { signal: gone.signal, passive: true };
  addEventListener('resize', size, on); document.addEventListener('visibilitychange', wake, on);
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, on);
  wake();
  return () => { cancelAnimationFrame(frame); gone.abort(); watch.disconnect(); canvas.remove(); };
}
