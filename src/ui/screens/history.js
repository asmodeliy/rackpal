import { t, num, date, weekdayName } from '../../i18n/index.js';
import {
  isoDate,
  addDays,
  weekday,
  weekStart,
  weeklyVolume,
  volume,
  e1rm,
  isDone,
  isWork,
  bestOf,
  routineDay,
} from '../../core/calc.js';
import { toDisp, fromDisp, parseNum } from '../../core/units.js';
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
import { editSession } from '../session.js';
import { photos, exportText } from '../../services/native.js';
import { dayTitle } from './today.js';
import { pickExercise } from './live.js';
import { summaryText, reviewSession } from './ai.js';

const view = { month: isoDate().slice(0, 7), week: 0, lift: '', compare: [] };
const monthShift = (m, n) => {
  const d = new Date(`${m}-15T12:00`);
  d.setMonth(d.getMonth() + n);
  return isoDate(d).slice(0, 7);
};
const sessionRow = (s) =>
  h`<li><a class="row" href="#session/${s.id}"><span>${dayTitle(s.title, weekday(s.date))}</span><span class="mu">${date(s.date)}</span></a></li>`;

function calendar() {
  const first = `${view.month}-01`;
  const start = weekStart(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const trained = new Map(ctx.db.sessions.map((s) => [s.date, s.id]));
  const rows = cells.slice(35).some((d) => d.startsWith(view.month)) ? cells : cells.slice(0, 35);
  return h`<div class="calnav"><button class="quiet" data-act="month" data-n="-1" aria-label="${t('prev_month')}">‹</button><b>${date(first, { year: 'numeric', month: 'long' })}</b><button class="quiet" data-act="month" data-n="1" aria-label="${t('next_month')}">›</button></div>
    <div class="cal">${[1, 2, 3, 4, 5, 6, 0].map((d) => h`<span class="mu">${weekdayName(d, 'narrow')}</span>`)}
    ${rows.map((d) => {
      if (!d.startsWith(view.month)) return h`<span></span>`;
      const day = Number(d.slice(8));
      const cls = d === isoDate() ? ' is-today' : '';
      if (trained.has(d))
        return h`<a class="trained${cls}" href="#session/${trained.get(d)}" aria-label="${date(d)}">${day}</a>`;
      return h`<span class="${d > isoDate() && ctx.db.routine[weekday(d)]?.items.length ? 'plan' : ''}${cls}">${day}</span>`;
    })}</div>`;
}

const FIG_BASE =
  '<circle cx="50" cy="16" r="10"/><rect x="45" y="25" width="10" height="8" rx="3"/><path d="M30 37q20-8 40 0l2 22-4 40h-36l-4-40z"/><ellipse cx="25" cy="72" rx="6" ry="14"/><ellipse cx="75" cy="72" rx="6" ry="14"/><ellipse cx="42" cy="132" rx="10" ry="36"/><ellipse cx="58" cy="132" rx="10" ry="36"/><ellipse cx="42" cy="176" rx="6" ry="14"/><ellipse cx="58" cy="176" rx="6" ry="14"/>';
const pair = (cx, cy, rx, ry) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><ellipse cx="${100 - cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
const FRONT = {
  sidedelt: pair(25, 49, 6, 9),
  press: pair(33, 46, 7, 7.5),
  chest:
    '<path d="M38 41h11v20c-6 2-10 1-13-3c-1-6 0-12 2-17z"/><path d="M62 41h-11v20c6 2 10 1 13-3c1-6 0-12-2-17z"/>',
  biceps: pair(26, 70, 5.5, 11),
  abs: '<rect x="41" y="64" width="18" height="34" rx="5"/>',
  quads: pair(42.5, 130, 8.5, 22),
  calves: pair(42, 172, 5, 13),
};
const REAR = {
  sidedelt: pair(25, 49, 6, 9),
  reardelt: pair(33, 46, 7, 7.5),
  back: '<path d="M39 44l11 6 11-6c3 10 2 24-4 36l-7 4-7-4c-6-12-7-26-4-36z"/>',
  triceps: pair(26, 70, 5.5, 11),
  posterior: pair(43, 104, 8, 9) + pair(42.5, 134, 7.5, 18),
  calves: pair(42, 170, 6, 13),
};
const level = (r) => {
  const n = r.done + r.plan;
  return n === 0 ? 'none' : n < r.lo ? 'low' : n > r.hi ? 'high' : 'ok';
};
function muscleMap(rows) {
  const st = Object.fromEntries(rows.map((r) => [r.g, level(r)]));
  const fig = (parts, label) =>
    h`<figure>${raw(
      `<svg viewBox="0 0 100 192" aria-hidden="true"><g class="base">${FIG_BASE}</g>${Object.entries(parts)
        .map(([g, d]) => `<g class="m-${st[g] || 'none'}">${d}</g>`)
        .join('')}</svg>`,
    )}<figcaption>${label}</figcaption></figure>`;
  return h`<div class="map">${fig(FRONT, t('front'))}${fig(REAR, t('rear'))}</div><p class="legend"><span class="m-low">${t('low')}</span><span class="m-ok">${t('in_range')}</span><span class="m-high">${t('high')}</span></p>`;
}
function volumeSection() {
  const v = weeklyVolume(addDays(weekStart(isoDate()), view.week * 7), ctx.db.sessions, ctx.db.routine, find);
  return h`<section><h2>${t('weekly_sets')}</h2>
    <div class="calnav"><button class="quiet" data-act="week" data-n="-1" aria-label="${t('prev_week')}">‹</button><span>${date(v.start)} – ${date(v.end)}</span><button class="quiet" data-act="week" data-n="1" aria-label="${t('next_week')}" ${view.week >= 0 ? raw('disabled') : ''}>›</button></div>
    ${muscleMap(v.rows)}
    <ul class="list">${v.rows.map((r) => h`<li><span>${groupLabel(r.g)}</span><span class="m-${level(r)}">${num(r.done)}${r.plan ? h` <small>+${num(r.plan)} ${t('planned')}</small>` : ''} <small class="mu keep">/ ${num(r.lo)}–${num(r.hi)}</small></span></li>`)}</ul></section>`;
}

function lineChart(points, label) {
  if (points.length < 2) return h``;
  const ys = points.map((p) => p.y);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const span = hi - lo || 1;
  const xy = points
    .map((p, i) => `${(i / (points.length - 1)) * 300},${70 - ((p.y - lo) / span) * 60}`)
    .join(' ');
  return h`<figure class="chart">${raw(`<svg viewBox="-4 0 308 80" preserveAspectRatio="none" aria-hidden="true"><polyline points="${xy}"/></svg>`)}<figcaption class="mu"><span>${date(points[0].date)}: ${num(points[0].y)}</span><span>${date(points.at(-1).date)}: ${num(points.at(-1).y)} ${label}</span></figcaption></figure>`;
}
const byDate = (a, b) => a.date.localeCompare(b.date);
function progressSection() {
  const used = [...new Set(ctx.db.sessions.flatMap((s) => s.exercises.map((e) => e.ex)))];
  if (!used.length) return h``;
  if (!used.includes(view.lift)) view.lift = used[0];
  const points = [...ctx.db.sessions]
    .sort(byDate)
    .map((s) => ({
      date: s.date,
      y: Math.round(
        toDisp(
          Math.max(
            0,
            ...s.exercises
              .filter((e) => e.ex === view.lift)
              .flatMap((e) => e.sets.filter((x) => isDone(x) && isWork(x)).map((x) => e1rm(x.kg, x.reps))),
          ),
          unit(),
        ),
      ),
    }))
    .filter((p) => p.y > 0);
  return h`<section><h2>${t('progress')}</h2><label class="field"><span>${t('est_1rm')} (${unit()})</span><select data-change="lift">${used.map((id) => h`<option value="${id}" ${id === view.lift ? raw('selected') : ''}>${nameOf(id)}</option>`)}</select></label>
    ${points.length > 1 ? lineChart(points, unit()) : points.length ? h`<p>${num(points[0].y)} ${unit()}</p>` : ''}</section>`;
}
function goalSection() {
  const g = ctx.db.goal;
  const cur = g ? bestOf(ctx.db.sessions, g.ex).e1 : 0;
  return h`<section><h2>${t('goal')}</h2>${
    g
      ? h`<p><b>${nameOf(g.ex)}</b></p><p>${t('est_1rm')} ${weight(Math.round(cur * 10) / 10)} / ${weight(g.kg)}</p>${g.date ? h`<p class="mu">${date(g.date, { year: 'numeric', month: 'short', day: 'numeric' })}</p>` : ''}
    <progress max="${g.kg}" value="${Math.min(cur, g.kg)}"></progress><div class="acts two"><button data-act="goal">${t('edit')}</button><button class="quiet" data-act="dropGoal">${t('delete')}</button></div>`
      : h`<button data-act="goal">${t('set_goal')}</button>`
  }</section>`;
}
function bodySection() {
  const list = [...ctx.db.body].sort(byDate);
  return h`<section><h2>${t('body_weight')}</h2>
    <div class="inline"><input id="bw" inputmode="decimal" aria-label="${t('body_weight')} (${unit()})" placeholder="${unit()}" autocomplete="off"><button data-act="addWeight">${t('add')}</button></div>
    ${lineChart(
      list.slice(-60).map((b) => ({ date: b.date, y: toDisp(b.kg, unit()) })),
      unit(),
    )}
    <ul class="list">${list
      .slice(-5)
      .reverse()
      .map(
        (b) =>
          h`<li><span>${date(b.date)}</span><span>${weight(b.kg)} <button class="quiet" data-act="dropWeight" data-date="${b.date}">${t('delete')}</button></span></li>`,
      )}</ul></section>`;
}
function photoSection() {
  const list = [...ctx.db.photos].sort(byDate).reverse();
  const [a, b] = view.compare;
  return h`<section><h2>${t('photos')}</h2><label class="btn wide">${t('add_photo')}<input type="file" accept="image/*" data-change="photo" hidden></label>
    <div class="photos">${list.map((p) => h`<figure><button class="thumb" data-act="pickPhoto" data-id="${p.id}" aria-pressed="${view.compare.includes(p.id)}"><img data-photo="${p.id}" alt="${date(p.date)}"></button><figcaption>${date(p.date)} <button class="quiet" data-act="dropPhoto" data-id="${p.id}">${t('delete')}</button></figcaption></figure>`)}</div>
    ${a && b ? h`<h3>${t('compare')}</h3><div class="compare"><img data-photo="${a}" alt=""><img data-photo="${b}" alt="" class="over"><input type="range" min="0" max="100" value="50" aria-label="${t('compare')}" data-act="none"></div>` : ''}</section>`;
}
export async function hydratePhotos() {
  for (const img of document.querySelectorAll('img[data-photo]'))
    img.src = await photos.url(img.dataset.photo);
  const range = document.querySelector('.compare input');
  if (range) {
    const set = () => range.parentElement.style.setProperty('--cut', `${range.value}%`);
    range.oninput = set;
    set();
  }
}

function history() {
  const month = [...ctx.db.sessions]
    .filter((s) => s.date.startsWith(view.month))
    .sort(byDate)
    .reverse();
  return h`<header class="top"><h1>${t('history')}</h1></header>${calendar()}
    ${month.length ? h`<ul class="list">${month.map(sessionRow)}</ul>` : h`<p class="mu">${t('no_history')}</p>`}
    ${volumeSection()}${progressSection()}${goalSection()}${bodySection()}${photoSection()}`;
}
const sessionById = (id) => ctx.db.sessions.find((x) => x.id === id);
function session(id) {
  const s = sessionById(id);
  if (!s) {
    location.replace('#history');
    return h``;
  }
  const mins = s.endedAt && s.startedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : 0;
  return h`<header class="top"><h1>${dayTitle(s.title, weekday(s.date))}</h1><a class="btn quiet" href="#history">${t('back')}</a></header>
    <p class="mu">${date(s.date, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    ${mins > 0 && mins < 600 ? h`<p class="mu">${t('minutes', { n: num(mins) })}</p>` : ''}
    <p class="mu">${t('total_volume', { value: weight(Math.round(volume(s))) })}</p>
    ${s.exercises.map((e) => h`<h3>${nameOf(e.ex)}</h3><ul class="list">${e.sets.map((x) => h`<li><span>${setText(x)}${x.type === 'wu' ? h` <small class="mu">${t('warmup')}</small>` : ''}${x.assist ? h` <small>+${x.assist} ${t('forced_reps')}</small>` : ''}</span><span class="mu">${x.rir != null ? `RIR ${x.rir}` : ''}</span></li>`)}</ul>`)}
    <label class="field"><span>${t('notes')}</span><textarea data-change="note" data-id="${s.id}" rows="3">${s.note}</textarea></label>
    ${s.review ? h`<h2>${t('ai_coach')}</h2><p class="reply">${s.review}</p>` : ''}
    <div class="acts"><button data-act="copy" data-id="${s.id}">${t('copy_summary')}</button><button data-act="review" data-id="${s.id}">${t('review_workout')}</button>
      <button data-act="moveSession" data-id="${s.id}">${t('change_date')}</button><button data-act="editSession" data-id="${s.id}">${t('edit')}</button><button class="quiet" data-act="dropSession" data-id="${s.id}">${t('delete')}</button></div>`;
}

async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1080 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

export const routes = { history, session };
export const changes = {
  lift(el) {
    view.lift = el.value;
    ctx.render();
  },
  note(el) {
    sessionById(el.dataset.id).note = el.value.slice(0, 2000);
    save();
  },
  async photo(el) {
    const file = el.files?.[0];
    if (!file) return;
    const id = uid();
    try {
      await photos.save(id, await shrink(file));
    } catch {
      return toast(t('save_failed'));
    }
    ctx.db.photos.push({ id, date: isoDate() });
    save();
    ctx.render();
  },
};
export const actions = {
  month(el) {
    view.month = monthShift(view.month, Number(el.dataset.n));
    ctx.render();
  },
  week(el) {
    view.week = Math.min(0, view.week + Number(el.dataset.n));
    ctx.render();
  },
  addWeight() {
    const v = parseNum(document.querySelector('#bw').value);
    if (!(v > 0 && v < 1000)) return toast(t('bad_number'));
    ctx.db.body = ctx.db.body
      .filter((b) => b.date !== isoDate())
      .concat({ date: isoDate(), kg: fromDisp(v, unit()) });
    save();
    ctx.render();
  },
  dropWeight(el) {
    ctx.db.body = ctx.db.body.filter((b) => b.date !== el.dataset.date);
    save();
    ctx.render();
  },
  goal() {
    pickExercise((ex) =>
      sheet(
        nameOf(ex),
        h`<label class="field"><span>${t('est_1rm')} (${unit()})</span><input id="gw" inputmode="decimal" autocomplete="off"></label><label class="field"><span>${t('target_date')}</span><input id="gd" type="date"></label><div class="acts"><button class="go" data-sh="ok">${t('save')}</button></div>`,
        (act, el, close, o) => {
          const v = parseNum(o.querySelector('#gw').value);
          if (!(v > 0 && v < 3000)) return toast(t('bad_number'));
          ctx.db.goal = { ex, kg: fromDisp(v, unit()), date: o.querySelector('#gd').value || '' };
          save();
          close();
          ctx.render();
        },
      ),
    );
  },
  dropGoal() {
    ctx.db.goal = null;
    save();
    ctx.render();
  },
  pickPhoto(el) {
    const id = el.dataset.id;
    view.compare = view.compare.includes(id)
      ? view.compare.filter((x) => x !== id)
      : [...view.compare, id].slice(-2);
    ctx.render();
  },
  async dropPhoto(el) {
    if (!(await confirmSheet(t('delete_ask')))) return;
    const id = el.dataset.id;
    await photos.remove(id);
    ctx.db.photos = ctx.db.photos.filter((p) => p.id !== id);
    view.compare = view.compare.filter((x) => x !== id);
    save();
    ctx.render();
  },
  async copy(el) {
    const text = summaryText([sessionById(el.dataset.id)]);
    try {
      await navigator.clipboard.writeText(text);
      toast(t('copied'));
    } catch {
      exportText('rackpal.txt', text);
    }
  },
  review(el) {
    reviewSession(sessionById(el.dataset.id));
  },
  moveSession(el) {
    const s = sessionById(el.dataset.id);
    sheet(
      t('change_date'),
      h`<label class="field"><span>${t('change_date')}</span><input id="sd" type="date" value="${s.date}" max="${isoDate()}"></label><div class="acts"><button class="go" data-sh="ok">${t('save')}</button></div>`,
      (act, b, close, o) => {
        const to = o.querySelector('#sd').value;
        if (!/^\d{4}-\d\d-\d\d$/.test(to) || to > isoDate()) return toast(t('bad_date'));
        s.day = routineDay(s); // still counts as the routine day it was
        s.date = to;
        view.month = to.slice(0, 7);
        save();
        close();
        ctx.render();
      },
    );
  },
  editSession(el) {
    // An open workout wins: it has to be finished or discarded first.
    if (!ctx.db.draft) editSession(sessionById(el.dataset.id));
    location.hash = 'live';
  },
  async dropSession(el) {
    if (!(await confirmSheet(t('delete_ask')))) return;
    ctx.db.sessions = ctx.db.sessions.filter((x) => x.id !== el.dataset.id);
    save();
    location.hash = 'history';
  },
};
