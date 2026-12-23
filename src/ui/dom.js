// Templates escape by default: partner names, custom exercises and AI replies must never become HTML.
class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ENT[c]);
const one = (v) =>
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(one).join('') : v === false || v == null ? '' : esc(v);
export const h = (parts, ...vals) =>
  new Raw(parts.reduce((out, p, i) => out + p + (i < vals.length ? one(vals[i]) : ''), ''));
export const raw = (s) => new Raw(s);
export const $ = (sel, root = document) => root.querySelector(sel);
