// Finger strokes to icon paths (/draw/): size, closing, corners, dots, and a ZIP other tools can open.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLAIN, close, coach, corners, evenly, hasInk, oddness, iconSvg, isColored, isSparkle, pensOrNone, resample, toIcon, zip, fewer } from '../site/src/lib/draw-ink.mjs';

const line = (a, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const shaky = (s, by = 5) => s.map(([x, y], i) => [x + Math.sin(i * 2.3) * by, y + Math.cos(i * 1.7) * by]);
const ring = (r, turn = 1) => Array.from({ length: 80 }, (_, i) => { const a = (i / 79) * Math.PI * 2 * turn; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; });
const box = [...line([200, 200], [800, 200]), ...line([800, 200], [800, 800]), ...line([800, 800], [200, 800]), ...line([200, 800], [200, 215])];
const points = (paths) => paths.flatMap((d) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]));

// a tap is not a drawing
assert.equal(hasInk([[[500, 500]]]), false);
assert.equal(hasInk([line([100, 100], [500, 500])]), true);

// the coach speaks up only when it helps
assert.equal(coach([]), '');
assert.equal(coach([ring(300)]), '');
assert.equal(coach([ring(90)]), 'small');
assert.equal(coach(Array.from({ length: 20 }, (_, i) => line([100, i * 40 + 50], [900, i * 40 + 50]))), 'busy');
assert.equal(coach([line([0, 100], [0, 900])]), 'edge');

// sparkles are caught, honest stars and squares are not
const star = (tips, inner) => { const v = Array.from({ length: tips * 2 + 1 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / tips, r = i % 2 ? inner : 360; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; }); return v.slice(1).flatMap((q, i) => line(v[i], q)); };
for (const inner of [90, 130]) assert.equal(isSparkle([shaky(star(4, inner), 8)]), true, `a sparkle with ${inner}`);
assert.equal(isSparkle([star(5, 150)]), false);
for (const s of [box, ring(300)]) assert.equal(isSparkle([s]), false);
assert.equal(isSparkle([line([500, 100], [500, 900]), line([100, 500], [900, 500])]), false, 'a plus sign');

// of many drawings the crowd picks a typical one, whatever its size, and the stray one stands out
const odd = oddness([[ring(300)], [shaky(ring(280))], [shaky(ring(120), 3)], [line([100, 100], [900, 900])], [shaky(ring(310), 9)]]);
assert.equal(odd.indexOf(Math.max(...odd)), 3);
assert.ok(odd[3] > 2 * Math.min(...odd));
assert.deepEqual(oddness([[ring(300)]]), [0]);

// every set fills rows of three, and names each file once
const { PACKS } = await import('../site/src/data/draw-packs.ts').catch(() => ({ PACKS: [] })); // Node 22.6+ reads .ts
for (const pack of PACKS) {
  for (const it of pack.items) assert.ok(!/[“”]/.test(it.word), `${pack.id}/${it.id}: ask for a thing you can see, and put the idea in means`);
  assert.equal(pack.items.length % 3, 0, pack.id);
  assert.equal(new Set(pack.items.map((it) => it.id)).size, pack.items.length, pack.id);
}

// what everyone is asked first can always be shown
const { FIRST, SHOWN } = await import('../site/src/data/draw-words.ts').catch(() => ({ FIRST: [], SHOWN: {} }));
const library = new Set(JSON.parse(readFileSync(new URL('../site/src/data/props.json', import.meta.url), 'utf8')).map((p) => p.name));
for (const id of FIRST) assert.ok(SHOWN[id] || library.has(id), `${id} has no example`);

// blending: always n points, ends kept, a dot stays a dot
assert.deepEqual(evenly([[0, 0], [10, 0], [100, 0]], 3), [[0, 0], [50, 0], [100, 0]]);
assert.deepEqual(evenly([[5, 5]], 2), [[5, 5], [5, 5]]);

// resampling keeps the ends
const even = resample(line([0, 0], [100, 0], 3));
assert.deepEqual([even[0], even.at(-1), even.length], [[0, 0], [100, 0], 11]);

// a square has its three inner corners, a ring has none
assert.equal(corners(resample(box)).length, 5);
assert.equal(corners(resample(ring(300))).length, 2);
const wobbly = (r) => ring(r).map(([x, y], i) => [x + 13 * Math.sin(i * 0.31), y + 13 * Math.cos(i * 0.27)]);
for (const r of [70, 140, 300]) assert.equal(corners(resample(wobbly(r))).length, 2, `a trembling ring of ${r} stays round`);

