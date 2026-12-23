import { t, howTo, weekdayName, date } from '../../i18n/index.js';
import { isoDate, weekday, missedDay } from '../../core/calc.js';
import { S } from '../../i18n/strings.js';
import { h } from '../dom.js';
import { ctx, nameOf, sheet, save, toast } from '../ctx.js';
import { startWorkout } from '../session.js';
import { available } from '../../partner/ble.js';

export const dayTitle = (title, dow) => (S[title] ? t(title) : title || weekdayName(dow));
const itemList = (items) =>
  h`<ul class="list">${items.map((it) => h`<li>${howTo(it.ex) ? h`<button class="row" data-act="howTo" data-id="${it.ex}">${nameOf(it.ex)}</button>` : h`<span>${nameOf(it.ex)}</span>`}<span class="mu">${t('sets_n', { n: it.sets.length })}</span></li>`)}</ul>`;
const routineDays = () => [1, 2, 3, 4, 5, 6, 0].filter((d) => ctx.db.routine[d]?.items.length);

function missed(d) {
  const day = ctx.db.routine[weekday(d)];
  return h`<section><p class="mu">${t('missed_on', { day: weekdayName(weekday(d)) })}</p><h2>${dayTitle(day.title, weekday(d))}</h2>
    <div class="acts two"><button data-act="doMissed" data-day="${weekday(d)}">${t('do_today')}</button><button class="quiet" data-act="skipMissed" data-date="${d}">${t('skip')}</button></div></section>`;
}
function today() {
  const iso = isoDate();
  const dow = weekday(iso);
  const day = ctx.db.routine[dow];
  const draft = ctx.db.draft;
  const has = day?.items.length > 0;
  const late = draft ? null : missedDay(iso, ctx.db.sessions, ctx.db.routine, ctx.db.skips);
  return h`<header class="top"><h1>${weekdayName(dow)}</h1><span class="mu">${date(iso)}</span></header>
    ${late ? missed(late) : ''}
    <h2 class="big">${draft ? dayTitle(draft.title, dow) : has ? dayTitle(day.title, dow) : t('no_routine')}</h2>
    ${draft ? itemList(draft.exercises) : has ? itemList(day.items) : ''}
    ${ctx.db.sessions.length || draft ? '' : h`<ul class="list"><li><a class="row" href="#guide">${t('guide')}</a></li></ul>`}
    <div class="acts push">
      ${routineDays().filter((d) => d !== dow).length && !draft ? h`<button class="quiet" data-act="otherDay">${t('other_day')}</button>` : ''}
      ${!has && !draft ? h`<a class="btn" href="#routine">${t('make_routine')}</a>` : ''}
      <a class="btn spot" href="#pair">${t('train_partner')}</a>
      ${
        draft
          ? h`<a class="btn go" href="#live">${t('resume_workout')}</a>`
          : h`<button class="go" data-act="startToday">${has ? t('start_workout') : t('empty_workout')}</button>`
      }
    </div>`;
}

function pair() {
  const st = ctx.linkState;
  const name = ctx.db.settings.name;
  const status = {
    searching: t('searching'),
    reconnecting: t('reconnecting'),
    waiting: t('waiting_partner'),
    paired: t('connected_to', { name: st.peer }),
  }[st.phase];
  return h`<header class="top"><h1>${t('partner')}</h1><a class="btn quiet" href="#today">${t('close')}</a></header>
    <h2 class="big">${t('side_by_side')}</h2>
    <label class="field"><span>${t('your_name')}</span><input data-change="myName" maxlength="16" value="${name}" autocomplete="off"></label>
    ${status ? h`<p class="status" role="status">${status}</p>` : ''}
    ${st.phase === 'waiting' ? h`<p class="mu">${t('pair_code')}</p><p class="code">${st.code}</p>` : ''}
    ${st.error ? h`<p class="error" role="alert">${t(st.error)}</p>` : ''}
    ${available ? '' : h`<p class="mu">${t('app_only')}</p>`}
    <div class="acts push">${
      st.phase === 'off'
        ? h`<button class="go" data-act="hostPair">${t('start_pair')}</button><button data-act="joinPair">${t('join_nearby')}</button>`
        : h`${ctx.db.draft ? h`<a class="btn go" href="#live">${t('resume_workout')}</a>` : h`<button class="go" data-act="startToday">${t('start_workout')}</button>`}<button data-act="leavePair">${t('leave_pair')}</button>`
    }</div>`;
}

export const routes = { today, pair };
export const changes = {
  myName(el) {
    ctx.db.settings.name = el.value.trim().slice(0, 16);
    save();
  },
};
export const myName = () => ctx.db.settings.name || t('partner');
export const actions = {
  startToday() {
    if (!ctx.db.draft) startWorkout(ctx.db.routine[weekday(isoDate())]);
    location.hash = 'live';
  },
  otherDay() {
    sheet(
      t('other_day'),
      h`<ul class="list">${routineDays().map((d) => h`<li><button class="row" data-sh="day" data-day="${d}"><span>${dayTitle(ctx.db.routine[d].title, d)}</span><span class="mu">${weekdayName(d, 'short')}</span></button></li>`)}</ul>`,
      (act, el, close) => {
        close();
        startWorkout(ctx.db.routine[el.dataset.day]);
        location.hash = 'live';
      },
    );
  },
  doMissed(el) {
    startWorkout(ctx.db.routine[el.dataset.day]);
    location.hash = 'live';
  },
  skipMissed(el) {
    ctx.db.skips = [...ctx.db.skips, el.dataset.date].slice(-20);
    save();
    ctx.render();
  },
  hostPair() {
    ctx.link.host();
  },
  joinPair() {
    sheet(
      t('pair_code'),
      h`<label class="field"><span>${t('pair_code')}</span><input id="code" inputmode="numeric" maxlength="4" autocomplete="off"></label><div class="acts"><button class="go" data-sh="join">${t('join_nearby')}</button></div>`,
      (act, el, close, o) => {
        const code = o.querySelector('#code').value.normalize('NFKC').trim();
        if (!/^\d{4}$/.test(code)) return toast(t('wrong_code'));
        close();
        ctx.link.join(code);
      },
    );
  },
  leavePair() {
    ctx.link.leave();
  },
};
