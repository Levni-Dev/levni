// /library.txt: every drawing in the Folio, one line each, for answer engines and agents ("is there a cat?").
// name | shelf | search words (English and Turkish) | page. The JSON form is /props-index.json.
import props from '../data/props.json';
import CATEGORIES from '../data/categories.json';

const CATS = CATEGORIES as Record<string, string>;
type P = { name: string; category: string; tags: string[]; variants: string[] };

export const GET = () => {
  const all = props as P[];
  const head = [
    '# The Levni Folio',
    '',
    `${all.length} hand-inked drawings, free under CC BY 4.0 (credit "drawings by Ortak Alan"). Each line: name | shelf | variants | search words | page.`,
    'Place one in a Levni scene by name: { "type": "prop", "name": "<name>" }. Search them at https://levni.dev/library/.',
    '',
  ];
  const lines = all.map((p) => `${p.name} | ${CATS[p.category] || p.category} | ${p.variants.length} | ${p.tags.join(', ')} | https://levni.dev/library/${p.name}/`);
  return new Response(head.concat(lines).join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
