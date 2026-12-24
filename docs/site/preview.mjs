// Serve the site's actual static output with the trial applied only in memory.
// Keep the deployment build, the reference pages and their scripts untouched.
import { $ } from 'bun';
import { join, resolve } from 'node:path';

const web = resolve(import.meta.dir, '../../apps/web');
const output = join(import.meta.dir, 'dist');
await $`bun run build --outDir ${output}`.cwd(web);

const trial = '<link rel="stylesheet" href="/feedback.css"><script type="module" src="/feedback.js"></script>';
const files = new Map([
  ['/feedback.css', Bun.file(join(import.meta.dir, 'feedback.css'))],
  ['/feedback.js', Bun.file(join(import.meta.dir, 'js/feedback.js'))],
]);

// Only serve files enumerated in the build. Never resolve a request as a disk path.
for await (const path of new Bun.Glob('**/*').scan({ cwd: output, onlyFiles: true })) {
  const file = Bun.file(join(output, path));
  if (path.endsWith('index.html')) {
    const page = (await file.text()).replace('</head>', trial + '</head>');
    files.set('/' + path.slice(0, -'index.html'.length), new Blob([page], { type: 'text/html; charset=utf-8' }));
  } else {
    files.set('/' + path, file);
  }
}

const aliases = new Map([
  ['/site/', '/'],
  ['/site/index.html', '/'],
  ['/site/feedback.html', '/#work'],
  ['/site/prize-draw.html', '/work/prize-draw/'],
]);

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.argv[2] ?? 8197),
  fetch(request) {
    const { pathname } = new URL(request.url);
    const file = files.get(pathname);
    if (file) return new Response(file, { headers: { 'Cache-Control': 'no-store' } });
    const target = aliases.get(pathname) ?? pathname + '/';
    if (aliases.has(pathname) || files.has(target)) {
      return new Response(null, { status: 302, headers: { Location: target } });
    }
    return new Response('Not found', { status: 404 });
  },
});
console.log(`Feedback prototype at ${server.url}`);
