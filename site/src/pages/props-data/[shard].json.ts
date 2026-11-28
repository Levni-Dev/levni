// Static shards of the Folio for the in-browser engine (see lib/props-data.ts): /props-data/0.json … /31.json,
// each a { name: drawing } map, written at build time from library/props/*.json.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHARDS, shardOf } from '../../lib/props-data';

const DIR = join(process.cwd(), '..', 'library', 'props');
export function getStaticPaths() {
  return Array.from({ length: SHARDS }, (_, n) => ({ params: { shard: String(n) } }));
}
export function GET({ params }: { params: { shard: string } }) {
  const n = Number(params.shard), out: Record<string, unknown> = {};
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
    const name = f.slice(0, -5);
    if (shardOf(name) === n) out[name] = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
