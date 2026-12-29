import { cast, pick } from './motifs.js';

// What each event draws behind the first screen while Live is on. Every effect gets a stage and returns
// { draw, press, label }. `press` answers a click on the ice and the button under the message.
const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** An eight-pointed star, as two squares. */
const star = (c, x, y, r, turn) => { for (const q of [0, Math.PI / 4]) { c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(x + Math.cos(turn + q + (i * TAU) / 4) * r, y + Math.sin(turn + q + (i * TAU) / 4) * r); c.stroke(); } };
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
/** Pieces that fly out and fade: a firework, confetti. */
function sparks() {
  const all = [];
  return {
    burst(x, y, colors, n = 46, speed = 230) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = speed * rnd(1, 0.35); all.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rnd(1.7, 0.9), color: colors[i % colors.length] }); } },
    draw(c, dt, mirror) {
      for (let i = all.length - 1; i >= 0; i--) {
        const p = all[i]; p.age += dt; if (p.age > p.life) { all.splice(i, 1); continue; }
        p.vx *= 0.975; p.vy = p.vy * 0.975 + 60 * dt; const x = p.x, y = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
        c.globalAlpha = 1 - p.age / p.life; c.strokeStyle = p.color; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - p.vx * 0.03, y - p.vy * 0.03); c.lineTo(p.x, p.y); c.stroke();
        if (mirror) { c.globalAlpha *= 0.3; c.beginPath(); c.moveTo(x, 2 * mirror - y); c.lineTo(p.x + 5, 2 * mirror - p.y + 8); c.stroke(); }
      }
      c.globalAlpha = 1;
    },
  };
}

/** A character's birthday: one large thing of theirs and a few small ones, each moving its own way. */
function birthdayOf({ label, move, main, bit }) {
  return s => {
    const f = [], n = 15, small = Array.from({ length: n }, (_, i) => ({ i, x: 0.4 + pick(i * 3) * 0.62, y: pick(i * 7), r: 9 + pick(i * 5) * 15, v: 0.5 + pick(i * 11) })); let hit = -9;
    return { label, press(x = s.W * 0.71, y = s.H * 0.45) { hit = s.t; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, v = rnd(330, 150); f.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, at: s.t, i }); } if (f.length > 80) f.splice(0, 16); },
      draw(c, t, dt) {
        const mx = s.W * 0.71, my = s.H * 0.45, R = Math.min(s.W * 0.2, s.H * 0.31), age = t - hit, k = age < 1.6 ? Math.sin(Math.min(1, age / 1.6) * Math.PI) : 0, open = ease(t / 1.2);
        for (const q of small) {
          const { i, v, r } = q, far = R * (1.35 + (i % 4) * 0.16); let x = q.x * s.W, y = q.y * s.H, turn = 0, size = 1; const wrap = u => ((u % 1.2) + 1.2) % 1.2 - 0.1;
          if (move === 'rise') { y = wrap(q.y - t * 0.035 * v) * s.H; x += Math.sin(t * v + i) * 16; }
          else if (move === 'fall') { y = wrap(q.y + t * 0.035 * v) * s.H; x += Math.sin(t * v + i) * 34; turn = t * v; }
          else if (move === 'drift') { x = s.W * (0.36 + wrap(q.x + t * 0.014 * v) * 0.6); y += Math.sin(t * 0.7 * v + i) * 30; turn = Math.sin(t * 0.6 + i) * 0.9; }
          else if (move === 'spin') { turn = t * (i % 2 ? 0.6 : -0.6); y += Math.sin(t * v + i) * 10; }
          else if (move === 'orbit') { const a = (i / n) * TAU + t * 0.22; x = mx + Math.cos(a) * far * 1.15; y = my + Math.sin(a) * far; }
          else if (move === 'twinkle') size = 0.55 + 0.45 * Math.sin(t * 1.6 * v + i * 2);
          else if (move === 'strike') { const u = (t * 0.5 * v + i / n) % 1; y = (Math.floor(u * 6) / 6) * s.H * 0.9; size = u > 0.85 ? 0 : 1; }
          else if (move === 'swim') { const a = (i / n) * TAU + t * 0.28 * v; x = mx + Math.cos(a) * far * 1.4; y = my + Math.sin(a * 2) * R * 0.95 + (i % 3 - 1) * 60; turn = Math.atan2(Math.cos(a * 2) * 2 * R * 0.95, -Math.sin(a) * far * 1.4); size = 1.1; }
          else if (move === 'mirror') { const side = i % 2 ? 1 : -1, j = Math.floor(i / 2); x = mx + side * (R * 1.35 + (j % 3) * 46 + Math.sin(t * 0.8 + j) * 14); y = s.H * (0.14 + j * 0.105); turn = side * Math.sin(t * 0.8 + j) * 0.3; }
          else if (move === 'hop') y += -Math.abs(Math.sin(t * 2 * v + i)) * 26;
          const dx = x - s.px, dy = y - s.py, d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - d / 130) * 46; c.save(); c.globalAlpha = 0.85 * open; c.translate(x + (dx / d) * push, y + (dy / d) * push); c.rotate(turn); c.scale(size, size); if (size > 0.02) bit(c, r, i, t); c.restore();
        }
        for (const q of f) { const a = t - q.at; if (a > 1.4) continue; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.97; q.vy = q.vy * 0.97 + 90 * dt; c.save(); c.globalAlpha = 1 - a / 1.4; c.translate(q.x, q.y); c.rotate(a * 3 + q.i); bit(c, 15, q.i, t); c.restore(); }
        const lean = Math.max(-1, Math.min(1, (s.px - mx) / s.W)) * 0.16; c.save(); c.translate(mx, my + (1 - open) * 40); c.rotate(s.px > 0 ? lean : 0); c.globalAlpha = open; main(c, R, t, k); c.restore(); c.globalAlpha = 1;
      } };
  };
}

