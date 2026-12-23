// What the icon pages (/hand-drawn-icons/, /ai-agent-icons/, /developer-icons/) share: questions and search data.
import { SITE } from '../site';

export const iconFaq = [
  { q: 'Are the icons free for commercial work?', a: 'Yes. They are CC BY 4.0: use them in apps, sites, slides and print, paid work included, and credit “drawings by Ortak Alan” somewhere people can find it.' },
  { q: 'Are they really drawn by hand?', a: 'They are drawn to look like ink on paper, but not on paper. A person decides what to draw and how it should read, and an AI agent helps write many of the lines as vector paths. No image model is used.' },
  { q: 'How do I put one on a website?', a: 'Download the SVG and use it like any picture: <img src="icon.svg" width="64" alt="">. It stays sharp at every size.' },
  { q: 'The lines look different in my design app. Why?', a: 'The rough edge is an SVG filter inside the file. Browsers draw it; some design apps leave it out and show clean lines instead.' },
];

export const iconJsonld = (path: string, title: string, description: string, faq: { q: string; a: string }[]) => [
  { '@type': 'CollectionPage', name: title, url: `${SITE.url}${path}`, description, license: 'https://creativecommons.org/licenses/by/4.0/', isPartOf: { '@type': 'WebSite', url: `${SITE.url}/` } },
  { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Library', item: `${SITE.url}/library/` },
    { '@type': 'ListItem', position: 2, name: title, item: `${SITE.url}${path}` },
  ] },
  { '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
];
