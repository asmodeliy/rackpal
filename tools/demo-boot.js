// Loaded before the app in the browser demo: demo/?as=Sam&pair&lang=zh&unit=kg
import { lifter } from './demo-data.js';

const query = new URLSearchParams(location.search);
const as = query.get('as') === 'Sam' ? 'Sam' : 'Alex';
// Phones on one page share an origin, so each keeps its data under its own name.
const own = `rackpal-demo.${query.has('pair') ? as : 'solo'}.`;
for (const method of ['getItem', 'setItem', 'removeItem']) {
  const real = Storage.prototype[method];
  Storage.prototype[method] = function (key, ...rest) {
    return real.call(this, own + key, ...rest);
  };
}
const unit = query.get('unit') === 'kg' ? 'kg' : 'lb';
localStorage.setItem('rackpal.json', JSON.stringify(lifter(as, { lang: query.get('lang') ?? 'en', unit })));
