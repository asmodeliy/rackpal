import { t, num, date } from '../../i18n/index.js';
import { isDone, isWork, lastOf, suggestNext, weekday } from '../../core/calc.js';
import { toDisp, fromDisp, parseNum, plates, stepFor } from '../../core/units.js';
import { EXERCISES, GROUPS } from '../../data/exercises.js';
import { uid } from '../../core/store.js';
import { h, raw } from '../dom.js';
import {
  ctx,
  save,
  unit,
  find,
  nameOf,
  weight,
  setText,
  groupLabel,
  toast,
  sheet,
  confirmSheet,
} from '../ctx.js';
import {
  curEx,
  curSetIndex,
  repsFor,
  finishSet,
  undoSet,
  finishWorkout,
  exerciseFrom,
  emptySet,
} from '../session.js';
import { vibrate } from '../../services/native.js';
import { dayTitle } from './today.js';

export const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const lastText = (e) => {
  const last = lastOf(ctx.db.sessions, e.ex, ctx.db.draft.id);
  if (!last) return '';
  const work = last.sets.filter((x) => isWork(x) && isDone(x));
  return work.length
    ? t('last_time', { value: `${date(last.date)}, ${work.slice(0, 3).map(setText).join(', ')}` })
    : '';
};

export function partnerLane() {
  const st = ctx.linkState;
  if (st.phase === 'off') return h``;
  if (st.phase !== 'paired')
    return h`<a class="lane waiting" href="#pair">${st.phase === 'waiting' ? `${t('pair_code')} ${st.code}` : t('reconnecting')}</a>`;
  const s = ctx.partner || { status: 'idle' };
  const left = s.restEnd ? Math.max(0, Math.round((s.restEnd - Date.now()) / 1000)) : null;
  let state = t('ready');
  if (s.help) state = t('spot_me');
  else if (s.status === 'lift') state = t('lifting');
  else if (s.status === 'rest') state = left ? t('resting') : t('rest_over');
  const exName = s.custom || (s.ex ? nameOf(s.ex) : '');
  return h`<div class="lane pal${s.help ? ' calling' : ''}"><div class="who"><b>${st.peer || t('partner')}</b><b>${state}</b></div>
    ${
      exName
        ? h`<div class="lane-row"><div><div class="mid">${weight(s.kg)} × ${s.reps ?? '—'}</div><div>${exName}</div>${s.set ? h`<div>${t('set_of', { n: s.set, m: s.of })}</div>` : ''}</div>
      ${s.status === 'rest' && left ? h`<div class="clock" data-until="${s.restEnd}">${mmss(left)}</div>` : ''}</div>`
        : ''
    }</div>`;
}

function stepper(field, label, value) {
  return h`<div class="stepper"><span>${label}</span><div><button aria-label="${label} −" data-act="step" data-field="${field}" data-dir="-1">−</button>
    <input inputmode="decimal" aria-label="${label}" data-change="${field}" value="${value}"><button aria-label="${label} +" data-act="step" data-field="${field}" data-dir="1">+</button></div></div>`;
}

function dock(d, e, j) {
  if (d.edit) return '';
  const spot =
    ctx.linkState.phase === 'paired'
      ? h`<button class="spot${d.help ? ' on' : ''}" data-act="spot" aria-pressed="${!!d.help}">${d.help ? t('spot_cancel') : t('spot_me')}</button>`
      : '';
  let timer = '';
  if (d.setStartedAt)
    timer = h`<div class="timer"><span>${t('lifting')}</span><b data-since="${d.setStartedAt}">${mmss(Math.floor((Date.now() - d.setStartedAt) / 1000))}</b></div>`;
  else if (d.restFrom) {
    const left = Math.max(0, Math.round(d.restTarget - (Date.now() - d.restFrom) / 1000));
    timer = h`<div class="timer"><span>${left ? t('resting') : t('rest_over')}</span><b data-until="${d.restFrom + d.restTarget * 1000}">${mmss(left)}</b><button class="quiet" data-act="plus15">+15</button></div>`;
  }
  const main =
    j < 0
      ? ''
      : d.setStartedAt
        ? h`<button class="go" data-act="finishCur">${t('finish_set')}</button>`
        : h`<button class="go" data-act="startSet">${t('start_set')}</button>`;
  return h`<div class="dock">${timer}<div class="acts two">${spot}${main}</div></div>`;
}

