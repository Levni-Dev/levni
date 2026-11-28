// Folio drawings for the in-browser engine. All 1,628 drawing files used to be bundled as one JS chunk each
// (import.meta.glob), which filled the deploy with ~1,700 tiny files. Now the build writes them into SHARDS
// static JSON files (/props-data/<n>.json, see pages/props-data/[shard].json.ts), and the browser fetches the
// one shard a drawing lives in, once per page; the HTTP cache keeps it across pages.
export const SHARDS = 32;
export function shardOf(name: string) {
  let h = 5381;
  for (let i = 0; i < name.length; i++) h = ((h * 33) ^ name.charCodeAt(i)) >>> 0;
  return h % SHARDS;
}
// the build id in the URL: a deploy that adds drawings gets new shard URLs, so a cached old shard is never used
// with new code (the files are cached for a year, see public/_headers)
declare const __LEVNI_BUILD__: string;
const BUILD = typeof __LEVNI_BUILD__ === 'string' ? __LEVNI_BUILD__ : 'dev';
const shards = new Map<number, Promise<Record<string, unknown>>>();
/** The drawing's JSON (as in library/props/<name>.json), or null when the Folio has no such drawing or the shard
 *  could not be loaded (a failed load is not cached, so the next call tries again). Never throws. */
export async function loadProp(name: string): Promise<any | null> {
  if (!/^[a-z0-9-]+$/.test(name)) return null;
  const n = shardOf(name);
  if (!shards.has(n)) {
    const p = fetch(`/props-data/${n}.json?v=${BUILD}`).then((r) => {
      if (!r.ok) throw new Error(`props-data ${n}: ${r.status}`);
      return r.json();
    });
    shards.set(n, p);
    p.catch(() => shards.delete(n));
  }
  try {
    const all = await shards.get(n)!;
    return all[name] ?? null;
  } catch {
    return null;
  }
}
