// Looks: the same scene drawn in another illustration language. A look is data: a palette (inks over the house colour
// names, like a style pack), the line (weight, colour, hand-inked or clean) and what happens to fills (kept, dotted
// as a halftone, one second ink slipped off the line, no outline, white with one accent). It works on every drawing,
// every Folio prop and every scene, because it changes how paths are inked, not which paths there are.
//   { "look": "halftone", "elements": [ … ] }
// Each look is also its own skill in levni-skills, and the critic reports colours that are not in the look.

// the house colours a scene names, and their hex (compose.mjs COLORS) for reading how light a fill is
const HOUSE = { paper: '#F4F2EC', white: '#FBFAF6', ink: '#0A3FB0', blue: '#0B57D0', coral: '#F2603F', green: '#1E783F', mustard: '#F2C230', dark: '#14181F', tone: '#7FA6F2', 'tone-coral': '#FFB49A', 'tone-green': '#86C796', 'tone-mustard': '#FFE08A' };
const LIGHT = new Set(['paper', 'white']);
const lum = (hex) => { const n = parseInt(String(hex).replace('#', ''), 16); if (!Number.isFinite(n)) return 0.5; return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
const warm = (name) => ['coral', 'mustard', 'tone-coral', 'tone-mustard'].includes(name);

export const LOOKS = {
  halftone: {
    label: 'Halftone', text: 'Black line on warm paper, every colour turned into a field of halftone dots. No colour at all.',
    inks: { paper: '#F2ECDF', white: '#FAF6EE', ink: '#1A1A1A', blue: '#3A3A3A', coral: '#5A5A5A', green: '#4A4A4A', mustard: '#8A8A8A', dark: '#1A1A1A', tone: '#B5B5B5', 'tone-coral': '#C4C4C4', 'tone-mustard': '#D2D2D2', 'tone-green': '#BDBDBD' },
    line: { weight: 0.8, color: 'ink' }, fill: 'halftone', grounds: 'halftone', background: 'paper',
  },
  'one-line': {
    label: 'One line', text: 'A thin continuous black line, with two flat colour patches slipped out of register behind it.',
    inks: { ink: '#161616', blue: '#161616', coral: '#F07A5C', tone: '#8FA2F0', paper: '#FBF8F2', white: '#FFFFFF' },
    line: { weight: 0.5, color: 'ink', hand: false }, fill: 'patches', slip: [6, 5], grounds: 'soft', background: 'paper',
  },
  marker: {
    label: 'Marker', text: 'A fat black marker line and a single mint second ink, printed a little off the line.',
    inks: { ink: '#141414', blue: '#141414', green: '#7FD1B9', 'tone-green': '#BFE8DA', paper: '#FBFAF6', white: '#FFFFFF' },
    line: { weight: 1.9, color: 'ink' }, fill: 'single', fillInk: 'green', slip: [-5, 4], background: 'white',
  },
  cutout: {
    label: 'Cut-out', text: 'Flat paper shapes with no outlines in denim, leaf, sun and tomato, held together by solid black.',
    inks: { blue: '#2F4B8A', ink: '#111111', dark: '#111111', green: '#4E9A4A', mustard: '#F2B632', coral: '#E2492F', tone: '#9DB2DE', 'tone-coral': '#F3A08C', 'tone-mustard': '#F8D98A', 'tone-green': '#A9D39F', paper: '#F7F1E6' },
    line: { weight: 1 }, fill: 'noline', darkFill: 'ink', background: 'paper',
  },
  airy: {
    label: 'Airy line', text: 'One thin indigo line around white shapes, with a little coral as the only colour.',
    inks: { blue: '#3B3FB6', ink: '#3B3FB6', coral: '#F2795A', paper: '#FFFFFF', white: '#FFFFFF' },
    line: { weight: 0.5, color: 'blue', hand: false }, fill: 'accent', accent: ['coral', 'tone-coral'], grounds: 'soft', background: 'white',
  },
  stamp: {
    label: 'Stamp', text: 'A two-ink screen print: terracotta and dark brown on cream, with a heavy line.',
    inks: { paper: '#F3E6CF', white: '#F8EEDC', ink: '#3B2418', blue: '#3B2418', dark: '#3B2418', green: '#3B2418', coral: '#C75A34', mustard: '#C75A34', tone: '#E2BE98', 'tone-coral': '#E2BE98', 'tone-mustard': '#E2BE98', 'tone-green': '#E2BE98' },
    line: { weight: 1.35, color: 'ink' }, fill: 'flat', background: 'paper',
  },
  mono: {
    label: 'Mono ramp', text: 'Every colour mapped onto one green ramp, from mint to forest, with a dark green line.',
    inks: { ink: '#12301F', dark: '#12301F', blue: '#1F4D3A', green: '#2F6B4C', coral: '#3E8A5F', mustard: '#7CC49A', tone: '#B9E3C8', 'tone-coral': '#CFEBD8', 'tone-mustard': '#DDF2E4', 'tone-green': '#B9E3C8', paper: '#F1F7F2', white: '#FAFDFB' },
    line: { weight: 0.9, color: 'ink' }, fill: 'flat', background: 'paper',
  },
};
export const LOOK_IDS = Object.keys(LOOKS);

/** The scene with its look's defaults: style (your own style object wins key by key), background, hand. */
export function withLook(spec) {
  const L = LOOKS[spec?.look];
  if (!L) return spec;
  const style = typeof spec.style === 'object' && spec.style ? { ...L.inks, ...spec.style } : spec.style && spec.style !== 'riso' ? spec.style : L.inks;
  const SOFT = { coral: 'tone-coral', blue: 'tone', mustard: 'tone-mustard', green: 'tone-green', ink: 'tone', dark: 'tone' };
  const ground = (col) => {
    if (typeof col !== 'string' || LIGHT.has(col)) return col;
    if (L.grounds === 'soft') return SOFT[col] || col;
    if (L.grounds === 'halftone') { const d = Math.min(0.9, Math.max(0.1, 1 - lum(HOUSE[col] || col))); return `url(#lk-hc-${Math.max(1, Math.min(9, Math.round(d * 10)))})`; }
    return col;
  };
  const elements = L.grounds && Array.isArray(spec.elements) ? spec.elements.map((e) => (e && e.type !== 'type' && e.type !== 'prop' && e.type !== 'draw' && typeof e.color === 'string' ? { ...e, color: ground(e.color) } : e)) : spec.elements;
  return { ...spec, style, elements, background: spec.background ?? L.background, hand: spec.hand ?? L.line.hand ?? spec.hand };
}

/** Colours a look cannot reprint: raw hex values in the scene's elements and drawn paths. One note per colour. */
export function offPalette(spec) {
  const L = LOOKS[spec?.look];
  if (!L) return [];
  const found = new Set();
  const visit = (v) => { if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) found.add(v.toUpperCase()); else if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'style' && k !== 'credits') visit(x); };
  visit(spec.elements);
  const allowed = new Set(Object.values(L.inks).map((h) => h.toUpperCase()));
  return [...found].filter((h) => !allowed.has(h)).slice(0, 3).map((h) => `colour ${h} is outside the ${L.label} look: name a house colour (ink, blue, coral…) so the look can reprint it`);
}

