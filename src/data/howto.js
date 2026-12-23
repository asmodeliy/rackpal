// How to do each exercise, one file per language, one line per exercise.
import en from './howto/en.js';
import ko from './howto/ko.js';
import ja from './howto/ja.js';
import zh from './howto/zh.js';
import es from './howto/es.js';
import fr from './howto/fr.js';
import de from './howto/de.js';
import pt from './howto/pt.js';

const parse = (text) =>
  new Map(
    text
      .trim()
      .split('\n')
      .map((line) => {
        const [id, setup, move, watch] = line.split('|');
        return [id, { setup, move, watch }];
      }),
  );
export const HOWTO = Object.fromEntries(
  Object.entries({ en, ko, ja, zh, es, fr, de, pt }).map(([lang, text]) => [lang, parse(text)]),
);
