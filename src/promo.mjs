// levni promo: a short moving promo from a website or a brand, in one command.
//   levni promo https://example.com promo.gif        reads the name, line and colours from that one page
//   levni promo brand.json promo.mp4 --format story  or from a brand spec ({ brand: { name, tagline, inks, mark, url } })
// The brand is resolved like a brand kit (brandkit.mjs: a mark picked from the name and line, inks in roles), then five
// shots play as one reel: the mark and the name, the line typed out, the brand's words, its inks, and where to go.
import { readFileSync } from 'node:fs';
import { brandFromUrl, resolveBrand } from './brandkit.mjs';
import { shotScene } from './shots.mjs';
import { renderReel } from './reel.mjs';

const lum = (hex) => { const n = parseInt(String(hex || '').replace('#', ''), 16); return Number.isFinite(n) ? (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 : 0.5; };
// a brand file often gives a bare host ("kumru.coffee"), the way brand boards do; read it as https
const hostOf = (url) => { if (!url) return ''; try { return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`).host.replace(/^www\./, ''); } catch { return ''; } };
const DANGLING = new Set(['a', 'an', 'the', 'at', 'and', 'of', 'to', 'in', 'on', 'for', 'with', 'by', 'or', 've', 'ile', 'bir', 'için']);
// a line cut at a word, never ending on "at the" or "and"
const shortLine = (s, n) => {
  s = String(s || '').trim();
  if (s.length <= n) return s;
  const words = s.slice(0, n).split(/\s+/).slice(0, -1);
  while (words.length > 1 && DANGLING.has(words[words.length - 1].toLowerCase().replace(/[^\p{L}]/gu, ''))) words.pop();
  return `${words.join(' ').replace(/[\s,.;:—-]+$/, '')}…`;
};

/** A brand from a URL, a brand.json path, a brand object, or a bare name. Returns the resolved brand (brandkit.mjs) plus its source. */
export async function promoBrand(input, { fetchImpl } = {}) {
  let spec;
  if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
    const found = await brandFromUrl(input, fetchImpl ? { fetchImpl } : {});
    spec = { brand: { ...found, url: input } };
  } else if (typeof input === 'string' && /\.json$/i.test(input)) spec = JSON.parse(readFileSync(input, 'utf8'));
  else if (typeof input === 'string') spec = { brand: { name: input } };
  else spec = input?.brand ? input : { brand: input };
  const r = resolveBrand(spec);
  return { ...r.brand, inputInks: r.inputInks, style: r.style, explicitWords: Array.isArray(spec.brand?.words) && spec.brand.words.length > 0,
    // a palette card only for real colours: given, or read from the page (not a seeded guess)
    realInks: Array.isArray(spec.brand?.inks) && spec.brand.inks.length >= 2 && spec.brand?.source?.inks !== 'seeded', url: spec.brand?.url || r.brand.url || null, source: spec.brand?.source || null };
}

/**
 * The promo as a reel spec: five clips of the brand's shots, in its inks.
 * opts: format ('square' | 'story' | 'youtube' | …), look (a looks.mjs id), cta (the last words, default the site's host),
 * fps (20), transition ('push').
 */
export function promoReel(b, { format = 'square', look, cta, fps = 20, transition = 'push' } = {}) {
  const host = hostOf(b.url);
  // the opening line: the tagline's first clause, short enough to read big
  const first = String(b.tagline || '').split(/\s+[—–-]\s+|[,.;:!?]\s/)[0].trim();
  const line = shortLine(first || b.name, 34);
  const sub = shortLine(b.tagline, 40);
  // the brand kit's colour map (house colour name -> this brand's hex), so every shot speaks the brand's inks
  const style = b.style || {};
  const HOUSE_HEX = { '#4B2FD6': 'blue', '#D6E521': 'mustard', '#E8E2FF': 'tone', '#14122B': 'ink', '#F6EFE3': 'paper' }; // a few shots name Levni's own hexes
  const clip = (id, fields, seconds) => {
    let scene = shotScene(id, { mark: b.mark, ...fields, format });
    if (id !== 'palette-rise') scene = JSON.parse(JSON.stringify(scene).replace(/"(#[0-9A-Fa-f]{6})"/g, (m, h) => (HOUSE_HEX[h.toUpperCase()] ? `"${HOUSE_HEX[h.toUpperCase()]}"` : m)));
    scene.style = { ...style };
    return { scene: look ? { ...scene, look } : scene, seconds };
  };
  const clips = [
    clip('logo-sting', { title: b.name, subtitle: host || shortLine(b.tagline, 32) || ' ' }, 3), // ' ': no line rather than the shot's sample
    clip('typed-headline', { title: line, subtitle: b.name, kicker: host || b.name }, 2.6),
  ];
  const words = (b.words || []).slice(0, 4).map((w) => w.charAt(0) + w.slice(1).toLowerCase());
  if (b.explicitWords && words.length >= 2) clips.push(clip('list-stagger', { title: b.name, kicker: 'In short', items: words }, 2.6));
  const inks = (b.inks || []).slice(0, 4).filter((h) => lum(h) < 0.9); // the paper colour would vanish on its own ground
  if (b.realInks && inks.length >= 2 && !look) clips.push(clip('palette-rise', { title: `${b.name} inks`, inks }, 2));
  const end = clip('cta-pop', { title: cta ? shortLine(cta, 26) : host ? shortLine(host, 26) : b.name, subtitle: sub || b.name, kicker: b.name, cta: host ? 'Visit →' : 'levni.dev →' }, 2.8);
  // light words on a light accent do not read: put the last card on the brand's deep colour instead
  if (lum(style.coral) > 0.55 && end.scene.background === 'coral') end.scene.background = 'blue';
  clips.push(end);
  return { format, fps, transition, transitionSeconds: 0.35, clips };
}

/** Render a promo to .gif, .webp or .mp4. Returns { brand, reel, ...renderReel result }. */
export async function renderPromo(input, out, opts = {}) {
  const brand = await promoBrand(input, opts);
  const reel = promoReel(brand, opts);
  if (opts.width) reel.width = opts.width;
  const r = await renderReel(reel, out, opts);
  return { brand, reel, ...r };
}
