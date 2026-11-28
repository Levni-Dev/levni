// Folio registry: pack names, the tar reader, a GitHub install (with a fake fetch, no network), local installs,
// scoped drawing names in scenes, the lock file and tamper detection.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseSpec, untar, fetchPack, addPack, installPack, listPacks, verifyPacks, removePack } from '../src/registry.mjs';

// names
assert.deepEqual(parseSpec('@Ayse/laleler@v1.2.0'), { owner: 'Ayse', repo: 'laleler', sub: '', ref: 'v1.2.0', id: '@ayse/laleler' });
assert.equal(parseSpec('@levni-dev/levni/examples/pack').id, '@levni-dev/levni/examples/pack');
assert.throws(() => parseSpec('ayse/laleler'), /not a pack name/);
assert.throws(() => parseSpec('@a/b/../../etc'), /\.\./);

// a tiny ustar archive, like GitHub's: a global pax header, then files under "<repo>-<sha>/"
const tar = (files) => {
  const blocks = [];
  const header = (name, size, type = '0') => {
    const h = Buffer.alloc(512);
    h.write(name, 0, 100); h.write('0000644\0', 100); h.write(size.toString(8).padStart(11, '0') + '\0', 124); h.write(type, 156); h.write('ustar\0', 257);
    h.fill(' ', 148, 156); let sum = 0; for (const b of h) sum += b; h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
    return h;
  };
  const pad = (b) => Buffer.concat([b, Buffer.alloc((512 - (b.length % 512)) % 512)]);
  const g = Buffer.from('52 comment=0123456789abcdef0123456789abcdef01234567\n');
  blocks.push(header('pax_global_header', g.length, 'g'), pad(g));
  for (const [name, body] of Object.entries(files)) { const b = Buffer.from(body); blocks.push(header(name, b.length), pad(b)); }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
};
const pack = JSON.parse(readFileSync(new URL('../examples/pack/levni-pack.json', import.meta.url)));
const prop = readFileSync(new URL('../examples/pack/props/bollard.json', import.meta.url), 'utf8');
const archive = tar({
  'pier-abc/README.md': '# not part of the pack',
  'pier-abc/levni-pack.json': JSON.stringify(pack),
  'pier-abc/props/bollard.json': prop,
  'pier-abc/props/Bad Name.json': '{}',
  'pier-abc/scripts/run.js': 'process.exit(1)',
});
assert.deepEqual(untar(archive).map((f) => f.path), ['pier-abc/README.md', 'pier-abc/levni-pack.json', 'pier-abc/props/bollard.json', 'pier-abc/props/Bad Name.json', 'pier-abc/scripts/run.js']);

