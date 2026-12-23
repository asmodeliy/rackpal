import { t, num, weekdayName, LANGS, LANG_NAMES } from '../../i18n/index.js';
import { buildDraft, LIFTS, STYLES, PHASES } from '../../core/draft.js';
import { GROUPS, EQUIPMENT } from '../../data/exercises.js';
import { isoDate } from '../../core/calc.js';
import { parseNum } from '../../core/units.js';
import { parseBackup } from '../../core/store.js';
import { exportText } from '../../services/native.js';
import { h, raw } from '../dom.js';
import { ctx, save, unit, nameOf, groupLabel, toast, confirmSheet } from '../ctx.js';
import { dayTitle } from './today.js';
import { pickExercise } from './live.js';

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const head = (title, back = 'more') =>
  h`<header class="top"><h1>${title}</h1><a class="btn quiet" href="#${back}">${t('back')}</a></header>`;
const select = (change, value, options) =>
  h`<select data-change="${change}">${options.map(([v, label]) => h`<option value="${v}" ${String(v) === String(value) ? raw('selected') : ''}>${label}</option>`)}</select>`;
const field = (label, control) => h`<label class="field"><span>${label}</span>${control}</label>`;
const chips = (act, all, chosen, label) =>
  h`<div class="chips">${all.map((k) => h`<button data-act="${act}" data-k="${k}" aria-pressed="${chosen.includes(k)}">${label(k)}</button>`)}</div>`;

function more() {
  const s = ctx.db.settings;
  const days = WEEK.filter((d) => ctx.db.routine[d]?.items.length).length;
  const link = (href, label, value = '') =>
    h`<li><a class="row" href="#${href}"><span>${label}</span><span class="mu">${value}</span></a></li>`;
  return h`<header class="top"><h1>${t('more')}</h1></header>
    <ul class="list">${link('routine', t('routine'), t('days_n', { n: days }))}${link('direction', t('direction'), t(ctx.db.direction.style))}${link('equipment', t('equipment'), `${num(ctx.db.equipment.length)} / ${num(EQUIPMENT.length)}`)}${link('ai', t('ai_coach'), ctx.db.ai.model)}</ul>
    ${field(
      t('units'),
      select('unit', unit(), [
        ['lb', 'lb'],
        ['kg', 'kg'],
      ]),
    )}
    ${field(t('language'), select('lang', s.lang, [['auto', t('automatic')], ...LANGS.map((l) => [l, LANG_NAMES[l]])]))}
    ${field(
      t('theme'),
      select('theme', s.theme, [
        ['system', t('automatic')],
        ['light', t('light')],
        ['dark', t('dark')],
      ]),
    )}
    ${field(t('default_rest'), h`<input data-change="restSec" inputmode="numeric" value="${s.restSec}">`)}
    ${field(
      t('sound'),
      select('sound', s.sound ? '1' : '', [
        ['1', t('on')],
        ['', t('off')],
      ]),
    )}
    <div class="acts"><button data-act="backup">${t('backup')}</button><label class="btn">${t('restore')}<input type="file" accept="application/json,.json" data-change="restore" hidden></label></div>
    <ul class="list">${link('guide', t('guide'))}${link('privacy', t('privacy'))}</ul>
    <p class="mu small">${t('credits')}</p>`;
}
function guide() {
  const part = (title, text) => h`<section><h3>${title}</h3><p>${text}</p></section>`;
  return h`${head(t('guide'))}<div class="how">${part(t('guide_words'), t('guide_words_text'))}${part(t('guide_weight'), t('guide_weight_text'))}${part(t('warmup'), t('guide_warmup_text'))}${part(t('guide_rest'), t('guide_rest_text'))}${part(t('guide_add'), t('guide_add_text'))}${part(t('guide_often'), t('guide_often_text'))}${part(t('guide_pain'), t('guide_pain_text'))}</div>
    <div class="acts"><a class="btn go" href="#direction">${t('draft_routine')}</a></div>`;
}
function privacy() {
  return h`${head(t('privacy'))}<p>${t('privacy_local')}</p><p>${t('privacy_bt')}</p><p>${t('privacy_ai')}</p>`;
}
function routine() {
  return h`${head(t('routine'))}<ul class="list">${WEEK.map((d) => {
    const day = ctx.db.routine[d];
    return h`<li><a class="row" href="#day/${d}"><span>${weekdayName(d)}</span><span class="mu">${day?.items.length ? dayTitle(day.title, d) : t('rest_day')}</span></a></li>`;
  })}</ul>
    <div class="acts"><a class="btn" href="#direction">${t('draft_routine')}</a></div>`;
}
function day(arg) {
  const d = Number(arg) % 7 || 0;
  const items = ctx.db.routine[d]?.items || [];
  return h`${head(weekdayName(d), 'routine')}
    ${
      items.length
        ? items.map(
            (it, i) => h`<section class="item"><h3>${nameOf(it.ex)}</h3>
      <div class="triple">${field(t('sets'), h`<input inputmode="numeric" data-change="daySets" data-d="${d}" data-i="${i}" value="${it.sets.length}">`)}
      ${field(t('reps'), h`<input inputmode="numeric" data-change="dayReps" data-d="${d}" data-i="${i}" value="${it.sets.at(-1).reps}">`)}
      ${field(t('rest_sec'), h`<input inputmode="numeric" data-change="dayRest" data-d="${d}" data-i="${i}" value="${it.sets.at(-1).rest ?? ''}">`)}</div>
      ${it.sets.some((x) => x.backoff) ? h`<p class="mu">${t('backoff')}</p>` : ''}
      <button class="quiet" data-act="dayRemove" data-d="${d}" data-i="${i}">${t('remove_exercise')}</button></section>`,
          )
        : h`<p class="mu">${t('rest_day')}</p>`
    }
    <div class="acts"><button class="go" data-act="dayAdd" data-d="${d}">${t('add_exercise')}</button></div>`;
}
function direction() {
  const d = ctx.db.direction;
  return h`${head(t('direction'))}
    ${field(
      t('style'),
      select(
        'dStyle',
        d.style,
        STYLES.map((k) => [k, t(k)]),
      ),
    )}
    ${field(
      t('phase'),
      select(
        'dPhase',
        d.phase,
        PHASES.map((k) => [k, t(k)]),
      ),
    )}
    ${field(
      t('days_per_week'),
      select(
        'dDays',
        d.days,
        [2, 3, 4, 5, 6].map((n) => [n, num(n)]),
      ),
    )}
    <h3>${t('main_lifts')}</h3>${chips('dLift', LIFTS, d.lifts, (k) => nameOf(k))}
    <h3>${t('focus_muscles')}</h3>${chips(
      'dMuscle',
      GROUPS.map((g) => g[0]),
      d.muscles,
      groupLabel,
    )}
    <div class="acts"><button class="go" data-act="draftRoutine">${t('draft_routine')}</button></div>`;
}
function equipment() {
  return h`${head(t('equipment'))}${chips('gear', EQUIPMENT, ctx.db.equipment, (k) => t(k))}`;
}

