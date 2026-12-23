// Writes prize-draw.html, the example of a project page (#53): bun docs/site/build-prize-draw.mjs
// The site gets its own version in Astro. What matters here is where each ticket is in each step.
import { readFileSync, writeFileSync } from 'node:fs';
const here = (name) => new URL(name, import.meta.url), home = readFileSync(here('index.html'), 'utf8'), content = readFileSync(here('../content.md'), 'utf8');
const cut = (text, from, to) => text.slice(text.indexOf(from) + from.length, text.indexOf(to, text.indexOf(from) + from.length));
const about = cut(content, '### Prize draw\n', '\n### ');
const html = (s) => s.trim().replace(/\n/g, ' ').replace(/&/g, '&amp;');

// The same numbers every time.
let seed = 11; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PEOPLE = 40, MINE = 14, W = 560, H = 400;
const at = (x, y, scale = 1, turn = 0) => `translate(${Math.round(x)}px,${Math.round(y)}px) rotate(${turn}deg) scale(${scale})`;
const tickets = Array.from({ length: PEOPLE }, () => ({ p: [], o: [] }));
const put = (t, step, seen, ...place) => { t.p[step] = at(...place); t.o[step] = seen; };

// 1 Check in: three messages, and a ticket for each. The last one is the visitor's.
const messages = [66, 196, 326];
tickets.forEach((t, i) => { const m = i === MINE ? 2 : i % 2; put(t, 1, i === MINE || i < 2 ? 1 : 0, 430, messages[m], 1.9, [-7, 5, -4][m]); });
// 2 Count: a pile for each person, as many tickets as days.
const days = [5, 2, 7, 1, 4, 6], piles = days.flatMap((n, person) => Array.from({ length: n }, (_, k) => [75 + person * 82, 318 - k * 31]));
{ const mine = piles.splice(5 + 2 + 6, 1)[0]; let k = 0; tickets.forEach((t, i) => { const place = i === MINE ? mine : piles[k++]; put(t, 2, place ? 1 : 0, ...(place ?? [280, 180]), 1.25); }); }
// 3 Shortlist: 40 of everyone.
const crowd = Array.from({ length: 77 }, (_, i) => [40 + (i % 11) * 48, 38 + Math.floor(i / 11) * 54]), order = shuffle(crowd.map((_, i) => i));
tickets.forEach((t, i) => put(t, 3, 1, ...crowd[order[i]], 1.05));
const left = order.slice(PEOPLE).map((i) => crowd[i]);
// 4 Group: five groups of eight.
const groups = [[108, 72], [452, 72], [280, 200], [108, 328], [452, 328]], lane = (y) => 46 + y * 44;
const seat = shuffle([...tickets.keys()].filter((i) => i !== MINE)); seat.splice(2 * 8 + 3, 0, MINE);
// 5 Roll and 6 Race: the group in the middle runs. Lane by lane, the place each one gets.
const places = [6, 2, 8, 3, 1, 7, 5, 4], ends = [0, 474, 452, 430, 408, 316, 282, 244, 196];
seat.forEach((i, n) => {
  const t = tickets[i], g = Math.floor(n / 8), k = n % 8, [x, y] = groups[g];
  put(t, 4, 1, x - 66 + (k % 4) * 44, y - 18 + Math.floor(k / 4) * 36, 1.25);
  if (g === 2) { t.lane = k; put(t, 5, 1, 70, lane(k), 1.1); put(t, 6, 1, ends[places[k]], lane(k) - 9, 0.92); }
  else { const away = [x < 280 ? -60 : 620, y]; put(t, 5, 0, ...away, 0.6); put(t, 6, 0, ...away, 0.6); }
});

