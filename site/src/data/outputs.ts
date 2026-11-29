// What Levni makes, grouped by output. One source for the landing showcase, the menu, /features/ and the router.
// Every image is a real render already in public/; commands and tool names follow the README's CLI table and src/mcp.mjs.
// When a family gains a command or a tool, change it here, not in the pages.
export type Output = {
  id: string;
  title: string; // short, menu-sized
  line: string; // one sentence, what you get
  img: string; // a real render
  loop?: string; // a looping WebP of the same picture, played unless reduced motion is on
  alt: string;
  cli: string; // one command that makes it
  mcp: string[]; // MCP tools an agent uses for it
  href: string; // where to make one
  docs: string;
};

export const OUTPUTS: Output[] = [
  {
    id: 'covers',
    title: 'Covers and illustrations',
    line: 'Blog covers, spot drawings, social images and little worlds, checked by a layout critic.',
    img: '/g/covers/cover-riso.webp',
    alt: 'A riso cover: a blue panel with a rocket, a sunburst and a small crowd',
    cli: 'npx @levni/levni render scene.json cover.webp',
    mcp: ['render_scene', 'critique_scene'],
    href: '/make/blog-covers-og-images/',
    docs: '/docs/scenes/',
  },
  {
    id: 'brand',
    title: 'Brand kits',
    line: 'A name, a mark and four inks become favicons, cards, a board and posters in one folder.',
    img: '/features/brandkit.webp',
    alt: 'A brand kit for a bakery: link previews, a brand board, a square post and posters in one palette',
    cli: 'npx @levni/levni brand brand.json kit/',
    mcp: ['render_brand_kit', 'render_board'],
    href: '/make/brand-board/',
    docs: '/docs/brand-kits/',
  },
  {
    id: 'posters',
    title: 'Branding posters',
    line: 'One brand.json, eight posters in one series, ready to print.',
    img: '/features/poster-series.webp',
    alt: 'A series of branding posters in one brand palette',
    cli: 'npx @levni/levni poster brand.json posters/',
    mcp: ['render_poster'],
    href: '/make/branding-posters/',
    docs: '/docs/posters/',
  },
  {
    id: 'motion',
    title: 'Motion and promos',
    line: 'Any scene loops as a GIF, WebP or MP4; a website becomes a ten-second promo.',
    img: '/g/motion/01-typed-headline.webp',
    loop: '/g/motion/01-typed-headline-loop.webp',
    alt: 'A headline typing itself out while a sparkle pops in on a mustard disc',
    cli: 'npx @levni/levni promo https://your.site promo.mp4',
    mcp: ['render_animation', 'render_shot', 'render_reel', 'render_promo'],
    href: '/motion/',
    docs: '/docs/animation/',
  },
  {
    id: 'icons',
    title: 'Icons: 3D, pixel, ASCII',
    line: 'Every drawing as a soft 3D icon, a pixel grid, dot matrix or text characters.',
    img: '/features/soft3d-icons.webp',
    alt: 'A row of soft 3D icons drawn from the open library',
    cli: 'npx @levni/levni render icon.json icon.png',
    mcp: ['render_scene'],
    href: '/make/3d-icons/',
    docs: '/docs/elements/',
  },
  {
    id: 'print',
    title: 'Print and zines',
    line: 'Riso plates for a real print run, storyboards, and a magazine that folds from one A4 sheet.',
    img: '/zine/01/p01.webp',
    alt: 'The cover of Levni Zine No. 01',
    cli: 'npx @levni/levni zine zine.json zine/',
    mcp: ['render_print', 'render_storyboard'],
    href: '/zine/',
    docs: '/docs/print/',
  },
  {
    id: 'looks',
    title: 'Looks',
    line: 'One field redraws a whole scene as halftone, one line, marker, cut-out, stamp and more.',
    img: '/looks/halftone.webp',
    alt: 'A scene redrawn in a halftone look',
    cli: 'npx @levni/levni render scene.json out.png --look halftone',
    mcp: ['render_scene'],
    href: '/looks/',
    docs: '/docs/looks/',
  },
];

// The MCP server's tools, grouped by job (src/mcp.mjs). Ghost adds three more when its keys are set.
export const TOOL_GROUPS: { label: string; tools: [name: string, does: string][] }[] = [
  { label: 'Find', tools: [['route_design', 'one search for drawings, fonts, palettes and motion'], ['list_props', 'search the library by word, tag or shelf'], ['show_props', 'a contact sheet of drawings and their variants'], ['scene_guide', 'how a scene is written']] },
  { label: 'Draw', tools: [['render_scene', 'draw a scene, return a preview'], ['critique_scene', 'the critic’s notes on a scene']] },
  { label: 'Brand', tools: [['render_brand_kit', 'mark, favicons, cards, banner, board and posters'], ['render_board', 'a brand board from a name, mark and inks'], ['render_poster', 'a series of branding posters']] },
  { label: 'Motion', tools: [['render_animation', 'a scene as a looping GIF or WebP'], ['render_shot', 'a ready-made motion shot with your words'], ['render_reel', 'shots joined with transitions'], ['render_promo', 'a ten-second promo from a website or a brand']] },
  { label: 'Print', tools: [['render_print', 'riso plates, one image per ink'], ['render_storyboard', 'a shot list as a numbered sheet']] },
];
export const TOOL_COUNT = TOOL_GROUPS.reduce((n, g) => n + g.tools.length, 0);
