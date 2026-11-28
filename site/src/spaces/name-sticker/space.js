// Name sticker: a round sticker with a drawing and a name. Uses api.find, api.url and api.png only.
const LOOKS = { riso: ['coral', 'paper', 'ink'], night: ['ink', 'tone', 'paper'], sun: ['mustard', 'paper', 'blue'] };

export function mount(root, api) {
  root.innerHTML = `
    <div class="sp-row"><label class="sp-field"><span>Name</span><input id="ns-name" value="Ayşe" maxlength="18" /></label>
    <label class="sp-field"><span>Drawing</span><input id="ns-q" value="cat" placeholder="cat, kahve, guitar…" /></label>
    <label class="sp-field"><span>Look</span><select id="ns-look">${Object.keys(LOOKS).map((k) => `<option>${k}</option>`).join('')}</select></label></div>
    <div class="sp-chips" id="ns-marks"></div>
    <p class="sp-note" id="ns-note" role="status" aria-live="polite"></p>
    <figure class="sp-out"><img id="ns-img" alt="" width="800" height="800" /></figure>
    <p class="sp-row"><button class="sp-btn" id="ns-png">Download PNG</button></p>`;
  const $ = (id) => root.querySelector(`#${id}`);
  let mark = 'cat', marks = [], url = '', t = 0;
  const scene = () => {
    const [ring, ground, ink] = LOOKS[$('ns-look').value];
    const name = $('ns-name').value.trim() || 'Your name';
    return { canvas: [800, 800], seed: [...name].reduce((a, c) => a + c.charCodeAt(0), 3), background: 'white', elements: [
      { type: 'disc', x: 400, y: 400, r: 380, color: ring },
      { type: 'disc', x: 400, y: 400, r: 330, color: ground },
      { type: 'prop', name: mark, x: 400, y: 330, size: 330, shadow: true },
      { type: 'type', text: name.toUpperCase(), x: 170, y: 545, w: 460, h: 78, fit: 'box', align: 'center', font: 'black', color: ink },
    ] };
  };
  const draw = async () => { const u = await api.url(scene()); if (url) URL.revokeObjectURL(url); url = u; $('ns-img').src = u; $('ns-img').alt = `A round sticker: ${mark.replace(/-/g, ' ')} and the name ${$('ns-name').value}`; };
  const chips = () => { $('ns-marks').replaceChildren(...marks.map((m) => { const b = document.createElement('button'); b.className = 'sp-chip'; b.type = 'button'; b.textContent = m.replace(/-/g, ' '); b.setAttribute('aria-pressed', String(m === mark)); b.onclick = () => { mark = m; chips(); draw(); }; return b; })); };
  const search = async () => {
    const q = $('ns-q').value.trim() || 'star', found = await api.find(q);
    $('ns-note').textContent = found.length ? '' : `No drawing for “${q}” yet. Try another word, in English or Turkish.`;
    if (found.length) { marks = found; mark = found[0]; chips(); draw(); }
  };
  $('ns-name').addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 150); });
  $('ns-q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 250); });
  $('ns-look').addEventListener('change', draw);
  $('ns-png').addEventListener('click', async () => api.save(await api.png(scene()), `sticker-${$('ns-name').value.trim().toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'name'}.png`));
  search();
}