const ticket = (mine) => `<path class="tk${mine ? ' tk--mine' : ''}" d="M-15-10H15V-3.5A3.5 3.5 0 0 0 15 3.5V10H-15V3.5A3.5 3.5 0 0 0-15-3.5Z"/><path class="tk__cut" d="M6-8V8"/>`;
const cart = '<g class="cart"><path class="head" d="M-24 8H24L18 25H-18Z"/><circle class="solid" cx="-11" cy="27" r="5"/><circle class="solid" cx="11" cy="27" r="5"/></g>';
const draw = tickets.map((t, i) => [i, `<g class="t" style="--i:${i};${[1, 2, 3, 4, 5, 6].map((s) => `--p${s}:${t.p[s]};--o${s}:${t.o[s]}`).join(';')}">${t.lane === undefined ? '' : cart}${ticket(i === MINE)}</g>`]).sort(([a], [b]) => (a === MINE) - (b === MINE)).map(([, s]) => s).join('\n');
const message = (y, i) => `<path class="rail" d="M298 ${y}H384" stroke-dasharray="2 7"/><circle class="head" cx="60" cy="${y - 30}" r="17"/><rect class="bar" x="92" y="${y - 50}" width="${[96, 74, 112][i]}" height="10" rx="5"/><rect class="paper" x="92" y="${y - 30}" width="190" height="82" rx="10"/><circle class="rail" cx="134" cy="${y + 11}" r="20" fill="none"/><path class="rail" d="M134 ${y - 17}V${y - 3}M134 ${y + 25}V${y + 39}M106 ${y + 11}H120M148 ${y + 11}H162"/>${[0, 1, 2].map((k) => `<rect class="bar" x="180" y="${y - 12 + k * 18}" width="${[78, 54, 66][(k + i) % 3]}" height="9" rx="4.5"/>`).join('')}`;
const parts = {
  1: messages.map(message).join(''),
  2: `<path class="rail" d="M34 338H526"/>` + days.map((_, i) => `<circle class="head" cx="${75 + i * 82}" cy="357" r="9"/><path class="head" d="M${59 + i * 82} 386a16 16 0 0 1 32 0Z"/>`).join(''),
  3: left.map(([x, y]) => `<rect class="pale" x="${x - 15}" y="${y - 10}" width="30" height="20" rx="3"/>`).join(''),
  5: places.map((p, i) => `<path class="rail" d="M100 ${lane(i)}H462" stroke-dasharray="2 7"/><text x="494" y="${lane(i) + 7}">${p}</text>`).join(''),
  6: places.map((p, i) => `<path class="rail" d="M20 ${lane(i) + 23}H516"/><text x="542" y="${lane(i) + 9}"${p > 4 ? ' class="muted-text"' : ''}>${p}</text>`).join('') + Array.from({ length: 32 }, (_, k) => ((k + (k >> 1)) % 2 ? '' : `<rect class="solid" x="${366 + (k % 2) * 8}" y="${18 + (k >> 1) * 22.4}" width="8" height="22.4"/>`)).join(''),
};
const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">\n${Object.entries(parts).map(([s, d]) => `<g class="k" data-k="${s}">${d}</g>`).join('\n')}\n${draw}\n</svg>`;

const steps = [...cut(about, '**Follow a ticket**', '**Who needed it**').matchAll(/\d\. \*\*(.+?)\.\*\* (.+)/g)].map(([, name, text]) => ({ name, text }));
const on = (n) => `.open:has(#step-${n}:checked)`;
const css = steps.map((_, i) => { const n = i + 1; return `${on(n)} .t{transform:var(--p${n});opacity:var(--o${n})}${on(n)} [data-k="${n}"]{opacity:1}${on(n)} #step-${n}-text{visibility:visible;opacity:1}`; }).join('\n') + `\n${on(6)} .cart{opacity:1}`;
const facts = [...cut(about, '| --- | --- |\n', '\n\n').matchAll(/\| (.+?) \| (.+?) \|/g)];
const titles = ['Who needed it', 'What was going wrong', 'What I built', 'One hard decision', 'What happened next'];
const answers = titles.map((q, i) => [q, cut(about + '\n**', `**${q}**`, i < 4 ? `**${titles[i + 1]}**` : 'Links:')]);
const projects = [...cut(content, '## Work\n', '## Servers').matchAll(/^\| (\d+) \| (.+?) \| (.+?) \|/gm)];
const [, number, , summary] = projects.find(([, , name]) => name === 'Prize draw');
const folio = (value) => String(value).padStart(2, '0');
// The page is shorter than the home page, so fewer sheets lie under it.
let sheet = -1; const depths = [3, 14, 40, 52, 78];
const menu = cut(home, '<body>', '<main>').replaceAll('href="#', 'href="index.html#').replace(/ *<i class="sheet".*\n/g, (line) => (++sheet < depths.length ? line.replace(/--y:[^;]+/, `--y:${depths[sheet]}%`) : '')), emblem = '<svg viewBox="166 166 920 920" aria-hidden="true">' + cut(home, '<svg viewBox="166 166 920 920" aria-hidden="true"><defs>', '</svg><span class="glint">').replace(/^/, '<defs>') + '</svg>';
const still = cut(home, '<div class="demo" data-demo="race">', '\n');

