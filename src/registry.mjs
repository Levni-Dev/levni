// Folio registry: drawing packs from GitHub, installed like npm packages, pinned and integrity-checked.
//   levni add @owner/repo            the latest release tag, or the default branch
//   levni add @owner/repo@v1.2.0     a tag, branch or commit
//   levni add @owner/repo/folder     a pack in a sub-folder of a repo
//   levni add ./my-pack              a pack folder on this machine
//   levni packs [--verify]  ·  levni remove @owner/repo
// A pack is JSON only: levni-pack.json and props/*.json (drawings in the Folio format). Nothing in it runs.
// Every drawing is validated and test-drawn before it is written. levni.lock.json pins each pack to a commit and keeps
// a sha256 of every file, so `levni packs --verify` can tell when an installed pack was changed.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { packsDir, installedPacks, packPropName } from './packs.mjs';
import { validateProp } from './validate.mjs';
import { compose } from './compose.mjs';

const MAX_TAR = 25 * 1024 * 1024, MAX_FILE = 2 * 1024 * 1024, MAX_PROPS = 2000;
const sha = (buf) => `sha256-${createHash('sha256').update(buf).digest('base64')}`;
export const lockFile = () => join(dirname(packsDir()), 'levni.lock.json');

/** "@owner/repo[/sub/dir][@ref]" -> { owner, repo, sub, ref, id } */
export function parseSpec(spec) {
  const m = /^@([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})((?:\/[A-Za-z0-9._-]+)*)(?:@([A-Za-z0-9._\/-]{1,200}))?$/.exec(String(spec).trim());
  if (!m) throw new Error(`not a pack name: "${spec}". Use @owner/repo, @owner/repo@tag or @owner/repo/folder`);
  const [, owner, repo, subRaw, ref] = m;
  const sub = subRaw.replace(/^\//, '');
  if (sub.split('/').some((p) => p === '..' || p === '.')) throw new Error('a pack folder cannot use . or ..');
  return { owner, repo, sub, ref: ref || null, id: `@${owner}/${repo}${sub ? `/${sub}` : ''}`.toLowerCase() };
}

// a minimal tar reader (ustar + pax path headers): [{ path, data }] for regular files
export function untar(buf) {
  const out = [];
  let i = 0, longPath = null;
  const str = (a, b) => buf.subarray(a, b).toString('utf8').replace(/\0.*$/s, '');
  while (i + 512 <= buf.length) {
    if (buf[i] === 0) break;
    const name = str(i, i + 100), size = parseInt(str(i + 124, i + 136).trim() || '0', 8), type = String.fromCharCode(buf[i + 156] || 48), prefix = str(i + 345, i + 500);
    const data = buf.subarray(i + 512, i + 512 + size);
    if (type === 'x') { const m = /\d+ path=([^\n]*)\n/.exec(data.toString('utf8')); longPath = m ? m[1] : null; }
    else if (type === '0' || type === '\0') { out.push({ path: longPath || (prefix ? `${prefix}/${name}` : name), data: Buffer.from(data) }); longPath = null; }
    else if (type !== 'g') longPath = null;
    i += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

// the files a pack may contain, relative to its folder
const packFile = (p) => p === 'levni-pack.json' || /^props\/[a-z0-9][a-z0-9-]{0,80}\.json$/.test(p);

async function getJson(url, f) {
  const r = await f(url, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'levni-registry' } });
  if (r.status === 404) throw new Error(`not found: ${url.replace('https://api.github.com/repos/', '')}`);
  if (r.status === 403) throw new Error('GitHub rate limit reached (60 requests an hour without a token): try again later');
  if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${url}`);
  return r.json();
}

/** Fetch a pack's files from GitHub: { files: Map(path -> Buffer), commit, ref }. Only github.com is contacted. */
export async function fetchPack(spec, { fetch: f = globalThis.fetch } = {}) {
  const s = typeof spec === 'string' ? parseSpec(spec) : spec;
  const api = `https://api.github.com/repos/${s.owner}/${s.repo}`;
  let ref = s.ref;
  if (!ref) { // the newest release tag, else the default branch
    try { ref = (await getJson(`${api}/releases/latest`, f)).tag_name; } catch { ref = (await getJson(api, f)).default_branch; }
  }
  const commit = (await getJson(`${api}/commits/${encodeURIComponent(ref)}`, f)).sha;
  const files = new Map();
  const rel = (path) => { const inPack = s.sub ? (path.startsWith(`${s.sub}/`) ? path.slice(s.sub.length + 1) : null) : path; return inPack && packFile(posix.normalize(inPack)) ? inPack : null; };
  // the file list first, then only the pack's own files: a pack in a big repo never downloads the whole repo
  const tree = await getJson(`${api}/git/trees/${commit}?recursive=1`, f);
  if (!tree.truncated) {
    const want = (tree.tree || []).filter((t) => t.type === 'blob' && rel(t.path) && (t.size ?? 0) <= MAX_FILE).slice(0, MAX_PROPS + 1);
    for (let i = 0; i < want.length; i += 8) {
      await Promise.all(want.slice(i, i + 8).map(async (t) => {
        const r = await f(`https://raw.githubusercontent.com/${s.owner}/${s.repo}/${commit}/${t.path.split('/').map(encodeURIComponent).join('/')}`, { headers: { 'user-agent': 'levni-registry' } });
        if (!r.ok) throw new Error(`could not download ${t.path} (${r.status})`);
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length <= MAX_FILE) files.set(rel(t.path), buf);
      }));
    }
    return { files, commit, ref };
  }
  // a repo too big to list: the archive, read as it is
  const r = await f(`https://codeload.github.com/${s.owner}/${s.repo}/tar.gz/${commit}`, { headers: { 'user-agent': 'levni-registry' } });
  if (!r.ok) throw new Error(`could not download ${s.owner}/${s.repo} at ${commit.slice(0, 7)} (${r.status})`);
  const gz = Buffer.from(await r.arrayBuffer());
  if (gz.length > MAX_TAR) throw new Error('pack archive is larger than 25 MB: put the pack in its own repository');
  for (const { path, data } of untar(gunzipSync(gz, { maxOutputLength: MAX_TAR * 4 }))) {
    const k = rel(path.split('/').slice(1).join('/')); // drop the "<repo>-<sha>/" folder
    if (k && data.length <= MAX_FILE) files.set(k, data);
  }
  return { files, commit, ref };
}

