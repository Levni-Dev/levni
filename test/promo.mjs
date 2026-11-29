// levni promo: a brand (from a page or a spec) becomes a short reel in its own inks, with no sample text left over.
import assert from 'node:assert/strict';
import { promoBrand, promoReel, renderPromo } from '../src/promo.mjs';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const b = await promoBrand({ brand: { name: 'Simitçi Kemal', tagline: 'Fresh simit and strong tea at the ferry pier, every morning since 1974', inks: ['#7A2E1B', '#E8A33D', '#F6EBDD'], url: 'https://www.simitcikemal.example/menu' } });
assert.equal(b.mark, 'simit', 'the mark comes from the name and line');
const reel = promoReel(b, { format: 'square' });
const ids = reel.clips.map((c) => JSON.stringify(c.scene));
assert.equal(reel.clips.length, 4, 'mark, line, inks, call (no word list unless words are given)');
assert.ok(reel.clips.every((c) => c.scene.style?.blue === '#7A2E1B'), 'every clip speaks the brand inks');
assert.ok(ids[0].toLowerCase().includes('simitcikemal.example') && !ids[0].toLowerCase().includes('www.'), 'the host, without www');
assert.ok(ids[1].includes('Fresh simit and strong tea'), 'the line is the first clause');
assert.ok(!/at the…|and…/.test(ids.join('')), 'a cut line never ends on a dangling word');
for (const sample of ['Lale Studio', 'No sign-up', 'Branding · type · print', 'Try it free', 'Dark mode']) assert.ok(!ids.join('').includes(sample), `no shot sample text: ${sample}`);
assert.ok(!ids[0].includes('#4B2FD6'), 'Levni\'s own indigo is renamed so the brand reprints it');
const swatches = JSON.stringify(reel.clips[2].scene.elements);
assert.ok(swatches.includes('#7A2E1B') && !swatches.includes('#F6EBDD'), 'the palette card shows real codes, not the paper colour');
assert.equal(reel.clips.at(-1).scene.background, 'blue', 'a light accent moves the last card onto the deep colour');
assert.ok(promoReel(b, { look: 'stamp' }).clips.every((c) => c.scene.look === 'stamp'), 'a look reaches every clip');
const bare = promoReel(await promoBrand({ brand: { name: 'Feneri', url: 'feneri.ferry' } }));
assert.ok(JSON.stringify(bare.clips.at(-1).scene).includes('feneri.ferry') && !JSON.stringify(bare.clips.at(-1).scene).includes('levni.dev'), 'a bare host in a brand file is the call, not levni.dev');
assert.equal(promoReel(await promoBrand({ brand: { name: 'Ada', words: ['Draw', 'Print', 'Share'] } })).clips.length, 4, 'words given: a word list instead of the palette when there are no inks');

// from a page: the name, line and colours that page carries (fetched once, through the given fetch)
const html = '<html><head><title>Kumru Kahve</title><meta name="description" content="Freshly roasted coffee, delivered every month"><meta name="theme-color" content="#14213D"><style>:root{--accent:#E8734A;--gold:#F0B84A}</style></head></html>';
const fromPage = await promoBrand('https://kumru.example', { fetchImpl: async () => new Response(html, { headers: { 'content-type': 'text/html' } }) });
assert.equal(fromPage.name, 'Kumru Kahve');
assert.ok(fromPage.inks.includes('#14213D'));

// a small render end to end
const dir = mkdtempSync(join(tmpdir(), 'levni-promo-'));
try {
  const r = await renderPromo({ brand: { name: 'Ada', tagline: 'Hand-drawn maps', inks: ['#1F3A5F', '#E4572E'] } }, join(dir, 'p.gif'), { width: 160, fps: 6 });
  assert.ok(r.frames > 20 && statSync(join(dir, 'p.gif')).size > 1000);
  assert.equal(r.width, 160);
  console.log(`promo: brand, four clips in its inks, no sample text, page brand, ${r.frames}-frame render ok`);
} finally { rmSync(dir, { recursive: true, force: true }); }
