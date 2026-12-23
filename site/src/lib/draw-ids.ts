// What the /draw/ endpoints accept: known things to draw, and strokes that are only numbers.
import { COLORS, SIZES } from './draw-ink.mjs';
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

/** One pen per stroke (draw-ink.mjs), null when there are none, undefined when they are anything else. */
export function cleanPens(v: unknown, strokes: number): number[][] | null | undefined {
  if (v === undefined || v === null) return null;
  const color = (n: unknown, least: number) => Number.isInteger(n) && (n as number) >= least && (n as number) < COLORS.length;
  if (!Array.isArray(v) || v.length !== strokes) return undefined;
  return v.every((p) => Array.isArray(p) && p.length === 3 && SIZES.includes(p[0]) && color(p[1], 0) && color(p[2], -1)) ? (v as number[][]) : undefined;
}
