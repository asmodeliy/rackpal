import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { S } from '../src/i18n/strings.js';
import { EXERCISES } from '../src/data/exercises.js';
import { HOWTO } from '../src/data/howto.js';
import { LANGS, detect, setLang, t, num, weekdayName } from '../src/i18n/index.js';

const holes = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();

test('every string exists in all eight languages with the same placeholders', () => {
  for (const [k, row] of Object.entries(S)) {
    assert.equal(row.length, LANGS.length, k);
    row.forEach((s, i) => {
      assert.ok(s.trim(), `${k} ${LANGS[i]}`);
      for (const part of s.split('|'))
        assert.equal(holes(part), holes(row[0].split('|')[0]), `${k} ${LANGS[i]}`);
      assert.ok(!/ · /.test(s), `dot-joined: ${k}`);
    });
  }
});

test('no duplicate keys in the table', () => {
  const src = readFileSync(new URL('../src/i18n/strings.js', import.meta.url), 'utf8');
  const keys = [...src.matchAll(/^(\w+):\[/gm)].map((m) => m[1]);
  assert.deepEqual(
    keys.filter((k, i) => keys.indexOf(k) !== i),
    [],
  );
});

test('every literal key the screens ask for is in the table', () => {
  const root = new URL('../src/ui/', import.meta.url);
  const walk = (d) =>
    readdirSync(d).flatMap((f) =>
      statSync(new URL(f, d)).isDirectory() ? walk(new URL(`${f}/`, d)) : [new URL(f, d)],
    );
  const used = walk(root).flatMap((f) =>
    [...readFileSync(f, 'utf8').matchAll(/\bt\('(\w+)'/g)].map((m) => m[1]),
  );
  assert.deepEqual(
    [...new Set(used)].filter((k) => !S[k]),
    [],
  );
});

test('language detection, plurals and local number formats', () => {
  assert.equal(detect(['zh-TW', 'ja-JP']), 'ja');
  assert.equal(detect(['pt-PT']), 'pt');
  assert.equal(detect(['th']), 'en');
  setLang('en', ['en-AU']);
  assert.deepEqual([t('sets_n', { n: 1 }), t('sets_n', { n: 3 })], ['1 set', '3 sets']);
  setLang('de', ['de-DE']);
  assert.equal(num(62.5), '62,5');
  assert.equal(weekdayName(0), 'Sonntag');
  setLang('ko', []);
  assert.equal(t('sets_n', { n: 1 }), '1세트');
});

test('every exercise has an illustration and instructions in all eight languages', () => {
  for (const lang of LANGS)
    assert.deepEqual([...HOWTO[lang].keys()].sort(), EXERCISES.map((e) => e.id).sort(), lang);
  for (const lang of LANGS)
    for (const [id, how] of HOWTO[lang])
      for (const part of ['setup', 'move', 'watch']) assert.ok(how[part]?.trim(), `${lang} ${id} ${part}`);
  for (const e of EXERCISES)
    assert.ok(readFileSync(new URL(`../www/art/${e.art}.txt`, import.meta.url), 'utf8').trim(), e.id);
});