const makers = {
  'new-year'(s) {
    const f = sparks(); let next = 0.4, sent = 0;
    return { label: 'Send one up', press: (x = rnd(s.W * 0.95, s.W * 0.5), y = rnd(s.H * 0.45, s.H * 0.15)) => f.burst(x, y, s.e, 70, 300),
      draw(c, t, dt) {
        if (t > next && sent < 9) { sent++; next = t + 0.5; this.press(); }
        const ice = s.floor - s.H * 0.075; c.strokeStyle = s.e[1]; c.globalAlpha = 0.5; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, ice); for (let x = 0; x <= s.W; x += 60) c.lineTo(x, ice + Math.sin(x * 3.1) * 7); c.stroke();
        // Last year's date, cracking away under the ice.
        c.globalAlpha = 0.3; c.fillStyle = s.ink; c.font = `700 ${s.H * 0.1}px Geologica`; c.textAlign = 'right'; for (let i = 0; i < 5; i++) { c.save(); c.beginPath(); c.rect(0, ice + 8 + i * s.H * 0.016, s.W, s.H * 0.0145); c.clip(); c.fillText('2026', s.W * 0.95 + ease(t / 6) * (i % 2 ? 26 : -18) * i, s.floor + s.H * 0.005); c.restore(); }
        f.draw(c, dt, ice);
      } };
  },
  'eid-al-fitr'(s) {
    const f = sparks(), lamps = Array.from({ length: 9 }, (_, i) => ({ x: 0.44 + (i + 0.5) / 16.5, l: 0.13 + ((i * 5) % 4) * 0.07, a: 0, v: 0, lit: 1, k: 0.8 + ((i * 3) % 3) * 0.2 }));
    return { label: 'Swing the lanterns', press(x) { lamps.forEach(l => { l.v += x === undefined ? rnd(2, -2) : Math.sign(l.x * s.W - x || 1) * 200 / (120 + Math.abs(l.x * s.W - x)); }); if (x !== undefined) f.burst(x, s.py, [s.e[0], s.e[2]], 24, 150); },
      draw(c, t, dt) {
        const mx = s.W * 0.71, my = s.H * 0.44, r = Math.min(s.W, s.H) * 0.4;
        c.globalAlpha = 0.4 * ease(t / 2); c.fillStyle = s.e[0]; c.beginPath(); c.arc(mx, my, r, 0.6, TAU - 0.6, false); c.arc(mx + r * 0.42, my, r * 0.76, TAU - 0.86, 0.86, true); c.fill(); c.globalAlpha = 1;
        for (const l of lamps) {
          const x = l.x * s.W, y = l.l * s.H; if (Math.abs(s.px - x) < 70 && Math.abs(s.py - y) < 120) l.v += s.dx * 0.02;
          l.v += -l.a * 7 * dt; l.v *= 0.985; l.a += l.v * dt;
          c.save(); c.translate(x, -4); c.rotate(l.a + Math.sin(t * 0.9 + l.x * 9) * 0.03); c.strokeStyle = s.e[0]; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, y); c.stroke(); c.translate(0, y); c.scale(l.k, l.k);
          c.fillStyle = s.e[1]; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.lineTo(17, 13); c.lineTo(-17, 13); c.fill();
          c.fillStyle = s.e[0]; c.globalAlpha = 0.8 + Math.sin(t * 3 + l.x * 20) * 0.15; c.beginPath(); c.moveTo(-17, 15); c.lineTo(17, 15); c.lineTo(12, 48); c.lineTo(-12, 48); c.fill(); c.globalAlpha = 1;
          c.strokeStyle = s.e[1]; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 15); c.lineTo(-4, 48); c.moveTo(6, 15); c.lineTo(4, 48); c.stroke(); c.fillStyle = s.e[1]; c.fillRect(-13, 48, 26, 5); disc(c, 0, 59, 3.5); c.fill(); c.restore();
        }
        f.draw(c, dt);
      } };
  },
  arafah(s) {
    let lean = 0;
    return { draw(c, t, dt) {
      lean += ((s.px / s.W - 0.5) * 0.12 - lean) * dt * 0.6;
      for (let i = 0; i < 7; i++) { const a = -0.42 + i * 0.14 + lean + Math.sin(t * 0.1 + i) * 0.015, w = 0.022 + (i % 3) * 0.014, x = s.W * 0.72, y = -s.H * 0.1, far = s.H * 1.5; const g = c.createLinearGradient(0, 0, 0, s.H); g.addColorStop(0, s.dark ? s.e[0] : s.e[1]); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.globalAlpha = (s.dark ? 0.16 : 0.6) * ease(t / 4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a - w) * far, y + Math.cos(a - w) * far); c.lineTo(x + Math.sin(a + w) * far, y + Math.cos(a + w) * far); c.fill(); }
      c.globalAlpha = 0.45; c.fillStyle = s.e[2]; const h = s.H; c.beginPath(); c.moveTo(s.W * 0.42, h); c.quadraticCurveTo(s.W * 0.66, h * 0.86, s.W * 0.78, h * 0.8); c.quadraticCurveTo(s.W * 0.9, h * 0.87, s.W * 1.05, h * 0.9); c.lineTo(s.W * 1.05, h); c.fill(); c.globalAlpha = 1;
    } };
  },
  'eid-al-adha'(s) {
    const size = 76, waves = [{ x: s.W * 0.72, y: s.H * 0.45, at: 0 }];
    return { label: 'Draw the pattern', press(x = rnd(s.W * 0.9, s.W * 0.4), y = rnd(s.H * 0.8, s.H * 0.2)) { waves.push({ x, y, at: s.t }); if (waves.length > 5) waves.shift(); },
      draw(c, t) {
        c.lineWidth = 1.5;
        for (let gy = 0; gy * size < s.H + size; gy++) for (let gx = 0; gx * size < s.W + size; gx++) {
          const x = gx * size, y = gy * size; let k = 0;
          for (const w of waves) { const d = Math.hypot(x - w.x, y - w.y) / 330, a = t - w.at; k = Math.max(k, ease(a - d) * Math.max(0.0, 1 - Math.max(0, d - 0.9)) * (1 - ease((a - 7) / 5) * 0.65)); }
          const near = Math.max(0, 1 - Math.hypot(x - s.px, y - s.py) / 210); k = Math.max(k * 0.7, near);
          if (k < 0.02) continue; c.globalAlpha = k * 0.7; c.strokeStyle = (gx + gy) % 2 ? s.e[0] : s.e[1]; star(c, x, y, size * 0.5 * (0.5 + k * 0.5), near * 0.8); c.globalAlpha = k * 0.25; disc(c, x, y, size * 0.19); c.stroke();
        }
        c.globalAlpha = 1;
      } };
  },
  'hijri-new-year'(s) {
    let phase = 0.05, want = 0.16;
    return { label: 'Next moon', press() { want += 0.125; },
      draw(c, t, dt) {
        phase += (want + (s.px / s.W - 0.5) * 0.05 - phase) * dt * 1.4; const p = phase % 1, r = Math.min(s.W, s.H) * 0.37, x = s.W * 0.72, y = s.H * 0.42;
        const moon = (cx, cy, R, a, sq = 1) => { c.save(); c.translate(cx, cy); c.scale(1, sq); c.globalAlpha = a * 0.3; c.fillStyle = s.e[1]; disc(c, 0, 0, R); c.fill(); c.globalAlpha = a; c.fillStyle = s.e[0]; c.shadowColor = s.e[1]; c.shadowBlur = s.dark ? 0 : 26; c.beginPath(); const k = Math.cos(p * TAU), right = p < 0.5; c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, !right); c.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, right ? k > 0 : k < 0); c.fill(); c.restore(); };
        moon(x, y, r, s.dark ? 0.6 : 0.85); for (let i = 0; i < 9; i++) { c.save(); c.beginPath(); c.rect(0, s.floor - s.H * 0.07 + i * 9, s.W, 5); c.clip(); moon(x + Math.sin(t * 1.2 + i) * (4 + i * 2), s.floor - s.H * 0.07, r * 0.8, 0.4, 0.3); c.restore(); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - Math.PI / 2, on = i <= Math.floor(phase * 12) % 12; c.globalAlpha = on ? 0.9 : 0.3; c.fillStyle = s.e[2]; disc(c, x + Math.cos(a) * r * 1.16, y + Math.sin(a) * r * 1.16, on ? 5 : 3); c.fill(); } c.globalAlpha = 1;
      } };
  },
  mawlid(s) {
    return { draw(c, t) {
      const x = s.W * 0.72, y = s.H * 0.45, R = Math.min(s.W, s.H) * 0.47, warm = Math.max(0, 1 - Math.hypot(s.px - x, s.py - y) / (R * 1.6));
      c.lineWidth = 2;
      for (let ring = 0; ring < 6; ring++) { const k = ease(t / 2.4 - ring * 0.28); if (!k) continue; const n = 16, rr = R * (0.3 + ring * 0.14); c.strokeStyle = ring % 2 ? s.e[1] : s.e[0]; c.globalAlpha = k * (0.62 + warm * 0.38); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (ring % 2 ? TAU / n / 2 : 0); c.beginPath(); c.moveTo(x + Math.cos(a - 0.196) * rr, y + Math.sin(a - 0.196) * rr); c.quadraticCurveTo(x + Math.cos(a) * rr * (1 + 0.32 * k), y + Math.sin(a) * rr * (1 + 0.32 * k), x + Math.cos(a + 0.196) * rr, y + Math.sin(a + 0.196) * rr); c.stroke(); } }
      c.globalAlpha = 1;
    } };
  },
  'flag-day'(s) {
    let wind = 1;
    return { label: 'Raise a breeze', press() { wind = 3; },
      draw(c, t, dt) {
        wind += (1 - wind) * dt * 0.7; const x0 = s.W * 0.5, w = s.W * 0.47, y0 = s.H * 0.18, h = Math.min(s.H * 0.56, w * 0.56), n = 90, hoist = w * 0.25;
        const lift = u => Math.sin(u * 7 - t * 2.4 * Math.sqrt(wind)) * 15 * u * wind ** 0.6 + Math.exp(-(((x0 + u * w - s.px) / 110) ** 2)) * Math.max(-26, Math.min(26, s.py - y0 - h / 2)) * 0.35;
        const strip = (from, to, a, b, color) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i <= n; i++) { const u = from + ((to - from) * i) / n; c.lineTo(x0 + u * w, y0 + a * h + lift(u)); } for (let i = n; i >= 0; i--) { const u = from + ((to - from) * i) / n; c.lineTo(x0 + u * w, y0 + b * h + lift(u)); } c.fill(); };
        c.globalAlpha = 0.72; const q = hoist / w; strip(q, 1, 0, 1 / 3, s.e[0]); strip(q, 1, 1 / 3, 2 / 3, s.e[1]); strip(q, 1, 2 / 3, 1, s.e[2]); strip(0, q, 0, 1, s.e[3]);
        for (let i = 0; i < 40; i++) { const u = i / 40, shade = Math.cos(u * 7 - t * 2.4 * Math.sqrt(wind)) * u; c.globalAlpha = Math.abs(shade) * 0.16; strip(u, u + 1 / 40, 0, 1, shade > 0 ? '#ffffff' : '#000000'); } c.globalAlpha = 1;
      } };
  },
  // Nothing moves today. One line of still water.
  commemoration(s) { return { once: true, draw(c) { c.strokeStyle = s.e[0]; c.globalAlpha = 0.6; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, s.H * 0.86); c.lineTo(s.W, s.H * 0.86); c.stroke(); c.globalAlpha = 1; } }; },
  'national-day'(s) {
    const f = sparks(); let start = 0, done = false;
    return { label: 'Bring the seven together', press() { start = s.t; done = false; },
      draw(c, t, dt) {
        const cx = s.W * 0.71, cy = s.H * 0.44, k = ease((t - start) / 3.2), colors = [s.e[0], s.e[1], s.e[2]];
        for (let i = 0; i < 7; i++) { const side = i / 6, sx = -40 + side * (s.W + 80), sy = s.H * (1.02 - Math.sin(side * Math.PI) * 0.02), bend = (s.px / s.W - 0.5) * 80; c.strokeStyle = colors[i % 3]; c.lineCap = 'round';
          for (const [wide, a] of [[11, 0.24], [4, 0.95]]) { c.lineWidth = wide; c.globalAlpha = a; c.beginPath(); for (let j = 0; j <= 50 * k; j++) { const u = j / 50, v = 1 - u; c.lineTo(v * v * sx + 2 * u * v * (sx * 0.4 + cx * 0.6 + bend) + u * u * cx + Math.sin(u * 9 - t * 2 + i) * 9 * v, v * v * sy + 2 * u * v * s.H * 0.86 + u * u * cy); } c.stroke(); }
          if (k > 0.99) { const u = (t * 0.32 + i / 7) % 1, v = 1 - u; c.globalAlpha = 1; c.fillStyle = colors[i % 3]; disc(c, v * v * sx + 2 * u * v * (sx * 0.4 + cx * 0.6 + bend) + u * u * cx + Math.sin(u * 9 - t * 2 + i) * 9 * v, v * v * sy + 2 * u * v * s.H * 0.86 + u * u * cy, 5.5); c.fill(); } }
        if (k > 0.99 && !done) { done = true; f.burst(cx, cy, colors, 150, 430); } f.draw(c, dt); c.globalAlpha = 1;
      } };
  },
  'star-rail'(s) {
    const stars = Array.from({ length: 80 }, () => ({ x: rnd(), y: rnd(), r: rnd(2.6, 0.7) })); let stop = 0.35, at = 0;
    return { label: 'Next stop', press() { stop += 0.25; },
      draw(c, t, dt) {
        at += Math.min(stop - at, dt * 0.22); const rail = u => [s.W * (u * 1.1 - 0.05), s.H * (0.785 - ease((u - 0.36) / 0.75) ** 1.6 * 0.5)];
        stars.forEach((q, i) => { const x = q.x * s.W, y = q.y * s.H, d = Math.hypot(x - s.px, y - s.py); c.globalAlpha = 0.5 + Math.sin(t * 2 + i) * 0.3; c.fillStyle = s.dark ? s.e[2] : s.e[1]; disc(c, x, y, q.r); c.fill(); if (d < 190) stars.slice(i + 1).forEach(o => { const X = o.x * s.W, Y = o.y * s.H; if (Math.hypot(X - s.px, Y - s.py) < 190) { c.globalAlpha = (1 - d / 190) * 0.6; c.strokeStyle = s.e[0]; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); } }); });
        c.strokeStyle = s.e[0]; c.globalAlpha = 0.85; for (const o of [-8, 8]) { c.lineWidth = 2; c.beginPath(); for (let u = 0; u <= 1; u += 0.02) { const [x, y] = rail(u); c.lineTo(x, y + o); } c.stroke(); }
        c.lineWidth = 1.5; c.globalAlpha = 0.5; for (let u = 0; u < 1; u += 0.018) { const [x, y] = rail(u); c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y + 12); c.stroke(); }
        c.globalAlpha = 1; for (let i = 0; i < 5; i++) { const u = (at - i * 0.042) % 1; if (u < 0) continue; const [x, y] = rail(u), [X, Y] = rail(u + 0.01); c.save(); c.translate(x, y - 17); c.rotate(Math.atan2(Y - y, X - x)); c.fillStyle = i ? s.e[1] : s.e[0]; c.beginPath(); c.roundRect(-s.W * 0.019, -13, s.W * 0.038, 25, i ? 5 : [5, 16, 5, 5]); c.fill(); c.fillStyle = s.e[2]; for (let w = -1; w < 2; w++) c.fillRect(w * s.W * 0.011 - 4, -6, 8, 8); c.restore(); }
      } };
  },
  'wuthering-waves'(s) {
    const waves = [], shards = Array.from({ length: 26 }, () => ({ x: rnd(1, 0.45), y: rnd(0.84, 0.04), r: rnd(18, 5), a: rnd(TAU) })); let next = 0;
    return { label: 'Send a wave', press(x = s.W * 0.71, y = s.H * 0.44) { waves.push({ x, y, at: s.t }); },
      draw(c, t) {
        if (t > next) { next = t + 3.4; this.press(); } while (waves[0] && t - waves[0].at > 4) waves.shift();
        for (const w of waves) { const a = t - w.at; for (let i = 0; i < 7; i++) { const r = a * 260 - i * 17; if (r < 4) continue; c.strokeStyle = i % 3 ? s.e[1] : s.e[0]; c.lineWidth = i % 3 ? 1.2 : 2.6; c.globalAlpha = Math.max(0, 1 - a / 4) * 0.8; c.beginPath(); for (let q = 0; q <= 120; q++) { const g = (q / 120) * TAU, k = r + Math.sin(g * 24 + t * 8) * (i === 3 ? 10 : 2); c.lineTo(w.x + Math.cos(g) * k, w.y + Math.sin(g) * k); } c.stroke(); } }
        for (const q of shards) { let x = q.x * s.W, y = q.y * s.H + Math.sin(t * 0.6 + q.a) * 9; for (const w of waves) { const d = Math.hypot(x - w.x, y - w.y) || 1, hit = Math.exp(-(((d - (t - w.at) * 260) / 60) ** 2)); x += ((x - w.x) / d) * hit * 34; y += ((y - w.y) / d) * hit * 34; } c.save(); c.translate(x, y); c.rotate(q.a + t * 0.12); c.globalAlpha = 0.5; c.fillStyle = q.r > 11 ? s.e[1] : s.e[0]; c.beginPath(); c.moveTo(-q.r, 0); c.lineTo(0, -q.r * 0.45); c.lineTo(q.r * 1.3, 0); c.lineTo(0, q.r * 0.45); c.fill(); c.restore(); } c.globalAlpha = 1;
      } };
  },
  zenless(s) {
    const tags = []; let channel = 0, flip = -9;
    return { label: 'Change the channel', press(x, y) { if (x === undefined) { channel++; flip = s.t; } else tags.push({ x, y, at: s.t, a: rnd(0.5, -0.5), k: tags.length % 3 }); if (tags.length > 9) tags.shift(); },
      draw(c, t) {
        const x = s.W * 0.71, y = s.H * 0.45, w = Math.min(s.W * 0.42, 620), h = w * 0.72, col = [s.e[0], s.e[1], s.e[3]][channel % 3];
        c.globalAlpha = 0.95; c.fillStyle = s.e[2]; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 36); c.fill(); c.strokeStyle = s.e[2]; c.lineWidth = 8; c.beginPath(); c.moveTo(x - 90, y - h / 2 - 74); c.lineTo(x, y - h / 2); c.lineTo(x + 66, y - h / 2 - 90); c.stroke();
        c.save(); c.beginPath(); c.roundRect(x - w / 2 + 20, y - h / 2 + 20, w - 40, h - 40, 24); c.clip(); c.globalAlpha = 1; c.fillStyle = col; c.fillRect(x - w / 2, y - h / 2, w, h);
        c.fillStyle = s.e[2]; for (let j = 0; j < 26; j++) for (let i = 0; i < 36; i++) { const X = x - w / 2 + (i + (j % 2) / 2) * (w / 34), Y = y - h / 2 + j * (h / 24), d = Math.hypot(X - s.px, Y - s.py); c.globalAlpha = 0.5; disc(c, X, Y, Math.max(0.8, (j / 26) * 5 + (d < 120 ? (1 - d / 120) * 7 : 0))); c.fill(); }
        const noise = 1 - ease((t - flip) / 0.7); if (noise > 0.02) { for (let i = 0; i < 60; i++) { c.globalAlpha = noise; c.fillStyle = i % 2 ? '#fff' : s.e[2]; c.fillRect(x - w / 2 + rnd(w), y - h / 2 + rnd(h), rnd(120, 20), rnd(8, 2)); } }
        c.globalAlpha = 0.18; c.fillStyle = '#fff'; c.fillRect(x - w / 2, y - h / 2 + ((t * 70) % (h + 60)) - 60, w, 46); c.globalAlpha = 0.16; c.fillStyle = '#000'; for (let l = 0; l < h; l += 5) c.fillRect(x - w / 2, y - h / 2 + l, w, 2); c.restore();
        for (const g of tags) { const k = ease((t - g.at) * 4); c.save(); c.translate(g.x, g.y); c.rotate(g.a); c.scale(k, k); c.globalAlpha = 0.9; c.strokeStyle = [s.e[1], s.e[3], s.e[2]][g.k]; c.lineWidth = 11; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); if (g.k === 0) { c.moveTo(-38, -24); c.lineTo(34, -24); c.lineTo(-34, 26); c.lineTo(38, 26); } else if (g.k === 1) { for (let i = 0; i <= 5; i++) c.lineTo(Math.cos(i * TAU * 0.4 - 1.57) * 36, Math.sin(i * TAU * 0.4 - 1.57) * 36); } else { c.moveTo(-30, -26); c.lineTo(30, 26); c.moveTo(30, -26); c.lineTo(-30, 26); } c.stroke(); c.restore(); } c.globalAlpha = 1;
      } };
  },
  birthday(s) {
    const f = sparks(), candles = Array.from({ length: 5 }, (_, i) => ({ i, lit: true })), place = i => [s.W * 0.71 + (i - 2) * Math.min(76, s.W * 0.062), s.H * (s.small ? 0.465 : 0.52)];
    const out = q => { q.lit = false; const n = candles.filter(k => k.lit).length; s.say(n ? `${n} ${n === 1 ? 'candle' : 'candles'} to go.` : 'All out. Thank you! Have some cake.'); if (!n) { for (let i = 0; i < 4; i++) f.burst(s.W * (0.5 + i * 0.13), s.H * 0.35, s.e, 60, 380); setTimeout(() => candles.forEach(k => { k.lit = true; }), 6000); } };
    return { label: 'Blow out a candle', press(x) { const lit = candles.filter(q => q.lit); if (x === undefined) { if (lit[0]) out(lit[0]); return; } const hit = lit.find(q => Math.abs(place(q.i)[0] - x) < 42 && Math.abs(place(q.i)[1] - 20 - s.py) < 110); if (hit) out(hit); },
      draw(c, t, dt) {
        const cx = s.W * 0.71, top = s.H * (s.small ? 0.505 : 0.56), w = Math.min(470, s.W * 0.4); c.globalAlpha = 1;
        const tier = (y, W, h, a, b) => { c.fillStyle = a; c.beginPath(); c.roundRect(cx - W / 2, y, W, h, 16); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(cx - W / 2, y + 16); c.arcTo(cx - W / 2, y, cx - W / 2 + 16, y, 16); c.lineTo(cx + W / 2 - 16, y); c.arcTo(cx + W / 2, y, cx + W / 2, y + 16, 16); const n = 11; for (let i = n; i >= 0; i--) { const X = cx - W / 2 + (W * i) / n; c.quadraticCurveTo(X + W / n / 2, y + 34 + ((i * 7) % 4) * 11, X, y + 24); } c.fill(); };
        tier(top + 84, w, 104, s.e[1], s.e[0]); tier(top, w * 0.78, 90, s.e[2], '#fff');
        for (const q of candles) { const [x, y] = place(q.i); c.fillStyle = s.e[q.i % 2 ? 3 : 0]; c.fillRect(x - 6, y - 26, 12, 56); if (q.lit) { const wind = Math.max(-1, Math.min(1, s.dx / 30)) * Math.max(0, 1 - Math.abs(s.px - x) / 120), sway = Math.sin(t * 7 + q.i) * 3 + wind * 16; c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(x - 9, y - 36); c.quadraticCurveTo(x - 10, y - 54, x + sway, y - 72); c.quadraticCurveTo(x + 12, y - 52, x + 9, y - 36); c.quadraticCurveTo(x, y - 27, x - 9, y - 36); c.fill(); c.fillStyle = '#fff3c4'; disc(c, x, y - 38, 5); c.fill(); } }
        f.draw(c, dt);
      } };
  },
  miku(s) {
    let found = 0, beat = 0; const f = sparks(), make = () => ({ x: rnd(0.98, 0.45), y: rnd(1.1, 0.12), v: rnd(26, 10), r: rnd(40, 20) }), notes = Array.from({ length: 13 }, make);
    const take = q => { found = Math.min(39, found + 1); f.burst(q.x * s.W, q.y * s.H, s.e, 18, 170); Object.assign(q, make(), { y: 1.1 }); s.say(found < 39 ? `${found} of 39 found.` : '39! Thank you for finding every one.'); if (found === 39) for (let i = 0; i < 5; i++) f.burst(rnd(s.W), rnd(s.H * 0.7), s.e, 60, 400); };
    return { label: 'Catch a 39', press(x, y) { beat = 1; const q = x === undefined ? notes[found % notes.length] : notes.find(n => Math.hypot(n.x * s.W - x, n.y * s.H - y) < 48); if (q) take(q); },
      draw(c, t, dt) {
        beat *= 0.95; const n = Math.ceil(s.W / 22); for (let i = 0; i < n; i++) { const x = i * 22, near = Math.exp(-(((x - s.px) / 120) ** 2)), v = (Math.sin(t * 3.2 + i * 0.7) * Math.sin(t * 1.7 + i * 0.23) + 1) / 2, h = s.H * (0.02 + v * 0.03 + near * 0.025 + beat * 0.015); c.globalAlpha = 0.75; for (let y = 0; y < h; y += 8) { c.fillStyle = y > h - 8 ? s.e[1] : s.e[0]; c.fillRect(x + 2, s.floor - y - 7, 17, 6); } }
        for (const side of [0.55, 0.88]) for (let k = 0; k < 3; k++) { c.strokeStyle = s.e[0]; c.globalAlpha = 0.5 - k * 0.12; c.lineWidth = 26 - k * 7; c.lineCap = 'round'; c.beginPath(); for (let u = 0; u <= 1; u += 0.05) c.lineTo(s.W * side + Math.sin(u * 4 - t * 1.1 + k * 0.3) * 46 * u + (s.px / s.W - 0.5) * 50 * u, s.H * (0.02 + u * 0.72)); c.stroke(); }
        c.textAlign = 'center'; for (const q of notes) { q.y -= (q.v * dt) / s.H; if (q.y < -0.06) Object.assign(q, make(), { y: 1.08 }); c.globalAlpha = 0.95; c.font = `700 ${q.r}px Geologica`; c.fillStyle = s.dark ? s.e[2] : s.e[1]; c.fillText('39', q.x * s.W + Math.sin(t + q.v) * 12, q.y * s.H + q.r / 3); } f.draw(c, dt); c.globalAlpha = 1;
      } };
  },
  programmers(s) {
    const lit = new Array(256).fill(0); let bug = 77, hop = 0, row = 0; const f = sparks();
    const geo = () => { const g = Math.min(s.W * 0.46, s.H * 0.8) / 16; return [s.W * 0.71 - g * 8, s.H * 0.46 - g * 8, g]; };
    const light = i => { if (i === bug) { bug = Math.floor(rnd(256)); s.say('That one is the bug. It moved.'); return; } if (lit[i]) return; lit[i] = s.t || 0.01; const n = lit.filter(Boolean).length; if (n % 16 === 0 || n > 250) s.say(n === 256 ? '256 of 256. Ship it.' : `${n} of 256 lit.`); if (n === 256) { f.burst(s.W * 0.71, s.H * 0.45, s.e, 200, 460); setTimeout(() => lit.fill(0), 5000); } };
    return { label: 'Light a row', press(x) { if (x !== undefined) return; for (let i = 0; i < 16; i++) { if (row * 16 + i === bug) bug = (bug + 16) % 256; light(row * 16 + i); } row = (row + 1) % 16; },
      draw(c, t, dt) {
        const [x0, y0, g] = geo(), gx = Math.floor((s.px - x0) / g), gy = Math.floor((s.py - y0) / g); if (gx >= 0 && gx < 16 && gy >= 0 && gy < 16) light(gy * 16 + gx);
        if (t > hop) { hop = t + 0.8; const to = bug + [1, -1, 16, -16][Math.floor(rnd(4))]; if (to >= 0 && to < 256) { lit[bug] = 0; bug = to; } }
        for (let i = 0; i < 256; i++) { const x = x0 + (i % 16) * g, y = y0 + Math.floor(i / 16) * g, k = lit[i] ? ease((t - lit[i]) * 4) : 0; c.globalAlpha = 0.28 + k * 0.62; c.fillStyle = i === bug ? '#d8324a' : k ? s.e[(i * 7 + Math.floor(i / 16)) % 3] : s.link; const pad = g * (0.3 - k * 0.22); c.beginPath(); c.roundRect(x + pad, y + pad, g - pad * 2, g - pad * 2, 3); c.globalAlpha = i === bug ? 1 : c.globalAlpha; c.fill(); }
        f.draw(c, dt); c.globalAlpha = 1;
      } };
  },
  genshin(s) {
    const f = sparks(), orbs = s.e.map((color, i) => ({ color, i, x: 0, y: 0, vx: 0, vy: 0 })), rings = []; let pair = 0;
    const react = (a, b) => { const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; f.burst(x, y, [a.color, b.color], 50, 300); rings.push({ x, y, at: s.t, c: [a.color, b.color] }); };
    return { label: 'Mix two elements', press(x, y) { if (x === undefined) { react(orbs[pair % 7], orbs[(pair + 3) % 7]); pair++; } else for (const o of orbs) { const d = Math.hypot(o.x - x, o.y - y) || 1; o.vx += ((x - o.x) / d) * 420; o.vy += ((y - o.y) / d) * 420; } },
      draw(c, t, dt) {
        const cx = s.W * 0.71, cy = s.H * 0.45, R = Math.min(s.W * 0.23, s.H * 0.37);
        for (const o of orbs) { const a = (o.i / 7) * TAU + t * 0.25, tx = cx + Math.cos(a) * R, ty = cy + Math.sin(a) * R; if (!o.x) { o.x = tx; o.y = ty; } const d = Math.hypot(o.x - s.px, o.y - s.py); if (d < 120) { o.vx += (s.px - o.x) * dt * 14; o.vy += (s.py - o.y) * dt * 14; } o.vx += (tx - o.x) * dt * 9; o.vy += (ty - o.y) * dt * 9; o.vx *= 0.94; o.vy *= 0.94; o.x += o.vx * dt; o.y += o.vy * dt; }
        for (const a of orbs) for (const b of orbs) if (a.i < b.i && Math.hypot(a.x - b.x, a.y - b.y) < 46) { react(a, b); a.vx = (a.x - b.x) * 16; b.vx = -a.vx; a.vy = (a.y - b.y) * 16 - 60; b.vy = -a.vy; a.x += 26; b.x -= 26; }
        for (const r of rings) { const k = (t - r.at) / 1.2; if (k < 1) r.c.forEach((q, i) => { c.globalAlpha = 1 - k; c.strokeStyle = q; c.lineWidth = 9 * (1 - k) + 1; disc(c, r.x, r.y, ease(k) * (150 + i * 44)); c.stroke(); }); }
        c.globalAlpha = 0.4; c.strokeStyle = s.link; c.lineWidth = 1; disc(c, cx, cy, R); c.stroke(); for (const o of orbs) { c.globalAlpha = 0.28; c.fillStyle = o.color; disc(c, o.x, o.y, 34 + Math.sin(t * 2 + o.i) * 3); c.fill(); c.globalAlpha = 1; disc(c, o.x, o.y, 20); c.fill(); c.fillStyle = '#fff'; c.globalAlpha = 0.6; disc(c, o.x - 6, o.y - 7, 5); c.fill(); } f.draw(c, dt); c.globalAlpha = 1;
      } };
  },
  strinova(s) {
    const root = document.documentElement, sheets = Array.from({ length: 15 }, (_, i) => ({ x: rnd(1, 0.36), y: rnd(), w: rnd(150, 60), a: rnd(TAU), v: rnd(0.8, 0.3), c: i % 3 })); let flat = 0;
    return { label: 'Turn to paper', press(x) { if (x !== undefined) { flat = 1; return; } const on = root.toggleAttribute('data-paper'); if (on) root.dataset.paper = ''; flat = 1; s.say(on ? 'Paper. Hard to hit from the side.' : 'Back in three dimensions.'); },
      draw(c, t, dt) { flat *= 0.985; for (const q of sheets) { const near = Math.max(0, 1 - Math.hypot(q.x * s.W - s.px, q.y * s.H - s.py) / 260); q.a += dt * (q.v + near * 5 + flat * 4); const k = Math.cos(q.a), y = ((q.y + t * 0.012 * q.v) % 1.15) * s.H - 40; c.save(); c.translate(q.x * s.W, y); c.rotate(-0.24); c.transform(Math.abs(k) + 0.02, k * 0.18, 0, 1, 0, 0); const low = Math.min(1, Math.max(0, (0.8 - y / s.H) / 0.12)); c.globalAlpha = 0.85 * low; c.fillStyle = q.c === 0 ? s.e[0] : q.c === 1 ? s.e[1] : s.e[2]; c.fillRect(-q.w / 2, -q.w * 0.68, q.w, q.w * 1.36); c.globalAlpha = 0.35 * low; c.strokeStyle = s.ink; c.lineWidth = 1.5; c.strokeRect(-q.w / 2, -q.w * 0.68, q.w, q.w * 1.36); c.restore(); } c.globalAlpha = 1; } };
  },
};