/** Read a pack folder on this machine: Map(path -> Buffer). */
export function readLocalPack(dir) {
  const files = new Map(), root = resolve(dir);
  if (existsSync(join(root, 'levni-pack.json'))) files.set('levni-pack.json', readFileSync(join(root, 'levni-pack.json')));
  const pd = join(root, 'props');
  if (existsSync(pd)) for (const f of readdirSync(pd)) if (packFile(`props/${f}`) && statSync(join(pd, f)).size <= MAX_FILE) files.set(`props/${f}`, readFileSync(join(pd, f)));
  return files;
}

// a drawing must pass the schema and draw a real shape in every variant
async function checkProp(p) {
  const errs = validateProp(p);
  if (errs.length) return errs;
  for (const [i, v] of p.variants.entries()) {
    try {
      const { svg, used } = await compose({ elements: [{ type: 'draw', paths: v.paths, x: 600, y: 336, size: 300 }] });
      const b = used[0];
      if (/NaN|undefined|Infinity/.test(svg) || !b || !(b.w > 0 && b.h > 0)) errs.push(`variant ${i}: draws nothing usable`);
    } catch (err) { errs.push(`variant ${i}: ${err.message}`); }
  }
  return errs;
}

const readLock = () => (existsSync(lockFile()) ? JSON.parse(readFileSync(lockFile(), 'utf8')) : { lockfileVersion: 1, packs: {} });
const writeLock = (l) => writeFileSync(lockFile(), JSON.stringify({ lockfileVersion: 1, packs: Object.fromEntries(Object.entries(l.packs).sort()) }, null, 2) + '\n');
const folderOf = (id) => { const [owner, ...rest] = id.slice(1).split('/'); return join(packsDir(), owner, rest.join('__')); };

/**
 * Validate and install a pack's files. Returns { id, dir, props: [scene names], skipped: [{ name, errors }], meta }.
 * source: { id, from, ref?, commit? }
 */
