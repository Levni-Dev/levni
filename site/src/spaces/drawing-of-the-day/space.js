// Drawing of the day: a date picks a Folio drawing (the same one for everyone), drawn as a square card.
const GROUNDS = [['tone-mustard', 'coral'], ['tone', 'mustard'], ['tone-coral', 'blue'], ['tone-green', 'coral']];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function mount(root, api) {
  root.innerHTML = `
    <div class="sp-row"><button class="sp-btn ghost" id="dd-prev" aria-label="The day before">←</button><strong class="sp-big" id="dd-date"></strong><button class="sp-btn ghost" id="dd-next" aria-label="The day after">→</button><button class="sp-btn ghost" id="dd-today">Today</button></div>
    <figure class="sp-out"><img id="dd-img" alt="" width="1080" height="1080" /></figure>
    <p class="sp-row"><button class="sp-btn" id="dd-png">Download the card</button> <a class="sp-btn ghost" id="dd-pen" href="/pen/">Draw your own in the Pen</a></p>`;
  const $ = (id) => root.querySelector(`#${id}`);
  let day = new Date(), list = [], url = '';
  const iso = (d) => d.toISOString().slice(0, 10);
  const pick = () => list[hash(iso(day)) % list.length];
  const scene = (p) => {
    const [ground, disc] = GROUNDS[hash(iso(day)) % GROUNDS.length];
    const words = (p.tags || []).slice(0, 3).join(' · ');
    return { canvas: [1080, 1080], seed: hash(iso(day)) % 997, background: ground, elements: [
      { type: 'type', text: 'DRAWING OF THE DAY', x: 72, y: 82, size: 24, font: 'mono', weight: 700, tracking: 0.1, color: 'ink' },
      { type: 'type', text: day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), x: 1008, y: 82, size: 24, font: 'mono', weight: 700, align: 'right', color: 'ink' },
      { type: 'disc', x: 540, y: 520, r: 300, color: disc },
      { type: 'prop', name: p.name, x: 540, y: 510, size: 470, shadow: true },
      { type: 'type', text: p.name.replace(/-/g, ' '), x: 72, y: 900, w: 936, h: 70, fit: 'box', font: 'black', color: 'ink' },
      { type: 'type', text: words, x: 72, y: 994, size: 22, font: 'mono', color: 'ink' },
    ] };
  };
  const draw = async () => {
    const p = pick();
    $('dd-date').textContent = day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const u = await api.url(scene(p)); if (url) URL.revokeObjectURL(url); url = u;
    $('dd-img').src = u; $('dd-img').alt = `Drawing of the day: ${p.name.replace(/-/g, ' ')}`;
  };
  const move = (n) => { day = new Date(day.getTime() + n * 864e5); draw(); };
  $('dd-prev').onclick = () => move(-1); $('dd-next').onclick = () => move(1); $('dd-today').onclick = () => { day = new Date(); draw(); };
  $('dd-png').onclick = async () => api.save(await api.png(scene(pick())), `drawing-of-the-day-${iso(day)}.png`);
  api.folio().then((all) => { list = all.filter((p) => !p.name.startsWith('pixel-') && p.category !== 'symbols'); draw(); });
}