function live() {
  const d = ctx.db.draft;
  if (!d) {
    location.replace('#today');
    return h``;
  }
  d.cur = Math.min(d.cur, Math.max(0, d.exercises.length - 1));
  const e = curEx();
  const j = curSetIndex(e);
  const head = h`<header class="top"><h1>${dayTitle(d.title, weekday(d.date))}</h1>${d.edit ? h`<span class="mu">${date(d.date)}</span>` : h`<span class="mu" data-since="${d.startedAt}">${mmss(Math.floor((Date.now() - d.startedAt) / 1000))}</span>`}</header>`;
  const foot = h`<div class="acts"><button data-act="addExercise">${t('add_exercise')}</button>
      ${e?.alt && !e.sets.some(isDone) ? h`<button data-act="swap">${t('swap_to', { name: nameOf(e.alt) })}</button>` : ''}
      ${e ? h`<button class="quiet" data-act="removeExercise">${t('remove_exercise')}</button>` : ''}
      <button class="quiet" data-act="discard">${t('discard')}</button>
      <button class="${j < 0 || d.edit ? 'go' : ''}" data-act="finishWorkout">${d.edit ? t('save') : t('finish_workout')}</button></div>`;
  if (!e) return h`${head}<div id="lane">${partnerLane()}</div>${foot}`;
  const meta = find(e.ex);
  const show = j >= 0 ? j : e.sets.length - 1;
  const x = e.sets[show];
  const work = e.sets.filter(isWork);
  const lastDone = [...e.sets.keys()].reverse().find((k) => isDone(e.sets[k]) && isWork(e.sets[k]));
  const lastWorkIdx = e.sets.reduce((k, s, i) => (isWork(s) ? i : k), -1);
  const disp = x.kg == null ? '' : toDisp(x.kg, unit());
  const pl = meta?.kind === 'barbell' && x.kg ? plates(disp, unit()) : null;
  const sugg =
    j >= 0 && isWork(x) ? suggestNext(ctx.db.sessions, e.ex, x.target, unit(), meta?.kind, d.id) : null;
  const paired = ctx.linkState.phase === 'paired';
  return h`${head}<div id="lane">${partnerLane()}</div>
    <nav class="exnav">${d.exercises.map((y, i) => h`<button data-act="goEx" data-i="${i}" ${i === d.cur ? raw('aria-current="true"') : ''} class="${y.sets.length && y.sets.every(isDone) ? 'fin' : ''}">${nameOf(y.ex)}</button>`)}</nav>
    <section class="now">
      <h2>${nameOf(e.ex)}</h2>
      <p class="mu">${x.type === 'wu' ? t('warmup') : t('set_of', { n: work.indexOf(x) + 1, m: work.length })}</p>
      <p class="mu">${lastText(e)}</p>
      <p class="load"><b>${x.kg == null ? '—' : num(disp)}</b><span>${unit()} × ${num(x.reps ?? x.target) || '—'}</span></p>
      ${pl ? h`<p class="mu">${pl.list.length ? t('per_side', { list: pl.list.map((p) => num(p)).join(' + ') }) : t('bar_only')} ${pl.off ? t('approx') : ''}</p>` : ''}
      ${x.backoff ? h`<p class="mu">${t('backoff')}</p>` : ''}
      ${sugg && x.kg === sugg.from ? h`<button class="spot" data-act="useWeight" data-kg="${sugg.kg}">${t('try_weight', { value: weight(sugg.kg) })}</button>` : ''}
      ${meta?.art ? h`<div class="art" data-art="${meta.art}"></div>` : ''}
      <div class="steppers">${stepper('kg', `${t('weight')} (${unit()})`, x.kg == null ? '' : num(disp))}${stepper('reps', t('reps'), String(x.reps ?? (j >= 0 ? repsFor(e, show) : '')))}</div>
      ${paired && meta?.spot && isWork(x) && show === lastWorkIdx ? h`<div class="assist">${stepper('assist', t('forced_reps'), String(x.assist || 0))}</div>` : ''}
      <ul class="sets">${e.sets.map(
        (s, i) => h`<li class="${isDone(s) ? 'done' : ''}${i === j ? ' cur' : ''}">
        <span>${s.type === 'wu' ? t('warmup') : num(e.sets.slice(0, i + 1).filter(isWork).length)}</span>
        <span>${setText(s)}${s.assist ? h` <em>+${s.assist} ${t('forced_reps')}</em>` : ''}${s.pr ? h` <em>${t('new_record')}</em>` : ''}</span>
        <button class="quiet" data-act="toggleSet" data-j="${i}" aria-pressed="${isDone(s)}">${isDone(s) ? t('done') : t('finish_set')}</button></li>`,
      )}</ul>
      ${lastDone != null ? h`<div class="rir"><span>${t('rir')}</span><div>${[0, 1, 2, 3, 4].map((n) => h`<button data-act="rir" data-j="${lastDone}" data-n="${n}" aria-pressed="${e.sets[lastDone].rir === n}">${n}</button>`)}</div></div>` : ''}
      <div class="acts two"><button data-act="addSet">${t('add_set')}</button><button data-act="removeSet">${t('remove_set')}</button></div>
    </section>
    ${foot}${dock(d, e, j)}`;
}

