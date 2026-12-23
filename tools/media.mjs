// npm run media: takes the pictures on the page from the browser demo. Run `npm run demo` in another terminal first.
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { LANGS } from '../site/page.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8056/';
const out = path.resolve(import.meta.dirname, '../site/media');
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const unitOf = (lang) => (lang === 'en' ? 'lb' : 'kg');

async function phone(context, lang, extra = '') {
  const page = await context.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto(`${BASE}demo/?lang=${lang}&unit=${unitOf(lang)}${extra}`);
  await page.waitForSelector('#view > *');
  return page;
}
const click = async (page, action) => {
  await page.waitForSelector(`[data-act="${action}"]`);
  await page.$eval(`[data-act="${action}"]`, (el) => el.click());
  await wait(150);
};
const go = async (page, hash) => {
  await page.evaluate((next) => (location.hash = next), hash);
  await wait(300);
};
const shoot = (page, name) =>
  page.screenshot({ path: path.join(out, `${name}.webp`), type: 'webp', quality: 82 });
const oneSet = async (page) => {
  await go(page, 'today');
  await click(page, 'startToday');
  await click(page, 'startSet');
  await click(page, 'finishCur');
  await wait(3000);
};

await Promise.all(
  LANGS.map(async (lang) => {
    const context = await browser.createBrowserContext();
    const solo = await phone(context, lang);
    await go(solo, 'history');
    await solo.evaluate(() => {
      const map = [...document.querySelectorAll('#view svg')].find(
        (svg) => svg.getBoundingClientRect().height > 150,
      );
      scrollTo(0, map.closest('section, div').getBoundingClientRect().top + scrollY - 60);
    });
    await shoot(solo, `history-${lang}`);
    await go(solo, 'routine');
    await shoot(solo, `routine-${lang}`);
    await go(solo, 'today');
    await click(solo, 'howTo');
    await wait(400);
    await shoot(solo, `howto-${lang}`);
    await solo.reload();
    await solo.waitForSelector('#view > *');
    await oneSet(solo);
    await shoot(solo, `live-${unitOf(lang)}-${lang}`);

    const alex = await phone(context, lang, '&pair&as=Alex');
    const sam = await phone(context, lang, '&pair&as=Sam');
    await go(alex, 'pair');
    await go(sam, 'pair');
    await click(alex, 'hostPair');
    const code = await alex.$eval('.code', (el) => el.textContent);
    await click(sam, 'joinPair');
    await sam.type('#code', code);
    await sam.$eval('[data-sh="join"]', (el) => el.click());
    await wait(1200);
    await oneSet(alex);
    await oneSet(sam);
    await wait(2500); // the “connected” message goes away
    for (const page of [alex, sam]) {
      await page.bringToFront(); // a hidden tab does not finish fading the message out
      await wait(600);
    }
    await alex.bringToFront();
    await shoot(alex, `pair-alex-${lang}`);
    await shoot(sam, `pair-sam-${lang}`);
    await context.close();
  }),
);
browser.process().kill();
process.exit(0);