const small = box.map(([x, y]) => [x * 0.25, y * 0.25]);
assert.equal(corners(resample(small)).length, 5, 'a small square keeps its corners');

// a nearly closed ring closes; a C stays open
assert.equal(close(resample(ring(300, 0.97))).closed, true);
assert.equal(close(resample(ring(300, 0.7))).closed, false);

// small and large drawings come out the same size, centred, inside the grid
for (const r of [60, 400]) {
  const p = points(toIcon([shaky(ring(r), r / 80)], 0.5));
  const xs = p.map((q) => q[0]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 17.5) < 1.5, `ring of ${r} spans ${Math.max(...xs) - Math.min(...xs)}`);
  assert.ok(p.flat().every((v) => v > 1 && v < 23));
}

// a shaky straight line becomes one segment when tidied fully, and keeps its shake at 0
const rough = shaky(line([100, 500], [900, 520], 60));
assert.match(toIcon([rough], 1)[0], /^M[\d. ]+L[\d. ]+$/);
assert.ok(toIcon([rough], 0)[0].length > 200);

// thinning drops most points and never moves the line by more than its slack
const long = shaky(line([100, 500], [900, 520], 300)), few = fewer(long);
assert.ok(few.length <= long.length);
assert.deepEqual([few[0], few.at(-1)], [long[0], long.at(-1)]);
const smooth = Array.from({ length: 400 }, (_, i) => [500 + 370 * Math.cos(i / 63), 500 + 370 * Math.sin(i / 63)]);
assert.ok(fewer(smooth).length < 60, `a ring keeps ${fewer(smooth).length} points`);
assert.deepEqual(fewer([[5, 5]]), [[5, 5]]);

// every themed word has its own key, and its article reads right
const { THEMES, EASY, wordsOf } = await import('../site/src/data/draw-words.ts').catch(() => ({ THEMES: null })); // needs a Node that reads types
if (THEMES) {
  const words = THEMES.flatMap(wordsOf), ids = words.map((w) => w.id);
  assert.equal(new Set(ids).size, ids.length, `twice: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
  assert.ok(ids.every(Boolean));
  assert.deepEqual([...EASY].filter((x) => !ids.includes(x)), [], 'easy words that are in no theme');
  for (const t of THEMES) assert.ok(wordsOf(t).length >= 9, t.id);
  const say = (id) => { const w = words.find((x) => x.id === id); return `${w.ask} ${w.word}`; };
  assert.equal(say('unicorn'), 'Draw a unicorn');
  assert.equal(say('x-ray'), 'Draw an X-ray');
  assert.equal(say('sun'), 'Draw the sun');
}

// dots survive, and nothing is NaN
const dot = toIcon([ring(300), [[500, 500]]], 0.5);
assert.match(dot[1], /h\.01$/);
for (const t of [0, 0.5, 1]) assert.doesNotMatch(toIcon([box, ring(100), [[500, 500]], line([0, 0], [0, 900])], t).join(''), /NaN|Infinity|undefined/);
// Pro pens: plain ones leave the file as it always was, the others carry their own width, line and fill
assert.equal(iconSvg(dot, 2, [PLAIN]), iconSvg(dot));
assert.match(iconSvg(dot, 2, [[1.75, 2, 0]]), /<path d="[^"]+" stroke-width="3.5" stroke="#ff3a44" fill="currentColor"\/>/);
assert.equal(pensOrNone([PLAIN, [1, 0, -1]]), undefined);
assert.equal(isColored([[3, 0, 0]]), false, 'thick and filled in its own ink is still one colour');
assert.equal(isColored([PLAIN, [1, 0, 4]]), true);
assert.match(iconSvg(dot), /viewBox="0 0 24 24".*stroke="currentColor"/);

// the ZIP opens in a real unzip
const dir = mkdtempSync(join(tmpdir(), 'levni-draw-'));
try {
  writeFileSync(join(dir, 'a.zip'), zip({ 'icons/heart.svg': iconSvg(dot), 'README.txt': 'çizim' }));
  let list;
  try { list = execFileSync('unzip', ['-t', join(dir, 'a.zip')], { encoding: 'utf8' }); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (list) assert.match(list, /No errors detected/);
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log('draw-ink: ok');
