// The line under the chosen name slides to the next one. Without this script the stylesheet underlines it.
export function marker(names) {
  const line = document.createElement('i'); line.className = 'marker'; line.setAttribute('aria-hidden', 'true');
  names.append(line); names.classList.add('has-marker');
  const place = () => {
    const name = names.querySelector(':checked + span'); if (!name) return;
    const a = name.getBoundingClientRect(), b = names.getBoundingClientRect();
    line.style.transform = `translate(${a.left - b.left}px, ${a.bottom - b.top + 3}px) scaleX(${a.width / 100})`;
  };
  names.addEventListener('change', place);
  new ResizeObserver(place).observe(names);
  document.fonts?.ready.then(place);
  return place;
}
