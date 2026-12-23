// npm run demo: two phones on one page at http://127.0.0.1:8056. Pair them with "Train with a partner".
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { people } from './demo-data.js';

const root = path.resolve(import.meta.dirname, '..');
const bundle = await build({
  entryPoints: [path.join(root, 'src/ui/app.js')],
  bundle: true,
  format: 'iife',
  write: false,
  plugins: [
    {
      name: 'demo-transport',
      setup: (b) =>
        b.onResolve({ filter: /partner\/ble\.js$/ }, () => ({
          path: path.join(root, 'tools/demo-transport.js'),
        })),
    },
  ],
});
const app = bundle.outputFiles[0].text;

// Both phones share one origin, so each keeps its data under its own name.
const own = (name) => `
for (const f of ['getItem', 'setItem', 'removeItem']) {
  const real = Storage.prototype[f];
  Storage.prototype[f] = function (k, ...v) { return real.call(this, '${name}.' + k, ...v); };
}
localStorage.setItem('rackpal.json', ${JSON.stringify(JSON.stringify(people[name]))});
`;
const stage = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Rackpal demo</title>
<style>body{margin:0;min-height:100vh;display:flex;gap:40px;align-items:center;justify-content:center;background:#1b1d21}
iframe{width:390px;height:844px;border:1px solid #3a3d44;border-radius:28px;background:#000}</style>
${Object.keys(people)
  .map((name) => `<iframe title="${name}" src="/${name}/"></iframe>`)
  .join('\n')}</html>`;

const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.txt': 'text/plain',
};
const port = Number(process.env.PORT || 8056);
http
  .createServer(async (req, res) => {
    const [, who, ...rest] = decodeURIComponent(req.url.split('?')[0]).split('/');
    const file = rest.join('/') || 'index.html';
    const send = (type, body) => res.writeHead(200, { 'content-type': `${type}; charset=utf-8` }).end(body);
    if (!who) return send('text/html', stage);
    try {
      if (!people[who] || file.includes('..')) throw new Error('not found');
      if (file === 'app.js') return send('text/javascript', own(who) + app);
      send(TYPES[path.extname(file)], await readFile(path.join(root, 'www', file)));
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