const calls = [];
let truncated = true; // first the archive path, then the file-list path
const blobs = { 'README.md': '# not part of the pack', 'levni-pack.json': JSON.stringify(pack), 'props/bollard.json': prop, 'props/Bad Name.json': '{}', 'scripts/run.js': 'process.exit(1)' };
const fakeFetch = async (url) => {
  calls.push(url);
  const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o });
  if (url.endsWith('/releases/latest')) return json({ tag_name: 'v1.0.0' });
  if (url.includes('/commits/')) return json({ sha: 'c0ffee'.padEnd(40, '0') });
  if (url.includes('/git/trees/')) return json({ truncated, tree: Object.entries(blobs).map(([path, b]) => ({ path, type: 'blob', size: b.length })) });
  if (url.startsWith('https://raw.githubusercontent.com/')) { const path = decodeURIComponent(url.split('/').slice(6).join('/')); return { ok: path in blobs, status: path in blobs ? 200 : 404, arrayBuffer: async () => Buffer.from(blobs[path]) }; }
  if (url.startsWith('https://codeload.github.com/')) return { ok: true, status: 200, arrayBuffer: async () => gzipSync(archive) };
  return json({}, 404);
};
const got = await fetchPack('@someone/pier', { fetch: fakeFetch });
assert.equal(got.ref, 'v1.0.0', 'the newest release tag by default');
assert.deepEqual([...got.files.keys()].sort(), ['levni-pack.json', 'props/bollard.json'], 'only the pack files: no README, no scripts, no bad names');
assert.ok(calls.every((u) => /^https:\/\/(api\.github\.com|codeload\.github\.com|raw\.githubusercontent\.com)\//.test(u)), 'only GitHub is contacted');
assert.ok(calls.at(-1).endsWith('c0ffee'.padEnd(40, '0')), 'the archive is fetched by commit, not by a moving branch');
// the usual path: the file list, then only the pack's files, by commit
truncated = false; calls.length = 0;
const listed = await fetchPack('@someone/pier', { fetch: fakeFetch });
assert.deepEqual([...listed.files.keys()].sort(), ['levni-pack.json', 'props/bollard.json']);
assert.ok(!calls.some((u) => u.includes('codeload')), 'no archive when the file list is complete');
assert.ok(calls.filter((u) => u.includes('raw.githubusercontent.com')).every((u) => u.includes('c0ffee')), 'files are read at the pinned commit');

// install into a throwaway project
const proj = mkdtempSync(join(tmpdir(), 'levni-registry-'));
process.env.LEVNI_PACKS = join(proj, 'levni_packs');
try {
  const r = await installPack(got.files, { id: '@someone/pier', from: 'github:someone/pier', ref: got.ref, commit: got.commit });
  assert.deepEqual(r.props, ['@someone/pier:bollard']);
  const local = await addPack(new URL('../examples/pack', import.meta.url).pathname);
  assert.equal(local.id, '@local/istanbul-pier');
  assert.equal(local.props.length, 3);
  assert.deepEqual(listPacks().map((p) => p.id), ['@local/istanbul-pier', '@someone/pier']);
  const lock = JSON.parse(readFileSync(join(proj, 'levni.lock.json'), 'utf8'));
  assert.equal(lock.packs['@someone/pier'].commit, 'c0ffee'.padEnd(40, '0'));
  assert.match(lock.packs['@someone/pier'].files['props/bollard.json'], /^sha256-/);
  assert.deepEqual(verifyPacks(), []);

  // a scene names a pack drawing by its scoped name (props load once per process, so read it fresh here)
  const { loadProps, resetProps, findProp } = await import('../src/props.mjs');
  resetProps();
  assert.ok(findProp('@someone/pier:bollard'), 'scoped name resolves');
  assert.ok(findProp('@LOCAL/istanbul-pier:Lifebuoy'), 'names are not case sensitive');
  assert.ok(loadProps().rocket, 'the Folio is still there');
  const { compose } = await import('../src/compose.mjs');
  const { svg } = await compose({ elements: [{ type: 'prop', name: '@local/istanbul-pier:lifebuoy', x: 600, y: 336, size: 300 }] });
  assert.ok(svg.includes('<path'));

  // tampering is caught
  const f = join(proj, 'levni_packs', 'someone', 'pier', 'props', 'bollard.json');
  writeFileSync(f, readFileSync(f, 'utf8').replace('blue', 'coral'));
  assert.deepEqual(verifyPacks().map((p) => p.problem), ['changed since install']);

  // a pack whose drawings all fail is refused, and nothing is written for it
  const bad = new Map([['levni-pack.json', Buffer.from('{"name":"x"}')], ['props/x.json', Buffer.from('{"name":"x","tags":[],"variants":[]}')]]);
  await assert.rejects(() => installPack(bad, { id: '@someone/bad', from: 'test' }), /no drawing in the pack passed/);
  await assert.rejects(() => installPack(new Map([['props/a.json', Buffer.from('{}')]]), { id: '@someone/none', from: 'test' }), /no levni-pack\.json/);

  assert.equal(removePack('@someone/pier@v1.0.0'), '@someone/pier');
  assert.deepEqual(listPacks().map((p) => p.id), ['@local/istanbul-pier']);
  console.log('registry: names, tar, GitHub install by commit, local install, scoped drawings, lock, verify and remove ok');
} finally { delete process.env.LEVNI_PACKS; rmSync(proj, { recursive: true, force: true }); }
