import { t, setLang, htmlLang } from '../i18n/index.js';
import { emptyDb, parseBackup } from '../core/store.js';
import { files, notify, vibrate, exportText } from '../services/native.js';
import { createLink } from '../partner/link.js';
import { createBle } from '../partner/ble.js';
import { h, raw, $ } from './dom.js';
import { ctx, save, nameOf, weight, toast } from './ctx.js';
import { snapshot } from './session.js';
import { hydrateArt } from './howto.js';
import * as today from './screens/today.js';
import * as live from './screens/live.js';
import * as history from './screens/history.js';
import * as food from './screens/food.js';
import * as more from './screens/more.js';
import * as ai from './screens/ai.js';

const mods = [today, live, history, food, more, ai];
const merge = (k) => Object.assign({}, ...mods.map((m) => m[k] || {}));
const routes = merge('routes');
const actions = merge('actions');
const changes = merge('changes');
const inputs = merge('inputs');
const TAB = {
  today: 'today',
  pair: 'today',
  live: 'today',
  history: 'history',
  session: 'history',
  food: 'food',
};

let shown = '';
function render() {
  const [name, arg] = (location.hash.slice(1) || 'today').split('/');
  const route = routes[name] ? name : 'today';
  const view = $('#view');
  const same = shown === location.hash;
  const y = window.scrollY;
  view.innerHTML = String(routes[route](arg));
  view.dataset.screen = route;
  const tab = TAB[route] || 'more';
  $('#tabs').innerHTML = String(
    h`${['today', 'history', 'food', 'more'].map((k) => h`<a href="#${k}" ${k === tab ? raw('aria-current="page"') : ''}>${t(k)}</a>`)}`,
  );
  $('#tabs').hidden = route === 'live';
  shown = location.hash;
  window.scrollTo(0, same ? y : 0);
  if (route === 'live') {
    hydrateArt();
    keepAwake();
    view.querySelector('.exnav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (route === 'history') history.hydratePhotos();
}
ctx.render = render;
ctx.applySettings = () => {
  const s = ctx.db.settings;
  setLang(s.lang, navigator.languages);
  document.documentElement.lang = htmlLang();
  if (s.theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = s.theme;
};

let lock = null;
async function keepAwake() {
  if (lock && !lock.released) return;
  try {
    lock = await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported: the screen may dim */
  }
}

let called = false;
let callSheet = null;
function onPartner(s) {
  ctx.partner = s;
  if (s.help && !called) incomingCall(s);
  if (!s.help && callSheet) {
    callSheet.remove();
    callSheet = null;
    notify.cancel(2);
  }
  called = s.help;
  paintLane();
}
const paintLane = () => {
  const el = $('#lane');
  if (el) el.innerHTML = String(live.partnerLane());
};
function incomingCall(s) {
  const who = ctx.linkState.peer || t('partner');
  const what = `${s.custom || (s.ex ? nameOf(s.ex) : '')}, ${weight(s.kg)} × ${s.reps ?? '—'}`;
  vibrate(800);
  if (document.hidden) notify.show(2, t('needs_spot', { name: who }), what);
  callSheet?.remove();
  const o = document.createElement('div');
  o.className = 'call';
  o.setAttribute('role', 'alertdialog');
  o.innerHTML = String(
    h`<strong>${t('needs_spot', { name: who })}</strong><p>${what}</p><div class="acts"><button class="go" data-yes="1">${t('on_my_way')}</button><button data-yes="">${t('cant_now')}</button></div>`,
  );
  o.onclick = (ev) => {
    const b = ev.target.closest('[data-yes]');
    if (!b) return;
    ctx.link.reply(!!b.dataset.yes);
    o.remove();
    callSheet = null;
    notify.cancel(2);
  };
  document.body.appendChild(o);
  callSheet = o;
}
ctx.link = createLink(
  createBle(() => t('partner')),
  {
    name: today.myName,
    onState(st) {
      const was = ctx.linkState.phase;
      ctx.linkState = st;
      if (st.phase !== 'paired') {
        ctx.partner = null;
        called = false;
        callSheet?.remove();
        callSheet = null;
      } else if (was !== 'paired') {
        vibrate(60);
        toast(t('connected_to', { name: st.peer }));
        ctx.link.update(snapshot);
      }
      // A full render would drop what the user is typing.
      if (document.activeElement?.matches('input, textarea')) paintLane();
      else render();
    },
    onSnap: onPartner,
    onReply(yes) {
      toast(t(yes ? 'coming' : 'not_coming', { name: ctx.linkState.peer }));
      vibrate(200);
      if (ctx.db.draft && yes) {
        ctx.db.draft.help = false;
        save();
        render();
      }
    },
  },
);
ctx.afterSave = () => {
  if (ctx.linkState.phase === 'paired') ctx.link.update(snapshot);
};
setInterval(() => {
  if (ctx.linkState.phase === 'paired') ctx.link.update(snapshot);
}, 5000);

let audio = null;
let alarmed = 0;
function beep() {
  try {
    audio ||= new AudioContext();
    [0, 0.22, 0.44].forEach((at, k) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      const t0 = audio.currentTime + at;
      o.frequency.value = k === 2 ? 1175 : 880;
      o.connect(g);
      g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.start(t0);
      o.stop(t0 + 0.2);
    });
  } catch {
    /* no audio: vibration still fires */
  }
}
const restEnd = () => {
  const d = ctx.db.draft;
  return d && !d.edit && d.restFrom && !d.setStartedAt ? d.restFrom + d.restTarget * 1000 : null;
};
setInterval(() => {
  const now = Date.now();
  for (const el of document.querySelectorAll('[data-since]'))
    el.textContent = live.mmss(Math.max(0, Math.floor((now - el.dataset.since) / 1000)));
  for (const el of document.querySelectorAll('[data-until]'))
    el.textContent = live.mmss(Math.max(0, Math.round((el.dataset.until - now) / 1000)));
  const end = restEnd();
  if (end && now >= end && alarmed !== end) {
    alarmed = end;
    if (now - end < 3000) {
      vibrate(400);
      if (ctx.db.settings.sound) beep();
    }
    if (!document.activeElement?.matches('input, textarea') && !document.hidden) render();
  }
}, 500);
// Timers stop in the background, so hand the end of the rest to a notification while hidden.
document.addEventListener('visibilitychange', () => {
  const end = restEnd();
  if (document.hidden && end && end > Date.now()) notify.show(3, t('rest_over'), '', end);
  else notify.cancel(3);
  if (!document.hidden && location.hash === '#live') keepAwake();
});

document.addEventListener('click', (ev) => {
  audio?.resume?.();
  const el = ev.target.closest('#view [data-act]');
  if (el && actions[el.dataset.act]) actions[el.dataset.act](el, ev);
});
document.addEventListener('change', (ev) => {
  const el = ev.target.closest('#view [data-change]');
  if (el) changes[el.dataset.change]?.(el, ev);
});
document.addEventListener('input', (ev) => {
  const el = ev.target.closest('#view [data-input]');
  if (el) inputs[el.dataset.input]?.(el, ev);
});
window.addEventListener('hashchange', () => {
  document.querySelectorAll('.sheet').forEach((s) => s.remove());
  render();
});

async function boot() {
  let texts;
  try {
    texts = await files.read();
    if (texts.length) {
      let loaded = null;
      for (const text of texts) {
        try {
          loaded = parseBackup(text);
          break;
        } catch {
          /* try the next copy */
        }
      }
      if (!loaded) throw new Error('unreadable');
      ctx.db = loaded;
    } else ctx.db = emptyDb();
  } catch {
    // Stop here: the damaged file stays untouched and can be exported.
    setLang('auto', navigator.languages);
    $('#view').innerHTML = String(
      h`<p class="error" role="alert">${t('load_failed')}</p>${texts?.length ? h`<button id="raw">${t('export_raw')}</button>` : ''}`,
    );
    if ($('#raw')) $('#raw').onclick = () => exportText('rackpal-damaged.json', texts[0]);
    return;
  }
  ctx.db.settings.unit ||= /-(US|LR|MM)$/i.test(navigator.languages?.[0] || '') ? 'lb' : 'kg';
  ctx.applySettings();
  ai.loadKey();
  render();
}
boot();
window.rackpal = { ctx, render, onPartner }; // for tools/ui-check.mjs and tools/ios-harness.js
