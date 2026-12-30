// The things each character is known for, drawn from scratch. None of it traces or copies a game's artwork.
// Every motif draws around 0,0 with a radius r. t is the time in seconds, k how far it has opened (0 to 1).
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const out = x => 1 - (1 - clamp(x)) ** 3;
export const io = x => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
export const back = x => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
/** The same "random" number for the same n, so a scene looks the same each time. */
export const pick = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

export const path = (c, points, close = true) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
export const shape = (c, color, points) => { c.fillStyle = color; path(c, points); c.fill(); };
export const disc = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
export const ring = (c, color, x, y, r, w) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.stroke(); };
export const at = (c, x, y, turn, size, fn) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); fn(); c.restore(); };

export const star = (c, color, r, points = 4, waist = 0.32) => shape(c, color, Array.from({ length: points * 2 }, (_, i) => { const a = (i / (points * 2)) * TAU - TAU / 4, q = i % 2 ? r * waist : r; return [Math.cos(a) * q, Math.sin(a) * q]; }));
export const petal = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.1, r * 0.1, -r * 0.7, -r, 0, -r * 0.62); c.bezierCurveTo(r * 0.7, -r, r * 1.1, r * 0.1, 0, r); c.fill(); };
export const drop = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, -r * 1.3); c.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.85, 0, r * 0.75, r * 0.45); c.arc(0, r * 0.45, r * 0.75, 0, Math.PI); c.bezierCurveTo(-r * 0.85, 0, -r * 0.3, -r * 0.5, 0, -r * 1.3); c.fill(); };
export const feather = (c, color, r, vein = 'rgba(0,0,0,.18)') => { c.fillStyle = color; c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 0.42, r * 0.3, -r * 0.34, -r * 0.7, 0, -r); c.bezierCurveTo(r * 0.3, -r * 0.6, r * 0.32, r * 0.4, 0, r); c.fill(); c.strokeStyle = vein; c.lineWidth = r * 0.035; c.beginPath(); c.moveTo(0, r * 1.15); c.quadraticCurveTo(r * 0.05, 0, 0, -r * 0.8); c.stroke(); };
export const note = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.ellipse(-r * 0.35, r * 0.65, r * 0.4, r * 0.28, -0.4, 0, TAU); c.fill(); c.fillRect(-r * 0.05, -r * 0.8, r * 0.14, r * 1.45); shape(c, color, [[-r * 0.05, -r * 0.9], [r * 0.7, -r * 0.45], [r * 0.7, -r * 0.05], [-r * 0.05, -r * 0.5]]); };
export const bolt = (c, color, r) => shape(c, color, [[r * 0.15, -r], [-r * 0.55, r * 0.15], [-r * 0.05, r * 0.12], [-r * 0.2, r], [r * 0.55, -r * 0.25], [r * 0.05, -r * 0.2], [r * 0.4, -r]]);
export const flame = (c, r, t, a = '#4f8dff', b = '#d8ecff') => { const sway = Math.sin(t * 6) * r * 0.22; for (const [q, color] of [[1, a], [0.52, b]]) { c.fillStyle = color; c.beginPath(); c.moveTo(sway * q, -r * 1.35 * q); c.bezierCurveTo(r * 0.5 * q, -r * 0.5 * q, r * 0.95 * q, r * 0.1 * q, 0, r * 0.75); c.bezierCurveTo(-r * 0.95 * q, r * 0.1 * q, -r * 0.35 * q, -r * 0.4 * q, sway * q, -r * 1.35 * q); c.fill(); } };
export const paw = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.ellipse(0, r * 0.35, r * 0.55, r * 0.45, 0, 0, TAU); c.fill(); for (const [x, y] of [[-0.68, -0.18], [-0.25, -0.58], [0.25, -0.58], [0.68, -0.18]]) { c.beginPath(); c.ellipse(x * r, y * r, r * 0.2, r * 0.27, x * 0.5, 0, TAU); c.fill(); } };

export function gear(c, color, r, teeth, turn, hole) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < teeth * 4; i++) { const a = turn + (i / (teeth * 4)) * TAU, q = i % 4 < 2 ? r : r * 0.84; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.moveTo(r * 0.3, 0); c.arc(0, 0, r * 0.3, 0, TAU, true); c.fill('evenodd');
  if (hole) for (let i = 0; i < 5; i++) disc(c, hole, Math.cos(turn + (i / 5) * TAU) * r * 0.57, Math.sin(turn + (i / 5) * TAU) * r * 0.57, r * 0.12);
}

