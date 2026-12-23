// Runs inside the iOS simulator. ios-check.sh adds it to a copy of the build, so it never ships.
import { LANGS } from '../src/i18n/index.js';
import { seed, liveDraft, SNAP, SCREENS, inspect } from './ui-cases.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
addEventListener('error', (e) => errors.push(e.message));
addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

async function show(name, hash, act, lang, unit) {
  const { ctx, render } = window.rackpal;
  document.querySelectorAll('.sheet, .call').forEach((el) => el.remove());
  ctx.db = seed(lang, unit);
  if (/live|picker|confirm/.test(name)) ctx.db.draft = liveDraft();
  ctx.linkState = { phase: 'off' };
  ctx.partner = null;
  ctx.applySettings();
  location.hash = hash;
  await wait(30);
  render();
  if (act) await act(SNAP);
  await wait(150);
}

async function run() {
  while (!window.rackpal?.ctx.db) await wait(100);
  await wait(500);
  const fs = window.Capacitor.Plugins.Filesystem;
  const out = (data) =>
    fs.writeFile({ path: 'ui-result.json', directory: 'DATA', encoding: 'utf8', data: JSON.stringify(data) });
  const shot = window.SHOT;
  if (shot) {
    const [, hash, act] = SCREENS.find((s) => s[0] === shot[0]);
    await show(shot[0], hash, act, shot[1], shot[2]);
    return out({ shot, ready: true });
  }
  const findings = {};
  let checked = 0;
  for (const lang of LANGS)
    for (const unit of ['lb', 'kg'])
      for (const [name, hash, act] of SCREENS) {
        try {
          await show(name, hash, act, lang, unit);
          for (const msg of inspect()) (findings[msg] ||= []).push(`${name} ${lang} ${unit}`);
          checked++;
        } catch (e) {
          errors.push(`${name} ${lang} ${unit}: ${e.message}`);
        }
        if (checked % 17 === 0) await out({ done: false, checked });
      }
  await out({ done: true, checked, width: innerWidth, errors, findings });
}
run();
