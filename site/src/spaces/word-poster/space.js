// Word poster: a word, three colours and a pattern on an A-proportion poster. Uses api.inks for your colours.
const PATTERNS = {
  shapes: (c) => ({ type: 'shapegrid', x: 60, y: 60, w: 754, h: 560, cols: 5, rows: 4, gap: 14 }),
  dots: (c) => ({ type: 'halftone', x: 0, y: 0, w: 874, h: 680, color: 'blue', mode: 'radial', gap: 22 }),
  waves: (c) => ({ type: 'waves', x: 40, y: 80, w: 794, h: 520, color: 'blue', gap: 34, amp: 14 }),
  confetti: (c) => ({ type: 'confetti', x: 0, y: 0, w: 874, h: 680, kind: 'confetti' }),
  flow: (c) => ({ type: 'flowfield', x: 0, y: 0, w: 874, h: 680, colors: ['blue', 'coral'], spacing: 20 }),
};

export function mount(root, api) {
  root.innerHTML = `
    <div class="sp-row"><label class="sp-field"><span>Word</span><input id="wp-word" value="Merhaba" maxlength="14" /></label>
    <label class="sp-field"><span>Line under it</span><input id="wp-line" value="Open studio · Saturday" maxlength="40" /></label></div>
    <div class="sp-row"><span class="sp-label">Colours</span><input type="color" id="wp-c1" value="#2E5BBA" aria-label="First colour" /><input type="color" id="wp-c2" value="#E8522F" aria-label="Second colour" /><input type="color" id="wp-c3" value="#F2C230" aria-label="Third colour" />
    <span class="sp-label">Pattern</span><div class="sp-chips" id="wp-pats">${Object.keys(PATTERNS).map((k, i) => `<button type="button" class="sp-chip" data-p="${k}" aria-pressed="${i === 0}">${k}</button>`).join('')}</div></div>
    <figure class="sp-out sp-tall"><img id="wp-img" alt="" width="874" height="1240" /></figure>
    <p class="sp-row"><button class="sp-btn" id="wp-png">Download PNG (A4, 300 dpi)</button></p>`;
  const $ = (id) => root.querySelector(`#${id}`);
  let pat = 'shapes', url = '', t = 0;
  const scene = () => ({ canvas: [874, 1240], seed: 8, background: 'paper', style: api.inks([$('wp-c1').value, $('wp-c2').value, $('wp-c3').value]), elements: [
    PATTERNS[pat](),
    { type: 'block', x: 0, y: 680, w: 874, h: 8, color: 'coral' },
    { type: 'type', text: $('wp-word').value.trim() || 'Word', x: 56, y: 760, w: 762, h: 250, fit: 'box', font: 'black', color: 'ink' },
    { type: 'type', text: $('wp-line').value.trim().toUpperCase(), x: 60, y: 1120, size: 26, font: 'mono', weight: 700, tracking: 0.08, color: 'coral' },
  ] });
  const draw = async () => { const u = await api.url(scene()); if (url) URL.revokeObjectURL(url); url = u; $('wp-img').src = u; $('wp-img').alt = `A poster with the word ${$('wp-word').value} over a ${pat} pattern`; };
  const later = () => { clearTimeout(t); t = setTimeout(draw, 160); };
  ['wp-word', 'wp-line', 'wp-c1', 'wp-c2', 'wp-c3'].forEach((id) => $(id).addEventListener('input', later));
  $('wp-pats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pat = b.dataset.p; $('wp-pats').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); });
  $('wp-png').onclick = async () => { const b = $('wp-png'), o = b.textContent; b.textContent = 'Drawing…'; b.disabled = true; try { api.save(await api.png(scene(), { scale: 4 }), `${($('wp-word').value.trim() || 'poster').toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-poster.png`); } finally { b.textContent = o; b.disabled = false; } };
  draw();
}
