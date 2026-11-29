// The /looks/ gallery: one scene drawn in the house style and in every look, public/looks/<id>.webp.
//   node scripts/render-looks.mjs
import sharp from 'sharp';
import { compose } from '../../src/index.mjs';
import { rasterize } from '../../src/raster.mjs';
import { LOOK_IDS } from '../../src/looks.mjs';

const here = (p) => new URL(`../${p}`, import.meta.url).pathname;
export const LOOK_SCENE = { format: 'cover', seed: 4, elements: [
  { type: 'panel', x: 620, y: 0, w: 580, h: 673, color: 'tone-mustard' },
  { type: 'disc', x: 900, y: 330, r: 220, color: 'coral' },
  { type: 'prop', name: 'rocket', x: 900, y: 320, size: 340, shadow: true },
  { type: 'prop', name: 'tulip', x: 700, y: 520, size: 170 },
  { type: 'prop', name: 'cat', x: 1100, y: 540, size: 170 },
  { type: 'type', text: 'Launch\nweek', x: 80, y: 190, size: 120, font: 'black', color: 'ink', leading: 0.95 },
] };
for (const id of ['riso', ...LOOK_IDS]) {
  const { svg } = await compose(id === 'riso' ? LOOK_SCENE : { ...LOOK_SCENE, look: id });
  await sharp(await rasterize(svg)).resize(800).webp({ quality: 84 }).toFile(here(`public/looks/${id}.webp`));
  console.log(`looks: ${id}`);
}
