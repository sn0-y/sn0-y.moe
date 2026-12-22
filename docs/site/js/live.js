// Everything Live needs. site.js imports this file only when a visitor turns Live on.
import emblem from './emblem.js';
import glass from './glass.js';
import access from './demos/access.js';
import floe from './demos/floe.js';
import honeypot from './demos/honeypot.js';
import ice from './demos/ice.js';
import leak from './demos/leak.js';
import map from './demos/map.js';
import race from './demos/race.js';
import servers from './demos/servers.js';

const demos = { access, floe, honeypot, leak, map, race, servers };

export function start() {
  const running = new Map();
  // A demo starts when it is first seen, and then keeps its state while the visitor looks at others.
  const seen = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting || running.has(target)) return;
    const picture = [...target.childNodes];
    target.replaceChildren();
    const stop = demos[target.dataset.demo](target);
    running.set(target, () => { stop(); target.replaceChildren(...picture); });
  }), { rootMargin: '600px' });
  document.querySelectorAll('[data-demo]').forEach((el) => seen.observe(el));
  const rest = [ice(document.querySelector('.s-ice')), emblem(document.querySelector('.s-shards')), glass(document)];
  return () => { seen.disconnect(); running.forEach((stop) => stop()); rest.forEach((stop) => stop?.()); };
}