export async function installPack(files, source) {
  if (!files.has('levni-pack.json')) throw new Error('not a Levni pack: no levni-pack.json in it');
  let meta;
  try { meta = JSON.parse(files.get('levni-pack.json').toString('utf8')); } catch { throw new Error('levni-pack.json is not valid JSON'); }
  const props = [], skipped = [], keep = new Map([['levni-pack.json', null]]);
  const propFiles = [...files.keys()].filter((k) => k.startsWith('props/')).slice(0, MAX_PROPS);
  if (!propFiles.length) throw new Error('the pack has no drawings in props/');
  for (const k of propFiles) {
    let p;
    try { p = JSON.parse(files.get(k).toString('utf8')); } catch { skipped.push({ name: k, errors: ['not valid JSON'] }); continue; }
    const errs = await checkProp(p);
    if (`props/${p?.name}.json` !== k) errs.push(`file name must be props/${p?.name}.json`);
    if (errs.length) { skipped.push({ name: p?.name || k, errors: errs }); continue; }
    keep.set(k, files.get(k)); props.push(packPropName(source.id, p.name));
  }
  if (!props.length) throw new Error(`no drawing in the pack passed the checks: ${skipped.map((x) => `${x.name} (${x.errors[0]})`).join(', ')}`);
  const dir = folderOf(source.id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'props'), { recursive: true });
  const installedMeta = { ...meta, id: source.id, from: source.from, ...(source.commit ? { commit: source.commit } : {}), ...(source.ref ? { ref: source.ref } : {}) };
  keep.set('levni-pack.json', Buffer.from(JSON.stringify(installedMeta, null, 2) + '\n'));
  const hashes = {};
  for (const [k, buf] of keep) { writeFileSync(join(dir, k), buf); hashes[k] = sha(buf); }
  const lock = readLock();
  lock.packs[source.id] = { from: source.from, ...(source.ref ? { ref: source.ref } : {}), ...(source.commit ? { commit: source.commit } : {}), version: meta.version || null, license: meta.license || null, files: hashes, integrity: sha(Buffer.from(JSON.stringify(Object.entries(hashes).sort()))) };
  writeLock(lock);
  return { id: source.id, dir, props, skipped, meta: installedMeta };
}

/** levni add: a GitHub pack (@owner/repo…) or a local folder. */
export async function addPack(spec, opts = {}) {
  if (String(spec).startsWith('@')) {
    const s = parseSpec(spec);
    const { files, commit, ref } = await fetchPack(s, opts);
    return installPack(files, { id: s.id, from: `github:${s.owner}/${s.repo}${s.sub ? `/${s.sub}` : ''}`, ref, commit });
  }
  const dir = resolve(spec), files = readLocalPack(dir);
  let name = 'pack';
  try { name = JSON.parse(files.get('levni-pack.json')).name || name; } catch {}
  const local = String(name).replace(/^@[^/]+\//, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  return installPack(files, { id: `@local/${local}`, from: `file:${dir}` });
}

/** Remove an installed pack and its lock entry. */
export function removePack(id) {
  const key = String(id).toLowerCase().replace(/^(@[^@]+)@.*$/, '$1'); // a trailing @ref is ignored
  const dir = folderOf(key);
  if (!existsSync(dir)) throw new Error(`${key} is not installed`);
  rmSync(dir, { recursive: true, force: true });
  const lock = readLock(); delete lock.packs[key]; writeLock(lock);
  return key;
}

/** Installed packs with their drawings and lock entries. */
export function listPacks() {
  const lock = readLock();
  return installedPacks().map(({ id, dir, meta }) => ({ id, dir, name: meta.name || id, version: meta.version || null, license: meta.license || null, author: meta.author || null, from: meta.from, commit: meta.commit || null, props: existsSync(join(dir, 'props')) ? readdirSync(join(dir, 'props')).filter((f) => f.endsWith('.json')).length : 0, locked: !!lock.packs[id] }));
}

/** Check every installed file against levni.lock.json: [{ id, file, problem }]. Empty means all files match. */
export function verifyPacks() {
  const lock = readLock(), problems = [];
  for (const { id, dir } of installedPacks()) {
    const entry = lock.packs[id];
    if (!entry) { problems.push({ id, file: null, problem: 'not in levni.lock.json' }); continue; }
    for (const [k, want] of Object.entries(entry.files)) {
      const f = join(dir, k);
      if (!existsSync(f)) problems.push({ id, file: k, problem: 'missing' });
      else if (sha(readFileSync(f)) !== want) problems.push({ id, file: k, problem: 'changed since install' });
    }
    const pd = join(dir, 'props');
    if (existsSync(pd)) for (const f of readdirSync(pd)) if (!entry.files[`props/${f}`]) problems.push({ id, file: `props/${f}`, problem: 'not in the lock' });
  }
  for (const id of Object.keys(lock.packs)) if (!existsSync(folderOf(id))) problems.push({ id, file: null, problem: 'in the lock but not installed (run levni add again)' });
  return problems;
}
