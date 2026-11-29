// One Design Router result as a compact card, the same HTML at build time and in the browser (the landing band).
// The full router (/router/) draws previews with the engine; here a picture is only used when a file already exists.
type R = { kind: string; id: string; title?: string; name?: string; text?: string; license?: string; cli?: string; mcp?: string; site?: string; url?: string; status?: string; use?: { name: string; url: string; license: string }[] };

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const LABEL: Record<string, string> = { drawing: 'Drawing', font: 'Font', palette: 'Palette', pattern: 'Pattern', motion: 'Motion', shot: 'Shot', icon: 'Icon', way: 'Levni does this', gap: 'Not in Levni', elsewhere: 'Open tool' };
const PICTURE: Record<string, (id: string) => string> = { drawing: (id) => `/props/${id}-0.webp`, shot: (id) => `/shots/${id}.webp`, motion: (id) => `/motion/${id}.webp` };

export function routeCardHtml(r: R): string {
  const title = r.name || r.title || r.id;
  const more = `/router/#q=${encodeURIComponent(r.title || title)}`;
  const pic = PICTURE[r.kind] ? `<span class="rc-pic"><img src="${esc(PICTURE[r.kind](r.id))}" alt="" width="240" height="135" loading="lazy" decoding="async"></span>` : '';
  let body = '';
  let href = more;
  if (r.kind === 'way') {
    href = r.site || more;
    body = `<p class="rc-t">${esc(r.text)}</p>${r.cli ? `<code>${esc(r.cli.replace('npx @levni/levni ', 'levni '))}</code>` : ''}${r.mcp ? `<p class="rc-l">MCP: <b>${esc(r.mcp)}</b></p>` : ''}`;
  } else if (r.kind === 'gap') {
    body = `<p class="rc-t">${esc(r.text)}</p>${r.use?.length ? `<p class="rc-l">Try ${r.use.slice(0, 3).map((u) => `${esc(u.name)} (${esc(u.license)})`).join(', ')}</p>` : ''}`;
  } else if (r.kind === 'elsewhere') {
    href = r.url || more;
    body = `<p class="rc-l">${esc(r.license)}</p>`;
  } else {
    body = `${r.text ? `<p class="rc-t">${esc(r.text)}</p>` : ''}<p class="rc-l">${esc(r.license)}</p>`;
  }
  const ext = /^https?:/.test(href) ? ' rel="noopener"' : '';
  return `<li class="rc rc-${esc(r.kind)}"><a href="${esc(href)}"${ext}>${pic}<span class="rc-b"><span class="rc-k">${LABEL[r.kind] || esc(r.kind)}</span><b>${esc(title)}</b>${body}</span></a></li>`;
}
