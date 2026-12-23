// Builds the static site into build/site: the page in three languages and the browser demo.
import path from 'node:path';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { LANGS, page } from '../site/page.mjs';

const root = path.resolve(import.meta.dirname, '..');
const at = (...parts) => path.join(root, ...parts);
export const out = at('build/site');

const demoTransport = {
  name: 'demo-transport',
  setup: (b) => b.onResolve({ filter: /partner\/ble\.js$/ }, () => ({ path: at('tools/demo-transport.js') })),
};

export async function buildSite() {
  await rm(out, { recursive: true, force: true });
  await cp(at('www'), path.join(out, 'demo'), { recursive: true });
  for (const name of ['fonts', 'media', 'site.css', 'icon.svg'])
    await cp(at('site', name), path.join(out, name), { recursive: true });
  const bundle = (entry, outfile, plugins = []) =>
    build({
      entryPoints: [at(entry)],
      outfile: path.join(out, outfile),
      bundle: true,
      minify: true,
      format: 'iife',
      plugins,
    });
  await Promise.all([
    bundle('src/ui/app.js', 'demo/app.js', [demoTransport]),
    bundle('tools/demo-boot.js', 'demo/demo-boot.js'),
    bundle('site/site.js', 'site.js'),
  ]);
  const demo = path.join(out, 'demo/index.html');
  const html = await readFile(demo, 'utf8');
  await writeFile(
    demo,
    html.replace('<script src="app.js">', '<script src="demo-boot.js"></script>\n<script src="app.js">'),
  );
  for (const lang of LANGS) {
    const dir = path.join(out, lang === 'en' ? '' : lang);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), page(lang));
  }
}

if (process.argv[1] === import.meta.filename) await buildSite();
