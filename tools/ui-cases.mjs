// Fake data, the list of screens and the layout rules shared by ui-check (Chrome) and ios-check (WebKit).
import { emptyDb } from '../src/core/store.js';
import { buildDraft } from '../src/core/draft.js';
import { isoDate, addDays } from '../src/core/calc.js';

const sets = (kg, n, extra = {}) =>
  Array.from({ length: n }, () => ({
    kg,
    reps: 8,
    target: 8,
    rir: 2,
    type: '',
    rest: 120,
    restSec: 100,
    doneAt: Date.now(),
    assist: 0,
    ...extra,
  }));
export function seed(lang, unit) {
  const db = emptyDb();
  const today = isoDate();
  db.settings = { ...db.settings, lang, unit, name: 'Alexandra-Marie' };
  db.direction = {
    style: 'powerbuilding',
    phase: 'bulk',
    days: 6,
    lifts: ['bench', 'squat'],
    muscles: ['sidedelt', 'posterior'],
  };
  db.routine = buildDraft(db.direction, db.equipment);
  const dow = new Date().getDay();
  db.routine[dow] ||= structuredClone(db.routine[1]);
  db.custom = [
    {
      id: 'c_x',
      name: 'Überlanger <b>Spezial</b> Kabelzugrudermaschinenvariante',
      group: '',
      kind: 'other',
      need: [],
      spot: true,
    },
  ];
  db.sessions = [21, 14, 7, 2].map((ago, i) => ({
    id: `s${i}`,
    date: addDays(today, -ago),
    title: 'upper_a',
    startedAt: Date.now() - 3600e3,
    endedAt: Date.now(),
    note: 'note',
    review: '',
    exercises: [
      { ex: 'bench', sets: sets(100 + i * 2.5, 3, i === 3 ? { assist: 2 } : {}) },
      { ex: 'straight_pulldown', sets: sets(42.5, 3) },
      { ex: 'c_x', sets: sets(1234.5, 1) },
    ],
  }));
  db.goal = { ex: 'bench', kg: 140, date: addDays(today, 60) };
  db.body = [20, 10, 1].map((ago) => ({ date: addDays(today, -ago), kg: 82.35 + ago / 10 }));
  db.meals = [
    {
      id: 'm1',
      date: today,
      name: 'Chicken breast tenders, breaded, cooked, microwaved',
      grams: 150,
      kcal: 378,
      protein: 24.6,
      carbs: 26.4,
      fat: 19.4,
    },
  ];
  db.diet = { kcal: 12000, protein: 180 };
  db.chat = [
    { role: 'user', text: 'Hi' },
    { role: 'assistant', text: 'Long reply '.repeat(20) },
  ];
  return db;
}
export const liveDraft = () => ({
  id: 'd1',
  date: isoDate(),
  title: 'upper_a',
  startedAt: Date.now() - 600e3,
  endedAt: null,
  note: '',
  cur: 0,
  restFrom: Date.now() - 30e3,
  restTarget: 120,
  setStartedAt: null,
  help: false,
  edit: false,
  exercises: [
    {
      ex: 'bench',
      alt: 'db_bench',
      sets: [
        ...sets(102.0582825, 1, { assist: 0 }),
        { ...sets(102.0582825, 1)[0], reps: null, doneAt: null, backoff: true },
      ],
    },
    { ex: 'overhead_ext', alt: null, sets: sets(30, 2, { reps: null, doneAt: null }) },
  ],
});

export const SNAP = {
  ex: 'straight_pulldown',
  custom: '',
  kg: 83.9145884,
  reps: 12,
  set: 3,
  of: 4,
  status: 'rest',
  restEnd: Date.now() + 72e3,
  help: false,
};
export const SCREENS = [
  ['today', '#today'],
  ['pair', '#pair'],
  ['live', '#live'],
  [
    'live-paired',
    '#live',
    (s) => {
      window.rackpal.ctx.linkState = {
        phase: 'paired',
        role: 'host',
        peer: 'Maximiliane-Ann',
        code: '1234',
        error: '',
      };
      window.rackpal.ctx.partner = s;
      window.rackpal.render();
    },
  ],
  [
    'spot-call',
    '#today',
    (s) => {
      window.rackpal.ctx.linkState = { phase: 'paired', peer: 'Maximiliane-Ann' };
      window.rackpal.onPartner({ ...s, help: true });
    },
  ],
  ['picker', '#live', () => document.querySelector('[data-act="addExercise"]').click()],
  ['live-howto', '#live', () => document.querySelector('[data-act="howTo"]').click()],
  ['history', '#history'],
  ['session', '#session/s3'],
  ['food', '#food'],
  [
    'food-search',
    '#food',
    async () => {
      const q = document.querySelector('#fq');
      q.value = 'chicken';
      q.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 400));
    },
  ],
  ['food-manual', '#food', () => document.querySelector('[data-act="manual"]').click()],
  ['more', '#more'],
  ['routine', '#routine'],
  ['day', '#day/1'],
  ['direction', '#direction'],
  ['equipment', '#equipment'],
  ['ai', '#ai'],
  ['privacy', '#privacy'],
  ['guide', '#guide'],
  ['confirm', '#live', () => document.querySelector('[data-act="discard"]').click()],
];

export function inspect() {
  const bad = [];
  const W = document.documentElement.clientWidth;
  const label = (el) =>
    `${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className} “${(el.textContent || el.value || '').trim().slice(0, 40)}”`;
  const top = document.querySelector('.call, .sheet') || document.body;
  for (const el of top.querySelectorAll('*')) {
    if (el.closest('.exnav, svg, #toast, [hidden]')) continue;
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    if (!r.width || css.visibility === 'hidden') continue;
    if (r.right > W + 1 || r.left < -1) bad.push(`outside screen: ${label(el)}`);
    if (
      el.scrollWidth > el.clientWidth + 1 &&
      el.clientWidth > 0 &&
      !['SELECT', 'TEXTAREA', 'INPUT', 'HTML', 'BODY'].includes(el.tagName) &&
      css.overflowX !== 'auto' &&
      css.display !== 'inline'
    )
      bad.push(`clipped: ${label(el)} ${el.scrollWidth}>${el.clientWidth}`);
    if (
      el.tagName === 'INPUT' &&
      el.value &&
      el.type !== 'range' &&
      el.scrollWidth > el.clientWidth + 1 &&
      el.getAttribute('inputmode')
    )
      bad.push(`value cut in input: ${el.value} ${el.scrollWidth}>${el.clientWidth}`);
    if (el.matches('button, .btn') && !el.matches('.row, .thumb') && r.height > 96)
      bad.push(`button too tall: ${label(el)} ${Math.round(r.height)}px`);
    if (el.matches('#tabs a') && el.scrollHeight > 64) bad.push(`tab wraps: ${label(el)}`);
  }
  const text = top.innerText;
  if (/(-?\d*\.\d+[ ,c-]+){12}/.test(text)) bad.push('bad text: raw path data on screen');
  for (const a of top.querySelectorAll('[data-art]'))
    if (![...a.querySelectorAll('path')].some((p) => p.getBBox().width > 50))
      bad.push(`illustration not drawn: ${a.dataset.art}`);
  for (const m of text.match(/⟦\w*⟧|undefined|NaN|\[object|\{\w+\}|Infinity|Invalid Date/g) || [])
    bad.push(`bad text: ${m}`);
  return bad;
}