// Without script, a fragment cannot check a radio. Reuse the next project's still on this sheet.
const mapPanel = cut(home, 'data-panel="map">', '\n            </div>');
const mapPreview = mapPanel.slice(mapPanel.indexOf('<p class="work__what'))
  .replace(/\s*<p class="work__live.*?<\/p>/, '')
  .replace(' data-demo="map"', '');

const page = home.slice(0, home.indexOf('<body>')).replace('<title>sn0-y</title>', '<title>Prize draw · sn0-y</title>').replace(/content="sn0-y builds[^"]+"/, `content="${summary}"`).replace('</head>', `<style>\n${css}\n</style>\n</head>`) + `<body>${menu}<main>
  <section class="open" id="top" data-steps>
    <div class="s-ice" aria-hidden="true"></div>
    <div class="s-spread open__in">
      <div class="open__text">
        <p class="open__index folio"><a class="s-link s-link--block" href="index.html#work">Work</a> ${folio(number)} / ${folio(projects.length)}</p>
        <h1 class="display open__title">Prize draw</h1>
        <p class="intro">${summary}</p>
        <p class="links"><a class="s-link s-link--block" href="https://github.com/sn0-y/aimdle-gtp-giveaway-app">Repository</a></p>
      </div>
      ${scene}
      <div class="steps">
        <h2 class="s-rule heading" id="steps-title">Follow a ticket</h2>
        <fieldset class="s-picker__names s-sequence" aria-labelledby="steps-title">
          ${steps.map(({ name }, i) => `<label><i class="folio" aria-hidden="true">${folio(i + 1)}</i><input type="radio" name="step" id="step-${i + 1}" aria-describedby="step-${i + 1}-text"${i ? '' : ' checked'}><span class="choice">${name}</span></label>`).join('\n          ')}
        </fieldset>
        <div class="steps__under">
          <div class="steps__texts">${steps.map(({ name, text }, i) => `<p class="intro" id="step-${i + 1}-text"><b>${name}. </b>${text}</p>`).join('')}</div>
          <button class="s-button s-button--quiet label steps__play only-live" type="button" data-play hidden>Play the steps</button>
        </div>
      </div>
    </div>
  </section>
  <div class="s-spread">
    <section class="part">
      <h2 class="s-rule heading">Try it</h2>
      <div class="demo" data-demo="race">${still}
      <p class="work__live only-frozen needs-js" hidden><button class="s-link" type="button" data-go-live>Go live</button> to use this one.</p>
    </section>
    <section class="part answers">
      <h2 class="s-rule heading">Facts</h2>
      <dl class="facts">${facts.map(([, k, v]) => `<div><dt>${k}</dt><dd>${html(v)}</dd></div>`).join('')}</dl>
    </section>
    <section class="part answers">
      <h2 class="s-rule heading">Questions</h2>
      ${answers.map(([q, a], i) => `<details class="s-fold"${i ? '' : ' open'}><summary><h3 class="heading">${q}</h3><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1V15M1 8H15"></path></svg></summary><div class="s-fold__in"><p>${html(a)}</p></div></details>`).join('\n      ')}
    </section>
    <section class="part next" id="map-assistant" tabindex="-1">
      <h2><a class="display" href="#map-assistant" data-next="index.html#p-map"><span class="s-rule heading">Next</span>Map Assistant</a></h2>
      <div class="next__preview">${mapPreview.trim()}</div>
    </section>
  </div>
</main>
<template id="emblem">${emblem}</template>
</body>
</html>
`;
writeFileSync(here('prize-draw.html'), page);
console.log(`prize-draw.html, ${Math.round(page.length / 1000)} KB, ${steps.length} steps, ${facts.length} facts, ${answers.length} answers`);
