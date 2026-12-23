import { t, num } from '../../i18n/index.js';
import { isoDate } from '../../core/calc.js';
import { parseNum } from '../../core/units.js';
import { uid } from '../../core/store.js';
import { loadFoods, searchFoods } from '../../services/food.js';
import { h } from '../dom.js';
import { ctx, save, sheet, toast } from '../ctx.js';

const MACROS = ['protein', 'carbs', 'fat'];
const today = () => ctx.db.meals.filter((m) => m.date === isoDate());
const total = (k) => today().reduce((a, m) => a + (m[k] || 0), 0);
const kcal = (n) => `${num(n, 0)} kcal`;
const grams = (n) => `${num(n, 1)} g`;

function food() {
  const goal = ctx.db.diet;
  const meals = today();
  return h`<header class="top"><h1>${t('food')}</h1></header>
    <p class="load"><b>${num(total('kcal'), 0)}</b><span>${goal.kcal ? `/ ${num(goal.kcal, 0)} ` : ''}kcal</span></p>
    <ul class="list">${MACROS.map((k) => h`<li><span>${t(k)}</span><span>${grams(total(k))}${k === 'protein' && goal.protein ? ` / ${num(goal.protein)} g` : ''}</span></li>`)}</ul>
    <div class="acts two"><button data-act="manual">${t('manual_entry')}</button><button data-act="dietGoal">${t('daily_goal')}</button></div>
    <input id="fq" type="search" data-input="foodQuery" aria-label="${t('search_food')}" placeholder="${t('search_food')}" autocomplete="off">
    <div id="foodHits"></div>
    ${meals.length ? h`<ul class="list">${meals.map((m) => h`<li><span>${m.name}<small class="mu"> ${m.grams ? grams(m.grams) : ''}</small></span><span>${kcal(m.kcal || 0)} <button class="quiet" data-act="dropMeal" data-id="${m.id}">${t('delete')}</button></span></li>`)}</ul>` : h`<p class="mu">${t('no_meals')}</p>`}
    <p class="mu small">${t('food_source')}</p>`;
}
const addMeal = (m) => {
  ctx.db.meals.push({ id: uid(), date: isoDate(), ...m });
  save();
  ctx.render();
};
let hits = [];
export const routes = { food };
export const inputs = {
  async foodQuery(el) {
    const q = el.value;
    const box = document.querySelector('#foodHits');
    try {
      hits = searchFoods(await loadFoods(), q);
    } catch {
      box.textContent = t('food_missing');
      return;
    }
    if (el.value !== q) return;
    box.innerHTML = String(
      h`${q.trim() && !hits.length ? h`<p class="mu">${t('nothing_found')}</p>` : ''}<ul class="list">${hits.map((f, i) => h`<li><button class="row" data-act="pickFood" data-i="${i}"><span>${f.name}</span><span class="mu keep">${kcal(f.kcal)} / 100 g</span></button></li>`)}</ul>`,
    );
  },
};
export const actions = {
  pickFood(el) {
    const f = hits[Number(el.dataset.i)];
    sheet(
      f.name,
      h`<label class="field"><span>${t('grams')}</span><input id="g" inputmode="decimal" value="100" autocomplete="off"></label><div class="acts"><button class="go" data-sh="ok">${t('add')}</button></div>`,
      (act, btn, close, o) => {
        const g = parseNum(o.querySelector('#g').value);
        if (!(g > 0 && g < 10000)) return toast(t('bad_number'));
        const k = g / 100;
        const r = (v) => Math.round((v || 0) * k * 10) / 10;
        close();
        addMeal({
          name: f.name,
          grams: g,
          kcal: r(f.kcal),
          protein: r(f.protein),
          carbs: r(f.carbs),
          fat: r(f.fat),
        });
      },
    );
  },
  manual() {
    sheet(
      t('manual_entry'),
      h`<label class="field"><span>${t('name')}</span><input id="mn" maxlength="80" autocomplete="off"></label>
      ${['calories', ...MACROS].map((k) => h`<label class="field"><span>${t(k)}${k === 'calories' ? ' (kcal)' : ' (g)'}</span><input id="m_${k}" inputmode="decimal" autocomplete="off"></label>`)}<div class="acts"><button class="go" data-sh="ok">${t('add')}</button></div>`,
      (act, btn, close, o) => {
        const v = Object.fromEntries(
          ['calories', ...MACROS].map((k) => [k, parseNum(o.querySelector(`#m_${k}`).value)]),
        );
        const bad = ['calories', ...MACROS].some(
          (k) => v[k] == null && o.querySelector(`#m_${k}`).value.trim(),
        );
        if (bad || (v.calories == null && v.protein == null)) return toast(t('bad_number'));
        close();
        addMeal({
          name: o.querySelector('#mn').value.trim() || t('food'),
          grams: null,
          kcal: v.calories || 0,
          protein: v.protein || 0,
          carbs: v.carbs || 0,
          fat: v.fat || 0,
        });
      },
    );
  },
  dietGoal() {
    sheet(
      t('daily_goal'),
      h`<label class="field"><span>${t('calories')} (kcal)</span><input id="dk" inputmode="numeric" value="${ctx.db.diet.kcal ?? ''}"></label><label class="field"><span>${t('protein')} (g)</span><input id="dp" inputmode="numeric" value="${ctx.db.diet.protein ?? ''}"></label><div class="acts"><button class="go" data-sh="ok">${t('save')}</button></div>`,
      (act, btn, close, o) => {
        ctx.db.diet = {
          kcal: parseNum(o.querySelector('#dk').value),
          protein: parseNum(o.querySelector('#dp').value),
        };
        save();
        close();
        ctx.render();
      },
    );
  },
  dropMeal(el) {
    ctx.db.meals = ctx.db.meals.filter((m) => m.id !== el.dataset.id);
    save();
    ctx.render();
  },
};
