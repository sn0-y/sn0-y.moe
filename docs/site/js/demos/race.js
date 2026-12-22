// Prize draw. One ticket per day checked in, drawn without replacement before anything moves. The race only plays the result out.
import { kit } from '../kit.js';

export default function race(el, live = true) {
  const { doc, add, on, v, still, themed, stop } = kit(el);
  const styles = [['Front runner', 0.7, (f) => 1.35 - 0.6 * f], ['Closer', 0.7, (f) => (f < 0.6 ? 0.8 : 1.45)], ['Stalker', 0.7, (f) => (f < 0.65 ? 0.95 : 1.3)], ['Steady', 0.4, () => 1], ['Wildcard', 1.3, () => 1]];
  const r01 = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  const start = [['Amna', 5], ['Bilal', 2], ['Chen', 7], ['Dana', 1], ['Emir', 4], ['Farah', 6]];
  let days = start.map((p) => p[1]), run = null, raf = 0; const names = start.map((p) => p[0]);
  add(() => cancelAnimationFrame(raf));
  el.innerHTML = '<div class="rc">' + (live ? '<div class="rc__in ctl"><p class="q">Days checked in</p><ul>' + names.map((n, i) => '<li><label for="rc' + i + '">' + n + '</label><input id="rc' + i + '" type="range" min="0" max="7" value="' + days[i] + '" data-i="' + i + '"><output>' + days[i] + '</output></li>').join('') + '</ul></div>' : '') + '<div class="rc__out"><canvas role="img" aria-label="Six carts racing on ice"></canvas><div class="rc__bar">' + (live ? '<button type="button" class="s-button s-button--run label" data-go="1">Start race</button>' : '') + '<p role="status"></p></div></div></div>';
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'), msg = el.querySelector('[role=status]'), go = el.querySelector('[data-go]');
  const cols = ['#4aa8ff', '#ff8a5c', '#59d6a0', '#c08bff', '#ffd05c', '#ff7aa8'];
  let W = 0, H = 0, dpr = 1;
  const size = () => { const b = cv.clientWidth || 600; dpr = Math.min(2, devicePixelRatio || 1); W = b; H = Math.round(Math.max(270, Math.min(330, b * 0.56))); cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; };
  // Weighted draw without replacement: one ticket per day.
  const pick = () => names.map((_, i) => i).filter((i) => days[i] > 0).map((i) => [i, Math.pow(r01(), 1 / days[i])]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  function plan() {
    const order = pick(), T = 8.2;
    return { T, order, in: order.slice().sort((a, b) => a - b), carts: Object.fromEntries(order.map((id, place) => { const s = styles[Math.floor(r01() * 5)], end = T - 1.9 + place * 0.27 + r01() * 0.12, n = 60, v2 = []; let sum = 0, w = 0; for (let k = 0; k < n; k++) { w = w * 0.75 + (r01() - 0.5) * s[1]; const x = Math.max(0.25, s[2](k / n) + w * 0.6); sum += x; v2.push(sum); } return [id, { style: s[0], end, path: v2.map((x) => x / sum) }]; })) };
  }
  const at = (k, t) => { const f = Math.max(0, Math.min(1, t / k.end)) * 60, i = Math.floor(f), a = i ? k.path[i - 1] : 0, b = k.path[Math.min(59, i)]; return i >= 60 ? 1 : a + (b - a) * (f - i); };
  const demo = { in: [0, 1, 2, 3, 4, 5], x: [0.62, 0.41, 0.78, 0.3, 0.55, 0.7] };
  function frame(t) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const ids = run ? run.in : names.map((_, i) => i).filter((i) => days[i] > 0), left = 8, right = W - 46, top = 12, lh = (H - top - 8) / Math.max(1, ids.length), ink = v('--ink'), line = v('--line'), mute = v('--ink-muted');
    const pos = ids.map((id) => (run ? at(run.carts[id], t) : live ? 0 : demo.x[id])), rank = ids.map((_, i) => i).sort((a, b) => pos[b] - pos[a] || (run ? run.order.indexOf(ids[a]) - run.order.indexOf(ids[b]) : 0));
    const L = left + 34, R = right - 4;
    for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? ink : 'transparent'; for (let j = 0; j < 2; j++) if ((k + j) % 2) { c.fillStyle = ink; c.fillRect(right + j * 5, top + k * ((H - top - 8) / 8), 5, (H - top - 8) / 8); } }
    ids.forEach((id, i) => {
      const y = top + lh * i + lh / 2 + 6, x = L + (R - L) * pos[i], done = run && pos[i] >= 1;
      c.strokeStyle = line; c.lineWidth = 2; c.beginPath(); c.moveTo(left, y + 9); c.lineTo(right - 6, y + 9); c.stroke();
      if (run && !done) { const g = c.createLinearGradient(x - 110, 0, x, 0); g.addColorStop(0, cols[id] + '00'); g.addColorStop(1, cols[id]); c.globalAlpha = 0.9; c.fillStyle = g; c.fillRect(Math.max(left, x - 110), y + 5, Math.min(110, x - left), 3); c.globalAlpha = 1; for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(255,255,255,.8)'; const a = (t * 7 + k * 0.7 + id) % 1; c.fillRect(x - 30 - a * 26, y + 6 - a * 12 * (k % 2 ? 1 : 0.5), 2.5, 2.5); } }
      const bob = run && !done ? Math.sin(t * 22 + id) * 0.9 : 0;
      c.save(); c.translate(x, y + bob);
      c.fillStyle = cols[id]; c.beginPath(); c.moveTo(-30, -9); c.lineTo(4, -9); c.quadraticCurveTo(10, -9, 8, -3); c.lineTo(5, 6); c.lineTo(-26, 6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-27, -8, 29, 3); c.fillStyle = ink; [-20, -1].forEach((w) => { c.beginPath(); c.arc(w, 7, 4, 0, 7); c.fill(); });
      c.fillStyle = '#ffe1c4'; c.beginPath(); c.arc(-12, -14, 6, 0, 7); c.fill(); c.fillStyle = cols[id]; c.beginPath(); c.arc(-12, -16, 6, Math.PI, 0); c.fill(); c.restore();
      c.font = '600 13px Geologica, sans-serif'; c.textAlign = pos[i] > 0.5 ? 'right' : 'left'; c.fillStyle = ink; const lab = names[id]; const lx = pos[i] > 0.5 ? x - 40 : x + 18; c.fillText(lab, lx, y - 4);
      if (run && pos[i] < 1 && t > 0.6 && W > 520) { c.font = '400 12px Geologica, sans-serif'; c.fillStyle = mute; const w = c.measureText(lab).width + 14; c.fillText(run.carts[id].style, pos[i] > 0.5 ? lx - w : lx + w, y - 4); }
      if (done || (!run && !live)) { c.textAlign = 'left'; c.font = '700 16px Geologica, sans-serif'; c.fillStyle = ink; c.fillText(String(run ? run.order.indexOf(id) + 1 : rank.indexOf(i) + 1), right + 18, y + 6); }
    });
  }
  let last = 0;
  function loop(now) {
    if (!run) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (run.wait > 0) { run.wait -= dt; msg.textContent = 'The result is already fixed. ' + Math.ceil(Math.max(0.01, run.wait)); frame(0); }
    else { const lead = Math.max(...run.in.map((i) => at(run.carts[i], run.t))), slow = lead > 0.93 && lead < 1 && !run.over; run.t += dt * (slow ? 0.28 : 1); if (lead >= 1 && !run.over) { run.over = true; } msg.textContent = slow ? 'Photo finish' : run.over ? names[run.order[0]] + ' wins' : names[run.in.slice().sort((a, b) => at(run.carts[b], run.t) - at(run.carts[a], run.t))[0]] + ' leads'; frame(run.t); }
    if (run.t < run.T + 0.4) raf = requestAnimationFrame(loop); else { msg.textContent = names[run.order[0]] + ' wins. Second: ' + (names[run.order[1]] || 'nobody') + '.'; go.disabled = false; go.textContent = 'Race again'; frame(run.T + 1); }
  }
  on(el, 'click', (e) => { if (!e.target.closest('[data-go]')) return; if (days.filter(Boolean).length < 2) { msg.textContent = 'At least two people need a day.'; return; }
    cancelAnimationFrame(raf); run = { ...plan(), t: 0, wait: 1.6 }; if (still) { run.t = run.T; run.wait = 0; frame(run.T + 1); msg.textContent = names[run.order[0]] + ' wins.'; go.textContent = 'Draw again'; return; } go.disabled = true; last = performance.now(); raf = requestAnimationFrame(loop); });
  on(el, 'input', (e) => { const i = +e.target.dataset.i; days[i] = +e.target.value; e.target.nextElementSibling.textContent = days[i]; if (!run || run.t >= run.T) { run = null; idle(); frame(0); } });
  const idle = () => { const n = days.reduce((a, b) => a + b, 0); msg.textContent = live ? 'One ticket per day: ' + n + ' tickets in the hat.' : 'Every place is decided before the race starts.'; };
  const ro = new ResizeObserver(() => { size(); if (!run || run.t >= run.T) frame(run ? run.T + 1 : 0); }); ro.observe(cv.parentElement); add(() => ro.disconnect());
  themed(() => { if (!run || run.t >= run.T) frame(run ? run.T + 1 : 0); }); size(); idle(); frame(0); if (doc.fonts) doc.fonts.ready.then(() => { if (el.isConnected && !run) frame(0); });
  return stop;
}
