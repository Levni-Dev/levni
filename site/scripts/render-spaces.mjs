// Levni Spaces: draws each space's preview scene (site/src/spaces/<slug>/space.json "preview") into
// public/spaces/<slug>.webp for the gallery card.
//   node scripts/render-spaces.mjs
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { compose } from '../../src/index.mjs';
import { rasterize } from '../../src/raster.mjs';

const here = (p) => new URL(`../${p}`, import.meta.url).pathname;
for (const slug of readdirSync(here('src/spaces'))) {
  const f = here(`src/spaces/${slug}/space.json`);
  if (!existsSync(f)) continue;
  const { preview } = JSON.parse(readFileSync(f, 'utf8'));
  const { svg } = await compose(preview);
  await sharp(await rasterize(svg)).resize(640, 400, { fit: 'contain', background: '#F4F2EC' }).webp({ quality: 84 }).toFile(here(`public/spaces/${slug}.webp`));
  console.log(`spaces: ${slug}`);
}
