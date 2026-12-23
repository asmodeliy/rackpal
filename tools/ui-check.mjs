// Opens every screen in 8 languages, lb/kg and two widths, looks for overflow, clipping, missing strings, low contrast,
// small touch targets and errors,
// then clicks through the main flows. Screenshots go to build/shots.
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { LANGS } from '../src/i18n/index.js';
import { emptyDb } from '../src/core/store.js';
import { seed, liveDraft, SNAP, SCREENS, inspect } from './ui-cases.mjs';
import { a11y } from './a11y.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const WWW = path.join(ROOT, 'www');
const SHOTS = path.join(ROOT, 'build', 'shots');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
};
const server = http.createServer(async (req, res) => {
  if (req.url === '/favicon.ico') return res.writeHead(204).end();
  const file = path.join(
    WWW,
    path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^\/$/, 'index.html'),
  );
  if (!file.startsWith(WWW)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': `${TYPES[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`,
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()} ${m.location()?.url || ''}`);
});
await mkdir(SHOTS, { recursive: true });
const findings = new Map();
const note = (msg, where) => {
  if (!findings.has(msg)) findings.set(msg, []);
  findings.get(msg).push(where);
};
let checked = 0;

async function open(db, hash, theme) {
  await page.goto(`${BASE}index.html`, { waitUntil: 'load' });
  await page.evaluate((json) => {
    localStorage.clear();
    localStorage.setItem('rackpal.json', json);
  }, JSON.stringify(db));
  await page.goto('about:blank');
  await page.goto(`${BASE}index.html${hash}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#view')?.children.length > 0);
}

// UI_LANGS=en,ko checks only those languages, so runs can be split and done in parallel.
const only = process.env.UI_LANGS?.split(',');
for (const lang of LANGS.filter((l) => !only || only.includes(l)))
  for (const unit of ['lb', 'kg'])
    for (const width of [320, 390]) {
      await page.setViewport({ width, height: 760, deviceScaleFactor: 1 });
      await page.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: unit === 'lb' ? 'dark' : 'light' },
      ]);
      for (const [name, hash, act] of SCREENS) {
        const db = seed(lang, unit);
        if (/live|picker|confirm/.test(name)) db.draft = liveDraft();
        await open(db, hash);
        if (act) await page.evaluate(act, SNAP);
        await new Promise((r) => setTimeout(r, 120));
        for (const b of await page.evaluate(inspect)) note(b, `${name} ${lang} ${unit} ${width}`);
        // Colours and sizes do not depend on the language, so one is enough.
        // Seven 44 px calendar days do not fit across 320 px.
        const small = (b) => width === 320 && /^target \d+x44: a\.trained/.test(b);
        if (lang === 'en')
          for (const b of await page.evaluate(a11y)) if (!small(b)) note(b, `${name} ${unit} ${width}`);
        checked++;
        if (
          width === 320 &&
          ((lang === 'de' && unit === 'kg') ||
            (lang === 'en' && unit === 'lb') ||
            (lang === 'ja' && unit === 'kg') ||
            (lang === 'ko' && unit === 'lb'))
        )
          await page.screenshot({
            path: path.join(SHOTS, `${name}-${lang}.png`),
            fullPage: !/call|picker|confirm|manual|howto/.test(name),
          });
      }
    }