const toggle = (list, k) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);
const dayItem = (el) => ctx.db.routine[el.dataset.d].items[el.dataset.i];
const intIn = (el, lo, hi) => {
  const v = parseNum(el.value);
  if (v == null || v < lo || v > hi) {
    toast(t('bad_number'));
    ctx.render();
    return null;
  }
  return Math.round(v);
};
const done = () => {
  save();
  ctx.render();
};

export const routes = { more, guide, privacy, routine, day, direction, equipment };
export const changes = {
  unit(el) {
    ctx.db.settings.unit = el.value;
    done();
  },
  lang(el) {
    ctx.db.settings.lang = el.value;
    ctx.applySettings();
    done();
  },
  theme(el) {
    ctx.db.settings.theme = el.value;
    ctx.applySettings();
    done();
  },
  restSec(el) {
    const v = intIn(el, 10, 900);
    if (v != null) {
      ctx.db.settings.restSec = v;
      save();
    }
  },
  sound(el) {
    ctx.db.settings.sound = !!el.value;
    save();
  },
  dStyle(el) {
    ctx.db.direction.style = el.value;
    save();
  },
  dPhase(el) {
    ctx.db.direction.phase = el.value;
    save();
  },
  dDays(el) {
    ctx.db.direction.days = Number(el.value);
    save();
  },
  daySets(el) {
    const n = intIn(el, 1, 20);
    if (n == null) return;
    const it = dayItem(el);
    while (it.sets.length < n) it.sets.push({ ...it.sets.at(-1) });
    it.sets.length = n;
    done();
  },
  dayReps(el) {
    const n = intIn(el, 1, 100);
    if (n == null) return;
    const it = dayItem(el);
    it.sets.filter((x) => !x.backoff && !x.wu).forEach((x) => (x.reps = n));
    done();
  },
  dayRest(el) {
    const n = intIn(el, 0, 900);
    if (n == null) return;
    dayItem(el).sets.forEach((x) => (x.rest = n));
    done();
  },
  async restore(el) {
    const file = el.files?.[0];
    if (!file) return;
    let next;
    try {
      if (file.size > 20e6) throw new Error('too big');
      next = parseBackup(await file.text());
    } catch {
      return toast(t('bad_backup'));
    }
    if (!(await confirmSheet(t('restore_ask'), t('restore')))) return;
    ctx.db = next;
    ctx.db.ai.consent = '';
    ctx.applySettings();
    done();
    toast(t('restored'));
  },
};
export const actions = {
  backup() {
    exportText(`rackpal-${isoDate()}.json`, JSON.stringify(ctx.db));
  },
  dayAdd(el) {
    const d = el.dataset.d;
    pickExercise((ex) => {
      ctx.db.routine[d] ||= { title: '', items: [] };
      ctx.db.routine[d].items.push({
        ex,
        alt: null,
        sets: Array.from({ length: 3 }, () => ({ reps: 10, rest: ctx.db.settings.restSec })),
      });
      done();
    });
  },
  dayRemove(el) {
    const day = ctx.db.routine[el.dataset.d];
    day.items.splice(el.dataset.i, 1);
    if (!day.items.length) delete ctx.db.routine[el.dataset.d];
    done();
  },
  dLift(el) {
    ctx.db.direction.lifts = toggle(ctx.db.direction.lifts, el.dataset.k);
    done();
  },
  dMuscle(el) {
    ctx.db.direction.muscles = toggle(ctx.db.direction.muscles, el.dataset.k);
    done();
  },
  gear(el) {
    ctx.db.equipment = toggle(ctx.db.equipment, el.dataset.k);
    done();
  },
  async draftRoutine() {
    if (Object.keys(ctx.db.routine).length && !(await confirmSheet(t('replace_routine'), t('draft_routine'))))
      return;
    ctx.db.routine = buildDraft(ctx.db.direction, ctx.db.equipment);
    save();
    location.hash = 'routine';
  },
};