export function pickExercise(onPick) {
  const list = (q) => {
    const query = q.trim().toLowerCase();
    const all = [...EXERCISES, ...ctx.db.custom];
    const hit = all.filter(
      (x) =>
        !query ||
        nameOf(x.id).toLowerCase().includes(query) ||
        (x.names && x.names[0].toLowerCase().includes(query)),
    );
    const groups = [...GROUPS.map((g) => g[0]), 'cardio', ''];
    return h`${query && !hit.some((x) => nameOf(x.id).toLowerCase() === query) ? h`<button class="wide" data-sh="custom">${t('custom_create', { name: q.trim() })}</button>` : ''}
      ${!hit.length && !query ? h`<p class="mu">${t('nothing_found')}</p>` : ''}
      ${groups.map((g) => {
        const rows = hit.filter((x) => (x.group || '') === g);
        return rows.length
          ? h`${g ? h`<h3>${groupLabel(g)}</h3>` : ''}<ul class="list">${rows.map((x) => h`<li><button class="row" data-sh="pick" data-id="${x.id}">${nameOf(x.id)}</button></li>`)}</ul>`
          : '';
      })}`;
  };
  const s = sheet(
    t('add_exercise'),
    h`<input id="q" type="search" aria-label="${t('search')}" placeholder="${t('search')}" autocomplete="off"><div id="hits">${list('')}</div>`,
    (act, el, close, o) => {
      let id = el.dataset.id;
      if (act === 'custom') {
        id = `c_${uid()}`;
        ctx.db.custom.push({
          id,
          name: o.querySelector('#q').value.trim().slice(0, 40),
          group: '',
          kind: 'other',
          need: [],
          spot: true,
        });
      }
      close();
      onPick(id);
    },
  );
  s.el.querySelector('#q').addEventListener('input', (ev) => {
    s.el.querySelector('#hits').innerHTML = String(list(ev.target.value));
  });
}

const art = {};
export async function hydrateArt() {
  for (const el of document.querySelectorAll('[data-art]')) {
    const slug = el.dataset.art;
    art[slug] ||= fetch(`art/${slug}.txt`)
      .then((r) => (r.ok ? r.text() : ''))
      .then((s) =>
        s
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      )
      .catch(() => []);
    const frames = await art[slug];
    // One SVG path per line. Of three frames, show the start and end positions and skip the middle one.
    const shown = frames.length === 3 ? [frames[0], frames[2]] : frames;
    el.innerHTML = String(
      h`${shown.map((d) => h`<svg viewBox="0 0 512 512" aria-hidden="true"><path d="${d}"/></svg>`)}`,
    );
  }
}

function apply(field, value) {
  const e = curEx();
  const j = curSetIndex(e);
  const x = e.sets[j >= 0 ? j : e.sets.length - 1];
  if (field === 'kg') {
    x.kg = value == null ? null : fromDisp(Math.min(value, 4000), unit());
  } else if (field === 'reps') {
    const reps = value == null ? null : Math.min(Math.round(value), 999);
    if (isDone(x)) x.reps = reps ?? x.reps;
    else x.target = reps;
  } else x.assist = Math.max(0, Math.min(10, Math.round(value || 0)));
  save();
  ctx.render();
}
const typed = (field) => (el) => {
  const v = parseNum(el.value);
  if (v == null && el.value.trim() !== '') {
    toast(t('bad_number'));
    return ctx.render();
  }
  apply(field, v);
};

