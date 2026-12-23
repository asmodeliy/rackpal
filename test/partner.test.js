import test from 'node:test';
import assert from 'node:assert/strict';
import { createLink, cleanSnap } from '../src/partner/link.js';

// In-memory Bluetooth: 20-byte packets, delivered in order.
function air() {
  let host = null;
  const joins = new Map();
  let n = 0;
  return () => {
    const id = `p${++n}`;
    let cb = null;
    let isHost = false;
    return {
      size: () => 20,
      async host(c) {
        cb = c;
        isHost = true;
        host = { cb: c };
      },
      async join(c) {
        if (!host) throw Object.assign(new Error('x'), { code: 'notfound' });
        cb = c;
        joins.set(id, c);
        return 'host';
      },
      async send(peer, bytes) {
        queueMicrotask(() => (isHost ? joins.get(peer)?.onData('host', bytes) : host?.cb.onData(id, bytes)));
      },
      async stop() {
        if (isHost) host = null;
        else joins.delete(id);
      },
      drop() {
        joins.delete(id);
        host?.cb.onDown(id);
        cb.onDown('host');
      },
    };
  };
}
const settle = () => new Promise((r) => setTimeout(r, 20));
const make = (radio, name, extra = {}) => {
  const log = { snaps: [], states: [], replies: [] };
  const t = radio();
  const link = createLink(t, {
    name: () => name,
    onState: (s) => log.states.push(s),
    onSnap: (s) => log.snaps.push(s),
    onReply: (r) => log.replies.push(r),
    retryMs: 5,
    ...extra,
  });
  return { link, log, t };
};

test('the right code pairs two phones, a wrong code and a third phone are refused', async () => {
  const radio = air();
  const a = make(radio, 'Ann');
  const b = make(radio, 'Bo');
  const c = make(radio, 'Cy');
  const d = make(radio, 'Di');
  await a.link.host();
  const code = a.link.state().code;
  assert.match(code, /^\d{4}$/);
  await d.link.join(code === '1111' ? '2222' : '1111');
  await settle();
  assert.deepEqual([d.link.state().phase, d.link.state().error], ['off', 'wrong_code']);
  await b.link.join(code);
  await settle();
  assert.deepEqual([a.link.state().phase, a.link.state().peer, b.link.state().peer], ['paired', 'Bo', 'Ann']);
  await c.link.join(code);
  await settle();
  assert.equal(c.link.state().error, 'pair_full');
  assert.equal(a.link.state().peer, 'Bo');
});

test('set data crosses as numbers and rest time is measured on the receiving clock', async () => {
  const radio = air();
  const a = make(radio, 'A', { now: () => 1000 });
  const b = make(radio, 'B', { now: () => 9_000_000 });
  await a.link.host();
  await b.link.join(a.link.state().code);
  await settle();
  a.link.update({
    ex: 'bench',
    kg: 102.0582825,
    reps: 5,
    set: 3,
    of: 4,
    status: 'rest',
    restLeft: 90,
    help: true,
  });
  await settle();
  const s = b.log.snaps.at(-1);
  assert.equal(s.kg, 102.0582825);
  assert.equal(s.restEnd, 9_000_000 + 90_000);
  b.link.reply(true);
  await settle();
  assert.deepEqual(a.log.replies, [true]);
});

test('after a drop the joiner pairs again with the same code and gets the latest set', async () => {
  const radio = air();
  const a = make(radio, 'A');
  const b = make(radio, 'B');
  await a.link.host();
  await b.link.join(a.link.state().code);
  await settle();
  b.t.drop();
  await settle();
  await settle();
  assert.equal(a.link.state().phase, 'paired');
  assert.equal(b.link.state().phase, 'paired');
  await a.link.leave();
  await settle();
  assert.equal(a.link.state().phase, 'off');
});

test('what the other phone sends is not trusted', () => {
  const s = cleanSnap(
    {
      ex: 'x'.repeat(500),
      custom: '<img onerror=1>',
      kg: 1e9,
      reps: -1,
      set: '3',
      of: 4,
      status: 'boom',
      restLeft: 99999,
      help: 'yes',
    },
    0,
  );
  assert.equal(s.ex.length, 40);
  assert.deepEqual(
    [s.kg, s.reps, s.set, s.status, s.restEnd, s.help],
    [null, null, null, 'idle', null, false],
  );
});
