// Finger strokes in, icon paths out. Used by /draw/. No DOM here, so test/draw-ink.mjs runs it in Node.
// Input: strokes, each a list of [x, y] in a 0-1000 box. Output: path data on a 24-unit grid, for a round stroke.

export const GRID = 24;
const STEP = 10; // distance between points after resampling, in input units
const REACH = 4; // how many points to look back and ahead when measuring a corner
const CORNER = (55 * Math.PI) / 180;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const strokeLength = (s) => s.reduce((sum, p, i) => (i ? sum + dist(s[i - 1], p) : 0), 0);

/** Enough ink to be a drawing, not a stray tap. */
export const hasInk = (strokes) => strokes.reduce((sum, s) => sum + strokeLength(s), 0) > 150;

/** What a kind teacher would say about this drawing: 'small', 'busy', 'edge', or '' when there is nothing to say. */
export function coach(strokes) {
  const all = strokes.flat();
  if (!hasInk(strokes)) return '';
  const span = (i) => { const v = all.map((p) => p[i]); return Math.max(...v) - Math.min(...v); };
  if (Math.max(span(0), span(1)) < 420) return 'small';
  if (strokes.length > 14 || strokes.reduce((sum, s) => sum + strokeLength(s), 0) > 9000) return 'busy';
  if (all.filter(([x, y]) => x <= 0 || y <= 0 || x >= 1000 || y >= 1000).length > 5) return 'edge';
  return '';
}

/** A four-pointed star, the icon of every AI feature since 2023: four far tips a quarter turn apart, dips between. */
export function isSparkle(strokes) {
  const p = strokes.flatMap((s) => resample(s));
  if (!hasInk(strokes) || p.length < 24) return false;
  const mid = (i) => { const v = p.map((q) => q[i]); return (Math.min(...v) + Math.max(...v)) / 2; };
  const cx = mid(0), cy = mid(1);
  const BINS = 36;
  const reach = Array(BINS).fill(0);
  for (const [x, y] of p) {
    const b = Math.floor(((Math.atan2(y - cy, x - cx) / (2 * Math.PI) + 1) % 1) * BINS);
    reach[b] = Math.max(reach[b], Math.hypot(x - cx, y - cy));
  }
  if (reach.filter((v) => !v).length > 4) return false; // a plus sign has no outline between its arms
  const top = Math.max(...reach);
  for (let turn = 0; turn < BINS / 4; turn++) {
    const near = (at) => [-1, 0, 1].map((o) => reach[(at + o + BINS) % BINS]);
    const arms = [0, 1, 2, 3].map((q) => turn + (q * BINS) / 4);
    if (arms.every((a) => Math.max(...near(a)) > top * 0.72 && Math.max(...near(a + 4), ...near(a + 5)) < top * 0.6)) return true;
  }
  return false;
}

