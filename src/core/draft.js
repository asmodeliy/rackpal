// Drafts a training week from a direction and the equipment at hand. No AI involved.
import { byId } from '../data/exercises.js';

// Candidates per slot, best first.
const SLOT = {
  CHEST: ['bench', 'db_bench', 'chest_press', 'pushup'],
  INCLINE: ['db_incline', 'incline_bench', 'chest_press', 'pushup'],
  FLY: ['pec_deck', 'cable_fly', 'db_fly'],
  VPULL: ['pulldown', 'pullup', 'chinup', 'straight_pulldown'],
  HPULL: ['cable_row', 'barbell_row', 'db_row', 'machine_row'],
  HPULL2: ['tbar_row', 'db_row', 'machine_row', 'barbell_row'],
  PRESS: ['ohp', 'db_press', 'machine_press'],
  SIDE: ['lateral_raise', 'cable_lateral', 'machine_lateral'],
  SIDE2: ['cable_lateral', 'machine_lateral', 'lateral_raise'],
  REAR: ['rear_delt', 'face_pull', 'db_rear'],
  BI: ['cable_curl', 'db_curl', 'curl', 'machine_curl'],
  BI2: ['incline_curl', 'hammer_curl', 'db_curl'],
  TRI: ['pushdown', 'skullcrusher', 'dip', 'close_bench'],
  TRI2: ['overhead_ext', 'skullcrusher', 'close_bench'],
  SQUAT: ['squat', 'hack_squat', 'leg_press', 'goblet_squat'],
  PRESSLEG: ['leg_press', 'hack_squat', 'split_squat', 'goblet_squat'],
  QUAD: ['leg_ext', 'split_squat', 'goblet_squat'],
  HINGE: ['deadlift', 'rdl', 'kb_swing', 'back_ext'],
  RDL: ['rdl', 'back_ext', 'kb_swing'],
  HAM: ['leg_curl', 'rdl', 'back_ext'],
  GLUTE: ['hip_thrust', 'kb_swing', 'back_ext'],
  CALF: ['calf_raise', 'db_calf'],
  ABS: ['cable_crunch', 'leg_raise', 'crunch', 'plank'],
};
export const LIFTS = ['bench', 'squat', 'deadlift', 'ohp', 'pullup'];
const LIFT_SLOT = { bench: 'CHEST', squat: 'SQUAT', deadlift: 'HINGE', ohp: 'PRESS', pullup: 'VPULL' };
const ISO = {
  chest: 'FLY',
  back: 'HPULL',
  sidedelt: 'SIDE2',
  reardelt: 'REAR',
  press: 'PRESS',
  biceps: 'BI2',
  triceps: 'TRI2',
  quads: 'QUAD',
  posterior: 'HAM',
  calves: 'CALF',
  abs: 'ABS',
};
const D = (s) => s.split(' ').map((x) => x.split(':'));
const DAY = {
  FA: ['full_a', D('SQUAT:m CHEST:m HPULL:c SIDE:i HAM:i ABS:i')],
  FB: ['full_b', D('HINGE:m PRESS:m VPULL:c INCLINE:c BI:i TRI:i')],
  FC: ['full_c', D('PRESSLEG:c CHEST:m VPULL:c REAR:i SIDE2:i CALF:i')],
  UA: ['upper_a', D('CHEST:m HPULL:c INCLINE:c VPULL:c SIDE:i TRI:i BI:i')],
  LA: ['lower_a', D('SQUAT:m RDL:c QUAD:i HAM:i CALF:i ABS:i')],
  UB: ['upper_b', D('PRESS:m VPULL:c INCLINE:c HPULL2:c REAR:i BI2:i TRI2:i')],
  LB: ['lower_b', D('HINGE:m PRESSLEG:c HAM:i GLUTE:i CALF:i ABS:i')],
  PU: ['push', D('CHEST:m INCLINE:c PRESS:c FLY:i SIDE:i TRI:i')],
  PL: ['pull', D('VPULL:c HPULL2:c HPULL:c REAR:i BI:i BI2:i')],
  LG: ['legs', D('SQUAT:m PRESSLEG:c RDL:c QUAD:i HAM:i CALF:i')],
};
// Days per week → [weekday (0 = Sunday), day template]
const SPLIT = {
  2: [
    [1, 'FA'],
    [4, 'FB'],
  ],
  3: [
    [1, 'FA'],
    [3, 'FB'],
    [5, 'FC'],
  ],
  4: [
    [1, 'UA'],
    [2, 'LA'],
    [4, 'UB'],
    [5, 'LB'],
  ],
  5: [
    [1, 'PU'],
    [2, 'PL'],
    [3, 'LG'],
    [4, 'UA'],
    [5, 'LB'],
  ],
  6: [
    [1, 'PU'],
    [2, 'PL'],
    [3, 'LG'],
    [4, 'UB'],
    [5, 'PL'],
    [6, 'LB'],
  ],
};
// Role → [sets, reps, rest in seconds]. 'top' is one top set plus back-offs.
const SCHEME = {
  bodybuilding: { lift: [3, 6, 180], m: [3, 8, 150], c: [3, 10, 120], i: [3, 12, 75], delt: [3, 15, 60] },
  powerbuilding: { lift: 'top', m: [3, 6, 180], c: [3, 8, 120], i: [2, 12, 75], delt: [3, 15, 60] },
  strength: { lift: [5, 5, 210], m: [4, 5, 180], c: [3, 6, 150], i: [2, 10, 90], delt: [2, 12, 60] },
  general: { lift: [3, 8, 150], m: [3, 10, 120], c: [3, 10, 90], i: [2, 12, 75], delt: [2, 15, 60] },
};
export const STYLES = Object.keys(SCHEME);
export const PHASES = ['cut', 'maintain', 'bulk'];

