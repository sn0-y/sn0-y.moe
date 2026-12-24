// Everything Live needs. site.js imports this file only when a visitor turns Live on.
import blend from './blend.js';
import deep from './deep.js';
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
import steps from './steps.js';

const demos = { access, floe, honeypot, leak, map, race, servers };

const each = (selector, f) => [...document.querySelectorAll(selector)].map((el) => f(el));
let ices = null;

/** The slow part, drawing the ice. It happens out of sight while the emblem turns, so the change itself stays smooth. */
export async function prepare() {
  ices ??= each('.s-ice', ice);
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done))));
}

/** Undoes `prepare` when the visitor changes their mind. */
export function forget() { ices?.forEach((stop) => stop?.()); ices = null; }

/** Demos further down start `later` milliseconds after the ones in view, so they don't get in the way of the change. */
export function start(later = 0) {
  const running = new Map();
  // A demo starts when it is first seen, and then keeps its state while the visitor looks at others.
  const watch = (rootMargin) => {
    const seen = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting || running.has(target)) return;
      const picture = [...target.childNodes];
      target.replaceChildren();
      const stop = demos[target.dataset.demo](target);
      running.set(target, () => { stop(); target.replaceChildren(...picture); });
    }), { rootMargin });
    document.querySelectorAll('[data-demo]').forEach((el) => seen.observe(el));
    return seen;
  };
  let seen = watch(later ? '0px' : '600px');
  const timer = later && setTimeout(() => { seen.disconnect(); seen = watch('600px'); }, later);
  ices ??= each('.s-ice', ice);
  const rest = [...each('.s-index', blend), ...each('.s-shards', emblem), ...each('[data-steps]', steps), ...each('.deep', deep), glass(document)];
  return () => { clearTimeout(timer); seen.disconnect(); running.forEach((stop) => stop()); rest.forEach((stop) => stop?.()); forget(); };
}
