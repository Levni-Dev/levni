// The one scene the /looks/ images are drawn from (scripts/render-looks.mjs), shared with the gallery dialog.
export const LOOK_SCENE = { format: 'cover', seed: 4, elements: [
  { type: 'panel', x: 620, y: 0, w: 580, h: 673, color: 'tone-mustard' },
  { type: 'disc', x: 900, y: 330, r: 220, color: 'coral' },
  { type: 'prop', name: 'rocket', x: 900, y: 320, size: 340, shadow: true },
  { type: 'prop', name: 'tulip', x: 700, y: 520, size: 170 },
  { type: 'prop', name: 'cat', x: 1100, y: 540, size: 170 },
  { type: 'type', text: 'Launch\nweek', x: 80, y: 190, size: 120, font: 'black', color: 'ink', leading: 0.95 },
] };
