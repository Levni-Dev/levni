// /api/wall: the drawings people chose to add to the wall on levni.dev/draw.
// They are an open set: whoever sends one gives it away under CC0, and the page says so next to the button.
// POST { license: 'CC0-1.0', drawings: [{ item, strokes, pens, peeked }] } keeps them until someone has checked them
// (api/wall-check.ts) and returns a receipt for each. Without the license (a page from before the set was open) nothing is kept.
// GET returns the things people drew, one drawing for each and how many versions it has. ?item=<id> returns the versions of one
// thing, ?all every drawing; both newest first, 240 at a time, and &before=<id> goes on from there. Answers are kept for five minutes.
// `face` marks the version that stands for its thing on the big wall. It is set by hand after a check (tools/draw-wall.mjs), once
// a thing has five versions, so the wall changes slowly and never because of one drawing. DELETE { receipts: [{ id, receipt }] } removes your own.
// Kept with a drawing: what it is, its strokes and pens, the day. No name, IP address, user agent or visitor id.
// CREATE TABLE draw_wall (id INTEGER PRIMARY KEY AUTOINCREMENT, item TEXT NOT NULL, strokes TEXT NOT NULL,
//   peeked INTEGER NOT NULL DEFAULT 0, status INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL, receipt TEXT NOT NULL, pens TEXT, license TEXT,
//   face INTEGER NOT NULL DEFAULT 0);
// CREATE INDEX draw_wall_status ON draw_wall (status, id);  -- status: 0 waiting, 1 on the wall
import { OURS, WALL_IDS, cleanPens, cleanStrokes } from '../../src/lib/draw-ids';
interface Env { JOIN_DB: D1Database }

const LICENSE = 'CC0-1.0';
const PAGE = 240;
const MOST_WAITING = 5000; // a flood fills the queue, not the database
const say = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

async function read(request: Request): Promise<any> {
  if (!OURS.test(request.headers.get('origin') || '')) return null;
  const text = await request.text();
  if (text.length > 120_000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

type Row = { id: number; item: string; strokes: string; pens: string | null; n?: number; face?: number };
const drawing = ({ strokes, pens, ...r }: Row) => ({ ...r, strokes: JSON.parse(strokes), ...(pens ? { pens: JSON.parse(pens) } : {}) });

export const onRequestGet: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  const q = new URL(request.url).searchParams, item = q.get('item'), before = Number(q.get('before') ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1 || (item !== null && !WALL_IDS.has(item))) return say({ ok: false }, 400);
  const list = item !== null || q.has('all');
  const kept = typeof caches === 'undefined' ? undefined : (caches as unknown as { default: Cache }).default;
  const name = `https://levni.dev/api/wall?v=2&${list ? `item=${encodeURIComponent(item ?? '')}&before=${before}` : 'things'}`;
  const hit = await kept?.match(name);
  if (hit) return hit;
  let data: object;
  if (list) {
    const { results } = await env.JOIN_DB.prepare('SELECT id, item, strokes, pens FROM draw_wall WHERE status = 1 AND license = ?1 AND id < ?2 AND (?3 IS NULL OR item = ?3) ORDER BY id DESC LIMIT ?4').bind(LICENSE, before, item, PAGE).all<Row>();
    data = { license: LICENSE, more: results.length === PAGE, drawings: results.map(drawing) };
  } else {
    const { results } = await env.JOIN_DB.prepare('SELECT id, item, strokes, pens, face, n FROM (SELECT *, COUNT(*) OVER (PARTITION BY item) AS n, ROW_NUMBER() OVER (PARTITION BY item ORDER BY face DESC, id DESC) AS place FROM draw_wall WHERE status = 1 AND license = ?1) WHERE place = 1 ORDER BY n DESC, id DESC LIMIT ?2').bind(LICENSE, PAGE).all<Row>();
    const total = await env.JOIN_DB.prepare('SELECT COUNT(*) AS n FROM draw_wall WHERE status = 1 AND license = ?1').bind(LICENSE).first<number>('n');
    data = { license: LICENSE, total: total ?? 0, things: results.map(drawing) };
  }
  const answer = Response.json(data, { headers: { 'cache-control': 'public, max-age=300' } });
  if (kept) waitUntil(kept.put(name, answer.clone()));
  return answer;
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await read(request), list = body?.drawings;
  if (!Array.isArray(list) || !list.length || list.length > 12) return say({ ok: false }, 400);
  if (body.license !== LICENSE) return say({ ok: false, code: 'license' }, 409);
  const good = list.map((d) => { const strokes = cleanStrokes(d?.strokes); return { item: d?.item, strokes, pens: cleanPens(d?.pens, strokes?.length ?? 0), peeked: d?.peeked ? 1 : 0, receipt: crypto.randomUUID() }; });
  if (good.some((d) => !d.strokes || d.pens === undefined || !WALL_IDS.has(d.item))) return say({ ok: false }, 400);
  const waiting = await env.JOIN_DB.prepare('SELECT COUNT(*) AS n FROM draw_wall WHERE status = 0').first<number>('n');
  if ((waiting ?? 0) >= MOST_WAITING) return say({ ok: false, code: 'full' }, 503);
  const day = new Date().toISOString().slice(0, 10);
  const add = env.JOIN_DB.prepare('INSERT INTO draw_wall (item, strokes, peeked, day, receipt, pens, license) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) RETURNING id');
  const rows = await env.JOIN_DB.batch<{ id: number }>(good.map((d) => add.bind(d.item, JSON.stringify(d.strokes), d.peeked, day, d.receipt, d.pens && JSON.stringify(d.pens), LICENSE)));
  return say({ ok: true, receipts: good.map((d, i) => ({ item: d.item, id: rows[i].results[0].id, receipt: d.receipt })) });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  const list = (await read(request))?.receipts;
  if (!Array.isArray(list) || !list.length || list.length > 100) return say({ ok: false }, 400);
  if (!list.every((r) => Number.isInteger(r?.id) && typeof r?.receipt === 'string')) return say({ ok: false }, 400);
  const drop = env.JOIN_DB.prepare('DELETE FROM draw_wall WHERE id = ?1 AND receipt = ?2');
  await env.JOIN_DB.batch(list.map((r) => drop.bind(r.id, r.receipt)));
  return say({ ok: true });
};
