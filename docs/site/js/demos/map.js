// Map planner. Draw routes, drop markers, run the plan. The map is made up.
import { kit } from '../kit.js';

export default function map(el, live = true) {
  const { add, on, still, stop } = kit(el);
  const NS = 'http://www.w3.org/2000/svg';
  const rooms = [['Start', 20, 250, 150, 120], ['Yard', 210, 200, 170, 170], ['Lab', 60, 40, 180, 130], ['Bridge', 280, 60, 130, 90], ['Tower', 470, 30, 140, 150], ['Dock', 440, 230, 180, 140]];
  const halls = 'M150 250V170M170 310H210M320 200V150M240 105H280M410 105H470M380 300H440M540 230V180';
  let tool = 'route', marks = [], routes = [], hist = [], now = null, raf = 0; add(() => cancelAnimationFrame(raf));
  if (!live) { routes = [[[95, 310], [210, 310], [295, 285], [330, 200], [345, 105], [470, 105], [540, 105]]]; marks = [['smoke', 345, 105], ['goal', 540, 105], ['danger', 440, 300]]; }
  el.innerHTML = '<div class="mpx">' + (live ? '<div class="s-chips ctl" role="group" aria-label="Tools">' + [['route', 'Draw a route'], ['smoke', 'Smoke'], ['danger', 'Danger'], ['goal', 'Goal']].map((t) => '<button type="button" class="s-chip" data-tool="' + t[0] + '">' + t[1] + '</button>').join('') + '<span class="gap"></span><button type="button" class="s-chip" data-a="undo">Undo</button><button type="button" class="s-chip" data-a="clear">Clear</button><button type="button" class="s-button s-button--run label" data-a="play">Run the plan</button></div>' : '')
    + '<svg viewBox="0 0 640 390" role="img" aria-label="Made-up game map with six rooms"><path class="mx-hall" d="' + halls + '"></path>' + rooms.map((r) => '<rect class="mx-room" x="' + r[1] + '" y="' + r[2] + '" width="' + r[3] + '" height="' + r[4] + '" rx="10"></rect><text class="mx-t" x="' + (r[1] + 14) + '" y="' + (r[2] + 26) + '">' + r[0] + '</text>').join('') + '<g data-g="r"></g><g data-g="m"></g><g data-g="p"></g></svg>' + (live ? '<p class="small" role="status">Drag on the map to draw. Every route gets its own player.</p>' : '') + '</div>';
  const svg = el.querySelector('svg'), gr = svg.querySelector('[data-g=r]'), gm = svg.querySelector('[data-g=m]'), gp = svg.querySelector('[data-g=p]'), msg = el.querySelector('[role=status]');
  const smooth = (p) => p.length < 3 ? 'M' + p.map((a) => a.join(' ')).join('L') : 'M' + p[0].join(' ') + p.slice(1, -1).map((a, i) => { const n = p[i + 2]; return 'Q' + a.join(' ') + ' ' + (a[0] + n[0]) / 2 + ' ' + (a[1] + n[1]) / 2; }).join('') + 'L' + p[p.length - 1].join(' ');
  const icon = { smoke: '<circle r="30" class="mx-smoke"></circle><circle r="7" class="mx-dot"></circle>', danger: '<path class="mx-bad" d="M0-15L15 12H-15Z"></path><path class="mx-badl" d="M0-6V3M0 7V8"></path>', goal: '<path class="mx-flag" d="M-6 14V-16L14-9L-6-2"></path>' };
  function draw() {
    gr.innerHTML = routes.concat(now ? [now] : []).filter((r) => r.length > 1).map((r, i) => '<path class="mx-route" data-n="' + (i % 3) + '" d="' + smooth(r) + '"></path><circle class="mx-s" data-n="' + (i % 3) + '" cx="' + r[0][0] + '" cy="' + r[0][1] + '" r="8"></circle>').join('');
    gm.innerHTML = marks.map((m) => '<g transform="translate(' + m[1] + ' ' + m[2] + ')">' + icon[m[0]] + '</g>').join('');
    el.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    const e1 = !hist.length; el.querySelectorAll('[data-a=undo],[data-a=clear]').forEach((b) => { b.disabled = e1; }); const pl = el.querySelector('[data-a=play]'); if (pl) pl.disabled = !routes.length;
  }
  const pt = (e) => { const b = svg.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 640), Math.round((e.clientY - b.top) / b.height * 390)]; };
  if (live) {
    on(svg, 'pointerdown', (e) => { cancelAnimationFrame(raf); gp.innerHTML = ''; const p = pt(e); if (tool === 'route') { now = [p]; svg.setPointerCapture(e.pointerId); } else { marks.push([tool, ...p]); hist.push('m'); } draw(); });
    on(svg, 'pointermove', (e) => { if (!now) return; const p = pt(e), l = now[now.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 12) { now.push(p); draw(); } });
    const up = () => { if (now && now.length > 1) { routes.push(now); hist.push('r'); } now = null; draw(); }; on(svg, 'pointerup', up); on(svg, 'pointercancel', up);
    on(el, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tool) tool = b.dataset.tool;
      if (b.dataset.a === 'undo') { const h = hist.pop(); if (h === 'm') marks.pop(); if (h === 'r') routes.pop(); } if (b.dataset.a === 'clear') { hist = []; marks = []; routes = []; gp.innerHTML = ''; }
      if (b.dataset.a === 'play') play(); draw(); });
    routes = [[[95, 310], [210, 310], [295, 285], [330, 200], [345, 105], [470, 105], [540, 105]]]; hist = ['r'];
  }
  function play() {
    const ps = [...gr.querySelectorAll('.mx-route')], ls = ps.map((p) => p.getTotalLength()); gp.innerHTML = ps.map((_, i) => '<circle class="mx-run" data-n="' + (i % 3) + '" r="11"></circle>').join('');
    const put = (d) => ps.forEach((p, i) => { const a = p.getPointAtLength(Math.min(ls[i], d)); gp.children[i].setAttribute('cx', a.x); gp.children[i].setAttribute('cy', a.y); });
    const max = Math.max(...ls); if (still) { put(max); return; } const t0 = performance.now(); msg.textContent = 'Running the plan'; const step = (t) => { const d = (t - t0) * 0.22; put(d); if (d < max) raf = requestAnimationFrame(step); else msg.textContent = 'Everyone is in place.'; }; cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
  }
  draw();
  return stop;
}
