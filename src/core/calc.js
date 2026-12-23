import { toDisp, fromDisp, stepFor } from './units.js';
import { GROUPS } from '../data/exercises.js';

export const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 15) / 30) : 0);
export const isDone = (x) => x.reps != null && !!x.doneAt;
export const isWork = (x) => x.type !== 'wu';
export const volume = (s) =>
  s.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + (isDone(x) ? (x.kg || 0) * x.reps : 0), 0), 0);

const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (date, n) => {
  const d = new Date(`${date}T12:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
export const weekday = (date) => new Date(`${date}T12:00`).getDay();
export const weekStart = (date) => addDays(date, -((weekday(date) + 6) % 7)); // weeks start on Monday

const newest = (a, b) => b.date.localeCompare(a.date) || (b.startedAt || 0) - (a.startedAt || 0);
export function lastOf(sessions, ex, excludeId) {
  for (const s of [...sessions].sort(newest)) {
    if (s.id === excludeId) continue;
    const e = s.exercises.find((x) => x.ex === ex && x.sets.some(isDone));
    if (e) return { ...e, date: s.date };
  }
  return null;
}
// One step up in the displayed unit, but only if every top-weight set last time hit its reps with RIR 1 or more.
export function suggestNext(sessions, ex, target, unit, kind, excludeId) {
  const last = lastOf(sessions, ex, excludeId);
  if (!last || !target) return null;
  const main = last.sets.filter((x) => isWork(x) && isDone(x) && x.kg > 0);
  if (main.length < 2) return null;
  const top = Math.max(...main.map((x) => x.kg));
  const atTop = main.filter((x) => x.kg === top);
  if (atTop.length < 2 || !atTop.every((x) => x.reps >= target && x.rir != null && x.rir >= 1)) return null;
  const next = toDisp(top, unit) + stepFor(unit, kind);
  return { kg: fromDisp(next, unit), from: top, date: last.date };
}
export function bestOf(sessions, ex, excludeId) {
  let kg = 0;
  let e1 = 0;
  for (const s of sessions) {
    if (s.id === excludeId) continue;
    for (const e of s.exercises) {
      if (e.ex !== ex) continue;
      for (const x of e.sets)
        if (isDone(x) && isWork(x)) {
          kg = Math.max(kg, x.kg || 0);
          e1 = Math.max(e1, e1rm(x.kg, x.reps));
        }
    }
  }
  return { kg, e1 };
}
// Which weekday’s routine a session was. `day` keeps it when the session happened on, or was moved to, another date.
export const routineDay = (s) => s.day ?? weekday(s.date);
// Oldest routine day missed in the last 5 days, or null. Quiet if you already trained today, if a day with the
// same title is due today or tomorrow, and for dates before the first session.
export function missedDay(today, sessions, routine, skips = []) {
  if (!sessions.length || sessions.some((s) => s.date === today)) return null;
  const first = sessions.reduce((a, s) => (s.date < a ? s.date : a), today);
  const soon = [today, addDays(today, 1)].map((d) => routine?.[weekday(d)]?.title).filter(Boolean);
  for (let n = 5; n >= 1; n--) {
    const d = addDays(today, -n);
    const day = routine?.[weekday(d)];
    if (d < first || !day?.items.length || skips.includes(d) || soon.includes(day.title)) continue;
    if (
      !sessions.some(
        (s) => s.date >= d && (routineDay(s) === weekday(d) || (day.title && s.title === day.title)),
      )
    )
      return d;
  }
  return null;
}
export function weeklyVolume(start, sessions, routine, find) {
  const end = addDays(start, 6);
  const done = {};
  const plan = {};
  const trained = new Set();
  const add = (box, ex, n) => {
    const g = find(ex)?.group;
    if (g && n) box[g] = (box[g] || 0) + n;
  };
  for (const s of sessions) {
    if (s.date < start || s.date > end) continue;
    trained.add(routineDay(s));
    for (const e of s.exercises) add(done, e.ex, e.sets.filter((x) => isDone(x) && isWork(x)).length);
  }
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    const day = routine?.[weekday(date)];
    if (day && !trained.has(weekday(date)))
      for (const it of day.items) add(plan, it.ex, it.sets.filter((x) => !x.wu).length);
  }
  return {
    start,
    end,
    rows: GROUPS.map(([g, lo, hi]) => ({ g, lo, hi, done: done[g] || 0, plan: plan[g] || 0 })),
  };
}