/** The same line in exactly n points, evenly spread, so two lines can be blended point by point. */
export function evenly(s, n) {
  const at = [0];
  for (let i = 1; i < s.length; i++) at.push(at[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const full = at[at.length - 1];
  if (!full) return Array.from({ length: n }, () => [...s[0]]);
  let k = 1;
  return Array.from({ length: n }, (_, i) => {
    const d = (full * i) / (n - 1);
    while (k < s.length - 1 && at[k] < d) k++;
    const f = Math.min(1, (d - at[k - 1]) / (at[k] - at[k - 1] || 1));
    return [s[k - 1][0] + (s[k][0] - s[k - 1][0]) * f, s[k - 1][1] + (s[k][1] - s[k - 1][1]) * f];
  });
}

/** Points at an even distance along the stroke; the first and last stay where they were. */
export function resample(s, step = STEP) {
  const total = strokeLength(s);
  if (total < step) return [s[0]];
  const n = Math.max(2, Math.round(total / step));
  const gap = total / n;
  const out = [s[0]];
  let walked = 0;
  for (let i = 1; i < s.length; i++) {
    const d = dist(s[i - 1], s[i]);
    while (d > 0 && out.length < n && walked + d >= gap * out.length) out.push(mix(s[i - 1], s[i], (gap * out.length - walked) / d));
    walked += d;
  }
  out.push(s[s.length - 1]);
  return out;
}

/** Ends that nearly meet were meant to meet: spread the gap over the whole stroke. */
export function close(p) {
  const first = p[0], last = p[p.length - 1];
  const gap = dist(first, last);
  const total = strokeLength(p);
  if (p.length < 12 || gap > 90 || gap > total * 0.14) return { pts: p, closed: false };
  const mid = mix(first, last, 0.5);
  return {
    closed: true,
    pts: p.map((q, i) => {
      const t = i / (p.length - 1);
      return [q[0] + (mid[0] - first[0]) * (1 - t) + (mid[0] - last[0]) * t, q[1] + (mid[1] - first[1]) * (1 - t) + (mid[1] - last[1]) * t];
    }),
  };
}

/** One pass of a 1-2-1 blur. The ends stay put, or wrap around when the line is a closed loop. */
const blur = (p, loop = false) => {
  const n = p.length;
  const out = p.map((q, i) => {
    const edge = i === 0 || i === n - 1;
    if (edge && !loop) return q;
    const a = edge ? p[n - 2] : p[i - 1], b = edge ? p[1] : p[i + 1];
    return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
  });
  return out;
};

/** Indexes where the line turns sharply, always with both ends. */
export function corners(raw) {
  let p = raw; // measured on a calmer copy, so a trembling circle does not grow corners
  for (let i = 0; i < 6; i++) p = blur(p);
  const turn = p.map((q, i) => {
    if (i < REACH || i >= p.length - REACH) return 0;
    const a = p[i - REACH], b = p[i + REACH];
    const d = Math.atan2(b[1] - q[1], b[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0]);
    return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
  });
  // a small circle turns fast everywhere: a corner has to stand out from the line's own bend
  const least = CORNER + 0.5 * (turn.reduce((sum, t) => sum + t, 0) / turn.length);
  const cut = [0];
  for (let i = 1; i < p.length - 1; i++) {
    if (turn[i] < least) continue;
    let peak = true;
    for (let j = Math.max(0, i - REACH); j <= Math.min(p.length - 1, i + REACH); j++) if (turn[j] > turn[i] || (turn[j] === turn[i] && j < i)) peak = false;
    if (peak) cut.push(i);
  }
  cut.push(p.length - 1);
  return cut;
}

/** Take the shake out of one run between two corners. Its ends do not move, unless it is a closed loop. */
function smoothRun(run, tidy, loop) {
  const n = run.length;
  if (n < 3 || tidy <= 0) return run;
  const a = run[0], b = run[n - 1];
  const chord = dist(a, b);
  // nearly straight: pull it onto the line
  if (chord > 0) {
    const off = Math.max(...run.map((q) => Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / chord));
    if (off < chord * 0.07) return run.map((q, i) => mix(q, mix(a, b, i / (n - 1)), tidy));
  }
  let p = run;
  for (let pass = 0; pass < Math.round(tidy * 22); pass++) p = blur(p, loop);
  return p;
}

/** Ramer-Douglas-Peucker: drop points the curve does not need. */
function thin(p, eps) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], len = dist(a, b);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = len ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len : dist(a, p[i]);
    if (d > far) { far = d; at = i; }
  }
  return far <= eps ? [a, b] : [...thin(p.slice(0, at + 1), eps).slice(0, -1), ...thin(p.slice(at), eps)];
}

const num = (v) => String(+v.toFixed(2));
const pt = (p) => `${num(p[0])} ${num(p[1])}`;