const flow = [];
const check = (ok, what) => flow.push([ok, what]);
const db = () => page.evaluate(() => window.rackpal.ctx.db);
const click = async (sel) => {
  await page.waitForSelector(sel);
  await page.click(sel);
};
const type = async (sel, value) => {
  await page.waitForSelector(sel);
  await page.$eval(
    sel,
    (el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    value,
  );
};
await page.setViewport({ width: 390, height: 760 });
const fresh = emptyDb();
fresh.settings.unit = 'kg';
fresh.settings.lang = 'de';
await open(fresh, '#direction');
await click('[data-act="draftRoutine"]');
await page.waitForFunction(() => location.hash === '#routine');
check(Object.keys((await db()).routine).length === 3, 'draft routine creates three days');
await page.goto(`${BASE}index.html#today`);
await click('[data-act="startToday"]');
await page.waitForFunction(() => location.hash === '#live');
if (!(await db()).draft.exercises.length) {
  await click('[data-act="addExercise"]');
  await click('[data-sh="pick"][data-id="bench"]');
}
await type('input[data-change="kg"]', '62,5');
check((await db()).draft.exercises[0].sets[0].kg === 62.5, 'comma decimal is accepted as 62.5 kg');
await type('input[data-change="kg"]', 'abc');
check((await db()).draft.exercises[0].sets[0].kg === 62.5, 'junk weight is refused and the old value stays');
await type('input[data-change="reps"]', '８');
check((await db()).draft.exercises[0].sets[0].target === 8, 'full-width digit is accepted');
await click('[data-act="startSet"]');
await click('[data-act="finishCur"]');
check(!!(await db()).draft.exercises[0].sets[0].doneAt, 'start then finish set marks it done');
check((await db()).draft.exercises[0].sets[1].kg === 62.5, 'the next set starts with the same weight');
await click('[data-act="finishWorkout"]');
await page.waitForFunction(() => location.hash.startsWith('#session/'));
check((await db()).sessions.length === 1 && !(await db()).draft, 'finishing saves one session');
await page.goto(`${BASE}index.html#more`);
await page.select('select[data-change="unit"]', 'lb');
await page.goto(`${BASE}index.html#session/${(await db()).sessions[0].id}`);
check(
  (await page.$eval('#view', (el) => el.innerText)).includes('137,8 lb'),
  'after switching to lb the same set reads 137,8 lb in German',
);
await page.goto(`${BASE}index.html#more`);
await page.select('select[data-change="lang"]', 'ja');
check((await page.$eval('#tabs', (el) => el.innerText)).includes('履歴'), 'language switch applies at once');
await new Promise((r) => setTimeout(r, 300));
await page.reload();
await page.waitForFunction(() => document.querySelector('#view')?.children.length > 0);
check((await db()).settings.lang === 'ja' && (await db()).sessions.length === 1, 'data survives a reload');
{
  const ago = (n) => {
    const d = new Date();
    d.setHours(12);
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const dow = (iso) => new Date(`${iso}T12:00`).getDay();
  const x = seed('en', 'lb');
  const day = (title) => ({ title, items: [{ ex: 'bench', sets: [{ reps: 8 }] }] });
  x.routine = { [dow(ago(2))]: day('A'), [dow(ago(1))]: day('B'), [dow(ago(0))]: day('C') };
  x.sessions = [{ ...x.sessions[3], id: 'm1', date: ago(2), day: dow(ago(2)), title: 'A' }];
  await open(x, '#session/m1');
  await click('[data-act="moveSession"]');
  await page.waitForSelector('#sd');
  await page.$eval(
    '#sd',
    (el, v) => {
      el.value = v;
    },
    ago(1),
  );
  await click('[data-sh="ok"]');
  check(
    (await db()).sessions[0].date === ago(1) && (await db()).sessions[0].day === dow(ago(2)),
    'changing the date keeps which routine day it was',
  );
  await page.evaluate(() => {
    location.hash = '#today';
  });
  await click('[data-act="doMissed"]');
  await page.waitForFunction(() => location.hash === '#live');
  check(
    (await db()).draft.title === 'B' && (await db()).draft.date === ago(0),
    'the missed day starts as today’s workout',
  );
}
await open(seed('en', 'lb'), '#session/s3');
check(
  await page.evaluate(
    () =>
      !document.querySelector('#view h3 b') &&
      document.querySelector('#view').innerText.includes('<b>Spezial</b>'),
  ),
  'a custom name with HTML stays text',
);
await page.evaluate(() => {
  localStorage.setItem('rackpal.json', '{broken');
});
await page.reload();
await page.waitForSelector('.error');
check(
  await page.evaluate(() => localStorage.getItem('rackpal.json') === '{broken'),
  'a damaged data file is not overwritten',
);

await browser.close();
server.close();
console.log(`screens checked: ${checked}`);
for (const [ok, what] of flow) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
for (const e of [...new Set(errors)].slice(0, 20)) console.log(e);
console.log(`layout findings: ${findings.size}`);
for (const [msg, where] of [...findings].slice(0, 60))
  console.log(`- ${msg}  [${where.length}x, e.g. ${where[0]}]`);
process.exit(findings.size || errors.length || flow.some(([ok]) => !ok) ? 1 : 0);
