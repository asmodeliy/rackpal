// Partner protocol on top of any transport (see ble.js). Everything received is untrusted.
import { split, joiner } from './frame.js';

const str = (v, n) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, n);
const num = (v, hi) => (typeof v === 'number' && v >= 0 && v <= hi ? v : null);
export function cleanSnap(s, now) {
  s = s && typeof s === 'object' ? s : {};
  const left = num(s.restLeft, 3600);
  return {
    ex: str(s.ex, 40),
    custom: str(s.custom, 40),
    kg: num(s.kg, 2000),
    reps: num(s.reps, 999),
    set: num(s.set, 99),
    of: num(s.of, 99),
    status: ['idle', 'rest', 'lift'].includes(s.status) ? s.status : 'idle',
    restEnd: left == null ? null : now + left * 1000, // never trust the other phone’s clock
    help: s.help === true,
  };
}
const newCode = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));

export function createLink(
  transport,
  { name, onState, onSnap, onReply, now = () => Date.now(), retryMs = 2000 },
) {
  let st = { phase: 'off', role: null, code: '', peer: '', error: '' };
  let peerId = null;
  let latest = null;
  let epoch = 0;
  let queue = Promise.resolve();
  const feeds = new Map();
  const set = (patch) => {
    st = { ...st, ...patch };
    onState({ ...st });
  };

  function post(to, msg) {
    const my = epoch;
    queue = queue
      .then(async () => {
        for (const p of split(msg, transport.size())) {
          if (my !== epoch) return;
          await transport.send(to, p);
        }
      })
      .catch(() => {});
    return queue;
  }
  const sendLatest = () => {
    if (st.phase === 'paired' && latest) post(peerId, { t: 'snap', s: latest() });
  };

  async function end(error = '') {
    epoch++;
    peerId = null;
    feeds.clear();
    await transport.stop().catch(() => {});
    set({ phase: 'off', role: null, code: '', peer: '', error });
  }
  function handle(from, m) {
    if (!m || typeof m !== 'object') return;
    if (st.role === 'host' && m.t === 'hello') {
      if (peerId && peerId !== from) return void post(from, { t: 'no', why: 'pair_full' });
      if (m.code !== st.code) return void post(from, { t: 'no', why: 'wrong_code' });
      peerId = from;
      set({ phase: 'paired', peer: str(m.name, 16), error: '' });
      post(from, { t: 'welcome', name: name() });
      sendLatest();
      return;
    }
    if (st.role === 'join' && m.t === 'no')
      return void end(m.why === 'pair_full' ? 'pair_full' : 'wrong_code');
    if (st.role === 'join' && m.t === 'welcome') {
      set({ phase: 'paired', peer: str(m.name, 16), error: '' });
      sendLatest();
      return;
    }
    if (from !== peerId || st.phase !== 'paired') return; // only the peer that passed the code
    if (m.t === 'snap') onSnap(cleanSnap(m.s, now()));
    else if (m.t === 'reply') onReply(m.yes === true);
    else if (m.t === 'bye') {
      if (st.role === 'join') end();
      else {
        peerId = null;
        set({ phase: 'waiting', peer: '' });
      }
    }
  }
  const callbacks = () => {
    const my = epoch;
    return {
      onData(from, bytes) {
        if (my !== epoch) return;
        if (!feeds.has(from)) {
          if (feeds.size > 4) return;
          feeds.set(
            from,
            joiner((m) => handle(from, m)),
          );
        }
        feeds.get(from)(bytes);
      },
      onDown(from) {
        if (my !== epoch) return;
        feeds.delete(from);
        if (from !== peerId) return;
        if (st.role === 'host') {
          peerId = null;
          set({ phase: 'waiting', peer: '' });
        } else {
          peerId = null;
          set({ phase: 'reconnecting' });
          retry(my);
        }
      },
    };
  };
  async function connect() {
    peerId = await transport.join(callbacks());
    await post(peerId, { t: 'hello', code: st.code, name: name() });
  }
  async function retry(my) {
    while (my === epoch && st.phase === 'reconnecting') {
      await new Promise((r) => setTimeout(r, retryMs));
      if (my !== epoch) return;
      try {
        await connect();
        return;
      } catch (e) {
        if (e.code === 'off' || e.code === 'denied') return void end(`bt_${e.code}`);
      }
    }
  }
  const failure = (e) =>
    ({ off: 'bt_off', denied: 'bt_denied', notfound: 'not_found' })[e.code] || 'bt_failed';

  return {
    state: () => ({ ...st }),
    async host() {
      await end();
      set({ phase: 'waiting', role: 'host', code: newCode() });
      try {
        await transport.host(callbacks());
      } catch (e) {
        await end(failure(e));
      }
    },
    async join(code) {
      await end();
      set({ phase: 'searching', role: 'join', code });
      try {
        await connect();
      } catch (e) {
        await end(failure(e));
      }
    },
    update(snapshot) {
      latest = typeof snapshot === 'function' ? snapshot : () => snapshot;
      sendLatest();
    },
    reply(yes) {
      if (st.phase === 'paired') post(peerId, { t: 'reply', yes });
    },
    async leave() {
      if (st.phase === 'paired') await post(peerId, { t: 'bye' });
      await end();
    },
  };
}