export const routes = { live };
export const changes = { kg: typed('kg'), reps: typed('reps'), assist: typed('assist') };
export const actions = {
  step(el) {
    const e = curEx();
    const j = curSetIndex(e);
    const x = e.sets[j >= 0 ? j : e.sets.length - 1];
    const f = el.dataset.field;
    const dir = Number(el.dataset.dir);
    if (f === 'kg')
      apply(
        'kg',
        Math.max(
          0,
          Math.round(((toDisp(x.kg, unit()) || 0) + dir * stepFor(unit(), find(e.ex)?.kind)) * 100) / 100,
        ),
      );
    else if (f === 'reps') apply('reps', Math.max(0, (x.reps ?? x.target ?? 10) + dir));
    else apply('assist', (x.assist || 0) + dir);
  },
  goEx(el) {
    ctx.db.draft.cur = Number(el.dataset.i);
    save();
    ctx.render();
  },
  startSet() {
    ctx.db.draft.setStartedAt = Date.now();
    save();
    ctx.render();
  },
  finishCur() {
    actions.toggleSet({ dataset: { j: curSetIndex(curEx()) } });
  },
  toggleSet(el) {
    const j = Number(el.dataset.j);
    const e = curEx();
    const x = e.sets[j];
    if (isDone(x)) undoSet(j);
    else {
      const r = finishSet(j);
      if (r === 'reps') return toast(t('need_reps'));
      if (r === 'record') {
        x.pr = true;
        save();
        toast(`${t('new_record')}: ${setText(x)}`);
      }
      vibrate(30);
    }
    ctx.render();
  },
  useWeight(el) {
    const e = curEx();
    const kg = Number(el.dataset.kg);
    const from = e.sets[curSetIndex(e)].kg;
    e.sets.filter((x) => !isDone(x) && x.kg === from).forEach((x) => (x.kg = kg));
    save();
    ctx.render();
  },
  plus15() {
    const d = ctx.db.draft;
    d.restTarget += 15;
    save();
    ctx.render();
  },
  spot() {
    const d = ctx.db.draft;
    d.help = !d.help;
    save();
    ctx.render();
  },
  rir(el) {
    curEx().sets[Number(el.dataset.j)].rir = Number(el.dataset.n);
    save();
    ctx.render();
  },
  addSet() {
    const e = curEx();
    const l = e.sets.at(-1);
    e.sets.push(emptySet({ kg: l?.kg ?? null, target: l?.reps ?? l?.target ?? null, rest: l?.rest ?? null }));
    save();
    ctx.render();
  },
  removeSet() {
    const e = curEx();
    if (e.sets.length > 1) {
      e.sets.pop();
      save();
      ctx.render();
    }
  },
  addExercise() {
    pickExercise((id) => {
      const d = ctx.db.draft;
      d.exercises.push(exerciseFrom(id));
      d.cur = d.exercises.length - 1;
      save();
      ctx.render();
    });
  },
  swap() {
    const d = ctx.db.draft;
    const e = curEx();
    d.exercises[d.cur] = exerciseFrom(
      e.alt,
      e.sets.map((x) => ({ reps: x.target, type: x.type, rest: x.rest })),
      { alt: e.ex },
    );
    save();
    ctx.render();
  },
  async removeExercise() {
    const d = ctx.db.draft;
    if (await confirmSheet(t('delete_ask'))) {
      d.exercises.splice(d.cur, 1);
      save();
      ctx.render();
    }
  },
  async discard() {
    if (await confirmSheet(t('discard_ask'), t('discard'))) {
      ctx.db.draft = null;
      save();
      location.hash = 'today';
    }
  },
  finishWorkout() {
    const edit = ctx.db.draft.edit;
    const s = finishWorkout();
    location.hash = s ? `session/${s.id}` : edit ? 'history' : 'today';
  },
};