export function hat(c, r) {
  c.fillStyle = '#0f226b'; c.beginPath(); c.ellipse(0, r * 0.52, r * 1.12, r * 0.27, 0, 0, TAU); c.fill(); c.fillStyle = '#2446b5'; c.beginPath(); c.ellipse(0, r * 0.47, r * 1.1, r * 0.23, 0, 0, TAU); c.fill();
  c.fillStyle = '#17308f'; c.beginPath(); c.moveTo(-r * 0.6, r * 0.45); c.quadraticCurveTo(-r * 0.46, -r * 0.3, -r * 0.66, -r); c.lineTo(r * 0.66, -r); c.quadraticCurveTo(r * 0.46, -r * 0.3, r * 0.6, r * 0.45); c.quadraticCurveTo(0, r * 0.68, -r * 0.6, r * 0.45); c.fill();
  c.fillStyle = '#3d64dd'; c.beginPath(); c.ellipse(0, -r, r * 0.66, r * 0.15, 0, 0, TAU); c.fill();
  c.fillStyle = '#e9c46a'; c.beginPath(); c.moveTo(-r * 0.535, r * 0.16); c.quadraticCurveTo(0, r * 0.36, r * 0.535, r * 0.16); c.lineTo(r * 0.6, r * 0.45); c.quadraticCurveTo(0, r * 0.68, -r * 0.6, r * 0.45); c.fill();
  at(c, r * 0.34, r * 0.2, 0.1, 1, () => { drop(c, '#8fd3ff', r * 0.26); drop(c, '#eaf8ff', r * 0.11); });
}
export function parasol(c, r, t, k = 1) {
  const n = 8, q = r * (0.12 + 0.88 * k);
  for (let i = 0; i < n; i++) {
    const a = t + (i / n) * TAU, b = a + TAU / n, m = (a + b) / 2;
    c.fillStyle = i % 2 ? '#23242e' : '#f2c84b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.quadraticCurveTo(Math.cos(m) * q * 0.86, Math.sin(m) * q * 0.86, Math.cos(b) * q, Math.sin(b) * q); c.fill();
    c.strokeStyle = '#fff6d8'; c.lineWidth = r * 0.02; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.stroke(); disc(c, '#fff6d8', Math.cos(a) * q, Math.sin(a) * q, r * 0.035);
  }
  for (let i = 0; i < 5; i++) at(c, 0, 0, t * -1.4 + (i / 5) * TAU, 1, () => { c.translate(0, -r * 0.14); petal(c, i % 2 ? '#e0a52f' : '#f7d774', r * 0.14); });
  disc(c, '#23242e', 0, 0, r * 0.06);
}
export function moon(c, r, t, k = 1) {
  for (let i = 3; i > 0; i--) { c.globalAlpha *= 0.55; ring(c, '#8f86d8', 0, 0, r * (1 + i * 0.13 + Math.sin(t * 1.4 + i) * 0.02), r * 0.014); c.globalAlpha /= 0.55; }
  disc(c, '#f7f5ff', 0, 0, r); ring(c, '#a89fe6', 0, 0, r, r * 0.03); c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  for (const [x, y, q] of [[-0.4, -0.3, 0.26], [0.35, 0.2, 0.34], [-0.15, 0.55, 0.18], [0.5, -0.5, 0.13]]) disc(c, '#d3cef2', x * r, y * r, q * r);
  disc(c, 'rgba(58,45,110,.88)', r * 2.1 * k, -r * 0.1, r * 1.02); c.restore();
}
export function puppet(c, r, t) {
  gear(c, '#a8743c', r * 0.72, 14, t * 0.7, '#5a2f2b'); at(c, r * 0.86, -r * 0.46, 0, 1, () => gear(c, '#7d3037', r * 0.42, 9, -t * 1.09, '#e6c48a')); at(c, -r * 0.8, r * 0.52, 0, 1, () => gear(c, '#d9b777', r * 0.36, 8, -t * 1.22 + 0.3));
  // A wind-up key.
  at(c, 0, 0, Math.sin(t * 0.7) * 0.2, 1, () => { c.scale(Math.cos(t * 2.4) * 0.75 + (Math.cos(t * 2.4) < 0 ? -0.2 : 0.2), 1); c.fillStyle = '#f3e3bf'; c.fillRect(-r * 0.06, -r * 0.25, r * 0.12, r * 0.7); for (const x of [-1, 1]) ring(c, '#f3e3bf', x * r * 0.2, -r * 0.42, r * 0.16, r * 0.09); });
}
export function mirror(c, r, t) {
  const colors = ['#2a1744', '#e867a5', '#2a1744', '#58d3cf', '#2a1744', '#f3b6da'];
  colors.forEach((color, i) => { const q = r * (1 - i * 0.15), n = 6; c.fillStyle = color; c.beginPath(); for (let side = 0; side < 4; side++) for (let j = 0; j < n; j++) { const u = j / n, v = (j + 1) / n, [sx, sy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side], [ex, ey] = [[0, 1], [-1, 0], [0, -1], [1, 0]][side]; c.lineTo(q * (sx * (1 - u) + ex * u), q * (sy * (1 - u) + ey * u)); if (side % 2) c.lineTo(q * (sx * (1 - v) + ex * v), q * (sy * (1 - u) + ey * u)); else c.lineTo(q * (sx * (1 - u) + ex * u), q * (sy * (1 - v) + ey * v)); } c.closePath(); c.fill(); });
  star(c, '#fff', r * (0.2 + Math.sin(t * 2) * 0.03));
}
export function fan(c, r, t, k = 1) {
  const wide = 2.5 * k, n = 13, a0 = -TAU / 4 - wide / 2;
  for (let i = 0; i < n; i++) { const a = a0 + (wide * i) / n, b = a0 + (wide * (i + 1)) / n; c.fillStyle = i % 2 ? '#dcecfb' : '#f7fbff'; c.beginPath(); c.arc(0, 0, r, a, b); c.arc(0, 0, r * 0.42, b, a, true); c.fill(); c.strokeStyle = '#2f4f86'; c.lineWidth = r * 0.016; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); }
  c.strokeStyle = '#2f4f86'; c.lineWidth = r * 0.03; c.beginPath(); c.arc(0, 0, r, a0, a0 + wide); c.lineTo(0, 0); c.stroke();
  for (let i = 0; i < 6; i++) { const u = 0.1 + i * 0.16; if (k < 0.5) break; const a = a0 + wide * u, q = r * (0.6 + (i % 3) * 0.12); at(c, Math.cos(a) * q, Math.sin(a) * q, a + 1, k, () => blossom(c, r * (0.09 - (i % 2) * 0.025))); }
  disc(c, '#e27f9b', 0, 0, r * 0.045);
}
export const blossom = (c, r, color = '#ef9fb8') => { for (let i = 0; i < 5; i++) { c.save(); c.rotate((i / 5) * TAU); c.translate(0, -r * 0.62); c.rotate(Math.PI); petal(c, color, r * 0.6); c.restore(); } disc(c, '#fff3c9', 0, 0, r * 0.2); };
export function thunder(c, r, t) {
  for (let i = 0; i < 3; i++) at(c, 0, 0, t * 0.8 + (i / 3) * TAU, 1, () => { c.fillStyle = ['#b478ff', '#8b4ae8', '#d3aeff'][i]; c.beginPath(); for (let j = 0; j <= 24; j++) { const a = -TAU / 4 + (j / 24) * 1.75, q = r * (0.5 + 0.2 * (1 - j / 24) ** 0.8); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } for (let j = 24; j >= 0; j--) { const a = -TAU / 4 + (j / 24) * 1.75, q = r * (0.5 - 0.2 * (1 - j / 24) ** 0.8 + 0.12 * (j / 24)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.arc(0, -r * 0.5, r * 0.2, TAU / 4, TAU * 0.75); c.fill(); });
  ring(c, '#b478ff', 0, 0, r, r * 0.05); for (let i = 0; i < 6; i++) at(c, Math.cos(t * -0.5 + i * TAU / 6) * r, Math.sin(t * -0.5 + i * TAU / 6) * r, 0.2, 1, () => bolt(c, '#f2e4ff', r * 0.17));
}
export function goldfish(c, r, t, a = '#ff5a2c', b = '#ffd27a') {
  const w = Math.sin(t * 7) * 0.35; c.fillStyle = b;
  for (const y of [-1, 1]) { c.beginPath(); c.moveTo(-r * 0.45, 0); c.bezierCurveTo(-r * 0.9, y * r * 0.1 + w * r * 0.3, -r * 1.3, y * r * 0.75 + w * r * 0.6, -r * 1.55, y * r * 0.45 + w * r * 0.9); c.bezierCurveTo(-r * 1.2, y * r * 0.2 + w * r * 0.4, -r * 0.8, 0, -r * 0.45, 0); c.fill(); }
  c.fillStyle = a; c.beginPath(); c.moveTo(r * 0.75, 0); c.bezierCurveTo(r * 0.5, -r * 0.55, -r * 0.3, -r * 0.5, -r * 0.62, 0); c.bezierCurveTo(-r * 0.3, r * 0.5, r * 0.5, r * 0.55, r * 0.75, 0); c.fill();
  c.fillStyle = b; c.beginPath(); c.moveTo(r * 0.15, -r * 0.4); c.quadraticCurveTo(-r * 0.2, -r * 0.85, -r * 0.45, -r * 0.55); c.lineTo(-r * 0.3, -r * 0.3); c.fill(); c.beginPath(); c.moveTo(r * 0.05, r * 0.12); c.quadraticCurveTo(-r * 0.25, r * (0.5 + w * 0.3), -r * 0.35, r * 0.2); c.fill();
  c.strokeStyle = b; c.lineWidth = r * 0.035; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(r * (0.12 - i * 0.2), 0, r * 0.18, -1, 1); c.stroke(); } disc(c, '#fff', r * 0.46, -r * 0.1, r * 0.1); disc(c, '#1b1010', r * 0.49, -r * 0.1, r * 0.055);
}
export function jelly(c, r, t, a = '#f3a9bd', b = '#d9f3f5') {
  const p = Math.sin(t * 2.4) * 0.09, w = r * (0.82 - p), h = r * (0.78 + p);
  for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * w * 1.5; c.strokeStyle = i % 2 ? a : b; c.lineWidth = r * (i % 2 ? 0.07 : 0.04); c.lineCap = 'round'; c.beginPath(); for (let j = 0; j <= 12; j++) c.lineTo(x + Math.sin(j * 0.7 - t * 3 + i) * r * 0.09 * (j / 6), j * r * (0.09 + (i % 3) * 0.015)); c.stroke(); }
  c.fillStyle = b; c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w, -h * 1.3, w, -h * 1.3, w, 0); for (let i = 6; i > 0; i--) c.quadraticCurveTo((((i - 0.5) / 6) * 2 - 1) * w, r * 0.2, (((i - 1) / 6) * 2 - 1) * w, 0); c.fill();
  c.fillStyle = a; c.beginPath(); c.moveTo(-w * 0.72, -r * 0.1); c.bezierCurveTo(-w * 0.7, -h * 0.98, w * 0.7, -h * 0.98, w * 0.72, -r * 0.1); c.quadraticCurveTo(0, -r * 0.34, -w * 0.72, -r * 0.1); c.fill(); for (const x of [-0.32, 0, 0.32]) disc(c, '#fff', x * w, -h * 0.5 + Math.abs(x) * r * 0.2, r * 0.07);
}
export function crown(c, r, t, k = 1) {
  const spikes = [[-0.8, 0.62], [-0.52, 0.9], [-0.26, 0.72], [0, 1.3], [0.26, 0.72], [0.52, 0.9], [0.8, 0.62]];
  spikes.forEach(([x, h], i) => { const q = out(k * 1.8 - Math.abs(x)) * h * r, w = r * 0.17, X = x * r, b = r * 0.4; shape(c, '#8fc4ef', [[X - w, b], [X - w * 0.7 + x * r * 0.12, b - q * 0.7], [X + x * r * 0.2, b - q]]); shape(c, '#e9f6ff', [[X - w * 0.1, b], [X + x * r * 0.2, b - q], [X + w * 0.7 + x * r * 0.12, b - q * 0.7], [X + w, b]]); shape(c, '#bfe0f8', [[X - w, b], [X + x * r * 0.2, b - q], [X - w * 0.1, b]]); });
  c.fillStyle = '#4f86c4'; c.beginPath(); c.ellipse(0, r * 0.42, r * 0.98, r * 0.17, 0, 0, TAU); c.fill(); c.fillStyle = '#d7ecfb'; c.beginPath(); c.ellipse(0, r * 0.36, r * 0.98, r * 0.15, 0, 0, TAU); c.fill(); for (let i = -2; i < 3; i++) shape(c, i ? '#5d95d3' : '#1f5fa8', [[i * r * 0.32, r * 0.27], [i * r * 0.32 + r * 0.07, r * 0.4], [i * r * 0.32, r * 0.53], [i * r * 0.32 - r * 0.07, r * 0.4]]);
}
/** A loong along a path: where(u) gives [x, y], from its tail at u0 to its head at u1. */
export function loong(c, where, u0, u1, r) {
  const n = 90, p = Array.from({ length: n + 1 }, (_, i) => where(u0 + ((u1 - u0) * i) / n)), thick = i => r * Math.min(1, (i / n) * 2.2) * (i > n * 0.9 ? 0.85 : 1);
  const normal = i => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(n, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1; return [-(by - ay) / d, (bx - ax) / d]; };
  for (let i = 3; i < n; i += 3) { const [nx, ny] = normal(i), q = thick(i), [x, y] = p[i], [X, Y] = p[Math.max(0, i - 3)]; shape(c, '#e4f7f2', [[x, y], [X - nx * q * 2, Y - ny * q * 2], [X, Y]]); }
  c.fillStyle = '#e7b83f'; c.beginPath(); for (let i = 0; i <= n; i++) { const [nx, ny] = normal(i); c.lineTo(p[i][0] - nx * thick(i), p[i][1] - ny * thick(i)); } for (let i = n; i >= 0; i--) { const [nx, ny] = normal(i); c.lineTo(p[i][0] + nx * thick(i), p[i][1] + ny * thick(i)); } c.fill();
  c.strokeStyle = '#fff3cb'; c.lineWidth = Math.max(1, r * 0.13); for (let i = 6; i < n; i += 4) { const [nx, ny] = normal(i), q = thick(i); c.beginPath(); c.moveTo(p[i][0] - nx * q * 0.8, p[i][1] - ny * q * 0.8); c.quadraticCurveTo(p[Math.min(n, i + 3)][0], p[Math.min(n, i + 3)][1], p[i][0] + nx * q * 0.8, p[i][1] + ny * q * 0.8); c.stroke(); }
  const [hx, hy] = p[n], [qx, qy] = p[n - 3]; c.save(); c.translate(hx, hy); c.rotate(Math.atan2(hy - qy, hx - qx)); if (hx < qx) c.scale(1, -1);
  c.strokeStyle = '#fff6df'; c.lineWidth = r * 0.24; c.lineCap = 'round'; for (const y of [0, 0.45]) { c.beginPath(); c.moveTo(r * 0.2, -r * 0.8); c.quadraticCurveTo(-r * 0.7, -r * (1.6 + y), -r * (1.9 - y), -r * (2 + y)); c.moveTo(-r * 0.7, -r * 1.5); c.lineTo(-r * 0.9, -r * 2.3); c.stroke(); }
  shape(c, '#e4f7f2', [[-r * 0.2, -r], [-r * 2.2, -r * 0.7], [-r * 1.2, -r * 0.1], [-r * 2.3, r * 0.5], [-r * 0.9, r * 0.6], [-r * 1.4, r * 1.6], [r * 0.4, r * 0.9]]);
  shape(c, '#f0c752', [[-r * 0.5, -r * 1.05], [r * 0.7, -r * 0.95], [r * 1.5, -r * 0.35], [r * 2.5, -r * 0.5], [r * 2.7, r * 0.05], [r * 1.3, r * 0.3], [r * 2.2, r * 0.6], [r * 1.9, r * 0.95], [r * 0.6, r * 1], [-r * 0.5, r * 0.9]]); shape(c, '#20606a', [[r * 0.6, -r * 0.45], [r * 1.25, -r * 0.2], [r * 0.7, -r * 0.05]]);
  c.strokeStyle = '#fff3cb'; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(r * 2.4, 0); c.bezierCurveTo(r * 3.2, r * 0.8, r * 2, r * 1.8, r * 1.2, r * 2.6); c.stroke(); c.restore();
}
export function taiji(c, r, turn, a = '#123c3a', b = '#e8f4ee') {
  c.save(); c.rotate(turn); disc(c, b, 0, 0, r); c.fillStyle = a; c.beginPath(); c.arc(0, 0, r, -TAU / 4, TAU / 4); c.arc(0, r / 2, r / 2, TAU / 4, -TAU / 4, false); c.arc(0, -r / 2, r / 2, TAU / 4, -TAU / 4, true); c.fill(); disc(c, b, 0, r / 2, r * 0.13); disc(c, a, 0, -r / 2, r * 0.13); c.restore();
}
export const wind = (c, r, t, color = '#7fd0b4') => { c.lineCap = 'round'; for (let i = 0; i < 9; i++) { c.strokeStyle = color; c.lineWidth = r * (0.05 - (i % 3) * 0.012); const a = t * (1.6 + (i % 3) * 0.4) + i * 0.7, q = r * (1.12 + (i % 4) * 0.11); c.beginPath(); c.arc(0, 0, q, a, a + 0.9 + (i % 3) * 0.4); c.stroke(); } };
export function mic(c, r, t) {
  for (let i = 0; i < 3; i++) { c.strokeStyle = ['#e64a3f', '#f0c35a', '#e64a3f'][i]; c.lineWidth = r * 0.06; c.beginPath(); for (let u = -1; u <= 1.001; u += 0.04) c.lineTo(u * r * 1.7, r * 0.3 + Math.sin(u * 6 + t * 3 + i * 0.8) * r * 0.32 * (1 - u * u) + i * r * 0.09); c.stroke(); }
  c.save(); c.rotate(0.42); c.fillStyle = '#2a1a1e'; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.1); c.lineTo(r * 0.2, -r * 0.1); c.lineTo(r * 0.11, r * 1.15); c.lineTo(-r * 0.11, r * 1.15); c.fill(); c.fillStyle = '#f0c35a'; c.fillRect(-r * 0.25, -r * 0.17, r * 0.5, r * 0.13); disc(c, '#e9e3da', 0, -r * 0.5, r * 0.4); c.save(); c.beginPath(); c.arc(0, -r * 0.5, r * 0.4, 0, TAU); c.clip(); c.strokeStyle = '#8b8078'; c.lineWidth = r * 0.025; for (let i = -6; i < 7; i++) { c.beginPath(); c.moveTo(i * r * 0.1 - r * 0.4, -r); c.lineTo(i * r * 0.1 + r * 0.4, 0); c.moveTo(i * r * 0.1 + r * 0.4, -r); c.lineTo(i * r * 0.1 - r * 0.4, 0); c.stroke(); } c.restore(); c.restore();
}
export function foxMask(c, r) {
  for (const x of [-1, 1]) { shape(c, '#f6f8ff', [[x * r * 0.2, -r * 0.5], [x * r * 0.78, -r * 1.1], [x * r * 0.85, -r * 0.05]]); shape(c, '#27418f', [[x * r * 0.42, -r * 0.52], [x * r * 0.7, -r * 0.85], [x * r * 0.74, -r * 0.3]]); }
  c.fillStyle = '#f6f8ff'; c.beginPath(); c.moveTo(-r * 0.85, -r * 0.15); c.quadraticCurveTo(0, -r * 0.85, r * 0.85, -r * 0.15); c.quadraticCurveTo(r * 0.72, r * 0.4, 0, r * 0.95); c.quadraticCurveTo(-r * 0.72, r * 0.4, -r * 0.85, -r * 0.15); c.fill();
  c.lineCap = 'round'; for (const x of [-1, 1]) { c.strokeStyle = '#1b2448'; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(x * r * 0.18, r * 0.1); c.quadraticCurveTo(x * r * 0.4, -r * 0.1, x * r * 0.62, -r * 0.14); c.stroke(); c.strokeStyle = '#d2435a'; c.lineWidth = r * 0.05; for (const y of [0.24, 0.38]) { c.beginPath(); c.moveTo(x * r * 0.6, r * (y - 0.08)); c.lineTo(x * r * 0.34, r * y); c.stroke(); } }
  at(c, 0, -r * 0.34, 0, 1, () => drop(c, '#4f8dff', r * 0.13)); shape(c, '#1b2448', [[-r * 0.08, r * 0.7], [r * 0.08, r * 0.7], [0, r * 0.82]]);
}
export function rabbit(c, r, t) {
  const tilt = 0.16 + Math.sin(t * 2) * 0.05;
  for (const x of [-1, 1]) at(c, x * r * 0.3, -r * 0.15, x * tilt, 1, () => { for (const [q, color] of [[1, '#f3ead6'], [0.6, '#e88fa6']]) { c.fillStyle = color; c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.2 * q, r * 0.62 * q, 0, 0, TAU); c.fill(); } });
  c.fillStyle = '#f3ead6'; c.beginPath(); c.ellipse(0, r * 0.25, r * 0.62, r * 0.55, 0, 0, TAU); c.fill(); for (const x of [-1, 1]) { disc(c, '#3b4d78', x * r * 0.24, r * 0.2, r * 0.08); disc(c, '#f1b3c0', x * r * 0.4, r * 0.38, r * 0.09); shape(c, '#3b4d78', [[0, r * 0.8], [x * r * 0.42, r * 0.62], [x * r * 0.42, r * 1]]); } disc(c, '#e88fa6', 0, r * 0.34, r * 0.05); disc(c, '#e6c465', 0, r * 0.8, r * 0.09);
}
export function wing(c, r, k, side, colors = ['#fffdf5', '#d9cdf6', '#a98be8']) {
  c.save(); c.scale(side, 1); c.rotate(-0.25 + (1 - k) * 0.9);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) { const u = i / (8 - row), a = 0.15 + (1 - u) * 1.55 * k + row * 0.05, len = r * (0.34 + u * 0.2) * (1 - row * 0.2) * (0.75 + 0.25 * k); at(c, r * (0.08 + u * 0.72) * (0.5 + 0.5 * k), -r * 0.34 * Math.sin(u * 2.2) * k, a + TAU / 4 - 0.35, 1, () => { c.translate(0, -len); feather(c, colors[2 - row], len, 'rgba(70,45,120,.25)'); }); }
  c.restore();
}
export function cat(c, r, t) {
  const blink = Math.sin(t * 1.3) > 0.94 ? 0.1 : 1;
  for (const x of [-1, 1]) { shape(c, '#2b3a63', [[x * r * 0.22, -r * 0.62], [x * r * 0.86, -r * 1.05], [x * r * 0.9, -r * 0.1]]); shape(c, '#ffb64c', [[x * r * 0.46, -r * 0.6], [x * r * 0.76, -r * 0.82], [x * r * 0.78, -r * 0.34]]); }
  c.fillStyle = '#2b3a63'; c.beginPath(); c.roundRect(-r * 0.95, -r * 0.68, r * 1.9, r * 1.45, r * 0.55); c.fill(); c.fillStyle = '#dff3ff'; c.beginPath(); c.roundRect(-r * 0.76, -r * 0.46, r * 1.52, r * 1.02, r * 0.36); c.fill();
  for (const x of [-1, 1]) { c.fillStyle = '#ff8b1f'; c.beginPath(); c.ellipse(x * r * 0.36, -r * 0.05, r * 0.13, r * 0.21 * blink, 0, 0, TAU); c.fill(); c.strokeStyle = '#2b3a63'; c.lineWidth = r * 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(x * r * 0.11, r * 0.22, r * 0.11, 0.1, Math.PI - 0.1); c.stroke(); for (const y of [0.16, 0.32]) { c.beginPath(); c.moveTo(x * r * 0.86, r * y); c.lineTo(x * r * 1.22, r * (y * 1.5 - 0.12)); c.stroke(); } }
  at(c, 0, r * 0.92, 0, 1, () => star(c, '#ffd23f', r * 0.24, 5, 0.45));
}
export function drill(c, r, t, side = 1) {
  c.save(); c.scale(side, 1); const n = 9;
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, w = q => r * 0.42 * (1 - q) ** 0.75, y = q => -r + q * r * 2.1; c.fillStyle = i % 2 ? '#c81e46' : '#e8395f'; c.beginPath(); c.moveTo(-w(u), y(u) + r * 0.1); c.quadraticCurveTo(0, y(u) + r * (0.24 + Math.sin(t * 9 + i) * 0.03), w(u), y(u) - r * 0.06); c.lineTo(w(v), y(v) - r * 0.06); c.quadraticCurveTo(0, y(v) + r * (0.24 + Math.sin(t * 9 + i + 1) * 0.03), -w(v), y(v) + r * 0.1); c.fill(); const g = (t * 1.6 + i * 0.37) % 1; c.strokeStyle = '#ff9db1'; c.lineWidth = r * 0.03; c.beginPath(); c.moveTo((g * 2 - 1) * w(u), y(u) + r * 0.12); c.lineTo((g * 2 - 1) * w(v) * 0.9, y(v) + r * 0.08); c.stroke(); }
  c.restore();
}
export function bread(c, r) { c.fillStyle = '#d3904a'; c.beginPath(); c.ellipse(0, 0, r, r * 0.27, 0, 0, TAU); c.fill(); c.strokeStyle = '#f7ddb0'; c.lineWidth = r * 0.09; c.lineCap = 'round'; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * r * 0.32 - r * 0.07, r * 0.1); c.lineTo(i * r * 0.32 + r * 0.09, -r * 0.12); c.stroke(); } }
export function orange(c, r, t) { disc(c, '#f07d12', 0, 0, r); disc(c, '#fff0cf', 0, 0, r * 0.88); for (let i = 0; i < 8; i++) at(c, 0, 0, t + (i / 8) * TAU, 1, () => { c.fillStyle = '#ff9d2e'; c.beginPath(); c.moveTo(0, -r * 0.1); c.lineTo(-r * 0.27, -r * 0.66); c.quadraticCurveTo(0, -r * 0.92, r * 0.27, -r * 0.66); c.fill(); }); }
export function banana(c, r) { c.fillStyle = '#ffd92e'; c.beginPath(); c.moveTo(-r * 0.95, -r * 0.5); c.quadraticCurveTo(-r * 0.55, r * 0.95, r * 0.9, r * 0.35); c.quadraticCurveTo(r * 1.02, r * 0.2, r * 0.88, r * 0.12); c.quadraticCurveTo(-r * 0.1, r * 0.35, -r * 0.72, -r * 0.62); c.fill(); c.strokeStyle = '#d9a90f'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(-r * 0.8, -r * 0.45); c.quadraticCurveTo(-r * 0.35, r * 0.62, r * 0.84, r * 0.24); c.stroke(); c.fillStyle = '#5a4210'; c.beginPath(); c.roundRect(-r * 0.98, -r * 0.8, r * 0.24, r * 0.3, r * 0.05); c.fill(); }
export function twins(c, r, t) { at(c, -r * 0.55, Math.sin(t * 3) * r * 0.08, 0, 1, () => orange(c, r * 0.52, t * 0.6)); disc(c, '#fff6dc', r * 0.55, 0, r * 0.56); at(c, r * 0.55, -Math.sin(t * 3) * r * 0.08, Math.sin(t * 1.5) * 0.15, 1, () => banana(c, r * 0.48)); }
export function firefly(c, r, t, open = 1) {
  c.save(); c.globalAlpha *= 0.2 + 0.06 * Math.sin(t * 3); disc(c, '#7ff0c0', 0, r * 0.55, r * 0.85); c.restore();
  for (const x of [-1, 1]) for (const [turn, len, color] of [[0.95, 1.15, '#49b99a'], [1.75, 0.8, '#8fdcc0']]) at(c, x * r * 0.1, -r * 0.2, x * (turn * open + Math.sin(t * 14) * 0.05), 1, () => { c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * 0.4, -r * 0.4 * len, -r * 0.3, -r * len, 0, -r * len); c.bezierCurveTo(r * 0.3, -r * len, r * 0.4, -r * 0.4 * len, 0, 0); c.fill(); c.strokeStyle = 'rgba(12,52,48,.4)'; c.lineWidth = r * 0.02; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * len * 0.85); c.stroke(); });
  c.fillStyle = '#e8a24a'; c.beginPath(); c.ellipse(0, r * 0.4, r * 0.2, r * 0.52, 0, 0, TAU); c.fill(); c.fillStyle = '#d9ffe9'; c.beginPath(); c.ellipse(0, r * 0.6, r * 0.15, r * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = '#23504c'; c.beginPath(); c.ellipse(0, -r * 0.14, r * 0.2, r * 0.26, 0, 0, TAU); c.fill(); disc(c, '#163a38', 0, -r * 0.46, r * 0.15);
  c.strokeStyle = '#163a38'; c.lineWidth = r * 0.03; c.lineCap = 'round'; for (const x of [-1, 1]) { c.beginPath(); c.moveTo(x * r * 0.05, -r * 0.58); c.quadraticCurveTo(x * r * 0.12, -r * 0.9, x * r * 0.32, -r * 0.95); c.stroke(); }
}
export function queen(c, r, t, lit = 1) {
  if (lit > 0.02) at(c, 0, -r * 0.92, 0, 1, () => flame(c, r * 0.27 * lit, t, '#2f7fe0', '#a6ecff'));
  c.fillStyle = '#dfe9f8'; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.3); c.quadraticCurveTo(-r * 0.12, r * 0.4, -r * 0.44, r * 0.72); c.lineTo(r * 0.44, r * 0.72); c.quadraticCurveTo(r * 0.12, r * 0.4, r * 0.2, -r * 0.3); c.fill();
  c.fillStyle = '#9db4d8'; c.beginPath(); c.moveTo(r * 0.03, -r * 0.3); c.quadraticCurveTo(r * 0.02, r * 0.4, r * 0.12, r * 0.72); c.lineTo(r * 0.44, r * 0.72); c.quadraticCurveTo(r * 0.12, r * 0.4, r * 0.2, -r * 0.3); c.fill();
  shape(c, '#1d2c5e', [[-r * 0.26, -r * 0.34], [-r * 0.48, -r * 0.86], [-r * 0.22, -r * 0.62], [0, -r * 0.98], [r * 0.22, -r * 0.62], [r * 0.48, -r * 0.86], [r * 0.26, -r * 0.34]]); for (const [x, y] of [[-0.48, -0.88], [0, -1], [0.48, -0.88]]) disc(c, '#e6bf62', x * r, y * r, r * 0.06);
  c.fillStyle = '#e6bf62'; for (const [y, w, h] of [[-0.36, 0.32, 0.1], [0.68, 0.52, 0.12]]) { c.beginPath(); c.roundRect(-r * w, r * y, r * w * 2, r * h, r * 0.05); c.fill(); } c.fillStyle = '#1d2c5e'; c.beginPath(); c.roundRect(-r * 0.62, r * 0.8, r * 1.24, r * 0.18, r * 0.05); c.fill();
}
/** A stage mask. mood goes from -1 (in tears) to 1 (in stitches). */
export function mask(c, r, mood, a = '#f7ece6', b = '#d2283c', ink = '#2a0f18') {
  const face = () => { c.beginPath(); c.moveTo(-r * 0.78, -r * 0.72); c.quadraticCurveTo(0, -r * 1.02, r * 0.78, -r * 0.72); c.bezierCurveTo(r * 0.92, r * 0.3, r * 0.5, r * 0.8, 0, r); c.bezierCurveTo(-r * 0.5, r * 0.8, -r * 0.92, r * 0.3, -r * 0.78, -r * 0.72); };
  c.fillStyle = a; face(); c.fill(); c.save(); face(); c.clip(); c.fillStyle = b; c.fillRect(0, -r * 1.1, r, r * 2.2); c.restore();
  for (const x of [-1, 1]) { c.fillStyle = ink; c.beginPath(); c.moveTo(x * r * 0.16, -r * 0.14); c.quadraticCurveTo(x * r * 0.38, -r * (0.14 + 0.34 * mood), x * r * 0.62, -r * 0.14); c.quadraticCurveTo(x * r * 0.38, -r * (0.14 + 0.08 * mood), x * r * 0.16, -r * 0.14); c.fill(); }
  c.fillStyle = ink; c.beginPath(); c.moveTo(-r * 0.4, r * (0.42 - 0.1 * mood)); c.quadraticCurveTo(0, r * (0.42 + 0.56 * mood), r * 0.4, r * (0.42 - 0.1 * mood)); c.quadraticCurveTo(0, r * (0.42 + 0.14 * mood), -r * 0.4, r * (0.42 - 0.1 * mood)); c.fill(); at(c, -r * 0.4, r * 0.18, 0, 1, () => star(c, b, r * 0.12, 4));
}
export const heart = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.75, -r * 1.15, 0, -r * 0.4); c.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.9); c.fill(); };
export function camera(c, r, t, k = 0) {
  c.strokeStyle = '#3c2238'; c.lineWidth = r * 0.07; c.lineCap = 'round'; for (const x of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(0, r * 0.5); c.lineTo(x * r, r * 1.12); c.stroke(); }
  ring(c, '#ffd0e0', 0, -r * 0.18, r * 0.86, r * 0.17); ring(c, '#fff', 0, -r * 0.18, r * 0.86, r * 0.07); c.fillStyle = '#3c2238'; c.beginPath(); c.roundRect(-r * 0.36, -r * 0.82, r * 0.72, r * 1.28, r * 0.12); c.fill(); c.fillStyle = '#ff5c93'; c.beginPath(); c.roundRect(-r * 0.29, -r * 0.74, r * 0.58, r * 1.12, r * 0.07); c.fill();
  at(c, 0, -r * 0.16, 0, 1 + Math.abs(Math.sin(t * 3)) * 0.12 + k * 0.5, () => heart(c, '#fff', r * 0.17)); disc(c, Math.sin(t * 4) > 0 ? '#ff2e4f' : '#8b1a35', -r * 0.17, -r * 0.62, r * 0.05);
}
export function halo(c, r, t, k = 1) {
  for (const x of [-1, 1]) at(c, x * r * 0.42, 0, 0, 1, () => wing(c, r * 0.72, k * (0.86 + Math.sin(t * 2) * 0.1), x, ['#f4f2ff', '#c3c9f2', '#8f9de0']));
  c.lineWidth = r * 0.12; c.strokeStyle = '#8a79c9'; c.beginPath(); c.ellipse(0, 0, r * 0.52, r * 0.2, 0, 0, TAU); c.stroke(); c.lineWidth = r * 0.055; c.strokeStyle = '#f3e3b0'; c.stroke(); for (let i = 0; i < 6; i++) { const a = t * 0.7 + (i / 6) * TAU; at(c, Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.2, 0, 1, () => star(c, '#fff', r * 0.07)); }
}
/** A cut stone from above, with light walking around its facets. */
export function gem(c, r, t, k = 1) {
  const tint = v => ['#7f9fc4', '#a8c4e2', '#cfe1f3', '#f4faff', '#e6b6c8'][Math.floor(clamp(v, 0, 0.999) * 5)], spot = (i, q) => [Math.cos((i / 8) * TAU + TAU / 16) * r * q, Math.sin((i / 8) * TAU + TAU / 16) * r * q];
  for (let i = 0; i < 8; i++) { const g = n => 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.9 + n), wide = 0.52 + 0.1 * k, a = spot(i, 1), b = spot(i + 1, 1), m = spot(i + 0.5, wide + 0.12), p = spot(i, wide), q = spot(i + 1, wide); shape(c, tint(g(0)), [a, b, m]); shape(c, tint(g(1.7)), [a, m, p]); shape(c, tint(g(3.1)), [b, q, m]); shape(c, tint(g(4.4)), [p, m, q, spot(i + 1, 0.36), spot(i, 0.36)]); }
  shape(c, '#eef6ff', Array.from({ length: 8 }, (_, i) => spot(i, 0.36))); c.strokeStyle = '#5d7ba4'; c.lineWidth = r * 0.02; path(c, Array.from({ length: 8 }, (_, i) => spot(i, 1))); c.stroke();
}
export function sword(c, r) {
  shape(c, '#e9f7f8', [[-r * 0.13, -r * 0.35], [0, -r * 0.35], [0, r * 1.3], [-r * 0.1, r * 1.05]]); shape(c, '#9fd0d8', [[0, -r * 0.35], [r * 0.13, -r * 0.35], [r * 0.1, r * 1.05], [0, r * 1.3]]); c.fillStyle = '#2f8a98'; c.fillRect(-r * 0.02, -r * 0.3, r * 0.04, r * 1.05);
  c.fillStyle = '#23606e'; c.fillRect(-r * 0.055, -r * 0.95, r * 0.11, r * 0.6); disc(c, '#e3c169', 0, -r, r * 0.11);
  // The guard is a lily.
  c.fillStyle = '#e3c169'; for (const x of [-1, 1]) { c.beginPath(); c.moveTo(0, -r * 0.24); c.bezierCurveTo(x * r * 0.2, -r * 0.62, x * r * 0.72, -r * 0.62, x * r * 0.6, -r * 0.12); c.bezierCurveTo(x * r * 0.52, -r * 0.4, x * r * 0.26, -r * 0.34, x * r * 0.1, -r * 0.12); c.fill(); } at(c, 0, -r * 0.2, Math.PI, 1, () => petal(c, '#f3dc96', r * 0.2)); c.fillStyle = '#e3c169'; c.beginPath(); c.roundRect(-r * 0.24, -r * 0.32, r * 0.48, r * 0.09, r * 0.04); c.fill();
}
export function dwarf(c, r, t, k = 0) {
  const lane = (front, i) => { c.strokeStyle = ['#c05a86', '#e79a4a', '#8a4fa8'][i]; c.lineWidth = r * 0.05; c.save(); c.rotate(0.4 + i * 1.05 + Math.sin(t * 0.4) * 0.1); c.beginPath(); c.ellipse(0, 0, r * (0.95 + k * 0.2), r * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); const a = t * (1 + i * 0.3) + i * 2; if (Math.sin(a) > 0 === front) disc(c, '#ffd9a0', Math.cos(a) * r * (0.95 + k * 0.2), Math.sin(a) * r * 0.3, r * 0.07); c.restore(); };
  for (let i = 0; i < 3; i++) lane(false, i); c.save(); c.globalAlpha *= 0.3; disc(c, '#ff9a4d', 0, 0, r * (0.56 + Math.sin(t * 3) * 0.03)); c.restore(); disc(c, '#f27a3d', 0, 0, r * (0.42 - k * 0.2)); disc(c, '#ffd08a', -r * 0.05, -r * 0.05, r * (0.3 - k * 0.14)); disc(c, '#fffaf0', -r * 0.08, -r * 0.08, r * (0.17 - k * 0.06)); for (let i = 0; i < 3; i++) lane(true, i);
}
/** One echo with two halves, for the two Rovers. */
export function echo(c, r, t, apart = 0) {
  for (const x of [-1, 1]) { c.save(); c.translate(x * r * (0.05 + apart * 0.35), x * apart * r * 0.2); for (let i = 0; i < 5; i++) { const q = r * (0.2 + i * 0.19) * (1 + Math.sin(t * 3 - i * 0.9) * 0.03); c.strokeStyle = x < 0 ? '#c79a35' : '#7d8998'; c.lineWidth = r * (0.12 - i * 0.017); c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, q, x < 0 ? TAU / 4 : -TAU / 4, x < 0 ? TAU * 0.75 : TAU / 4); c.stroke(); } c.restore(); }
  c.fillStyle = '#c79a35'; for (const y of [-1, 1]) at(c, 0, y * r * 1.12, 0, 1, () => star(c, '#c79a35', r * 0.13));
}

