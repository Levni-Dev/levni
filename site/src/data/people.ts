// The people and the publisher behind Levni, for the about, team and author pages and for structured data.
// Keep this to facts that can be checked: titles and profiles as the people themselves give them.
export type Person = { slug: string; name: string; jobTitle: string; bio: string; sameAs: string[]; image?: string };

export const PEOPLE: Person[] = [
  {
    slug: 'bora',
    name: 'Bora Gökçe',
    jobTitle: 'Maker of Levni',
    bio: 'Bora Gökçe makes Levni at Ortak Alan, the Turkish publication that draws its own article covers with it. He writes the engine, directs the Folio and edits this site and its guides.',
    sameAs: ['https://github.com/BoraGkc', 'https://www.linkedin.com/in/bora-gkc/', 'https://boragokce.medium.com/', 'https://ortakalan.io/author/bora/'],
  },
];
export const MAKER = PEOPLE[0];
// the title mid-sentence: "Bora Gökçe, maker of Levni" (only the first letter drops, names keep their capitals)
export const role = (p: Person) => p.jobTitle.charAt(0).toLowerCase() + p.jobTitle.slice(1);

// Ortak Alan, the publisher (profiles as listed on ortakalan.io)
export const PUBLISHER = {
  name: 'Ortak Alan',
  url: 'https://ortakalan.io',
  logo: 'https://ortakalan.io/brand/oa-icon-text-black.png',
  sameAs: [
    'https://www.youtube.com/@ortak_alan',
    'https://www.linkedin.com/company/ortak-alan-medya/',
    'https://open.spotify.com/show/5Ltet2Efy6o3ajk63XaL41',
    'https://open.spotify.com/show/4ITDw9Z3Dz55GavEgZe4k7',
    'https://tr.pinterest.com/ortak_alan/',
  ],
  contact: 'https://ortakalan.io/iletisim/',
};

export const personUrl = (p: Person) => `https://levni.dev/authors/${p.slug}/`;
export const personId = (p: Person) => `${personUrl(p)}#person`;
// one schema.org Person node, linked to the publisher
export const personNode = (p: Person) => ({
  '@type': 'Person', '@id': personId(p), name: p.name, jobTitle: p.jobTitle, url: personUrl(p), description: p.bio,
  sameAs: p.sameAs, worksFor: { '@id': `${PUBLISHER.url}/#organization` },
});
