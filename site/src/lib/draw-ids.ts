// What the /draw/ endpoints accept: known things to draw, and strokes that are only numbers.
import { PACKS } from '../data/draw-packs';
import { THEMES, wordsOf } from '../data/draw-words';

export const IDS = new Set([...PACKS.flatMap((p) => p.items.map((it) => `${p.id}/${it.id}`)), ...THEMES.flatMap((t) => wordsOf(t).map((w) => `${t.id}/${w.id}`))]);
/** "My city" stays off the wall: without the city's name its drawings say nothing, and we do not ask for it. */
export const WALL_IDS = new Set([...IDS].filter((id) => !PACKS.some((p) => p.place && id.startsWith(`${p.id}/`))));
export const OURS = /^https:\/\/(levni\.dev|[a-z0-9-]+\.levni\.pages\.dev|levni\.pages\.dev)$/;

/** Strokes as [[x, y], …] in a 0–1000 box, or null if they are anything else. */
export function cleanStrokes(v: unknown): number[][][] | null {
  if (!Array.isArray(v) || !v.length || v.length > 40) return null;
  let points = 0;
  for (const s of v) {
    if (!Array.isArray(s) || !s.length || (points += s.length) > 1500) return null;
    if (!s.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000))) return null;
  }
  return v as number[][][];
}
