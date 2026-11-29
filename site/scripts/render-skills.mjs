// The /skills/ gallery: one real output per skill in Levni-Dev/levni-skills, drawn by the engine the skill drives.
// Writes public/skills/<skill>.webp (800 x 500).
//   node scripts/render-skills.mjs            (needs ../levni-skills next to the repo only for the taste and motion images)
import sharp from 'sharp';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compose } from '../../src/index.mjs';
import { rasterize } from '../../src/raster.mjs';
import { routeDesign } from '../../src/route.mjs';
import { renderKit } from '../../src/brandkit.mjs';
import { separate } from '../../src/separate.mjs';
import { renderStoryboard } from '../../src/storyboard.mjs';
import { renderFrames } from '../../src/animate.mjs';
import { shotScene } from '../../src/shots.mjs';

const here = (p) => new URL(`../${p}`, import.meta.url).pathname;
const W = 800, H = 500, BG = '#F4F2EC';
const png = async (scene) => rasterize((await compose(scene)).svg);
const fit = (buf) => sharp(buf).resize(W, H, { fit: 'contain', background: BG }).png().toBuffer();
const grid = async (bufs, cols) => {
  const rows = Math.ceil(bufs.length / cols), gap = 10, tw = Math.floor((W - gap * (cols + 1)) / cols), th = Math.floor((H - gap * (rows + 1)) / rows);
  const tiles = await Promise.all(bufs.map(async (b, i) => ({ input: await sharp(b).resize(tw, th, { fit: 'contain', background: BG }).png().toBuffer(), left: gap + (i % cols) * (tw + gap), top: gap + Math.floor(i / cols) * (th + gap) })));
  return sharp({ create: { width: W, height: H, channels: 3, background: '#E6E1D5' } }).composite(tiles).png().toBuffer();
};
// a small label in the corner of a tile (BEFORE / AFTER)
const label = (buf, text, color) => sharp(buf).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="80"><rect x="0" y="0" width="${text.length * 26 + 40}" height="64" fill="${color}"/><text x="20" y="44" font-family="Menlo, monospace" font-size="34" font-weight="700" fill="#fff">${text}</text></svg>`), top: 24, left: 24 }]).png().toBuffer();
const save = async (id, buf) => { await sharp(buf).resize(W, H, { fit: 'cover' }).webp({ quality: 84 }).toFile(here(`public/skills/${id}.webp`)); console.log(`skills: ${id}`); };
const tmp = mkdtempSync(join(tmpdir(), 'levni-skills-'));
const brand = { brand: { name: 'Simitçi Kemal', tagline: 'Simit and tea at the pier', inks: ['#7A2E1B', '#E8A33D', '#F6EBDD'], mark: 'simit' }, seed: 5 };
const poster = { canvas: [874, 1240], seed: 9, background: 'paper', elements: [
  { type: 'panel', x: 0, y: 0, w: 874, h: 700, color: 'tone' }, { type: 'disc', x: 437, y: 380, r: 230, color: 'mustard' },
  { type: 'prop', name: 'ferry', x: 437, y: 380, size: 380, shadow: true },
  { type: 'type', text: 'KADIKÖY\nFERRY FAIR', x: 64, y: 780, size: 96, font: 'black', color: 'blue', leading: 0.95 },
  { type: 'type', text: 'SAT 14 DEC · PIER 2', x: 64, y: 1010, size: 30, font: 'mono', weight: 700, color: 'blue' }] };
const cover = (els, extra = {}) => ({ format: 'cover', seed: 4, background: 'paper', ...extra, elements: els });
try {
  // router: the drawings a "coffee" job routes to, in the house inks
  await save('levni-router', await grid(await Promise.all(routeDesign('coffee', { limit: 6 }).results.filter((r) => r.scene).slice(0, 6).map((r) => png(r.scene))), 3));
  // brand: the brand board of a kit
  await renderKit({ ...brand, only: ['board'] }, join(tmp, 'kit'));
  await save('levni-brand', await fit(readFileSync(join(tmp, 'kit', 'board.png'))));
  // print: a poster split into plates for two drums
  await separate(poster, join(tmp, 'print'), { scale: 1, plates: 2 });
  await save('levni-print', await fit(readFileSync(join(tmp, 'print', 'sheet.png'))));
  // critique: before and after
  const before = cover([{ type: 'prop', name: 'rocket', x: 1150, y: 330, size: 160 }, { type: 'prop', name: 'tulip', x: 1100, y: 360, size: 150 }, { type: 'type', text: 'Launch week', x: 900, y: 80, size: 40, font: 'black', color: 'tone' }]);
  const after = cover([{ type: 'type', text: 'Launch\nweek', x: 80, y: 190, size: 120, font: 'black', color: 'ink', leading: 0.95 }, { type: 'disc', x: 860, y: 336, r: 210, color: 'tone-mustard' }, { type: 'prop', name: 'rocket', x: 860, y: 320, size: 320, shadow: true }, { type: 'prop', name: 'tulip', x: 1080, y: 520, size: 130 }]);
  await save('levni-critique', await grid([await label(await png(before), 'BEFORE', '#E8522F'), await label(await png(after), 'AFTER', '#1E783F')], 1));
  // storyboard: a five-shot teaser sheet
  await renderStoryboard({ title: 'Simitçi Kemal: 12 s teaser', brand: { name: 'Simitçi Kemal', mark: 'simit', inks: ['#7A2E1B', '#E8A33D', '#F6EBDD'] }, format: 'youtube', seed: 4, shots: [
    { id: 'hook', title: 'Steam on the pier', prop: 'tea-glass', camera: 'close', text: '06:30, Karaköy.', duration: 2, background: 'tone-mustard' },
    { id: 'need', title: 'The ferry is late', props: ['ferry', 'clock'], camera: 'wide', text: 'Late again?', duration: 3, background: 'paper' },
    { id: 'turn', title: 'The cart opens', prop: 'simit-cart', camera: 'left', text: 'Kemal is here.', duration: 3, background: 'tone-mustard' },
    { id: 'end', title: 'Pier 2', prop: 'simit', camera: 'right', text: 'Since 1974', duration: 3, background: 'paper' }] }, join(tmp, 'sb.png'), { columns: 2, frameWidth: 360 });
  await save('levni-storyboard', await fit(readFileSync(join(tmp, 'sb.png'))));
  // looks: one scene in four looks
  const sc = cover([{ type: 'disc', x: 600, y: 330, r: 240, color: 'coral' }, { type: 'prop', name: 'rocket', x: 600, y: 320, size: 380, shadow: true }]);
  await save('levni-looks', await grid(await Promise.all(['halftone', 'marker', 'one-line', 'stamp'].map((look) => png({ ...sc, look }))), 2));
  // shots: four ready-made shots, mid-loop
  await save('levni-shots', await grid(await Promise.all(['logo-sting', 'list-stagger', 'big-number', 'cta-pop'].map((id) => png({ ...shotScene(id, { format: 'cover' }), t: 0.7 }))), 2));
  // motion: a loop as a strip of frames
  const loop = cover([{ type: 'disc', x: 600, y: 336, r: 200, color: 'tone-mustard', motion: { type: 'pulse', amp: 0.05 } }, { type: 'prop', name: 'rocket', x: 600, y: 330, size: 300, shadow: true, motion: { type: 'float', amp: 18 } }, { type: 'confetti', x: 0, y: 0, w: 1200, h: 673, kind: 'stars', colors: ['blue', 'coral'] }]);
  const fr = (await renderFrames(loop, { frames: 8, width: 600 })).frames;
  await save('levni-motion', await grid([fr[0], fr[2], fr[4], fr[6]], 2));
  // taste: the recipe catalogue from the skills repository, or one recipe scene
  const cat = new URL('../../../levni-skills/examples/catalogue.webp', import.meta.url).pathname;
  await save('levni-taste', existsSync(cat) ? await fit(readFileSync(cat)) : await png(after));
} finally { rmSync(tmp, { recursive: true, force: true }); }