export function buildDraft(dir, equipment) {
  const style = SCHEME[dir.style] ? dir.style : 'bodybuilding';
  const S = SCHEME[style];
  const have = new Set(equipment);
  const can = (id) => byId(id)?.need.every((q) => have.has(q));
  const lifts = dir.lifts || [];
  const focus = new Set(dir.muscles || []);
  const liftSlots = new Set(lifts.map((l) => LIFT_SLOT[l]));
  const week = {};
  for (const [dow, key] of SPLIT[dir.days] || SPLIT[3]) {
    const [title, slots] = DAY[key];
    const items = [];
    const push = (slot, role) => {
      const wanted = liftSlots.has(slot) ? lifts.filter((l) => LIFT_SLOT[l] === slot) : [];
      const used = new Set(items.map((x) => x.ex));
      const options = [...wanted, ...SLOT[slot]].filter((id) => can(id) && !used.has(id));
      if (!options.length) return;
      const [ex, alt] = options;
      const group = byId(ex).group;
      const sch = role === 'lift' ? S.lift : role === 'i' && /delt/.test(group) ? S.delt : S[role];
      let sets;
      if (sch === 'top')
        sets = [
          { reps: 5, rest: 180 },
          { reps: 8, rest: 150, backoff: true },
          { reps: 8, rest: 150, backoff: true },
        ];
      else {
        const n = sch[0] + (dir.phase === 'bulk' && focus.has(group) && role === 'i' ? 1 : 0);
        sets = Array.from({ length: n }, () => ({ reps: sch[1], rest: sch[2] }));
      }
      items.push({ ex, alt: alt || null, role, sets });
    };
    for (const [slot, role0] of slots) {
      let role = liftSlots.has(slot) ? 'lift' : role0;
      if (role === 'm' && style !== 'strength' && style !== 'powerbuilding') role = 'c';
      push(slot, role);
    }
    week[dow] = { title, items };
  }
  // Focus muscles get an isolation exercise on days that miss them.
  for (const g of focus) {
    if (!ISO[g]) continue;
    for (const day of Object.values(week)) {
      if (day.items.some((x) => byId(x.ex).group === g)) continue;
      const ex = SLOT[ISO[g]].find((id) => can(id) && byId(id).group === g);
      if (!ex) continue;
      const sch = /delt/.test(g) ? S.delt : S.i;
      day.items.push({
        ex,
        alt: null,
        role: 'i',
        sets: Array.from({ length: sch[0] }, () => ({ reps: sch[1], rest: sch[2] })),
      });
    }
  }
  // Cap a day at 18 sets. Isolation work outside the focus muscles is cut first.
  for (const day of Object.values(week)) {
    const count = () => day.items.reduce((n, x) => n + x.sets.length, 0);
    while (count() > 18) {
      const rev = [...day.items].reverse();
      const x =
        rev.find((y) => y.role === 'i' && !focus.has(byId(y.ex).group) && y.sets.length > 2) ||
        rev.find((y) => y.sets.length > 2);
      if (!x) {
        day.items.pop();
        continue;
      }
      x.sets.pop();
    }
  }
  return week;
}
