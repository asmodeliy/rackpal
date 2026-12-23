// Two lifters with a few weeks of made-up history, for tools/demo.mjs.
import { emptyDb } from '../src/core/store.js';
import { buildDraft } from '../src/core/draft.js';
import { addDays, isoDate } from '../src/core/calc.js';

const LB = 0.45359237;
const day = new Date().getDay();
const today = isoDate();
const done = (lb, reps, n) =>
  Array.from({ length: n }, () => ({
    kg: lb * LB,
    reps,
    target: reps,
    rir: 2,
    type: '',
    rest: 120,
    restSec: 110,
    doneAt: 1,
    assist: 0,
  }));

function lifter(name, { bench, incline, fly, raise, pushdown }) {
  const db = emptyDb();
  db.settings = { ...db.settings, lang: 'en', unit: 'lb', name, theme: 'dark' };
  db.direction = { style: 'powerbuilding', phase: 'bulk', days: 4, lifts: ['bench'], muscles: ['sidedelt'] };
  db.routine = buildDraft(db.direction, db.equipment);
  const plan = (ex, sets, reps, rest) => ({ ex, sets: Array.from({ length: sets }, () => ({ reps, rest })) });
  db.routine[day] = {
    title: 'push',
    items: [
      plan('bench', 4, 5, 180),
      plan('db_incline', 3, 8, 120),
      plan('cable_fly', 3, 12, 75),
      plan('lateral_raise', 4, 15, 60),
      plan('pushdown', 3, 12, 75),
    ],
  };
  db.sessions = [28, 21, 14, 7].map((ago, i) => {
    const up = i * 5;
    const startedAt = Date.now() - ago * 864e5;
    return {
      id: `${name}${i}`,
      date: addDays(today, -ago),
      day,
      title: 'push',
      startedAt,
      endedAt: startedAt + 62 * 60e3,
      note: '',
      review: '',
      exercises: [
        { ex: 'bench', sets: done(bench + up, 5, 4) },
        { ex: 'db_incline', sets: done(incline + up, 8, 3) },
        { ex: 'cable_fly', sets: done(fly, 12, 3) },
        { ex: 'lateral_raise', sets: done(raise, 15, 4) },
        { ex: 'pushdown', sets: done(pushdown, 12, 3) },
      ],
    };
  });
  db.skips = [1, 2, 3, 4, 5].map((n) => addDays(today, -n));
  db.goal = { ex: 'bench', kg: (bench + 40) * LB, date: addDays(today, 75) };
  db.body = [28, 21, 14, 7, 0].map((ago) => ({ date: addDays(today, -ago), kg: 80 + ago / 20 }));
  return db;
}

export const people = {
  Alex: lifter('Alex', { bench: 210, incline: 65, fly: 35, raise: 20, pushdown: 60 }),
  Sam: lifter('Sam', { bench: 170, incline: 50, fly: 25, raise: 15, pushdown: 45 }),
};
