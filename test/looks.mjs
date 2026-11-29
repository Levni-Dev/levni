// Looks: one scene in another illustration language. Every look draws, recolours the house inks, changes the line,
// treats fills its own way, and the critic names colours a look cannot reprint.
import assert from 'node:assert/strict';
import { compose, critique } from '../src/compose.mjs';
import { LOOKS, LOOK_IDS, withLook, applyLook, offPalette } from '../src/looks.mjs';

const scene = { format: 'cover', seed: 4, elements: [
  { type: 'panel', x: 620, y: 0, w: 580, h: 673, color: 'tone-mustard' },
  { type: 'disc', x: 900, y: 330, r: 220, color: 'coral' },
  { type: 'prop', name: 'rocket', x: 900, y: 320, size: 340, shadow: true },
  { type: 'type', text: 'Launch week', x: 80, y: 190, size: 90, font: 'black', color: 'ink' },
] };
assert.ok(LOOK_IDS.length >= 7);
const plain = (await compose(scene)).svg;
for (const id of LOOK_IDS) {
  const { svg, used, canvas } = await compose({ ...scene, look: id });
  assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), `${id} draws`);
  assert.notEqual(svg, plain, `${id} changes the picture`);
  assert.ok(Object.values(LOOKS[id].inks).some((h) => svg.toUpperCase().includes(h.toUpperCase())), `${id} prints in its own inks`);
  assert.deepEqual(critique(used, canvas).filter((n) => /outside the/.test(n)), [], `${id}: a scene of colour names is all reprintable`);
}

// what each kind of look does to a drawing's paths
const draw = { type: 'draw', x: 0, y: 0, size: 100, paths: [{ d: 'M10 10 L90 10 L90 90 Z', fill: 'coral', stroke: 'ink', weight: 10 }, { d: 'M20 20 L40 40', stroke: 'ink' }, { d: 'M50 50 L60 60 Z', fill: 'paper' }] };
const half = applyLook(draw, 'halftone').paths;
assert.match(half[0].fill, /^url\(#lk-ht-\d\)$/, 'halftone dots a colour');
assert.equal(half[2].fill, 'paper', 'paper stays paper');
assert.equal(half[0].weight, 8, 'halftone line is 0.8 of the weight');
assert.deepEqual(applyLook(draw, 'marker').paths[0].slip, [-5, 4], 'marker slips its second ink');
assert.equal(applyLook(draw, 'marker').paths[0].fill, 'green');
assert.equal(applyLook(draw, 'cutout').paths[0].stroke, 'none', 'cut-out has no outlines on fills');
assert.equal(applyLook(draw, 'airy').paths[0].fill, 'coral', 'airy keeps its accent');
assert.equal(applyLook({ ...draw, paths: [{ d: 'M0 0 L9 9 Z', fill: 'blue' }] }, 'airy').paths[0].fill, 'white', 'airy whitens the rest');
assert.equal(applyLook(draw, 'nope'), draw, 'an unknown look changes nothing');

// the scene's own shapes follow the look; your own style inks win
assert.match(withLook({ ...scene, look: 'halftone' }).elements[1].color, /^url\(#lk-hc-\d\)$/);
assert.equal(withLook({ ...scene, look: 'one-line' }).elements[1].color, 'tone-coral');
assert.equal(withLook({ look: 'stamp', style: { coral: '#123456' }, elements: [] }).style.coral, '#123456');
assert.equal(withLook({ look: 'stamp', elements: [] }).background, 'paper');

// the critic names a raw hex a look cannot reprint
assert.equal(offPalette({ look: 'mono', elements: [{ type: 'disc', color: '#FF00AA' }] }).length, 1);
const r = await compose({ look: 'mono', elements: [{ type: 'disc', x: 600, y: 336, r: 250, color: '#FF00AA' }, { type: 'prop', name: 'rocket', x: 600, y: 330, size: 300 }] });
assert.ok(critique(r.used, r.canvas).some((n) => /#FF00AA is outside the Mono ramp look/.test(n)));
console.log(`looks: ${LOOK_IDS.length} looks draw, recolour, change line and fills, follow grounds, and the critic checks the palette`);
