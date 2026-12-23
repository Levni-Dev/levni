// /api/draw: how many times each thing has been drawn on levni.dev/draw. Counts only: no drawing, no IP address,
// no user agent, no visitor id. POST { id: "animals/fish" } adds one and returns { n, total }; GET returns { total }.
// Table: CREATE TABLE draw_counts (id TEXT PRIMARY KEY, n INTEGER NOT NULL). The row "*" is the total.
import { PACKS } from '../../src/data/draw-packs';
import { THEMES, wordsOf } from '../../src/data/draw-words';
interface Env { JOIN_DB: D1Database }

const IDS = new Set([...PACKS.flatMap((p) => p.items.map((it) => `${p.id}/${it.id}`)), ...THEMES.flatMap((t) => wordsOf(t).map((w) => `${t.id}/${w.id}`))]);
const HOSTS = /^https:\/\/(levni\.dev|[a-z0-9-]+\.levni\.pages\.dev|levni\.pages\.dev)$/;

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const total = await env.JOIN_DB.prepare("SELECT n FROM draw_counts WHERE id = '*'").first<number>('n');
  return Response.json({ total: total ?? 0 }, { headers: { 'cache-control': 'public, max-age=15' } });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const no = (status: number) => Response.json({ ok: false }, { status, headers: { 'cache-control': 'no-store' } });
  if (!HOSTS.test(request.headers.get('origin') || '')) return no(403);
  if (Number(request.headers.get('content-length') || 0) > 200) return no(413);
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof body?.id !== 'string' || !IDS.has(body.id)) return no(400);
  const add = env.JOIN_DB.prepare('INSERT INTO draw_counts (id, n) VALUES (?1, 1) ON CONFLICT(id) DO UPDATE SET n = n + 1 RETURNING n');
  const [one, all] = await env.JOIN_DB.batch<{ n: number }>([add.bind(body.id), add.bind('*')]);
  return Response.json({ n: one.results[0].n, total: all.results[0].n }, { headers: { 'cache-control': 'no-store' } });
};
