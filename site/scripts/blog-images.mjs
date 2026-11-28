// Blog images get their real size (no layout shift while they load), lazy loading, and a 720 px copy in srcset
// when render-blog.mjs wrote one (<name>-720.webp). Astro's markdown plugins need an extra package in this Astro
// version, so this runs once the build is done, on the written HTML of /blog/<slug>/.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// width and height of a WebP (VP8, VP8L or VP8X), read from its header
export function webpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  return null;
}

// add the attributes to every <img src="/blog/…webp"> that has no width yet
export function sizeBlogImages(html, root) {
  return html.replace(/<img\b([^>]*?)\ssrc="(\/blog\/[^"]+\.webp)"([^>]*)>/g, (tag, before, src, after) => {
    if (/\s(width|loading|srcset)=/.test(tag)) return tag; // already sized or hinted by hand
    const file = join(root, src);
    if (!existsSync(file)) return tag;
    const size = webpSize(readFileSync(file));
    if (!size) return tag;
    let extra = ` width="${size.w}" height="${size.h}" loading="lazy" decoding="async"`;
    const small = src.replace(/\.webp$/, '-720.webp');
    if (size.w > 720 && existsSync(join(root, small))) extra += ` srcset="${small} 720w, ${src} ${size.w}w" sizes="(max-width: 800px) calc(100vw - 32px), 760px"`;
    return `<img${before} src="${src}"${extra}${after}>`;
  });
}

export default function blogImages() {
  return {
    name: 'levni-blog-images',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir), blog = join(root, 'blog');
        if (!existsSync(blog)) return;
        let n = 0;
        for (const slug of readdirSync(blog)) {
          const file = join(blog, slug, 'index.html');
          if (!existsSync(file)) continue;
          const html = readFileSync(file, 'utf8'), out = sizeBlogImages(html, root);
          if (out !== html) { writeFileSync(file, out); n++; }
        }
        logger.info(`sized the images of ${n} posts`);
      },
    },
  };
}
