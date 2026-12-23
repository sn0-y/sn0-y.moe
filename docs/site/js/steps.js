// "Play the steps" goes through them, one after the other. Choosing a step, or a second press, stops it.
export default function steps(el) {
  const button = el.querySelector('[data-play]'), all = [...el.querySelectorAll('input')];
  if (!button) return () => {};
  let timer = 0;
  const stop = () => { clearTimeout(timer); timer = 0; button.textContent = 'Play the steps'; };
  const show = (i) => { all[i].checked = true; all[i].dispatchEvent(new CustomEvent('change', { bubbles: true, detail: 'played' })); };
  const next = () => { const i = all.findIndex((a) => a.checked) + 1; show(i); if (i < all.length - 1) timer = setTimeout(next, 2200); else stop(); };
  const press = () => {
    if (timer) { stop(); return; }
    button.textContent = 'Stop';
    if (all.at(-1).checked) { show(0); timer = setTimeout(next, 1400); } else { timer = 1; next(); }
  };
  const chosen = (e) => { if (e.detail !== 'played') stop(); };
  button.addEventListener('click', press); el.addEventListener('change', chosen);
  return () => { stop(); button.removeEventListener('click', press); el.removeEventListener('change', chosen); };
}
