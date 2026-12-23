// State and helpers shared by the screens.
import { t, num, exName } from '../i18n/index.js';
import { byId } from '../data/exercises.js';
import { emptyDb } from '../core/store.js';
import { toDisp } from '../core/units.js';
import { files } from '../services/native.js';
import { h, $ } from './dom.js';

export const ctx = {
  db: emptyDb(),
  partner: null,
  link: null,
  linkState: { phase: 'off' },
  render: () => {},
  afterSave: () => {},
};

let pending = false;
let writing = Promise.resolve();
export function save() {
  ctx.afterSave();
  if (pending) return writing;
  pending = true;
  writing = writing
    .then(async () => {
      await new Promise((r) => setTimeout(r, 120)); // batch quick edits into one write
      pending = false;
      await files.write(JSON.stringify(ctx.db));
    })
    .catch(() => {
      pending = false;
      toast(t('save_failed'));
    });
  return writing;
}
export const unit = () => ctx.db.settings.unit || 'kg';
export const find = (id) => byId(id) || ctx.db.custom.find((c) => c.id === id) || null;
export const nameOf = (id) => {
  const e = find(id);
  return !e ? id : e.names ? exName(e) : e.name;
};
export const groupLabel = (g) => (g === 'back' ? t('g_back') : t(g));
export const weight = (kg) =>
  kg == null ? '—' : kg === 0 ? t('bodyweight') : `${num(toDisp(kg, unit()))} ${unit()}`;
export const setText = (x) => `${weight(x.kg)} × ${x.reps ?? x.target ?? '—'}`;

export function toast(msg) {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3000);
}
// Bottom sheet. Clicks on [data-sh] elements reach onClick(action, element, close, sheet).
export function sheet(title, body, onClick = () => {}) {
  const o = document.createElement('div');
  o.className = 'sheet';
  o.innerHTML = String(
    h`<div class="sh" role="dialog" aria-modal="true" aria-label="${title}"><div class="sh-hd"><b>${title}</b><button class="quiet" data-sh="close">${t('close')}</button></div><div class="sh-body">${body}</div></div>`,
  );
  document.body.appendChild(o);
  const close = () => o.remove();
  o.addEventListener('click', (ev) => {
    if (ev.target === o) return close();
    const el = ev.target.closest('[data-sh]');
    if (!el) return;
    if (el.dataset.sh === 'close') return close();
    onClick(el.dataset.sh, el, close, o);
  });
  return { el: o, close };
}
export const confirmSheet = (title, yes = t('delete'), body = '') =>
  new Promise((resolve) => {
    const s = sheet(
      title,
      h`${body}<div class="acts"><button class="go" data-sh="yes">${yes}</button><button data-sh="close">${t('cancel')}</button></div>`,
      (act, el, close) => {
        if (act === 'yes') {
          resolve(true);
          close();
        }
      },
    );
    new MutationObserver((_, obs) => {
      if (!s.el.isConnected) {
        resolve(false);
        obs.disconnect();
      }
    }).observe(document.body, { childList: true });
  });
