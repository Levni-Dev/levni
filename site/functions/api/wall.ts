// /api/wall: the drawings people chose to add to the wall on levni.dev/draw.
// POST { drawings: [{ item, strokes, peeked }] } keeps them until someone has checked them (api/wall-check.ts) and returns
// a receipt for each. GET returns the checked ones, newest first. DELETE { receipts: [{ id, receipt }] } removes your own.
// Kept with a drawing: what it is, its strokes, the day. No name, IP address, user agent or visitor id.
// CREATE TABLE draw_wall (id INTEGER PRIMARY KEY AUTOINCREMENT, item TEXT NOT NULL, strokes TEXT NOT NULL,
//   peeked INTEGER NOT NULL DEFAULT 0, status INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL, receipt TEXT NOT NULL);
// CREATE INDEX draw_wall_status ON draw_wall (status, id);  -- status: 0 waiting, 1 on the wall
import { OURS, WALL_IDS, cleanStrokes } from '../../src/lib/draw-ids';
interface Env { JOIN_DB: D1Database }

const MOST_WAITING = 5000; // a flood fills the queue, not the database
const say = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

async function read(request: Request): Promise<any> {
  if (!OURS.test(request.headers.get('origin') || '')) return null;
  const text = await request.text();
  if (text.length > 120_000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { results } = await env.JOIN_DB.prepare('SELECT id, item, strokes FROM draw_wall WHERE status = 1 ORDER BY id DESC LIMIT 240').all<{ id: number; item: string; strokes: string }>();
  const total = await env.JOIN_DB.prepare('SELECT COUNT(*) AS n FROM draw_wall WHERE status = 1').first<number>('n');
  return Response.json({ total: total ?? 0, drawings: results.map((r) => ({ id: r.id, item: r.item, strokes: JSON.parse(r.strokes) })) }, { headers: { 'cache-control': 'public, max-age=30' } });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const list = (await read(request))?.drawings;
  if (!Array.isArray(list) || !list.length || list.length > 12) return say({ ok: false }, 400);
  const good = list.map((d) => ({ item: d?.item, strokes: cleanStrokes(d?.strokes), peeked: d?.peeked ? 1 : 0, receipt: crypto.randomUUID() }));
  if (good.some((d) => !d.strokes || !WALL_IDS.has(d.item))) return say({ ok: false }, 400);
  const waiting = await env.JOIN_DB.prepare('SELECT COUNT(*) AS n FROM draw_wall WHERE status = 0').first<number>('n');
  if ((waiting ?? 0) >= MOST_WAITING) return say({ ok: false, code: 'full' }, 503);
  const day = new Date().toISOString().slice(0, 10);
  const add = env.JOIN_DB.prepare('INSERT INTO draw_wall (item, strokes, peeked, day, receipt) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING id');
  const rows = await env.JOIN_DB.batch<{ id: number }>(good.map((d) => add.bind(d.item, JSON.stringify(d.strokes), d.peeked, day, d.receipt)));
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
