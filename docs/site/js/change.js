// The change between Frozen and Live, the same in both directions: the emblem turns once while the other mode
// spreads behind a soft gradient edge, from the control that was used.
// Light and dark change the same way, but shorter, with a narrower edge and without the emblem.
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const INPUT = ['pointerdown', 'mousedown', 'click', 'auxclick', 'keydown', 'wheel', 'touchmove'];

/** Ends the turning after a whole turn, with enough of one left to go with the change. */
function lastTurn(svg) {
  const turn = svg.getAnimations().find((a) => a.animationName === 's-turn'), long = turn?.effect.getTiming().duration;
  if (turn) turn.effect.updateTiming({ iterations: Math.ceil((turn.currentTime + long * 0.7) / long) });
  return turn?.finished.catch(() => {});
}

/** The emblem that turns: the one on the first screen while it is in view, otherwise one over the page. */
function turnEmblem() {
  const own = document.querySelector('.hero .s-shards'), box = own?.getBoundingClientRect();
  if (box && box.top > -box.height / 2 && box.bottom < innerHeight + box.height / 2) {
    own.classList.add('is-turning');
    const end = () => own.classList.remove('is-turning');
    let turned;
    return { over: false, settle: () => { turned = lastTurn(own.querySelector('svg')); }, stop: (now) => { if (now || calm.matches || !turned) end(); else turned.then(end); } };
  }
  const screen = document.createElement('div');
  screen.className = 'turning is-turning';
  const svg = document.querySelector('.s-shards svg') ?? document.querySelector('#emblem').content.firstElementChild;
  screen.append(svg.cloneNode(true));
  document.body.append(screen);
  // It fades first and is removed at the end: the browser drops the whole change when a part of it leaves the page.
  return { over: true, settle: () => wait(820).then(() => { screen.dataset.done = ''; }), stop: () => screen.remove() };
}

const LISTENING = { capture: true, passive: false }, LIFT = ['pointerup', 'pointercancel', 'keyup'], HELD = ['click', 'keydown', 'keyup', 'pointerdown'];
const block = (e) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };

/** Drops what is left of a press or a key that began during the change, until the next one. */
function dropHeld() {
  const drop = (e) => { if (e.type === 'click' || e.repeat) block(e); else HELD.forEach((name) => removeEventListener(name, drop, LISTENING)); };
  HELD.forEach((name) => addEventListener(name, drop, LISTENING));
}

/** Holds the page still and drops what the visitor does. Browser shortcuts and zooming get through. */
function hold(isLoading) {
  let held = false;
  const lift = () => { held = false; };
  const drop = (e) => {
    if (e.type === 'pointerdown' || e.type === 'keydown') held = true;
    if (e.target.closest?.('.s-cancel')) return;
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^(F\d|Audio|Browser|Launch|Media)/.test(e.key) || (isLoading() && ['Escape', 'Tab'].includes(e.key)))) return;
    if ((e.type === 'wheel' && e.ctrlKey) || e.touches?.length > 1) return;
    block(e);
  };
  INPUT.forEach((name) => addEventListener(name, drop, LISTENING));
  LIFT.forEach((name) => addEventListener(name, lift, LISTENING));
  root.style.overflow = 'hidden';
  scrollTo({ top: scrollY, behavior: 'instant' }); // Stops a smooth scroll on its way.
  return () => { INPUT.forEach((name) => removeEventListener(name, drop, LISTENING)); LIFT.forEach((name) => removeEventListener(name, lift, LISTENING)); root.style.overflow = ''; if (held) dropHeld(); };
}

/**
 * `load` is what has to arrive first, and `apply` changes the page. `from` is the control that was used.
 * Rejects if `load` does, or with "cancelled" when the visitor presses Escape while it loads.
 * Once loaded it plays to the end. With reduced motion it is immediate and holds nothing.
 */
export async function change({ from, load, apply, theme = false }) {
  let loading = Boolean(load);
  const release = calm.matches ? () => {} : hold(() => loading);
  try { await play({ from, load: load?.then((loaded) => { loading = false; return loaded; }), apply, theme }); } finally { release(); }
}

async function play({ from, load, apply, theme }) {
  // Shown only when Live takes more than a second.
  const button = document.createElement('button'); let slow;
  const status = document.createElement('p'), behind = [...document.querySelectorAll('body > *')], focus = document.activeElement;
  const emblem = theme ? null : turnEmblem();
  let escape, loaded;
  try {
    if (load) {
      status.className = 'vh'; status.setAttribute('role', 'status'); status.textContent = 'Loading the live version'; document.body.append(status);
      behind.forEach((el) => { el.inert = true; });
      const cancelled = new Promise((_, no) => { escape = (e) => { if (e.key === 'Escape') no(new Error('cancelled')); }; document.addEventListener('keydown', escape); button.addEventListener('click', () => no(new Error('cancelled'))); });
      button.type = 'button'; button.className = 's-button s-button--quiet s-cancel'; button.textContent = 'Cancel';
      slow = setTimeout(() => document.body.append(button), 1000);
      loaded = await Promise.race([load, cancelled]);
    }
    // The emblem is seen to start turning before the page changes.
    if (emblem && !calm.matches) await wait(120);
  } catch (error) { emblem?.stop(true); throw error; } finally {
    document.removeEventListener('keydown', escape); status.remove(); clearTimeout(slow); button.remove();
    behind.forEach((el) => { el.inert = false; }); if (load) focus?.focus({ preventScroll: true });
  }
  if (calm.matches || !document.startViewTransition) { emblem?.stop(true); apply(loaded); return; }

  const box = from.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  // The light fills the outer part of the ring, from .46 of its radius or .6 for a theme, and all of it has to pass the farthest corner.
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / (theme ? 0.6 : 0.46);
  for (const [name, value] of [['--from-x', x], ['--from-y', y], ['--reach', reach]]) root.style.setProperty(name, value + 'px');
  // Without a unit, because older browsers can't divide a length by a length.
  root.style.setProperty('--grow', reach / 256);
  const seam = document.createElement('div'); seam.className = 'seam';
  root.classList.add('is-changing'); root.classList.toggle('is-theme', theme);
  let error;
  const moving = document.startViewTransition(() => { try { apply(loaded); } catch (e) { error = e; } document.body.append(seam); });
  emblem?.settle();
  try { await moving.finished; } catch { /* The browser dropped the transition, for example in a hidden tab. */ } finally {
    seam.remove(); root.classList.remove('is-changing', 'is-theme'); ['--from-x', '--from-y', '--reach', '--grow'].forEach((name) => root.style.removeProperty(name));
    emblem?.stop(Boolean(error));
  }
  if (error) throw error;
}
