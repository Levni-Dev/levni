// The engine as Spaces see it: one small object handed to every space's mount(root, api). Spaces never import the
// engine themselves, so a space stays one plain file and every space draws with the same fonts and Folio.
import { compose, critique, registerProps, registerFont, fontsFor, propsFor, toBlob, animateBlob, stampPng, shotScene, SHOTS, pickMark, inksFrom } from '../../../src/browser.mjs';

const propFiles = import.meta.glob('../../../library/props/*.json', { import: 'default' });
const fontUrls = import.meta.glob('../../../fonts/*.{ttf,otf}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const FONT_FILES: Record<string, string> = { grotesk: 'SpaceGrotesk-Variable.ttf', black: 'ArchivoBlack-Regular.ttf', mono: 'JetBrainsMono-Variable.ttf', pixel: 'DepartureMono-Regular.otf' };
const fonts = new Set<string>(), props = new Set<string>();
let index: { name: string; category: string; tags: string[]; aliases: string[] }[] | null = null;

/** Load the fonts and drawings a scene uses. Returns the names of drawings that do not exist. */
async function ensure(scene: any): Promise<string[]> {
  await Promise.all(fontsFor(scene).filter((n: string) => !fonts.has(n)).map(async (n: string) => {
    const u = Object.entries(fontUrls).find(([k]) => k.endsWith(FONT_FILES[n]))?.[1];
    if (u) { registerFont(n, await (await fetch(u)).arrayBuffer()); fonts.add(n); }
  }));
  const missing: string[] = [];
  await Promise.all(propsFor(scene).filter((n: string) => !props.has(n)).map(async (n: string) => {
    const load = propFiles[`../../../library/props/${n}.json`];
    if (!load) { missing.push(n); return; }
    registerProps(await load() as object); props.add(n);
  }));
  return missing;
}

export const api = {
  /** Draw a scene: { svg, notes, missing }. */
  async draw(scene: any) { const missing = await ensure(scene); const { svg, used, canvas } = await compose(scene); return { svg, notes: critique(used, canvas), missing }; },
  /** A scene as a PNG Blob (scale 1 = canvas size). */
  async png(scene: any, { scale = 1, stamp = true } = {}) {
    await ensure(scene);
    const blob = await toBlob((await compose(scene)).svg, { scale });
    return stamp ? new Blob([stampPng(new Uint8Array(await blob.arrayBuffer()), scene)], { type: 'image/png' }) : blob;
  },
  /** A looping GIF Blob of a scene with motion. */
  async gif(scene: any, opts: { frames?: number; fps?: number; width?: number; onProgress?: (d: number, n: number) => void } = {}) { await ensure(scene); return animateBlob(scene, { frames: 24, fps: 12, ...opts }); },
  /** An image URL for a scene, for an <img>: cheap, vector. Revoke it when you replace it. */
  async url(scene: any) { await ensure(scene); return URL.createObjectURL(new Blob([(await compose(scene)).svg], { type: 'image/svg+xml' })); },
  /** Save a Blob as a file. */
  save(blob: Blob, file: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  /** The Folio's index: [{ name, category, tags, aliases }]. */
  async folio() {
    if (!index) index = (await (await fetch('/props-index.json')).json()).map(([name, category, tags, variants, aliases]: any) => ({ name, category, tags, variants, aliases }));
    return index!;
  },
  /** Drawing names for some words (English or Turkish), best first. */
  async find(words: string | string[], limit = 6) { return pickMark(Array.isArray(words) ? words : [words], await api.folio(), { limit }); },
  /** A ready-made shot's scene with your fields. */
  shot: (id: string, fields: Record<string, unknown> = {}) => shotScene(id, fields),
  shots: SHOTS,
  /** Your hex colours as Levni inks, for a scene's style. */
  inks: (colors: string[]) => inksFrom(colors),
};
export type SpaceApi = typeof api;
