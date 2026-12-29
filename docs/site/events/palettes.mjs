// Turns each event's two hues into the four themes, on the ice and under it, and corrects lightness until
// every pair reads. Run it alone to print the lowest contrast of each kind: bun docs/site/events/palettes.mjs
import { events } from './data.mjs';

const source = await Bun.file(new URL('../../design-system/tokens.css', import.meta.url)).text();
const themes = ['frozen', 'frozen-dark', 'live', 'live-dark'];
const base = Object.fromEntries(themes.map(theme => {
  const body = new RegExp(`\\[data-theme="${theme}"\\]\\{([^}]*)\\}`).exec(source)[1];
  return [theme, Object.fromEntries([...body.matchAll(/--([\w-]+):([^;]+);/g)].map(m => [m[1], m[2]]))];
}));

const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const parse = text => {
  if (text[0] === '#') return [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16) / 255).concat(1);
  const [r, g, b, a = 1] = text.match(/[\d.]+/g).map(Number);
  return [r / 255, g / 255, b / 255, a];
};
function toLch([r, g, b]) {
  [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function toRgb(L, C, h) {
  for (; ; C -= 0.004) {
    const a = Math.max(C, 0) * Math.cos((h * Math.PI) / 180), b = Math.max(C, 0) * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (C <= 0 || rgb.every(v => v > -0.0005 && v < 1.0005)) return rgb.map(v => gam(Math.min(1, Math.max(0, v))));
  }
}
const hex = rgb => '#' + rgb.slice(0, 3).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = parse(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => hex(parse(a).slice(0, 3).map((v, i) => v * (1 - t) + parse(b)[i] * t));

const deepNames = ['ground', 'deep-1', 'deep-2'];
const accentNames = new Set(['accent', 'link', 'emblem', 'mark', 'thumb', 'facet-light', 'facet', 'facet-deep']);
const keep = new Set(['danger', 'glass', 'glass-menu', 'rim', 'rim-soft', 'drop', 'facet-edge', 'on-accent', 'on-thumb', 'sheet-crack']);
// How light the page is under the ice, from its top to its end.
const under = { frozen: [0.875, 0.815, 0.76], 'frozen-dark': [0.185, 0.145, 0.115], live: [0.83, 0.77, 0.72], 'live-dark': [0.275, 0.215, 0.165] };

export function palette(event, theme, isUnder) {
  const dark = theme.endsWith('-dark'), live = theme.startsWith('live'), out = {};
  const set = (name, L, C, h, alpha = 1) => {
    const rgb = toRgb(L, C, h);
    out[name] = alpha < 1 ? `rgba(${rgb.map(v => Math.round(v * 255))},${alpha})` : hex(rgb);
  };
  for (const [name, value] of Object.entries(base[theme])) {
    if (value === 'transparent') continue;
    const color = parse(value);
    let [L, C, h] = toLch(color);
    if (deepNames.includes(name) && isUnder) { L = under[theme][deepNames.indexOf(name)]; C = Math.max(C, live ? 0.085 : 0.06); }
    if (isUnder && name === 'sheet') L = dark ? L * 0.85 : L - 0.06;
    if (isUnder && !dark && (name === 'ice' || name === 'line' || name === 'surface')) L -= name === 'surface' ? 0.03 : 0.08;
    if (event && !keep.has(name)) {
      const [hue, chroma] = accentNames.has(name) ? event.accent : (dark && event.dark) || event.main;
      const strength = accentNames.has(name) ? (dark && !live ? 0.8 : 1) : name === 'ink' ? 0.5 : live ? 1.7 : dark ? 1 : name === 'ground' || name === 'surface' ? 0.45 : 0.9;
      // Frozen's marks are ink in the light theme. They stay so.
      if (!(theme === 'frozen' && ['emblem', 'mark', 'thumb'].includes(name))) { h = hue; C = chroma * strength * (name.startsWith('surface') ? 0.6 : 1); }
      else { h = event.main[0]; C = Math.min(chroma, 0.04); }
    }
    set(name, L, C, h, color[3]);
    if (keep.has(name) && !name.startsWith('glass') && name !== 'sheet-crack') out[name] = value;
  }
  if (event?.quiet) out.accent = dark ? '#c9ccd0' : '#c4c8cc';
  // Glass picks up the ground.
  const [r, g, b] = parse(out[dark ? 'ground' : 'surface']).map(v => Math.round(v * 255));
  out['glass-menu'] = `rgba(${r},${g},${b},${dark ? 0.82 : 0.76})`;
  out.glass = `rgba(${r},${g},${b},${dark ? 0.55 : 0.4})`;

  const pages = [...deepNames.map(n => out[n]), mix(out['deep-2'], out.sheet, 0.55), mix(out.ground, out.sheet, 0.55)];
  const fix = (name, against, least, h, C) => {
    let [L, c, hue] = toLch(parse(out[name]));
    for (let i = 0; i < 90 && against.some(bg => contrast(out[name], bg) < least); i++) {
      L += dark ? 0.01 : -0.01;
      out[name] = hex(toRgb(Math.min(1, Math.max(0, L)), C ?? c, h ?? hue));
    }
  };
  for (const name of ['ink', 'ink-muted', 'link', 'danger']) fix(name, [...pages, out.surface, ...(name === 'ink' || name === 'ink-muted' ? [out.ice] : [])], 4.6);
  fix('line-strong', pages, 3.1); fix('mark', pages, 3.1); fix('emblem', [out.ground], 3.1);
  const readable = bg => (contrast('#ffffff', bg) >= 4.5 ? '#ffffff' : '#060e25');
  if (live || theme === 'frozen-dark' && out.thumb) { fix('thumb', [out.ground], 3.1); }
  out['on-accent'] = readable(out.accent); out['on-thumb'] = readable(out.thumb);
  return out;
}

export function check(p) {
  const pages = deepNames.map(n => p[n]).concat(mix(p['deep-2'], p.sheet, 0.55), mix(p.ground, p.sheet, 0.55));
  const low = (name, against) => Math.min(...against.map(bg => contrast(p[name], bg)));
  return {
    text: Math.min(low('ink', [...pages, p.surface, p.ice]), low('ink-muted', [...pages, p.surface]), low('link', [...pages, p.surface]), low('danger', pages), contrast(p.ground, p.ink), contrast(p['on-accent'], p.accent), contrast(p['on-thumb'], p.thumb)),
    edge: Math.min(low('line-strong', pages), low('mark', pages)),
  };
}

const hueOf = event => Math.round(event.main[0] - 215);
export function css() {
  let out = '/* Written by palettes.mjs. */\n';
  const low = { text: 99, edge: 99 };
  for (const event of [null, ...events]) for (const isUnder of [false, true]) for (const theme of themes) {
    if (!event && !isUnder) continue;
    const p = palette(event, theme, isUnder), c = check(p);
    for (const kind of ['text', 'edge']) low[kind] = Math.min(low[kind], c[kind]);
    if (c.text < 4.5 || c.edge < 3) throw new Error(`${event?.id ?? 'plain'} ${theme} ${isUnder ? 'under' : ''}: ${JSON.stringify(c)}`);
    const at = `:root${event ? `[data-event="${event.id}"]` : ':not([data-event])'}${isUnder ? '[data-under]' : ':not([data-under])'}[data-theme="${theme}"]`;
    out += `${at}{${Object.entries(p).map(([k, v]) => `--${k}:${v}`).join(';')}}\n${at} main{--line:${p.line}}\n`;
  }
  for (const event of events) out += `:root[data-event="${event.id}"]{--ice-filter:${event.quiet ? 'grayscale(1)' : `hue-rotate(${hueOf(event)}deg)${event.main[1] < 0.03 ? ' saturate(.35)' : ''}`};${event.e.map((c, i) => `--e${i + 1}:${c}`).join(';')}}\n`;
  return { css: out, low };
}
if (import.meta.main) { const { css: text, low } = css(); console.log(`${(events.length * 2 + 1) * 4} palettes, ${text.length} bytes. Lowest text contrast ${low.text.toFixed(2)}, lowest edge ${low.edge.toFixed(2)}`); }
