// Shared by every demo: listeners and observers that clean up after themselves.
export function kit(el) {
  const doc = document, bag = [];
  const add = (f) => bag.push(f);
  return {
    doc,
    add,
    on(node, name, f, options) { node.addEventListener(name, f, options); add(() => node.removeEventListener(name, f, options)); },
    // A token's value where this demo sits.
    v: (name) => getComputedStyle(el).getPropertyValue(name).trim(),
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    // Runs again when the theme changes.
    themed(f) { const w = new MutationObserver(() => requestAnimationFrame(f)); w.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); add(() => w.disconnect()); },
    stop() { bag.splice(0).forEach((f) => f()); }
  };
}
