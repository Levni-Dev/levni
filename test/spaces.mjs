// Levni Spaces: every space in site/src/spaces/ has complete metadata, a preview that draws, and a space.js that
// stays a small, readable, self-contained tool (no imports, no eval, no outside network, no cookies).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { compose } from '../src/compose.mjs';
import { findProp } from '../src/props.mjs';

const DIR = new URL('../site/src/spaces/', import.meta.url).pathname;
const RULES = [
  [/^\s*import\s|\bimport\s*\(/m, 'imports a module: use the api you are given'],
  [/\beval\s*\(|new\s+Function\s*\(/, 'uses eval or new Function'],
  [/document\.cookie/, 'touches cookies'],
  [/fetch\s*\(\s*['"`]https?:|XMLHttpRequest|WebSocket|navigator\.sendBeacon/, 'talks to the network: spaces work offline with the api'],
  [/<script/i, 'writes a script tag'],
  [/\bwindow\.(open|location)\s*=|location\.href\s*=/, 'navigates the page away'],
];
const slugs = readdirSync(DIR).filter((d) => statSync(DIR + d).isDirectory());
assert.ok(slugs.length >= 1, 'at least one space');
for (const slug of slugs) {
  const at = (m) => `${slug}: ${m}`;
  assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+){0,4}$/, at('folder name must be lowercase a-z0-9 and hyphens, 1 to 5 words'));
  for (const f of ['space.json', 'space.js']) assert.ok(existsSync(DIR + `${slug}/${f}`), at(`needs ${f}`));
  assert.deepEqual(readdirSync(DIR + slug).sort(), ['space.js', 'space.json'], at('only space.json and space.js'));
  const meta = JSON.parse(readFileSync(DIR + `${slug}/space.json`, 'utf8'));
  for (const k of ['title', 'description', 'author', 'license']) assert.ok(typeof meta[k] === 'string' && meta[k].trim(), at(`space.json needs "${k}"`));
  assert.ok(meta.title.length <= 40, at('title of 40 characters or fewer'));
  assert.ok(meta.description.length >= 40 && meta.description.length <= 160, at('description of 40 to 160 characters (it is the page description in search results)'));
  assert.ok(Array.isArray(meta.tags) && meta.tags.length >= 1 && meta.tags.length <= 6, at('1 to 6 tags'));
  assert.ok(meta.preview && Array.isArray(meta.preview.elements), at('space.json needs a "preview" scene'));
  for (const e of meta.preview.elements) if (e.type === 'prop') assert.ok(findProp(e.name), at(`preview uses a drawing that does not exist: ${e.name}`));
  const { svg } = await compose(meta.preview);
  assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), at('preview draws'));
  const js = readFileSync(DIR + `${slug}/space.js`, 'utf8');
  assert.ok(js.length <= 30_000, at('space.js of 30 KB or less'));
  assert.match(js, /export\s+(async\s+)?function\s+mount\s*\(\s*root\s*,\s*api\s*\)/, at('space.js exports mount(root, api)'));
  for (const [re, why] of RULES) assert.ok(!re.test(js), at(`space.js ${why}`));
}
console.log(`spaces: ${slugs.length} spaces, metadata, previews and the space.js rules ok`);
