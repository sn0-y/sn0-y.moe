// The event on the page: its line on the first screen, the countdown, the message, the welcome and the water.
import { lettering } from './lettering.js';
import { startEffect } from './effects.js';
import { startBubbles } from './bubbles.js';

const { events, notes, flake } = JSON.parse(document.querySelector('#event-data').textContent);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const isLive = () => root.dataset.theme?.startsWith('live');
const find = id => events.find(event => event.id === id);
const el = (tag, props = {}, ...kids) => { const node = Object.assign(document.createElement(tag), props); node.append(...kids); return node; };
const html = text => { const t = document.createElement('template'); t.innerHTML = text; return t.content; };
const arabic = /[\u0600-\u06ff]{3}/;
const saw = text => text.replaceAll('ﷺ', `<svg class="saw" viewBox="${lettering.saw.box}" role="img" aria-label="peace be upon him"><path d="${lettering.saw.d.join('')}"/></svg>`);
const hero = document.querySelector('.hero');
let stops = [], timer;

const word = (id, extra = '') => lettering[id] && `<svg class="${extra}" viewBox="${lettering[id].box}" aria-hidden="true">${lettering[id].d.map((d, i) => `<path d="${d}" style="--n:${i}"/>`).join('')}</svg>`;

function left(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
}
const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** The emblem grows in seven parts: its centre, then an arm a day. */
function snowflake() {
  const ticks = Array.from({ length: 60 }, (_, i) => `<line class="tick" x1="626" y1="112" x2="626" y2="${i % 10 ? 132 : 146}" transform="rotate(${i * 6} 626 626)"/>`).join('');
  return `<svg class="day__flake" viewBox="100 100 1052 1052" aria-hidden="true"><g class="ticks">${ticks}</g><defs>${flake.map((_, i) => `<clipPath id="grow-${i}"><circle cx="626" cy="626" r="0"/></clipPath>`).join('')}</defs>${flake.map((d, i) => `<path class="ghost" d="${d}"/><path class="grown" fill-rule="evenodd" d="${d}" clip-path="url(#grow-${i})"/>`).join('')}</svg>`;
}
function grow(svg, ms) {
  const done = 7 - Math.min(7, ms / 864e5);
  flake.forEach((_, i) => {
    const part = Math.min(1, Math.max(0, done - i));
    svg.querySelector(`#grow-${i} circle`).setAttribute('r', i ? (part ? 130 + part * 350 : 0) : part * 300);
  });
}
function countdown(event, at) {
  const box = el('div', { className: 'day day--count' });
  box.append(html(`${snowflake()}<div><b></b><span class="day__left" role="timer" aria-live="off"></span></div>`));
  box.querySelector('b').textContent = event.title;
  const svg = box.querySelector('svg'), text = box.querySelector('.day__left'), ticks = [...svg.querySelectorAll('.tick')];
  let shown = '';
  const draw = () => {
    const ms = at - Date.now();
    if (ms <= 0) { window.__events.arrived?.(event.id); setup(); return; }
    const t = left(ms), live = isLive();
    grow(svg, ms);
    svg.querySelector('.ticks').style.display = live ? '' : 'none';
    ticks.forEach((tick, i) => tick.toggleAttribute('data-on', i < t.s));
    const next = live ? `${t.d}|${t.h}|${t.m}|${t.s}` : `in ${t.d ? `${plural(t.d, 'day')}${t.h ? ` and ${plural(t.h, 'hour')}` : ''}` : t.h ? plural(t.h, 'hour') : 'less than an hour'}`;
    if (next !== shown) {
      if (live) text.replaceChildren(...[[t.d, 'days'], [t.h, 'hours'], [t.m, 'min'], [t.s, 'sec']].map(([n, unit]) => el('span', {}, String(n).padStart(2, '0'), el('small', { textContent: unit }))));
      else text.textContent = next;
      shown = next;
    }
  };
  draw();
  const run = () => { clearInterval(timer); draw(); if (isLive() && !document.hidden) timer = setInterval(draw, 1000); };
  const watch = new MutationObserver(run);
  watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', run);
  queueMicrotask(run);
  stops.push(() => { clearInterval(timer); watch.disconnect(); document.removeEventListener('visibilitychange', run); });
  return box;
}

function note(event) {
  const { greeting, lines } = notes[event.id];
  const section = el('section', { className: 'part note', id: 'note' });
  const paragraphs = lines.map(line => arabic.test(line) ? `<p lang="ar" dir="rtl">${line}</p>` : `<p>${saw(line)}</p>`).join('');
  const first = !greeting ? '' : arabic.test(greeting) ? `<p class="vh" lang="ar" dir="rtl">${greeting}</p>` : `<p class="deck first"${/[\u3040-\u30ff]/.test(greeting) ? ' lang="ja"' : ''}>${greeting}</p>`;
  section.append(html(`<h2 class="s-rule heading"><span>${saw(event.title)}</span></h2><div class="note__in"><div>${word(event.id, 'note__word') ?? `<p class="masthead note__word--text" aria-hidden="true">${{ 'new-year': '2027', miku: '39', programmers: '256', birthday: '25.08' }[event.id] ?? event.when}</p>`}</div><div class="note__text">${first}${paragraphs}<p class="note__sign"><span aria-hidden="true">—</span>${word('snowy')}<span class="vh">— snowy</span></p><div class="note__do"><p role="status"></p></div></div></div>`));
  const sign = section.querySelector('.note__sign');
  sign.style.setProperty('--pace', '260ms');
  const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { sign.classList.add('is-drawn'); seen.disconnect(); } }, { threshold: 0.9 });
  seen.observe(sign);
  stops.push(() => seen.disconnect());
  return section;
}