/** A run as cubic curves through its points (Catmull-Rom). `loop` joins the two ends without a kink. */
function curve(run, loop) {
  if (run.length === 2) return `L${pt(run[1])}`;
  const n = run.length;
  let d = '';
  for (let i = 0; i < n - 1; i++) {
    const p1 = run[i], p2 = run[i + 1];
    const p0 = i ? run[i - 1] : loop ? run[n - 2] : p1;
    const p3 = i + 2 < n ? run[i + 2] : loop ? run[1] : p2;
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return d;
}

/**
 * One drawing to icon paths. tidy 0 keeps the hand as it was, 1 takes most of the shake out.
 * Every icon gets the same optical size: long shapes reach 20 of the 24 units, square ones about 17.5.
 */
export function toIcon(strokes, tidy = 0.5) {
  const lines = strokes.filter((s) => s.length).map((s) => {
    const even = resample(s);
    if (even.length < 3) return { runs: [even], closed: false };
    const { pts, closed } = tidy > 0 ? close(even) : { pts: even, closed: false };
    const cut = corners(pts);
    return { closed, runs: cut.slice(1).map((end, i) => smoothRun(pts.slice(cut[i], end + 1), tidy, closed && cut.length === 2)) };
  });
  const all = lines.flatMap((l) => l.runs.flat());
  if (!all.length) return [];
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const k = Math.min(20 / Math.max(w, h, 1), 17.5 / Math.max(Math.sqrt(w * h), 1));
  const place = (p) => [(p[0] - x0 - w / 2) * k + GRID / 2, (p[1] - y0 - h / 2) * k + GRID / 2];
  return lines.map(({ runs, closed }) => {
    const start = place(runs[0][0]);
    if (runs.length === 1 && runs[0].length < 2) return `M${pt(start)}h.01`; // a dot: a round cap draws it
    const loop = closed && runs.length === 1;
    return `M${pt(start)}${runs.map((r) => curve(thin(r.map(place), 0.06), loop)).join('')}${closed ? 'Z' : ''}`;
  });
}

// Pro pens. Each stroke can have one: [thickness, line colour, fill colour]. Colours are places in COLORS; 0 is the
// icon's own ink (currentColor), and a fill of -1 is no fill. A drawing without pens is the plain one-line icon.
export const SIZES = [0.5, 1, 1.75, 3];
export const COLORS = ['', '#ffffff', '#ff3a44', '#f28c38', '#f7c744', '#66dcc2', '#58c4f6', '#ff39b4'];
export const PLAIN = [1, 0, -1];
/** The pens worth keeping: undefined when every stroke is plain. */
export const pensOrNone = (pens) => (pens?.some((p) => p.some((v, i) => v !== PLAIN[i])) ? pens : undefined);
export const isColored = (pens) => !!pens?.some(([, line, fill]) => line > 0 || fill > 0);
const styleOf = (weight, [size, line, fill] = PLAIN) =>
  `${size === 1 ? '' : ` stroke-width="${num(weight * size)}"`}${line ? ` stroke="${COLORS[line]}"` : ''}${fill < 0 ? '' : ` fill="${COLORS[fill] || 'currentColor'}"`}`;

/** A stand-alone SVG file: 24 grid, currentColor, round stroke, like the icon sets developers already use. */
export function iconSvg(paths, weight = 2, pens) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d, i) => `<path d="${d}"${styleOf(weight, pens?.[i])}/>`).join('')}</svg>\n`;
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** A small uncompressed ZIP from { name: text }. */
export function zip(files) {
  const enc = new TextEncoder();
  const u16 = (v) => [v & 255, (v >> 8) & 255], u32 = (v) => [...u16(v & 0xffff), ...u16(v >>> 16)];
  const body = [], index = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), data = enc.encode(text);
    // version 2.0, UTF-8 names, stored, dated 1 January 1980
    const meta = [...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(33), ...u32(crc32(data)), ...u32(data.length), ...u32(data.length), ...u16(n.length), ...u16(0)];
    const local = Uint8Array.from([...u32(0x04034b50), ...meta, ...n]);
    index.push(...u32(0x02014b50), ...u16(20), ...meta, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(at), ...n);
    body.push(local, data);
    at += local.length + data.length;
  }
  const count = Object.keys(files).length;
  const tail = Uint8Array.from([...index, ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(count), ...u16(count), ...u32(index.length), ...u32(at), ...u16(0)]);
  const out = new Uint8Array(at + tail.length);
  let o = 0;
  for (const part of [...body, tail]) { out.set(part, o); o += part.length; }
  return out;
}

/** The same line in far fewer points, so well over a thousand drawings fit in a browser's storage. */
export function fewer(stroke, slack = 2.5) {
  if (stroke.length < 3) return stroke;
  const keep = new Set([0, stroke.length - 1]), todo = [[0, stroke.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [ax, ay] = stroke[a], dx = stroke[b][0] - ax, dy = stroke[b][1] - ay, len = Math.hypot(dx, dy);
    let far = slack, at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = stroke[i][0] - ax, y = stroke[i][1] - ay;
      const t = len ? Math.min(1, Math.max(0, (x * dx + y * dy) / len ** 2)) : 0;
      const d = Math.hypot(x - t * dx, y - t * dy);
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return stroke.filter((_, i) => keep.has(i));
}

/** A drawing as points in a box of its own size, so a small one and a big one can be compared. */
function cloud(strokes, most = 120) {
  const p = strokes.flatMap((s) => (s.length > 1 ? resample(s) : s)), at = (i) => p.map((q) => q[i]);
  const x = Math.min(...at(0)), y = Math.min(...at(1)), w = Math.max(...at(0)) - x, h = Math.max(...at(1)) - y, span = Math.max(w, h) || 1;
  const every = Math.max(1, p.length / most);
  return Array.from({ length: Math.min(p.length, most) }, (_, i) => p[Math.floor(i * every)]).map((q) => [(q[0] - x - w / 2) / span, (q[1] - y - h / 2) / span]);
}
const reach = (a, b) => a.reduce((sum, p) => sum + Math.min(...b.map((q) => dist(p, q))), 0) / a.length;

/** For many drawings of one thing: how far each is from the rest, 0 for "just like them". The lowest is the crowd's own pick. */
export function oddness(drawings) {
  const all = drawings.map((d) => cloud(d)), step = Math.max(1, all.length / 60); // a big crowd is asked by sample
  const some = Array.from({ length: Math.min(all.length, 60) }, (_, i) => Math.floor(i * step));
  return all.map((a, i) => { const others = some.filter((j) => j !== i); return others.length ? others.reduce((sum, j) => sum + (reach(a, all[j]) + reach(all[j], a)) / 2, 0) / others.length : 0; });
}
