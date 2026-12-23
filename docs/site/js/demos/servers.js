// Servers. How three servers divide the work, and what happens when one is off.
// Shapes and roles only: no addresses, host names, port numbers or client names belong here.
import { kit } from '../kit.js';

export default function servers(el, live = true) {
  const { add, on, still, stop } = kit(el);
  const N = {
    git: ['GitHub', 'My code', 16, 11, 's'], ctl: ['Control server', 'Dokploy: builds and deploys', 50, 11, 'b'],
    w1: ['Worker 1', 'Client bots, PostgreSQL', 28, 50, 'b'], w2: ['Worker 2', 'Modmail, wikis, Redis', 72, 50, 'b'],
    web: ['Visitors', 'Open a site', 12, 90, 's'], dis: ['Discord', 'Members and messages', 50, 90, 's'], bak: ['Backups', 'S3 storage', 88, 90, 's']
  };
  const E = [['git', 'ctl'], ['ctl', 'w1'], ['ctl', 'w2'], ['web', 'w1'], ['web', 'w2'], ['w1', 'dis'], ['w2', 'dis'], ['w1', 'bak'], ['w2', 'bak']];
  const S = {
    push: ['I push an update', [[['git', 'ctl'], 'GitHub tells the control server there is new code.'], [['ctl', 'w1'], 'It signs in to a worker over SSH and swaps in the new version.']]],
    site: ['Someone opens a site', [[['web', 'w2'], 'The address leads straight to the worker that runs it. The control server is never in the way.'], [['w2', 'web'], "That worker's own Traefik handles HTTPS and answers."]]],
    bot: ['A member writes to a bot', [[['w1', 'dis'], 'The bot calls out to Discord and keeps that line open, so nothing has to be let in.'], [['dis', 'w1'], 'Messages come back down the same line.'], [['w1', 'dis'], 'The bot answers.']]],
    hack: ['Someone tries to break in', [[['web', 'w1', 'no'], 'The firewall only lets in web traffic and my own SSH key. Keep guessing and fail2ban shuts you out.']]],
    back: ['A backup runs', [[['w1', 'bak'], 'Databases are copied to S3, away from the server.'], [['w2', 'bak'], 'So a lost server is a restore, not a loss.']]]
  };
  const off = {}; let story = null, raf = 0, timers = [], auto = null; const clear = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; }; add(clear);
  const hex = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="f-0" d="M0-46L40-23V23L0 46L-40 23V-23Z"></path><path class="f-d" d="M0-46L40-23V23L0 46L-40 23V-23Z"></path><path class="f-l" d="M0-46L40-23L0 0L-40-23Z"></path><path class="f-m" d="M0 0L40-23V23L0 46Z"></path></svg>';
  el.innerHTML = '<div class="sv"><div class="sv__map"><svg class="sv__lines" aria-hidden="true"></svg>' + Object.entries(N).map(([k, n]) => { const srv = n[4] === 'b', tag = live && srv ? 'button' : 'div'; return '<' + tag + (tag === 'button' ? ' type="button" aria-pressed="true" aria-label="' + n[0] + ', running. Press to switch it off"' : '') + ' class="nd" data-k="' + k + '" data-s="' + n[4] + '" style="left:' + n[2] + '%;top:' + n[3] + '%">' + hex + '<strong>' + n[0] + '</strong><span>' + n[1] + '</span></' + tag + '>'; }).join('') + '</div>'
    + (live ? '<div class="sv__side"><div class="s-chips ctl" role="group" aria-label="What happens when">' + Object.entries(S).map(([k, s]) => '<button type="button" class="s-chip" data-story="' + k + '">' + s[0] + '</button>').join('') + '</div><p class="sv__say" role="status">Pick something to follow, or press a server to switch it off.</p></div>' : '<div class="sv__side"><p class="sv__say">I used to connect the servers through a WireGuard mesh I configured by hand. Now each worker has its own Docker, Traefik and firewall, so it can run independently.</p></div>') + '</div>';
  const map = el.querySelector('.sv__map'), sv = el.querySelector('.sv__lines'), say = el.querySelector('.sv__say'), nd = (k) => map.querySelector('[data-k=' + k + ']');
  let P = {};
  function lay() {
    const b = map.getBoundingClientRect(); sv.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height); P = {};
    Object.keys(N).forEach((k) => { const r = nd(k).querySelector('svg').getBoundingClientRect(); P[k] = [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, r.width / 2]; });
    sv.innerHTML = E.map((e) => '<path data-e="' + e.join('-') + '" d="' + line(e[0], e[1]) + '"></path>').join('') + '<g></g>'; paint();
  }
  const line = (a, b) => { const p = P[a], q = P[b], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; return 'M' + (p[0] + u[0] * (p[2] + 4)).toFixed(1) + ' ' + (p[1] + u[1] * (p[2] + 4)).toFixed(1) + 'L' + (q[0] - u[0] * (q[2] + 4)).toFixed(1) + ' ' + (q[1] - u[1] * (q[2] + 4)).toFixed(1); };
  const edge = (a, b) => sv.querySelector('[data-e="' + a + '-' + b + '"]') || sv.querySelector('[data-e="' + b + '-' + a + '"]');
  function paint(on) { sv.querySelectorAll('path').forEach((p) => { const [a, b] = p.dataset.e.split('-'); p.dataset.off = off[a] || off[b] ? 'yes' : 'no'; p.dataset.on = p === on ? 'yes' : 'no'; }); Object.keys(N).forEach((k) => { nd(k).dataset.off = off[k] ? 'yes' : 'no'; }); el.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.story === story))); }
  function send(a, b, no, done) {
    const path = edge(a, b), g = sv.querySelector('g'); if (!path) return done(); paint(path); nd(b).dataset.hit = 'no';
    const L = path.getTotalLength(), back = path.dataset.e !== a + '-' + b, t0 = performance.now(), D = 1100; const dots = [0, 1, 2]; g.innerHTML = dots.map(() => '<circle r="5"' + (no ? ' data-no="yes"' : '') + '></circle>').join('');
    const end = () => { g.innerHTML = ''; nd(b).dataset.hit = no ? 'no-way' : 'yes'; timers.push(setTimeout(() => { nd(b).dataset.hit = ''; }, 700)); done(); };
    if (still) return end();
    const step = (t) => { const f = (t - t0) / D; dots.forEach((_, i) => { let x = f - i * 0.13; if (no && x > 0.86) x = 0.86 - (x - 0.86) * 2.2; x = Math.max(0, Math.min(1, x)); const p = path.getPointAtLength((back ? 1 - x : x) * L); g.children[i].setAttribute('cx', p.x); g.children[i].setAttribute('cy', p.y); g.children[i].style.opacity = f - i * 0.13 < 0 || (f - i * 0.13 >= 1 && !no) ? 0 : 1; }); if (f < 1.28) raf = requestAnimationFrame(step); else end(); }; raf = requestAnimationFrame(step);
  }
  function tell(k) {
    clear(); sv.querySelector('g').innerHTML = ''; story = k; const steps = S[k][1]; let i = 0, text = '';
    const next = () => { if (i >= steps.length) { story = null; paint(); return; } const [[a, b, no], words] = steps[i++], dead = [a, b].find((x) => off[x]);
      if (dead) { say.textContent = N[dead][0] + ' is off, so this stops here. ' + (dead === 'ctl' ? 'Nothing new can be deployed until it is back.' : 'What runs on the other worker is not affected.'); story = null; paint(); return; }
      text += (text ? ' ' : '') + words; say.textContent = text; send(a, b, no, () => timers.push(setTimeout(next, still ? 0 : 500))); }; next();
  }
  on(el, 'click', (e) => { const s = e.target.closest('[data-story]'), n = e.target.closest('button.nd'); if (s) tell(s.dataset.story);
    if (n) { const k = n.dataset.k; clear(); sv.querySelector('g').innerHTML = ''; story = null; off[k] = !off[k]; n.setAttribute('aria-pressed', String(!off[k])); n.setAttribute('aria-label', N[k][0] + (off[k] ? ', off. Press to switch it on' : ', running. Press to switch it off')); paint();
      const ws = off.w1 && off.w2; say.textContent = !off[k] ? N[k][0] + ' is back.' : k === 'ctl' ? 'The control server is off. Every bot and site keeps running. I just cannot deploy until it is back.' : ws ? 'Both workers are off, so everything on them is down until one is back or restored.' : N[k][0] + ' is off, and only what runs on it goes down. The other worker does not notice.'; } });
  const ro = new ResizeObserver(lay); ro.observe(map); add(() => ro.disconnect()); lay();
  return stop;
}
