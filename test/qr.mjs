// The small QR encoder (/draw/ on a computer): shape and the fixed parts. Reading one back needs a real scanner.
import assert from 'node:assert/strict';
import { qr } from '../site/src/lib/qr.mjs';

const m = qr('https://levni.dev/draw/#istanbul');
assert.equal(m.length, 25); // 32 bytes fill version 2
assert.ok(m.every((r) => r.length === 25 && r.every((c) => typeof c === 'boolean')));
assert.deepEqual(m[0].slice(0, 8), [true, true, true, true, true, true, true, false]);
assert.equal(qr('a').length, 21);
assert.equal(qr('x'.repeat(106)).length, 37);
assert.throws(() => qr('x'.repeat(107)));
console.log('qr: ok');