/** What each character's day draws beside the first screen: one large thing, a few small ones, and how the small ones move. */
export const cast = {
  furina: { label: 'Tip the hat', move: 'rise', main: (c, r, t, k) => at(c, 0, 0, Math.sin(t) * 0.05 - k * 0.7, 1, () => hat(c, r)), bit: (c, r) => drop(c, '#5fb0f0', r * 0.7) },
  navia: { label: 'Open the parasol', move: 'fall', main: (c, r, t, k) => parasol(c, r, t * 0.25, 1 - k * 0.8), bit: (c, r, i) => petal(c, i % 2 ? '#e0a52f' : '#c98a1c', r) },
  columbina: { label: 'Turn the moon', move: 'drift', main: (c, r, t, k) => moon(c, r, t, 1 - k * 0.8), bit: (c, r, i) => feather(c, i % 2 ? '#8f86d8' : '#b9b3ec', r) },
  sandrone: { label: 'Wind the key', move: 'spin', main: (c, r, t, k) => puppet(c, r, t + k * 2), bit: (c, r, i, t) => gear(c, i % 2 ? '#a8743c' : '#7d3037', r, 9, t * (i % 2 ? 1 : -1)) },
  citlali: { label: 'Ask the mirror', move: 'twinkle', main: (c, r, t, k) => at(c, 0, 0, k * TAU / 4, 1 - k * 0.2, () => mirror(c, r, t)), bit: (c, r, i) => star(c, i % 2 ? '#d64f91' : '#2fa7a3', r) },
  ayaka: { label: 'Fold the fan', move: 'fall', main: (c, r, t, k) => at(c, 0, r * 0.55, 0, 1.35, () => fan(c, r, t, 1 - k * 0.9)), bit: (c, r) => blossom(c, r) },
  raiden: { label: 'Call the lightning', move: 'strike', main: (c, r, t, k) => at(c, 0, 0, k * 2, 1 + k * 0.1, () => thunder(c, r, t)), bit: (c, r, i) => bolt(c, i % 2 ? '#8b4ae8' : '#b478ff', r) },
  yoimiya: { label: 'Light a fuse', move: 'swim', main: (c, r, t, k) => at(c, r * 0.25, -k * r * 0.4, -0.25 - k * 0.5, 0.72, () => goldfish(c, r, t)), bit: (c, r, i, t) => goldfish(c, r, t + i, i % 2 ? '#e8452a' : '#ff8a2c') },
  kokomi: { label: 'Wake the jellyfish', move: 'rise', main: (c, r, t, k) => at(c, 0, -k * r * 0.35, 0, 1, () => jelly(c, r, t + k * 3, '#ee8fa8', '#8fd0d8')), bit: (c, r, i) => { ring(c, i % 2 ? '#e58aa2' : '#4fa9b5', 0, 0, r * 0.7, r * 0.14); disc(c, '#fff', -r * 0.25, -r * 0.25, r * 0.14); } },
  anastasya: { label: 'Grow the crown', move: 'twinkle', main: (c, r, t, k) => crown(c, r, t, 1 - k), bit: (c, r, i) => { shape(c, '#6fa9dc', [[0, -r], [r * 0.35, -r * 0.2], [0, r], [-r * 0.35, -r * 0.2]]); shape(c, '#cfe7f9', [[0, -r], [r * 0.35, -r * 0.2], [0, r]]); } },
  jinhsi: { label: 'Wake the loong', move: 'orbit', main: (c, r, t, k) => loong(c, u => [Math.cos(u) * r * (1 + Math.sin(u * 5) * 0.07), Math.sin(u) * r * (1 + Math.sin(u * 5) * 0.07)], t * 0.5 + k * 3, t * 0.5 + k * 3 + 5.2, r * 0.095), bit: (c, r, i) => star(c, i % 2 ? '#c99a24' : '#3b9c93', r * 0.8) },
  jianxin: { label: 'Turn the wind', move: 'orbit', main: (c, r, t, k) => { taiji(c, r * 0.72, t * 0.4 + k * 3); wind(c, r * 0.72, t + k * 3, '#3f9c82'); }, bit: (c, r, i) => at(c, 0, 0, i, 1, () => { c.fillStyle = '#3f9c82'; c.beginPath(); c.ellipse(0, 0, r, r * 0.33, 0, 0, TAU); c.fill(); }) },
  astra: { label: 'Take the mic', move: 'rise', main: (c, r, t, k) => at(c, 0, 0, k * -0.6, 1, () => mic(c, r * 0.85, t + k * 4)), bit: (c, r, i) => note(c, i % 2 ? '#d8392f' : '#c08a1c', r) },
  miyabi: { label: 'Draw the blade', move: 'orbit', main: (c, r, t, k) => { foxMask(c, r * 0.8); if (k > 0.05) { c.strokeStyle = '#4f8dff'; c.lineWidth = r * 0.05 * k; c.beginPath(); c.moveTo(-r * 1.8, r * 0.9); c.lineTo(r * 1.8, -r * 0.9); c.stroke(); } }, bit: (c, r, i, t) => flame(c, r, t + i) },
  alice: { label: 'Make it even', move: 'mirror', main: (c, r, t, k) => { for (const x of [-1, 1]) for (let i = 0; i < 2; i++) shape(c, i % 2 ? '#6d8cc0' : '#d97a94', [[x * r * (0.9 + i * 0.32), -r * 0.3], [x * r * (1.04 + i * 0.32), 0], [x * r * (0.9 + i * 0.32), r * 0.3], [x * r * (0.76 + i * 0.32), 0]]); rabbit(c, r * 0.85 * (1 + k * 0.12), t + k * 4); }, bit: (c, r, i) => shape(c, i % 4 < 2 ? '#6d8cc0' : '#d97a94', [[0, -r], [r * 0.6, 0], [0, r], [-r * 0.6, 0]]) },
  remielle: { label: 'Beat the wings', move: 'drift', main: (c, r, t, k) => { const q = 0.85 + Math.sin(t * 1.5) * 0.12 - k * 0.6; for (const x of [-1, 1]) wing(c, r * 0.98, q, x, ['#efe9ff', '#c3b1f0', '#9474dc']); star(c, '#d3a63c', r * 0.2, 8, 0.5); }, bit: (c, r, i) => feather(c, i % 2 ? '#a98be8' : '#d3a63c', r) },
  michele: { label: 'Deploy the cat', move: 'hop', main: (c, r, t, k) => at(c, 0, -Math.abs(Math.sin(k * 6)) * r * 0.2, Math.sin(t * 2) * 0.05, 0.85, () => cat(c, r, t)), bit: (c, r, i) => paw(c, i % 2 ? '#f0901c' : '#3f64b8', r) },
  teto: { label: 'Spin the drills', move: 'spin', main: (c, r, t, k) => { for (const x of [-1, 1]) at(c, x * r * 0.62, 0, x * -0.22, 1, () => drill(c, r, t + k * 6, x)); }, bit: (c, r, i) => at(c, 0, 0, -0.5, 1.3, () => bread(c, r)) },
  firefly: { label: 'Take off', move: 'drift', main: (c, r, t, k) => at(c, 0, -k * r * 0.5, Math.sin(t) * 0.08, 0.95, () => firefly(c, r, t, 1 - Math.sin(k * 9) * 0.25)), bit: (c, r, i, t) => { c.save(); c.globalAlpha *= 0.3; disc(c, '#3fbf95', 0, 0, r * (0.8 + 0.3 * Math.sin(t * 2 + i))); c.restore(); disc(c, i % 3 ? '#2fa680' : '#e08a35', 0, 0, r * 0.32); } },
  cerydra: { label: 'Make a move', move: 'hop', main: (c, r, t, k) => at(c, k * r * 0.3, -Math.sin(k * Math.PI) * r * 0.25, k * 0.12, 0.92, () => queen(c, r, t, 1 + k * 0.7)), bit: (c, r, i) => { c.fillStyle = i % 2 ? '#1d2c5e' : '#5a9ad8'; c.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); } },
  sparkle: { label: 'Change the mask', move: 'spin', main: (c, r, t, k) => at(c, 0, 0, Math.sin(t * 1.3) * 0.08, 0.92, () => { c.scale(Math.max(0.04, Math.abs(Math.cos(k * Math.PI))), 1); mask(c, r, k > 0.5 ? -0.9 : 0.9); }), bit: (c, r, i) => (i % 3 ? star(c, i % 2 ? '#d2283c' : '#e09a3a', r * 0.9, 4) : mask(c, r * 0.9, i % 2 ? 1 : -1)) },
  sparxie: { label: 'Send hearts', move: 'rise', main: (c, r, t, k) => camera(c, r * 0.9, t, k), bit: (c, r, i) => heart(c, ['#ee3f7c', '#f08a3c', '#b14fc4'][i % 3], r * 0.75) },
  robin: { label: 'Sing', move: 'rise', main: (c, r, t, k) => at(c, 0, Math.sin(t) * r * 0.05, 0, 0.9, () => halo(c, r, t, 1 - k * 0.7)), bit: (c, r, i) => note(c, i % 2 ? '#7a6cc4' : '#3a9aa8', r) },
  carlotta: { label: 'Turn the stone', move: 'twinkle', main: (c, r, t, k) => at(c, 0, 0, t * 0.12 + k * 1.6, 0.92, () => gem(c, r, t + k * 5)), bit: (c, r, i) => (i % 3 ? shape(c, i % 2 ? '#7f9fc4' : '#a8c4e2', [[0, -r], [r * 0.6, -r * 0.1], [0, r], [-r * 0.6, -r * 0.1]]) : petal(c, '#c85a80', r)) },
  cartethyia: { label: 'Raise the storm', move: 'orbit', main: (c, r, t, k) => { wind(c, r * (0.72 + k * 0.2), t * (1 + k), '#4fb0bb'); at(c, 0, -r * 0.08 - k * r * 0.35, 0, 0.8, () => sword(c, r)); }, bit: (c, r, i) => petal(c, i % 2 ? '#3f9fae' : '#d0a63f', r * 0.9) },
  denia: { label: 'Break it down', move: 'orbit', main: (c, r, t, k) => dwarf(c, r, t + k * 3, k), bit: (c, r, i) => star(c, i % 2 ? '#e0762f' : '#b04a7c', r * 0.8, 6, 0.55) },
  rover: { label: 'Find the frequency', move: 'mirror', main: (c, r, t, k) => echo(c, r * 0.95, t, k), bit: (c, r, i) => ring(c, i % 2 ? '#c79a35' : '#7d8998', 0, 0, r * 0.7, r * 0.22) },
  'rin-len': { label: 'Swap places', move: 'mirror', main: (c, r, t, k) => at(c, 0, 0, k * Math.PI, 1, () => twins(c, r * 1.1, t)), bit: (c, r, i, t) => (i % 2 ? banana(c, r) : orange(c, r * 0.8, t)) },
};
