// All data is one JSON document. services/native.js reads and writes it, this file guards its shape.
import { EQUIPMENT } from '../data/exercises.js';

export const emptyDb = () => ({
  app: 'rackpal',
  v: 1,
  settings: { unit: null, lang: 'auto', theme: 'system', restSec: 120, sound: true, name: '' },
  sessions: [],
  draft: null,
  custom: [],
  equipment: [...EQUIPMENT],
  routine: {},
  direction: { style: 'bodybuilding', phase: 'maintain', days: 3, lifts: [], muscles: [] },
  goal: null,
  body: [],
  photos: [],
  meals: [],
  diet: { kcal: null, protein: null },
  ai: { provider: 'gemini', model: '', baseUrl: '', consent: '' },
  chat: [],
  skips: [],
});

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const LISTS = ['sessions', 'custom', 'equipment', 'body', 'photos', 'meals', 'chat', 'skips'];
const goodSession = (s) =>
  isObj(s) &&
  typeof s.date === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(s.date) &&
  Array.isArray(s.exercises) &&
  s.exercises.every(
    (e) => isObj(e) && typeof e.ex === 'string' && Array.isArray(e.sets) && e.sets.every(isObj),
  );

// Throws on foreign or damaged files. Missing fields get defaults.
export function parseBackup(text) {
  const raw = JSON.parse(text);
  if (!isObj(raw) || raw.app !== 'rackpal' || raw.v !== 1) throw new Error('not a rackpal backup');
  const db = emptyDb();
  for (const k of Object.keys(db)) {
    if (raw[k] === undefined) continue;
    if (LISTS.includes(k)) {
      if (!Array.isArray(raw[k])) throw new Error(`bad ${k}`);
      db[k] = raw[k];
    } else if (isObj(db[k])) {
      if (!isObj(raw[k])) throw new Error(`bad ${k}`);
      db[k] = { ...db[k], ...raw[k] };
    } else db[k] = raw[k];
  }
  if (!db.sessions.every(goodSession) || (db.draft && !goodSession(db.draft)))
    throw new Error('bad sessions');
  return db;
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
