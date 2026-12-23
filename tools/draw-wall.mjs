#!/usr/bin/env node
// Checking the wall on /draw/. Works on rows of draw_wall saved as JSON; it never touches the database itself.
//   node tools/draw-wall.mjs waiting.json sheet.png     a numbered sheet of the waiting drawings, with a remark where one looks off
//   node tools/draw-wall.mjs --faces shown.json          SQL that picks the most typical version of each thing with five or more
import { readFileSync } from 'node:fs';
import { hasInk, iconSvg, oddness, strokeLength, toIcon } from '../site/src/lib/draw-ink.mjs';

const FIVE = 5, args = process.argv.slice(2);
const rows = JSON.parse(readFileSync(args[0] === '--faces' ? args[1] : args[0], 'utf8')).map((r) => ({ ...r, strokes: typeof r.strokes === 'string' ? JSON.parse(r.strokes) : r.strokes, pens: typeof r.pens === 'string' ? JSON.parse(r.pens) : r.pens ?? undefined }));
const things = Map.groupBy(rows, (r) => r.item);

if (args[0] === '--faces') {
  for (const [item, all] of things) {
    const own = all.filter((r) => !r.peeked); // a drawing made after a look at ours says nothing about the crowd
    if (own.length < FIVE) continue;
    const odd = oddness(own.map((r) => r.strokes)), id = own[odd.indexOf(Math.min(...odd))].id;
    console.log(`UPDATE draw_wall SET face = (id = ${Number(id)}) WHERE item = '${item.replace(/'/g, "''")}';`);
  }
} else {
  const remark = new Map();
  for (const all of things.values()) {
    const odd = all.length >= FIVE ? oddness(all.map((r) => r.strokes)) : [], middle = [...odd].sort((a, b) => a - b)[odd.length >> 1];
    all.forEach((r, i) => {
      const ink = r.strokes.reduce((sum, s) => sum + strokeLength(s), 0);
      if (!hasInk(r.strokes)) remark.set(r.id, 'almost empty');
      else if (ink > 14000) remark.set(r.id, 'scribble?');
      else if (odd[i] > middle * 1.8) remark.set(r.id, 'unlike the others');
    });
  }
  const { default: sharp } = await import('sharp');
  const W = 220, H = 270, cols = Math.min(6, Math.max(1, rows.length)), esc = (s) => s.replace(/[&<]/g, (c) => ({ '&': '&amp;', '<': '&lt;' })[c]);
  const cells = rows.map((r, i) => `<g transform="translate(${(i % cols) * W} ${Math.floor(i / cols) * H})" color="#1b1340"><rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="${remark.has(r.id) ? '#ffd9d9' : '#f3f1ea'}"/>
    <text x="16" y="34" font-family="Helvetica" font-weight="700" font-size="22">${i + 1}</text>${iconSvg(toIcon(r.strokes, 0.5), 2, r.pens).replace('<svg', '<svg x="40" y="44"').replace('width="24" height="24"', 'width="140" height="140"')}
    <text x="16" y="216" font-family="Helvetica" font-size="17">${esc(r.item.split('/')[1])}</text><text x="16" y="240" font-family="Helvetica" font-size="15" fill="#c0202c">${remark.get(r.id) ?? ''}</text></g>`);
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * W}" height="${Math.ceil(rows.length / cols) * H}"><rect width="100%" height="100%" fill="#fff"/>${cells.join('')}</svg>`)).png().toFile(args[1]);
  rows.forEach((r, i) => console.log(`${i + 1}\tid ${r.id}\t${r.item}\t${remark.get(r.id) ?? ''}`));
}
