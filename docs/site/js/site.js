// The only script on the Frozen page. It runs the two switches and the "see project" links, and fetches Live when asked.
const root = document.documentElement, one = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage is blocked: the choice lasts for this page. */ } };
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const device = matchMedia('(prefers-color-scheme: dark)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let live = false, busy = false, stop = null;
let dark = read('theme') ? read('theme') === 'dark' : device.matches;

const mode = one('.s-switch'), theme = one('.s-theme'), note = one('#live-note');
function paint() {
  root.dataset.theme = (live ? 'live' : 'frozen') + (dark ? '-dark' : '');
  mode.setAttribute('aria-checked', live);
  theme.setAttribute('aria-checked', dark);
  all('.only-frozen').forEach((el) => { el.hidden = live; });
}

async function thaw() {
  if (busy || live) return;
  busy = true; note.textContent = '';
  const screen = document.createElement('div');
  screen.className = 's-loading'; screen.setAttribute('role', 'status');
  screen.append(one('.s-shards svg').cloneNode(true));
  screen.insertAdjacentHTML('beforeend', '<span class="vh">Loading the live version</span>');
  document.body.append(screen);
  try {
    // At least one full turn of the emblem, so a fast connection doesn't flash it.
    const [module] = await Promise.all([import('./live.js'), wait(calm.matches ? 0 : 1300)]);
    live = true; paint(); stop = module.start(); save('mode', 'live');
    await wait(60);
  } catch (error) {
    stop?.(); live = false; paint();
    note.textContent = "Live couldn't load. Check your connection and try again.";
    console.error(error);
  }
  screen.dataset.done = '';
  setTimeout(() => screen.remove(), calm.matches ? 0 : 450);
  busy = false;
}
function freeze() { if (busy) return; stop?.(); stop = null; live = false; paint(); save('mode', 'frozen'); }

mode.addEventListener('click', () => (live ? freeze() : thaw()));
theme.addEventListener('click', () => { dark = !dark; save('theme', dark ? 'dark' : 'light'); paint(); });
device.addEventListener('change', (e) => { if (!read('theme')) { dark = e.matches; paint(); } });
one('.s-shards').addEventListener('click', thaw);
all('[data-go-live]').forEach((b) => b.addEventListener('click', thaw));
all('[data-pick]').forEach((a) => a.addEventListener('click', () => { one('#p-' + a.dataset.pick).checked = true; }));
// On phones the switches are behind one icon. Escape and a press outside close them.
const opener = one('.s-controls__open'), open = (yes) => { opener.setAttribute('aria-expanded', yes); note.textContent = ''; };
opener.addEventListener('click', () => open(opener.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('pointerdown', (e) => { if (!busy && !e.target.closest('.s-controls')) open(false); });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || busy) return; if (one('#controls').contains(document.activeElement)) opener.focus(); open(false); });
all('.needs-js').forEach((el) => { el.hidden = false; });
paint();
if (read('mode') === 'live') thaw();
