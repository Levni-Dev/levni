import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import levniBrowser from '../src/browser/vite.mjs';
import llmsFull from './scripts/llms-full.mjs';
import blogImages from './scripts/blog-images.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

// lastmod per post: `updated`, else `date`, from the frontmatter of each blog post
const lastmod = new Map();
for (const f of readdirSync('./src/content/blog').filter((n) => n.endsWith('.md'))) {
  const fm = readFileSync(`./src/content/blog/${f}`, 'utf8').split('---')[1] ?? '';
  const pick = (k) => fm.match(new RegExp(`^${k}: *(\\S+)`, 'm'))?.[1];
  const d = pick('updated') ?? pick('date');
  if (d && !/^draft: *true/m.test(fm)) lastmod.set(`https://levni.dev/blog/${f.replace(/\.md$/, '')}/`, new Date(d).toISOString());
}

// drawing pages in the sitemap: every variant as an image (Google Images), and the date the drawing last changed
// (from one git log; left out on a shallow clone, where every drawing would get the same date)
const props = JSON.parse(readFileSync('./src/data/props.json', 'utf8'));
const propByUrl = new Map(props.map((p) => [`https://levni.dev/library/${p.name}/`, p]));
const propDates = new Map();
try {
  if (execSync('git rev-parse --is-shallow-repository', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() !== 'true') {
    let day = '';
    for (const line of execSync("git log --format=@%cI --name-only -- ':/library/props'", { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')) {
      if (line.startsWith('@')) { day = line.slice(1); continue; }
      const m = /^library\/props\/(.+)\.json$/.exec(line.trim());
      if (m && day && !propDates.has(m[1])) propDates.set(m[1], new Date(day).toISOString()); // newest first: the first date seen is the last change
    }
  }
} catch { /* no git history: no dates */ }
const human = (n) => n.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

// Guard: the in-browser engine loads drawings from /props-data/ shards (src/lib/props-data.ts). Globbing
// library/props/*.json in site code bundles every drawing as its own JS file (~1,700 files), so the build stops.
{
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const hits = walk('./src').filter((f) => /\.(astro|ts|mjs|js)$/.test(f) && /import\.meta\.glob\([^)]*library\/props\/\*\.json/.test(readFileSync(f, 'utf8')));
  if (hits.length) throw new Error(`Load drawings with loadProp() from src/lib/props-data.ts, not import.meta.glob of library/props: ${hits.join(', ')}`);
}

// Static site for Cloudflare Pages: build command `npm run build`, output directory `dist`, root directory `site`.
export default defineConfig({
  site: 'https://levni.dev',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/embed/') && !/\/draw\/(check\/)?$/.test(page), // the iframe demo is not a page of its own; /draw/ and its check page are noindex
      serialize(item) {
        const m = lastmod.get(item.url);
        if (m) item.lastmod = m;
        const p = propByUrl.get(item.url);
        if (p) {
          if (propDates.has(p.name)) item.lastmod = propDates.get(p.name);
          item.img = p.variants.map((note, i) => ({ url: `https://levni.dev/props-svg/${p.name}-${i}.svg`, title: `${human(p.name)} illustration${p.variants.length > 1 ? `, variant ${i}` : ''}`, caption: note }));
        }
        return item;
      },
    }),
    llmsFull(), // dist/llms-full.txt from the built docs pages
    blogImages(), // blog images: real width and height, lazy, a 720 px srcset
  ],
  // shared CSS goes to cacheable files (it used to be inlined into every page: ~28 KB times 1,700 pages); tiny sheets stay inline
  build: { inlineStylesheets: 'auto' },
  // plain <pre> blocks styled by the site (no Shiki theme, no extra CSS)
  markdown: { syntaxHighlight: false },
  // /banner/ runs Levni itself in the browser: the plugin swaps node:fs, sharp and friends for small shims
  // __LEVNI_BUILD__: a per-build id for cache-busting URLs that are not hashed (lib/props-data.ts)
  vite: { plugins: [levniBrowser()], server: { fs: { allow: ['..'] } }, define: { __LEVNI_BUILD__: JSON.stringify(Date.now().toString(36)) } },
});
