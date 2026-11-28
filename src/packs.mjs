// Installed Folio packs: where they live on disk and how scenes name their drawings. File-system only, no network,
// so props.mjs can read packs without loading the registry. A pack's drawings are named "@owner/repo:drawing" in scenes.
//   levni_packs/<owner>/<repo>[__<sub>]/levni-pack.json  (with "id": "@owner/repo[/sub]")
//   levni_packs/<owner>/<repo>[__<sub>]/props/*.json
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The packs folder: LEVNI_PACKS, or levni_packs/ in the working directory. */
export const packsDir = () => process.env.LEVNI_PACKS || join(process.cwd(), 'levni_packs');

/** Every installed pack: [{ id, dir, meta }]. */
export function installedPacks(root = packsDir()) {
  const out = [];
  if (!existsSync(root)) return out;
  for (const owner of readdirSync(root, { withFileTypes: true })) {
    if (!owner.isDirectory()) continue;
    for (const pack of readdirSync(join(root, owner.name), { withFileTypes: true })) {
      if (!pack.isDirectory()) continue;
      const dir = join(root, owner.name, pack.name), metaFile = join(dir, 'levni-pack.json');
      if (!existsSync(metaFile)) continue;
      try { const meta = JSON.parse(readFileSync(metaFile, 'utf8')); if (meta.id) out.push({ id: meta.id, dir, meta }); } catch { /* a broken pack is skipped */ }
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** A pack drawing's scene name: "@owner/repo:drawing", lower-case like every prop key. */
export const packPropName = (id, name) => `${id}:${name}`.toLowerCase();
