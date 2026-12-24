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

// Follow the existing anchors. Native navigation still owns scrolling and history.
const nav = document.querySelector('.s-menu nav');
const links = [...nav.querySelectorAll('a')];
const bar = nav.parentElement;
const line = document.createElement('i');
line.className = 's-marker';
line.setAttribute('aria-hidden', 'true');
bar.append(line);

function locate() {
  const hash = location.hash.startsWith('#p-') ? '#work' : location.hash;
  const current = links.find(link => link.hash === hash) ??
    (document.querySelector('.open__title') ? links[0] : null);
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (!current) {
    line.style.transform = 'scaleX(0)';
    return;
  }
  const width = current.offsetWidth - 20;
  line.style.transform = `translateX(${current.offsetLeft + 10}px) scaleX(${width / 100})`;
}
locate();
new ResizeObserver(locate).observe(bar);
window.addEventListener('hashchange', locate);
window.addEventListener('pageshow', locate);