/** The halftone patterns a look needs, as SVG defs. */
export function lookDefs(spec) {
  if (LOOKS[spec?.look]?.fill !== 'halftone') return '';
  const dots = (d) => { const r = (0.25 + 0.95 * Math.sqrt(d)).toFixed(2); return `<pattern id="lk-ht-${Math.round(d * 10)}" patternUnits="userSpaceOnUse" width="3.4" height="3.4" patternTransform="rotate(45)"><circle cx="1.7" cy="1.7" r="${r}" fill="#1A1A1A"/></pattern>`; };
  // the same screen at canvas scale, for the scene's own shapes (a drawing's box is scaled about 3x)
  const big = (d) => { const r = (0.9 + 3.2 * Math.sqrt(d)).toFixed(2); return `<pattern id="lk-hc-${Math.round(d * 10)}" patternUnits="userSpaceOnUse" width="11" height="11" patternTransform="rotate(45)"><circle cx="5.5" cy="5.5" r="${r}" fill="#1A1A1A"/></pattern>`; };
  return `<defs>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => dots(k / 10) + big(k / 10)).join('')}</defs>`;
}

/** One drawn element (type "draw", props are already drawn elements here) in the look. */
export function applyLook(e, lookId) {
  const L = LOOKS[lookId];
  if (!L || e.type !== 'draw' || !Array.isArray(e.paths)) return e;
  const paths = e.paths.map((p0) => {
    const p = { ...p0 };
    const hasFill = p.fill && p.fill !== 'none';
    if (p.stroke !== 'none') { p.weight = (p.weight ?? 10) * (L.line.weight ?? 1); if (L.line.color && (p.stroke == null || p.stroke === 'ink' || !LIGHT.has(p.stroke))) p.stroke = L.line.color; }
    if (hasFill) {
      const f = p.fill, light = LIGHT.has(f);
      if (L.fill === 'halftone' && !light) { const d = Math.min(0.9, Math.max(0.1, 1 - lum(HOUSE[f] || f))); p.fill = `url(#lk-ht-${Math.max(1, Math.min(9, Math.round(d * 10)))})`; }
      else if (L.fill === 'patches' && !light) { p.fill = warm(f) ? 'coral' : 'tone'; p.slip = L.slip; }
      else if (L.fill === 'single' && !light) { p.fill = lum(HOUSE[f] || f) > 0.8 ? 'paper' : L.fillInk; p.slip = L.slip; }
      else if (L.fill === 'accent' && !light) p.fill = L.accent.includes(f) ? f : 'white';
      else if (L.fill === 'noline') { if (L.darkFill && (f === 'blue' || f === 'ink' || f === 'dark')) p.fill = L.darkFill; p.stroke = 'none'; }
    }
    return p;
  });
  // a slipped fill needs its outline on top, so the line reads over the offset colour
  return { ...e, paths, ...(L.fill === 'noline' && e.shadow ? { shadow: false } : {}) };
}
