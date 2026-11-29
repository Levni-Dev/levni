// The /looks/ gallery: one scene drawn in the house style and in every look, public/looks/<id>.webp.
//   node scripts/render-looks.mjs
import sharp from 'sharp';
import { compose } from '../../src/index.mjs';
import { rasterize } from '../../src/raster.mjs';
import { LOOK_IDS } from '../../src/looks.mjs';
import { LOOK_SCENE } from '../src/data/look-scene.mjs';

const here = (p) => new URL(`../${p}`, import.meta.url).pathname;
export { LOOK_SCENE };
for (const id of ['riso', ...LOOK_IDS]) {
  const { svg } = await compose(id === 'riso' ? LOOK_SCENE : { ...LOOK_SCENE, look: id });
  await sharp(await rasterize(svg)).resize(800).webp({ quality: 84 }).toFile(here(`public/looks/${id}.webp`));
  console.log(`looks: ${id}`);
}
