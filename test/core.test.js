import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, toDisp, fromDisp, plates, stepFor } from '../src/core/units.js';
import { e1rm, suggestNext, weeklyVolume, weekStart, missedDay } from '../src/core/calc.js';
import { buildDraft } from '../src/core/draft.js';
import { emptyDb, parseBackup } from '../src/core/store.js';
import { EXERCISES, byId } from '../src/data/exercises.js';

test('typed numbers: decimal comma, full-width digits, junk', () => {
  assert.equal(parseNum('62,5'), 62.5);
  assert.equal(parseNum('１００'), 100);
  assert.equal(parseNum(' 7.5 '), 7.5);
  for (const bad of ['', 'abc', '1,000.5', '-3', 'Infinity', null])
    assert.equal(parseNum(bad), null, String(bad));
});

test('lb entries survive storage in kg and a unit switch without drift', () => {
  for (let lb = 2.5; lb <= 1000; lb += 2.5) assert.equal(toDisp(fromDisp(lb, 'lb'), 'lb'), lb);
  for (let kg = 0.25; kg <= 400; kg += 0.25) assert.equal(toDisp(fromDisp(kg, 'kg'), 'kg'), kg);
  assert.equal(toDisp(100, 'lb'), 220.5);
});

test('plates per side', () => {
  assert.deepEqual(plates(225, 'lb'), { list: [45, 45], off: false });
  assert.deepEqual(plates(100, 'kg'), { list: [25, 15], off: false });
  assert.equal(plates(46, 'lb').off, true);
  assert.equal(plates(45, 'lb'), null);
  assert.equal(stepFor('lb', 'barbell'), 5);
  assert.equal(stepFor('kg', 'dumbbell'), 2);
});

const sess = (date, kg, reps, rir) => ({
  id: date,
  date,
  exercises: [{ ex: 'bench', sets: reps.map((r) => ({ kg, reps: r, rir, type: '', doneAt: 1 })) }],
});

test('next weight moves one step in the display unit once every top set hits the target with reps in reserve', () => {
  const s = [sess('2026-12-01', fromDisp(135, 'lb'), [8, 8, 8], 2)];
  const n = suggestNext(s, 'bench', 8, 'lb', 'barbell');
  assert.equal(toDisp(n.kg, 'lb'), 140);
  assert.equal(suggestNext([sess('2026-12-01', 60, [8, 7, 8], 2)], 'bench', 8, 'kg', 'barbell'), null);
  assert.equal(suggestNext([sess('2026-12-01', 60, [8, 8, 8], 0)], 'bench', 8, 'kg', 'barbell'), null);
  assert.equal(Math.round(e1rm(100, 5)), 117);
});

test('weekly volume counts working sets and not-yet-done routine days', () => {
  assert.equal(weekStart('2026-12-13'), '2026-12-07');
  const routine = {
    1: { items: [{ ex: 'bench', sets: [{ reps: 8 }] }] },
    3: { items: [{ ex: 'bench', sets: [{ reps: 8, wu: true }, { reps: 8 }] }] },
  };
  const v = weeklyVolume('2026-12-07', [sess('2026-12-07', 60, [8, 8], 1)], routine, byId);
  const chest = v.rows.find((r) => r.g === 'chest');
  assert.deepEqual([chest.done, chest.plan], [2, 1]);
});

test('a missed routine day comes back in order, and training on another day does not count twice', () => {
  const d = (title) => ({ title, items: [{ ex: 'bench', sets: [{ reps: 8 }] }] });
  const routine = { 1: d('upper_a'), 2: d('lower'), 4: d('upper_b'), 5: d('arms') };
  const s = (date, day, title) => ({ id: date, date, day, title, exercises: [] });
  const mon = s('2026-12-21', 1, 'upper_a');
  assert.equal(missedDay('2026-12-23', [mon], routine), '2026-12-22');
  // Tuesday’s workout done on Thursday: on Friday, Thursday’s is the missed one
  const late = s('2026-12-24', 2, 'lower');
  assert.equal(missedDay('2026-12-24', [mon, late], routine), null);
  assert.equal(missedDay('2026-12-25', [mon, late], routine), '2026-12-24');
  assert.equal(missedDay('2026-12-23', [mon], routine, ['2026-12-22']), null);
  assert.equal(missedDay('2026-12-23', [], routine), null);
  assert.equal(missedDay('2026-12-23', [mon], { ...routine, 4: d('lower') }), null);
  // Monday’s workout done on Tuesday: Tuesday, Thursday and Friday are still planned, Monday is not
  const v = weeklyVolume('2026-12-21', [s('2026-12-22', 1, 'upper_a')], routine, byId);
  assert.equal(v.rows.find((r) => r.g === 'chest').plan, 3);
});

test('routine draft respects equipment, gives one rep number per set, caps a day at 18 sets', () => {
  const dir = { style: 'powerbuilding', phase: 'bulk', days: 4, lifts: ['bench'], muscles: ['sidedelt'] };
  const equipment = ['barbell', 'dumbbell', 'bench', 'rack'];
  const week = buildDraft(dir, equipment);
  assert.equal(Object.keys(week).length, 4);
  for (const d of Object.values(week)) {
    assert.ok(d.items.reduce((n, x) => n + x.sets.length, 0) <= 18);
    for (const it of d.items) {
      assert.ok(
        byId(it.ex).need.every((q) => equipment.includes(q)),
        it.ex,
      );
      assert.ok(it.sets.every((x) => Number.isInteger(x.reps)));
    }
    assert.equal(new Set(d.items.map((x) => x.ex)).size, d.items.length);
  }
});

test('every exercise has an id, a group and eight names', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) assert.ok(e.names.length === 8 && e.names.every((n) => n.trim()), e.id);
});

test('a foreign or damaged backup is refused', () => {
  for (const bad of [
    '',
    '{',
    '[]',
    '{"v":2}',
    '{"v":1,"sessions":{}}',
    '{"app":"other","v":1,"sessions":[]}',
  ])
    assert.throws(() => parseBackup(bad), bad);
  const ok = parseBackup(JSON.stringify(emptyDb()));
  assert.equal(ok.v, 1);
  assert.ok(Array.isArray(ok.meals));
});
