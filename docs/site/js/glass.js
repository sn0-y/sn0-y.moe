// Clear glass that bends what is behind it, for Live. Chromium only; other browsers keep the plain blur from the stylesheet.
import { kit } from './kit.js';

export default function glass(root) {
  const { doc, add, stop } = kit(root), brands = navigator.userAgentData?.brands ?? [];
  if (!brands.some((b) => b.brand === 'Chromium') || matchMedia('(prefers-reduced-transparency: reduce)').matches) return stop;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), all = [...root.querySelectorAll('.s-glass')];
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute'; doc.body.append(svg);
  const id = (el) => 'lens' + all.indexOf(el);
  // Draws a map of how a rounded edge bends light and uses it as the backdrop filter.
  function lens(el) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), bezel = Math.min(26, h * 0.42);
    const c = doc.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      let nx = 0, ny = 0, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l * Math.sign(px); ny = qy / l * Math.sign(py); }
      else if (qx > qy) { dist = r - qx; nx = Math.sign(px); } else { dist = r - qy; ny = Math.sign(py); }
      const t = Math.max(0, 1 - dist / bezel), k = t * t, o = (j * w + i) * 4;
      d[o] = 128 - nx * k * 127; d[o + 1] = 128 - ny * k * 127; d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    let f = svg.querySelector('#' + id(el));
    if (!f) { f = doc.createElementNS('http://www.w3.org/2000/svg', 'filter'); f.id = id(el); svg.appendChild(f); }
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
    [['x', 0], ['y', 0], ['width', w], ['height', h]].forEach(([k, v]) => f.setAttribute(k, v));
    f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="1.2" result="s"/><feDisplacementMap in="s" in2="m" scale="${Math.min(90, h * 1.1)}" xChannelSelector="R" yChannelSelector="G"/>`;
    el.style.backdropFilter = `url(#${id(el)}) saturate(1.5)`;
  }
  const watch = new ResizeObserver((list) => list.forEach((e) => lens(e.target)));
  all.forEach((el) => watch.observe(el));
  add(() => { watch.disconnect(); svg.remove(); all.forEach((el) => { el.style.backdropFilter = ''; }); });
  return stop;
}
