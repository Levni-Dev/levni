// A QR code small enough to keep here: bytes, error correction L, versions 1 to 5 (up to 106 characters), mask 0.
// That covers a web address, and saves a dependency.
const DATA = [19, 34, 55, 80, 108];
const CHECK = [7, 10, 15, 20, 26];
const FORMAT = 0x77c4; // level L, mask 0, already with its own check bits

const times = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 0x80 ? 0x11d : 0); } return r; };

function checks(data, n) {
  let gen = [1];
  for (let i = 0, root = 1; i < n; i++, root = times(root, 2)) {
    const next = [...gen, 0];
    gen.forEach((g, j) => { next[j + 1] ^= times(g, root); });
    gen = next;
  }
  const rest = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    if (lead) gen.forEach((g, j) => { rest[i + j] ^= times(g, lead); });
  }
  return rest.slice(data.length);
}

/** Rows of true (dark) and false for a text. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = DATA.findIndex((d) => bytes.length + 2 <= d);
  if (v < 0) throw new Error('Too long for a small QR code');
  const bits = [0, 1, 0, 0];
  for (const b of [bytes.length, ...bytes]) for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < DATA[v]; pad ^= 0xec ^ 0x11) data.push(pad);
  const words = [...data, ...checks(data, CHECK[v])];

  const n = 21 + 4 * v;
  const m = Array.from({ length: n }, () => Array(n).fill(null)); // null: free for data
  const put = (x, y, dark) => { if (x >= 0 && y >= 0 && x < n && y < n) m[y][x] = !!dark; };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 2 && d !== 4); }
  for (let i = 8; i < n - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  if (v) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 0; i < 15; i++) {
    const b = (FORMAT >> i) & 1;
    if (i < 6) put(8, i, b); else if (i < 8) put(8, i + 1, b); else if (i === 8) put(7, 8, b); else put(14 - i, 8, b);
    if (i < 8) put(n - 1 - i, 8, b); else put(8, n - 15 + i, b);
  }
  put(8, n - 8, true);

  let i = 0;
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5; // the timing column is skipped whole
    for (let k = 0; k < n; k++) {
      const y = up ? n - 1 - k : k;
      for (const x of [right, right - 1]) {
        if (m[y][x] !== null) continue;
        const bit = i < words.length * 8 ? (words[i >> 3] >> (7 - (i & 7))) & 1 : 0;
        i++;
        m[y][x] = !!(bit ^ ((x + y) % 2 === 0 ? 1 : 0));
      }
    }
  }
  return m;
}

export function qrSvg(text) {
  const m = qr(text), n = m.length;
  const d = m.map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('');
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR code to ${text.replace(/[<>&"]/g, '')}"><path fill="currentColor" d="${d}"/></svg>`;
}
