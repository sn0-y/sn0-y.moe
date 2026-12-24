import { marker } from './marker.js';

const root = document.documentElement;
const controls = document.querySelector('.s-controls');
const opener = controls.querySelector('.s-controls__open');
const mode = controls.querySelector('.s-switch');
const theme = controls.querySelector('.s-theme');
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
let live = false;
try {
  const saved = sessionStorage.getItem('feedback');
  if (saved) {
    dark = saved.endsWith('-dark');
    live = saved.startsWith('live');
  }
} catch { /* Keep the device default if storage is blocked. */ }

function paint() {
  root.dataset.theme = (live ? 'live' : 'frozen') + (dark ? '-dark' : '');
  mode.setAttribute('aria-checked', live);
  theme.setAttribute('aria-checked', dark);
}
function toggle(event) {
  if (event.currentTarget === mode) live = !live;
  else dark = !dark;
  paint();
  try { sessionStorage.setItem('feedback', root.dataset.theme); } catch { /* Page only. */ }
}
paint();
controls.hidden = false;
mode.onclick = theme.onclick = toggle;
opener.onclick = () => opener.ariaExpanded = String(opener.ariaExpanded !== 'true');
controls.onfocusout = event => {
  if (event.relatedTarget && !controls.contains(event.relatedTarget)) opener.ariaExpanded = 'false';
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && opener.ariaExpanded === 'true') {
    opener.ariaExpanded = 'false';
    opener.focus();
  }
});

// Native activation still owns the click. Enter has no sustained :active
// state on a link, so show the same inset for the duration of the key.
const held = new Map();
function release(key) {
  const control = held.get(key);
  if (!control) return;
  held.delete(key);
  if (![...held.values()].includes(control)) control.classList.remove('pressed');
}
function resetPresses() {
  for (const control of held.values()) control.classList.remove('pressed');
  held.clear();
}
document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const control = event.target.closest('button, summary, label, a');
  if (!control || held.get(event.key) === control) return;
  release(event.key);
  held.set(event.key, control);
  control.classList.add('pressed');
});
document.addEventListener('keyup', event => release(event.key));
document.addEventListener('focusout', resetPresses);
window.addEventListener('blur', resetPresses);
window.addEventListener('pagehide', resetPresses);

function locate() {
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (location.hash || '#work')) {
      link.setAttribute('aria-current', 'page');
      document.title = link.textContent + ' · Feedback trial · sn0-y';
    } else link.removeAttribute('aria-current');
  }
}
locate();
window.addEventListener('hashchange', locate);
for (const names of document.querySelectorAll('fieldset')) {
  const place = marker(names);
  const line = names.querySelector('.marker');
  line.className = 's-marker';
  names.dataset.marker = '';
  place();
  requestAnimationFrame(() => line.dataset.move = '');
}
document.addEventListener('pointerdown', event => {
  if (!controls.contains(event.target)) opener.ariaExpanded = 'false';
});

// Carry the underline across a native navigation without intercepting links.
const previous = window.navigation?.activation?.from?.url;
if (previous && new URL(previous).pathname === location.pathname) {
  const hash = new URL(previous).hash || '#work';
  const before = [...document.querySelectorAll('nav a')].find(link => link.hash === hash);
  const after = document.querySelector('nav [aria-current]');
  if (before && after && before !== after) {
    const a = before.getBoundingClientRect();
    const b = after.getBoundingClientRect();
    after.style.setProperty('--from', (a.left - b.left + (a.width - b.width) / 2) + 'px');
    after.style.setProperty('--ratio', (a.width - 24) / (b.width - 24));
    after.dataset.arriving = '';
  }
}
