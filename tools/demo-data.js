// Lifters with a few weeks of made-up history, for the browser demo.
import { emptyDb } from '../src/core/store.js';
import { buildDraft } from '../src/core/draft.js';
import { addDays, isoDate } from '../src/core/calc.js';

const KG = { lb: 0.45359237, kg: 1 };
const day = new Date().getDay();
const today = isoDate();
const done = (kg, reps, n) =>
  Array.from({ length: n }, () => ({
    kg,
    reps,
    target: reps,
    rir: 2,
    type: '',
    rest: 120,
    restSec: 110,
    doneAt: 1,
    assist: 0,
  }));

// Weights per unit, so both lb and kg show plates a gym has.
const LOADS = {
  lb: {
    Alex: { bench: 210, incline: 65, fly: 35, raise: 20, pushdown: 60 },
    Sam: { bench: 170, incline: 50, fly: 25, raise: 15, pushdown: 45 },
  },
  kg: {
    Alex: { bench: 95, incline: 30, fly: 15, raise: 10, pushdown: 27.5 },
    Sam: { bench: 77.5, incline: 22, fly: 10, raise: 6, pushdown: 20 },
  },
};

export function lifter(name, { lang = 'en', unit = 'lb' } = {}) {
  const { bench, incline, fly, raise, pushdown } = LOADS[unit][name];
  const load = (weight, reps, n) => done(weight * KG[unit], reps, n);
  const db = emptyDb();
  db.settings = { ...db.settings, lang, unit, name, theme: 'dark' };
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
    const up = i * (unit === 'lb' ? 5 : 2.5);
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
        { ex: 'bench', sets: load(bench + up, 5, 4) },
        { ex: 'db_incline', sets: load(incline, 8, 3) },
        { ex: 'cable_fly', sets: load(fly, 12, 3) },
        { ex: 'lateral_raise', sets: load(raise, 15, 4) },
        { ex: 'pushdown', sets: load(pushdown, 12, 3) },
      ],
    };
  });
  db.skips = [1, 2, 3, 4, 5].map((n) => addDays(today, -n));
  db.goal = { ex: 'bench', kg: (bench + (unit === 'lb' ? 40 : 20)) * KG[unit], date: addDays(today, 75) };
  db.body = [28, 21, 14, 7, 0].map((ago) => ({ date: addDays(today, -ago), kg: 80 + ago / 20 }));
  return db;
}
