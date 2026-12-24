// The only script on the Frozen page, with the three files it imports. It runs the two switches and the "see project"
// links, moves the emblem and the markers, and fetches Live when asked.
import { change } from './change.js';
import { lean } from './lean.js';
import { marker } from './marker.js';

const root = document.documentElement, one = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage is blocked: the choice lasts for this page. */ } };
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const device = matchMedia('(prefers-color-scheme: dark)');
let stand = null, live = false, busy = false, stop = null;
let dark = read('theme') ? read('theme') === 'dark' : device.matches;

const mode = one('.s-switch'), theme = one('.s-theme'), note = one('#live-note'), heroNote = one('#hero-live-note');
const clearNotes = () => { if (note) note.textContent = ''; if (heroNote) heroNote.textContent = ''; };
function paint() {
  root.dataset.theme = (live ? 'live' : 'frozen') + (dark ? '-dark' : '');
  if (live) stand?.();
  mode.setAttribute('aria-checked', live);
  theme.setAttribute('aria-checked', dark);
  all('.only-frozen').forEach((el) => { el.hidden = live; });
  all('.only-live').forEach((el) => { el.hidden = !live; });
}

const failed = (error, target = note) => { if (target) target.textContent = "Live couldn't load. Check your connection and try again."; console.error(error); };
const turnOff = () => { stop?.(); stop = null; live = false; paint(); };

/** `from` is the control the visitor used. The change spreads from there. */
async function thaw(from, target = note) {
  if (busy || live) return;
  busy = true; clearNotes();
  let module, dropped = false;
  const load = import('./live.js').then(async (m) => { if (dropped) return; module = m; await m.prepare(); return m; });
  try {
    await change({ from, load, apply(m) { live = true; paint(); stop = m.start(1600); save('mode', 'live'); } });
  } catch (error) { dropped = true; module?.forget(); turnOff(); if (error.message !== 'cancelled') failed(error, target); }
  busy = false;
}
async function freeze(from) {
  if (busy || !live) return;
  busy = true;
  await change({ from, apply() { turnOff(); save('mode', 'frozen'); } });
  busy = false;
}
/** Live was chosen on an earlier visit. The page is already in its colours, and the demos follow when they are ready. */
async function resume() {
  live = true; paint();
  try { const module = await import('./live.js'); if (live) stop = module.start(); } catch (error) { turnOff(); failed(error); }
}

// Keeps the room of a scrollbar that takes space, so the page doesn't move sideways when a change locks it.
new ResizeObserver(() => { if (innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable'; }).observe(root);
mode.addEventListener('click', () => (live ? freeze(mode) : thaw(mode)));
theme.addEventListener('click', () => change({ from: theme, theme: true, apply() { dark = !dark; save('theme', dark ? 'dark' : 'light'); paint(); } }));
device.addEventListener('change', (e) => { if (!read('theme')) { dark = e.matches; paint(); } });
one('.s-shards')?.addEventListener('click', (e) => thaw(e.currentTarget));
one('[data-break-ice]')?.addEventListener('click', async (e) => {
  const button = e.currentTarget;
  await thaw(one('.hero .s-shards') ?? button, heroNote ?? note);
  if (live && (document.activeElement === button || document.activeElement === document.body)) {
    const target = mode.getClientRects().length ? mode : opener;
    target?.focus({ preventScroll: true });
  }
});
// The link disappears in Live. Keep keyboard focus at that demo unless the visitor moved on.
all('[data-go-live]').forEach((button) => button.addEventListener('click', async () => {
  const demo = button.closest('.s-picker__panel, .part')?.querySelector('[data-demo]');
  await thaw(button);
  if (live && demo && (document.activeElement === button || document.activeElement === document.body)) {
    demo.tabIndex = -1;
    demo.focus({ preventScroll: true });
  }
}));
// The prototype has one sheet. Its Next link targets the corresponding radio in this index.
const next = one('[data-next]');
if (next) next.href = next.dataset.next;
const pick = (radio) => {
  if (!radio?.matches('input[name="project"]')) return;
  radio.checked = true;
  radio.dispatchEvent(new Event('change', { bubbles: true }));
};
all('[data-pick]').forEach((a) => a.addEventListener('click', () => pick(one('#p-' + a.dataset.pick))));
const pickHash = () => pick(document.getElementById(location.hash.slice(1)));
window.addEventListener('hashchange', pickHash);
pickHash();
// On phones the switches are behind one icon. Escape and a press outside close them.
const opener = one('.s-controls__open'), open = (yes) => { opener.setAttribute('aria-expanded', yes); note.textContent = ''; };
opener.addEventListener('click', () => open(opener.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('pointerdown', (e) => { if (!busy && !e.target.closest('.s-controls')) open(false); });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || busy) return; if (one('#controls').contains(document.activeElement)) opener.focus(); open(false); });
all('.needs-js').forEach((el) => { el.hidden = false; });
if (one('.hero .s-shards')) stand = lean(one('.hero .s-shards'), one('.hero'));
all('.s-picker__names').forEach(marker);
if (read('mode') === 'live') resume(); else paint();
