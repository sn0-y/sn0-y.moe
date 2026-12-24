// At most one outgoing panel. Keep its demo mounted, but immediately remove
// its controls from pointer and keyboard navigation.
export default function blend(picker) {
  const names = picker.querySelector('.s-picker__names');
  const selected = () => picker.querySelector(`[data-panel="${names.querySelector(':checked').id.slice(2)}"]`);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = selected();
  let incoming, outgoing;

  function reset() {
    incoming?.cancel();
    outgoing?.cancel();
    incoming = outgoing = null;
    const previous = picker.querySelector('[data-leaving]');
    if (previous) {
      delete previous.dataset.leaving;
      previous.inert = false;
    }
  }

  function change() {
    const next = selected();
    if (next === current) return;
    const previous = current;
    current = next;
    const from = getComputedStyle(previous).opacity;
    const to = next.inert ? getComputedStyle(next).opacity : 0;
    reset();
    if (reduced.matches) return;
    previous.inert = true;
    previous.dataset.leaving = '';
    outgoing = previous.animate([{ opacity: from }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    const exit = outgoing;
    exit.onfinish = () => {
      if (exit !== outgoing) return;
      delete previous.dataset.leaving;
      previous.inert = false;
      exit.cancel();
      outgoing = null;
    };
    incoming = next.animate([
      { opacity: to, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 240, easing: 'cubic-bezier(.16,.86,.28,1)' });
  }

  names.addEventListener('change', change);
  reduced.addEventListener('change', reset);
  return () => {
    names.removeEventListener('change', change);
    reduced.removeEventListener('change', reset);
    reset();
  };
}
