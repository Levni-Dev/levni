// /api/wall-check: what /draw/check/ uses to look through waiting drawings before they go on the wall.
// Closed until the secret DRAW_CHECK_KEY (20 characters or more) is set on the Pages project.
// GET returns the oldest 60 waiting; POST { yes: [id], no: [id] } puts them on the wall or deletes them.
import { OURS } from '../../src/lib/draw-ids';
interface Env { JOIN_DB: D1Database; DRAW_CHECK_KEY?: string }

const say = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
/** null when the key is right, otherwise the answer to send. Compares hashes in constant time. */
async function shut(request: Request, env: Env): Promise<Response | null> {
  if (!env.DRAW_CHECK_KEY || env.DRAW_CHECK_KEY.length < 20) return say({ ok: false, code: 'closed' }, 503);
  const [a, b] = await Promise.all([hash(env.DRAW_CHECK_KEY), hash((request.headers.get('authorization') || '').replace(/^Bearer /, ''))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff ? say({ ok: false, code: 'key' }, 401) : null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const no = await shut(request, env);
  if (no) return no;
  const { results } = await env.JOIN_DB.prepare('SELECT id, item, strokes, pens FROM draw_wall WHERE status = 0 ORDER BY id LIMIT 60').all<{ id: number; item: string; strokes: string; pens: string | null }>();
  const waiting = await env.JOIN_DB.prepare('SELECT COUNT(*) AS n FROM draw_wall WHERE status = 0').first<number>('n');
  return say({ ok: true, waiting, drawings: results.map((r) => ({ ...r, strokes: JSON.parse(r.strokes), pens: r.pens ? JSON.parse(r.pens) : undefined })) });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const no = await shut(request, env);
  if (no) return no;
  if (!OURS.test(request.headers.get('origin') || '')) return say({ ok: false }, 403);
  const body = (await request.json().catch(() => null)) as { yes?: unknown; no?: unknown } | null;
  const ids = (v: unknown) => (Array.isArray(v) && v.length <= 60 && v.every(Number.isInteger) ? (v as number[]) : null);
  const yes = ids(body?.yes), out = ids(body?.no);
  if (!yes || !out || !(yes.length + out.length)) return say({ ok: false }, 400);
  await env.JOIN_DB.batch([
    ...yes.map((id) => env.JOIN_DB.prepare('UPDATE draw_wall SET status = 1 WHERE id = ?1').bind(id)),
    ...out.map((id) => env.JOIN_DB.prepare('DELETE FROM draw_wall WHERE id = ?1').bind(id)),
  ]);
  return say({ ok: true });
};
