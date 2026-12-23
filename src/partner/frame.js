// BLE packets are tiny, so a message is one line of JSON cut into chunks and rejoined at the newline.
const MAX_LINE = 4000;

export function split(msg, size) {
  const bytes = Array.from(new TextEncoder().encode(JSON.stringify(msg) + '\n'));
  const out = [];
  for (let i = 0; i < bytes.length; i += size) out.push(bytes.slice(i, i + size));
  return out;
}

// Input is untrusted: lines that are too long or not JSON are dropped.
export function joiner(onMessage) {
  let buf = [];
  let over = false;
  return (chunk) => {
    for (const b of chunk) {
      if (b !== 10) {
        if (buf.length < MAX_LINE) buf.push(b);
        else over = true;
        continue;
      }
      const line = buf;
      const bad = over;
      buf = [];
      over = false;
      if (bad) continue;
      let m;
      try {
        m = JSON.parse(new TextDecoder().decode(new Uint8Array(line)));
      } catch {
        continue;
      }
      onMessage(m);
    }
  };
}
