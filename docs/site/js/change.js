// The change between Frozen and Live, the same in both directions: the emblem turns once while the other mode
// spreads behind a soft gradient edge, from the control that was used.
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const EARLY = ['pointerdown', 'keydown', 'wheel', 'touchmove'];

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

/**
 * `load` is what has to arrive first, and `apply` changes the page. `from` is the control that was used.
 * Rejects if `load` does, or with "cancelled" when the visitor presses Escape while it loads.
 */
export async function change({ from, load, apply }) {
  const status = document.createElement('p'), behind = [...document.querySelectorAll('body > *')], focus = document.activeElement;
  const emblem = turnEmblem();
  let escape, loaded;
  try {
    if (load) {
      status.className = 'vh'; status.setAttribute('role', 'status'); status.textContent = 'Loading the live version'; document.body.append(status);
      behind.forEach((el) => { el.inert = true; });
      const cancelled = new Promise((_, no) => { escape = (e) => { if (e.key === 'Escape') no(new Error('cancelled')); }; document.addEventListener('keydown', escape); });
      loaded = await Promise.race([load, cancelled]);
    }
    // The emblem is seen to start turning before the page changes.
    if (!calm.matches) await wait(120);
  } catch (error) { emblem.stop(true); throw error; } finally {
    document.removeEventListener('keydown', escape); status.remove();
    behind.forEach((el) => { el.inert = false; }); if (load) focus?.focus({ preventScroll: true });
  }
  if (calm.matches || !document.startViewTransition) { emblem.stop(true); apply(loaded); return; }

  const box = from.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  // The light fills the outer part of the ring, and all of it has to pass the farthest corner.
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.46;
  for (const [name, value] of [['--from-x', x], ['--from-y', y], ['--reach', reach]]) root.style.setProperty(name, value + 'px');
  // Without a unit, because older browsers can't divide a length by a length.
  root.style.setProperty('--grow', reach / 256);
  const seam = document.createElement('div'); seam.className = 'seam';
  root.classList.add('is-changing');
  let error;
  const moving = document.startViewTransition(() => { try { apply(loaded); } catch (e) { error = e; } document.body.append(seam); });
  // Nobody waits for it: a press, a key or a scroll finishes it.
  let early = false;
  const finish = (e) => { if (e.repeat) return; early = true; moving.skipTransition(); };
  EARLY.forEach((name) => document.addEventListener(name, finish, { capture: true, passive: true }));
  emblem.settle();
  await moving.finished;
  EARLY.forEach((name) => document.removeEventListener(name, finish, { capture: true }));
  seam.remove(); root.classList.remove('is-changing'); ['--from-x', '--from-y', '--reach', '--grow'].forEach((name) => root.style.removeProperty(name));
  emblem.stop(early);
  if (error) throw error;
}