for (const [id, motif] of Object.entries(cast)) makers[id] = birthdayOf(motif);

export function startEffect(event, hero, status) {
  if (!hero) return { stop() {} };
  const root = document.documentElement, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  canvas.className = 'day-canvas'; canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas);
  const s = { W: 0, H: 0, px: -999, py: -999, dx: 0, t: 0, e: event.e, say: text => { if (status) status.textContent = text; } };
  let small, zoom;
  const size = () => { const k = Math.min(devicePixelRatio, 1.5); small = s.small = innerWidth < 768; zoom = small ? 0.66 : 1; s.W = innerWidth / zoom; s.H = innerHeight / zoom; s.floor = s.H * (small ? 1.16 : 1); canvas.width = innerWidth * k; canvas.height = innerHeight * k; c.setTransform(k * zoom, 0, 0, k * zoom, 0, 0); };
  const ink = () => { const css = getComputedStyle(root); s.ink = css.getPropertyValue('--ink'); s.link = css.getPropertyValue('--link'); s.dark = root.dataset.theme.endsWith('-dark'); s.e = (!s.dark && event.light) || event.e; };
  size(); ink();
  const effect = makers[event.id](s); let frame = 0, last = 0, seen = true;
  // On a phone the drawing sits behind the emblem, not beside the words.
  const paint = dt => { c.clearRect(0, 0, s.W, s.H); c.save(); if (small) { c.translate(s.W * -0.21, s.H * -0.16); } effect.draw(c, s.t, dt); c.restore(); };
  const still = calm || effect.once;
  const draw = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; s.t += dt; paint(dt); s.dx *= 0.8; frame = requestAnimationFrame(draw); };
  const wake = () => { cancelAnimationFrame(frame); if (still) { s.t = 6; paint(0.016); return; } if (seen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }); view.observe(canvas);
  const watch = new MutationObserver(() => { ink(); if (still) wake(); }); watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const gone = new AbortController(), on = { signal: gone.signal, passive: true };
  const shift = e => [e.clientX / zoom + (small ? s.W * 0.21 : 0), (e.clientY + scrollY) / zoom + (small ? s.H * 0.16 : 0)];
  addEventListener('resize', () => { size(); wake(); }, on); document.addEventListener('visibilitychange', wake, on);
  addEventListener('pointermove', e => { const [x, y] = shift(e); s.dx = x - s.px; s.px = x; s.py = y; }, on);
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return; [s.px, s.py] = shift(e); if (!still) effect.press?.(s.px, s.py); }, on);
  return { label: calm && event.id !== 'strinova' ? '' : effect.label, press: () => { effect.press(); hero.scrollIntoView({ block: 'start' }); }, stop() { cancelAnimationFrame(frame); view.disconnect(); watch.disconnect(); gone.abort(); canvas.remove(); } };
}
