// The workout in progress (ctx.db.draft).
import { ctx, save, find, unit } from './ctx.js';
import { uid } from '../core/store.js';
import { isDone, isWork, isoDate, lastOf, bestOf, e1rm } from '../core/calc.js';
import { fromDisp, toDisp, stepFor } from '../core/units.js';
import { notify } from '../services/native.js';

export const emptySet = (x = {}) => ({
  kg: null,
  reps: null,
  target: null,
  rir: null,
  type: '',
  rest: null,
  restSec: null,
  doneAt: null,
  assist: 0,
  ...x,
});

export function exerciseFrom(id, sets, extra = {}) {
  const last = lastOf(ctx.db.sessions, id);
  const base = sets?.length
    ? sets
    : last
      ? last.sets.map((s) => ({ reps: s.reps, type: s.type }))
      : [{}, {}, {}];
  const topKg = last ? Math.max(0, ...last.sets.filter(isWork).map((s) => s.kg || 0)) || null : null;
  return {
    ex: id,
    alt: extra.alt || null,
    sets: base.map((x, j) => {
      let kg = last ? last.sets[Math.min(j, last.sets.length - 1)].kg : null;
      // Back-offs are 17.5% lighter than the top set, rounded to a step the bar can be loaded with.
      if (x.backoff && topKg) {
        const step = stepFor(unit(), find(id)?.kind);
        kg = fromDisp(Math.round(toDisp(topKg * 0.825, unit()) / step) * step, unit());
      }
      return emptySet({
        kg,
        target: x.reps ?? null,
        type: x.wu || x.type === 'wu' ? 'wu' : '',
        rest: x.rest ?? null,
        backoff: !!x.backoff,
      });
    }),
  };
}
export function startWorkout(day) {
  const dow = Object.keys(ctx.db.routine).find((k) => day && ctx.db.routine[k] === day);
  ctx.db.draft = {
    id: uid(),
    date: isoDate(),
    day: dow == null ? null : Number(dow),
    title: day?.title || '',
    startedAt: Date.now(),
    endedAt: null,
    note: '',
    cur: 0,
    restFrom: null,
    restTarget: ctx.db.settings.restSec,
    setStartedAt: null,
    help: false,
    edit: false,
    exercises: (day?.items || []).map((it) => exerciseFrom(it.ex, it.sets, { alt: it.alt })),
  };
  notify.ask();
  save();
}
export const curEx = () => ctx.db.draft?.exercises[ctx.db.draft.cur] || null;
export const curSetIndex = (e) => (e ? e.sets.findIndex((x) => !isDone(x)) : -1);
export const repsFor = (e, j) =>
  e.sets[j].reps ??
  e.sets[j].target ??
  e.sets
    .slice(0, j)
    .reverse()
    .find((x) => x.reps != null)?.reps ??
  10;

// Returns 'ok', 'reps' (no valid rep count) or 'record'.
export function finishSet(j) {
  const d = ctx.db.draft;
  const e = curEx();
  const x = e.sets[j];
  const reps = repsFor(e, j);
  if (!(reps > 0)) return 'reps';
  const best = bestOf(ctx.db.sessions, e.ex, d.id);
  x.reps = reps;
  if (x.kg == null)
    x.kg =
      e.sets
        .slice(0, j)
        .reverse()
        .find((y) => y.kg != null)?.kg ?? null;
  const now = Date.now();
  if (!d.edit) {
    if (d.restFrom) x.restSec = Math.max(0, Math.round(((d.setStartedAt || now) - d.restFrom) / 1000));
    d.restFrom = now;
    d.restTarget = x.rest ?? ctx.db.settings.restSec;
  }
  x.doneAt = now;
  // Carry the weight on, so the next set shows it before the lift.
  const next = e.sets.slice(j + 1).find((y) => !isDone(y));
  if (next && next.kg == null) next.kg = x.kg;
  d.setStartedAt = null;
  d.help = false;
  save();
  return !d.edit && isWork(x) && best.e1 > 0 && (x.kg > best.kg || e1rm(x.kg, x.reps) > best.e1 + 0.01)
    ? 'record'
    : 'ok';
}
export function undoSet(j) {
  const x = curEx().sets[j];
  Object.assign(x, { reps: null, doneAt: null, rir: null, restSec: null, assist: 0 });
  save();
}
function toSession(d) {
  const exercises = d.exercises
    .map((e) => ({ ex: e.ex, sets: e.sets.filter(isDone) }))
    .filter((e) => e.sets.length);
  if (!exercises.length) return null;
  return {
    id: d.id,
    date: d.date,
    day: d.day ?? null,
    title: d.title,
    startedAt: d.startedAt,
    endedAt: d.endedAt || Date.now(),
    note: d.note || '',
    review: d.review || '',
    exercises,
  };
}
export function finishWorkout() {
  const s = toSession(ctx.db.draft);
  if (s) {
    const i = ctx.db.sessions.findIndex((x) => x.id === s.id);
    if (i >= 0) ctx.db.sessions[i] = s;
    else ctx.db.sessions.push(s);
  }
  ctx.db.draft = null;
  notify.cancel(3);
  save();
  return s;
}
export function editSession(s) {
  ctx.db.draft = {
    ...structuredClone(s),
    cur: 0,
    restFrom: null,
    restTarget: ctx.db.settings.restSec,
    setStartedAt: null,
    help: false,
    edit: true,
  };
  save();
}
// What the partner’s phone gets to see.
export function snapshot() {
  const d = ctx.db.draft;
  const e = d && !d.edit ? curEx() : null;
  if (!e) return { status: 'idle' };
  const j = curSetIndex(e);
  const x = e.sets[j >= 0 ? j : e.sets.length - 1];
  const custom = ctx.db.custom.find((c) => c.id === e.ex);
  const left = d.restFrom ? Math.max(0, Math.round(d.restTarget - (Date.now() - d.restFrom) / 1000)) : null;
  return {
    ex: custom ? '' : e.ex,
    custom: custom?.name || '',
    kg: x?.kg ?? null,
    reps: x ? (x.reps ?? x.target) : null,
    set: j >= 0 ? j + 1 : e.sets.length,
    of: e.sets.length,
    status: d.setStartedAt ? 'lift' : d.restFrom ? 'rest' : 'idle',
    restLeft: left,
    help: !!d.help,
  };
}
