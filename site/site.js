import { plates } from '../src/core/units.js';

// On wide screens the pictures of the app are swapped for the app.
const wide = matchMedia('(min-width: 900px)');
function run(shell) {
  const frame = document.createElement('iframe');
  frame.src = shell.dataset.frame;
  frame.title = shell.dataset.title;
  shell.replaceChildren(frame);
}
const hero = document.querySelector('.poster');
if (wide.matches) {
  const shell = document.createElement('div');
  shell.className = 'phone';
  Object.assign(shell.dataset, hero.dataset);
  hero.replaceWith(shell);
  run(shell);
}
document.getElementById('start-pair').addEventListener('click', (event) => {
  document.querySelectorAll('.pair .phone').forEach(run);
  event.currentTarget.disabled = true;
});

// Same plate function as the app.
const bar = document.querySelector('.bar');
const START = { kg: 102.5, lb: 230 };
const STEP = { kg: 2.5, lb: 5 };
const LIMIT = { kg: [20, 260], lb: [45, 585] };
let unit = bar.dataset.unit;
let weight = START[unit];
function draw() {
  const { list } = plates(weight, unit) ?? { list: [] };
  bar.querySelector('output b').textContent = `${weight} ${unit}`;
  bar.querySelector('output span').textContent = list.length
    ? `${bar.dataset.side} ${list.join(' + ')}`
    : bar.dataset.empty;
  bar.querySelector('.load').replaceChildren(
    ...list.map((plate) => {
      const el = document.createElement('i');
      el.dataset.plate = unit + plate;
      el.textContent = plate;
      return el;
    }),
  );
}
bar.addEventListener('click', ({ target }) => {
  const step = Number(target.dataset?.step);
  if (!step) return;
  const [low, high] = LIMIT[unit];
  weight = Math.min(high, Math.max(low, weight + step * STEP[unit]));
  draw();
});
bar.addEventListener('change', ({ target }) => {
  unit = target.value;
  weight = START[unit];
  draw();
});
draw();
