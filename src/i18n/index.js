import { S } from './strings.js';
import { HOWTO } from '../data/howto.js';

export const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'de', 'pt'];
export const LANG_NAMES = {
  en: 'English',
  ko: '한국어',
  ja: '日本語',
  zh: '简体中文',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português (Brasil)',
};
const LOCALE = { en: 'en', ko: 'ko', ja: 'ja', zh: 'zh-CN', es: 'es', fr: 'fr', de: 'de', pt: 'pt-BR' };
let lang = 'en';
let region = '';

export function detect(list) {
  for (const tag of list || []) {
    if (/^zh[-_](Hant|TW|HK|MO)/i.test(tag)) continue; // no Traditional Chinese yet
    const base = String(tag).slice(0, 2).toLowerCase();
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}
export function setLang(setting, list = []) {
  lang = LANGS.includes(setting) ? setting : detect(list);
  // Numbers and dates follow the phone’s region when the language matches (en-AU, en-CA).
  region = list.find((x) => String(x).toLowerCase().startsWith(lang)) || '';
  return lang;
}
export const getLang = () => lang;
const locale = () => region || LOCALE[lang];
export const htmlLang = () => LOCALE[lang];
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));
export function t(key, vars) {
  const row = S[key];
  if (!row) return `⟦${key}⟧`;
  let s = row[LANGS.indexOf(lang)];
  if (s.includes('|')) {
    const [one, other] = s.split('|');
    s = new Intl.PluralRules(LOCALE[lang]).select(vars?.n ?? 0) === 'one' ? one : other;
  }
  return fill(s, vars);
}
export const howTo = (id) => HOWTO[lang].get(id);
export const exName = (e) => e.names[LANGS.indexOf(lang)];
export const num = (n, digits = 2) =>
  n == null
    ? ''
    : new Intl.NumberFormat(locale(), {
        maximumFractionDigits: digits,
        useGrouping: Math.abs(n) >= 10000,
      }).format(n);
export const date = (iso, opts = { month: 'short', day: 'numeric' }) =>
  new Intl.DateTimeFormat(locale(), opts).format(new Date(`${iso}T12:00`));
export const weekdayName = (dow, style = 'long') =>
  new Intl.DateTimeFormat(locale(), { weekday: style }).format(new Date(2026, 1, 1 + dow, 12)); // 2026-02-01 is a Sunday
