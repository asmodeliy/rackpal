// Weights are stored in kg and converted only for display.
const LB = 0.45359237;
const round = (n, p) => Math.round(n * p) / p;

export function parseNum(v) {
  if (v == null) return null;
  let s = String(v).normalize('NFKC').trim(); // full-width digits from Japanese keyboards
  if (/^\d*,\d+$/.test(s)) s = s.replace(',', '.'); // decimal comma
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
export const toDisp = (kg, unit) => (kg == null ? null : unit === 'lb' ? round(kg / LB, 10) : round(kg, 100));
export const fromDisp = (v, unit) => (v == null ? null : round(unit === 'lb' ? v * LB : v, 100000));

const BAR = { lb: 45, kg: 20 };
const PLATE = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
export function plates(total, unit) {
  if (!(total > BAR[unit])) return null;
  let rest = (total - BAR[unit]) / 2;
  const list = [];
  for (const p of PLATE[unit])
    while (rest + 1e-6 >= p) {
      list.push(p);
      rest -= p;
    }
  return { list, off: rest > 1e-6 };
}
const STEP = {
  lb: { barbell: 5, dumbbell: 5, cable: 5, machine: 10, other: 5 },
  kg: { barbell: 2.5, dumbbell: 2, cable: 2.5, machine: 5, other: 2.5 },
};
export const stepFor = (unit, kind) => STEP[unit][kind] ?? STEP[unit].other;
