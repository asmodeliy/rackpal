// Stands in for src/partner/ble.js in the demo: the same interface over a BroadcastChannel,
// so two copies of the app on one page pair through the real protocol in link.js.
// The single phone has nobody to pair with.
export const available = new URLSearchParams(location.search).get('pair') !== null;

export function createBle() {
  const id = Math.random().toString(36).slice(2);
  const air = new BroadcastChannel('rackpal-demo');
  let role = null;
  let peer = null;
  let on = null;
  let found = null;
  const say = (msg) => air.postMessage({ from: id, ...msg });
  air.onmessage = ({ data: m }) => {
    if (m.to && m.to !== id) return;
    if (m.kind === 'scan' && role === 'host') say({ to: m.from, kind: 'here' });
    if (m.kind === 'here') found?.(m.from);
    if (m.kind === 'data' && role) on.onData(m.from, m.value);
    if (m.kind === 'down' && role) on.onDown(m.from);
  };
  return {
    size: () => 20,
    async stop() {
      if (role) say({ kind: 'down' });
      role = peer = null;
    },
    async host(callbacks) {
      role = 'host';
      on = callbacks;
    },
    async join(callbacks) {
      role = 'join';
      on = callbacks;
      const timeout = new Promise((_, no) =>
        setTimeout(() => no(Object.assign(new Error('notfound'), { code: 'notfound' })), 3000),
      );
      const seen = new Promise((yes) => (found = yes));
      say({ kind: 'scan' });
      peer = await Promise.race([seen, timeout]);
      return peer;
    },
    async send(to, value) {
      say({ to, kind: 'data', value });
    },
  };
}
