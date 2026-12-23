// How an exercise is done, for people who have not done it before.
import { t, howTo } from '../i18n/index.js';
import { h } from './dom.js';
import { find, groupLabel, nameOf, sheet } from './ctx.js';

const art = {};
export async function hydrateArt() {
  for (const el of document.querySelectorAll('[data-art]')) {
    const slug = el.dataset.art;
    art[slug] ||= fetch(`art/${slug}.txt`)
      .then((r) => (r.ok ? r.text() : ''))
      .then((s) =>
        s
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      )
      .catch(() => []);
    const frames = await art[slug];
    // One SVG path per line. Of three frames, show the start and end positions and skip the middle one.
    const shown = frames.length === 3 ? [frames[0], frames[2]] : frames;
    el.innerHTML = String(
      h`${shown.map((d) => h`<svg viewBox="0 0 512 512" aria-hidden="true"><path d="${d}"/></svg>`)}`,
    );
  }
}
export const artBox = (meta) => (meta?.art ? h`<div class="art" data-art="${meta.art}"></div>` : '');

const FIRST = {
  barbell: 'first_barbell',
  dumbbell: 'first_dumbbell',
  cable: 'first_machine',
  machine: 'first_machine',
};
export const firstWeight = (meta) => t(FIRST[meta.kind] || 'first_other');

export function showHowTo(id) {
  const meta = find(id);
  const how = howTo(id);
  const part = (title, text) => h`<section><h3>${title}</h3><p>${text}</p></section>`;
  sheet(
    nameOf(id),
    h`<div class="how"><p class="mu">${groupLabel(meta.group)}</p>${artBox(meta)}
      ${part(t('how_setup'), how.setup)}${part(t('how_move'), how.move)}${part(t('how_watch'), how.watch)}
      ${part(t('first_time'), firstWeight(meta))}</div>`,
  );
  hydrateArt();
}
