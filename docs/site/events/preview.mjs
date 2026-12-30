// Serves the real site's build with the v1.1 to v1.3 trial added in memory. The build itself isn't changed.
//   .agents/bin/workspace exec bun docs/site/events/preview.mjs [port]
import { $ } from 'bun';
import { join, resolve } from 'node:path';
import { arms, core } from '../../../apps/web/src/components/ice-emblem.ts';
import { events, messages } from './data.mjs';
import { css } from './palettes.mjs';

const here = import.meta.dir, output = join(here, '../dist-events');
if (!process.env.REUSE_BUILD) await $`bun run build --outDir ${output}`.cwd(resolve(here, '../../../apps/web')).quiet();

const written = messages(await Bun.file(resolve(here, '../../content.md')).text());
const notes = Object.fromEntries(events.flatMap(({ id, heading, kind }) => {
  const message = written.get(heading);
  // The owner writes the personal ones later (#144). Until then those events have no note.
  if (!message && kind !== 'uae') return [];
  if (!message) throw new Error(`docs/content.md has no message for ${heading}`);
  return [[id, message]];
}));
// The countdown grows the owner's emblem: its centre first, then the pieces of each of its six points.
const sectors = Array.from({ length: 6 }, () => '');
for (const { edge } of arms) {
  const n = edge.match(/-?[\d.]+/g).map(Number); let x = 0, y = 0;
  for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; }
  const angle = Math.atan2(y / (n.length / 2) - 626, x / (n.length / 2) - 626) + Math.PI / 2;
  sectors[(Math.round(angle / (Math.PI / 3)) + 6) % 6] += edge;
}
const data = JSON.stringify({ events, notes, flake: [core.edge, ...sectors] }).replaceAll('<', '\\u003c');
const head = await Bun.file(join(here, 'head.js')).text();
const trial = `<script>${head}</script><script type="application/json" id="event-data">${data}</script>${['palettes', 'events', 'experiences'].map(n => `<link rel="stylesheet" href="/events/${n}.css">`).join('')}<script type="module" src="/events/page.js"></script><script type="module" src="/events/experiences.js"></script>`;

const files = new Map([['/events/palettes.css', new Blob([css().css], { type: 'text/css' })]]);
for (const name of ['events.css', 'experiences.css', 'page.js', 'effects.js', 'motifs.js', 'welcomes.js', 'bubbles.js', 'selector.js', 'experiences.js', 'lettering.js']) files.set(`/events/${name}`, Bun.file(join(here, name)));
for await (const path of new Bun.Glob('**/*').scan({ cwd: output, onlyFiles: true })) {
  const file = Bun.file(join(output, path));
  if (path.endsWith('index.html')) files.set('/' + path.slice(0, -'index.html'.length), new Blob([(await file.text()).replace('</head>', trial + '</head>')], { type: 'text/html; charset=utf-8' }));
  else files.set('/' + path, file);
}
const server = Bun.serve({
  hostname: '127.0.0.1', port: Number(process.argv[2] ?? 8198),
  fetch(request) {
    const { pathname } = new URL(request.url), file = files.get(pathname);
    if (file) return new Response(file, { headers: { 'Cache-Control': 'no-store' } });
    return files.has(pathname + '/') ? Response.redirect(pathname + '/', 302) : new Response('Not found', { status: 404 });
  },
});
console.log(`Event preview at ${server.url}`);