export function welcome(event) {
  document.querySelector('.welcome')?.remove();
  if (event.quiet || !isLive() || calm.matches) return;
  const drawn = word(event.id), layer = el('div', { className: 'welcome' });
  layer.innerHTML = drawn ? drawn.replace('class=""', 'class="is-drawn"') : `<strong aria-hidden="true">${[...(event.id === 'new-year' ? 'Hello, 2027' : event.id === 'miku' ? '39!' : notes[event.id].greeting || event.title)].map((c, i) => `<span style="--n:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</strong>`;
  layer.append(el('p', { innerHTML: saw(event.title) }), el('button', { className: 's-button s-button--quiet label', type: 'button', textContent: 'Skip' }));
  const close = () => { layer.remove(); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  layer.addEventListener('click', close);
  layer.addEventListener('animationend', e => { if (e.target === layer) close(); });
  addEventListener('keydown', key);
  document.body.append(layer);
}

export function setup() {
  for (const stop of stops.splice(0).reverse()) stop();
  document.querySelectorAll('.day, .note, .day-canvas, .bubbles, .above, .light').forEach(node => node.remove());
  delete root.dataset.paper;
  window.__events.paint();
  const now = window.__events.state(), event = find(now.id), coming = find(now.next);
  let action;

  if (hero) {
    const text = hero.querySelector('.masthead').parentElement;
    if (event) {
      const line = el('p', { className: 'day' });
      line.append(el('span', {}, el('b', { innerHTML: saw(event.title) }), el('a', { className: 's-link', href: '#note', textContent: event.quiet ? 'Read what I wrote for today' : 'Read my note for today' })));
      text.prepend(line);
      const section = note(event);
      document.querySelector('.home').prepend(section);
      action = section.querySelector('.note__do');
    } else if (coming) text.prepend(countdown(coming, now.at));
  } else {
    document.body.append(html(`<svg class="above" viewBox="0 0 1440 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path class="slab" d="M-400 0H1840V92L1700 128 1580 96 1450 150 1330 118 1240 176 1150 120 1092 64 1010 34 930 70 872 132 760 104 640 168 520 112 400 142 270 92 150 134 20 98-120 140-400 104Z"/><path class="hole" d="M930 0 910 38 930 70 1010 34 1092 64 1130 20 1118 0Z"/><path class="crack" d="M640 168 600 60 660 0M600 60 400 142M1240 176 1260 70 1210 0M1260 70 1450 150M150 134 210 50 170 0"/><path class="rim" d="M-400 104-120 140 20 98 150 134 270 92 400 142 520 112 640 168 760 104 872 132 930 70 1010 34 1092 64 1150 120 1240 176 1330 118 1450 150 1580 96 1700 128 1840 92"/></svg><div class="light" aria-hidden="true"></div>`));
  }

  // The parts that belong to Live start and stop with it.
  let live = [];
  const follow = () => {
    if (isLive() === live.length > 0) return;
    if (live.length) { for (const stop of live.splice(0)) stop(); action?.querySelectorAll('button').forEach(b => b.remove()); document.querySelector('.welcome')?.remove(); delete root.dataset.paper; return; }
    live.push(() => {});
    if (!hero && !event?.quiet && !calm.matches) live.push(startBubbles(window.__fell));
    if (event) {
      const effect = startEffect(event, hero, action?.querySelector('[role=status]'));
      live.push(effect.stop);
      if (action && effect.label) action.prepend(el('button', { className: 's-button label', type: 'button', textContent: effect.label, onclick: effect.press }));
      if (action && !event.quiet && !calm.matches) action.querySelector('[role=status]').before(el('button', { className: 's-button s-button--quiet label', type: 'button', textContent: 'Replay the welcome', onclick: () => welcome(event) }));
      let greeted = true;
      try { greeted = sessionStorage.getItem(`welcomed-${event.id}`) !== null; if (hero) sessionStorage.setItem(`welcomed-${event.id}`, ''); } catch { /* Storage is blocked: no welcome. */ }
      if (hero && !greeted) { const wait = setInterval(() => { if (!root.classList.contains('s-changing')) { clearInterval(wait); welcome(event); } }, 100); live.push(() => clearInterval(wait)); }
    }
  };
  const watch = new MutationObserver(follow);
  watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  follow();
  stops.push(() => { watch.disconnect(); for (const stop of live.splice(0)) stop(); });
}

setup();
// The page stays open past midnight.
let last = JSON.stringify([window.__events.state().id, window.__events.state().next]);
document.addEventListener('visibilitychange', () => {
  const now = JSON.stringify([window.__events.state().id, window.__events.state().next]);
  if (!document.hidden && now !== last) { last = now; setup(); }
});

// The hidden selector: a sequence of keys, or six presses on the snowflake in the menu.
const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let place = 0, taps = [];
const unlock = focus => import('./selector.js').then(({ open }) => open({ events, setup, welcome, find }, focus));
addEventListener('keydown', event => {
  if (event.target.closest?.('input:not([type=radio]), select, textarea') || event.repeat) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  place = key === code[place] ? place + 1 : key === code[0] ? (place === 2 && key === code[0] ? 2 : 1) : 0;
  if (place === code.length) { place = 0; unlock(true); }
});
document.querySelector('.s-menu a')?.addEventListener('click', event => {
  taps = [...taps.filter(t => event.timeStamp - t < 4000), event.timeStamp];
  if (taps.length === 6) { taps = []; event.preventDefault(); unlock(true); }
});
try { if (sessionStorage.getItem('selector-open')) unlock(false); } catch { /* Storage is blocked. */ }
