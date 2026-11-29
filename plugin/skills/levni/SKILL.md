---
name: levni
description: Draw design assets with the Levni MCP tools - blog and README covers, OG and social images, icons, stickers, brand kits and boards, poster series, looping GIF/WebP, short promos, storyboards and riso print plates - from a JSON scene, locally and for free. Use when the user asks for a cover, banner, illustration, brand assets, a poster, a loop or a promo video, or asks which drawing, font, palette or motion to use for a design job.
---

# Levni

Levni draws images from a short JSON scene on the user's machine, using a library of 1,600+ hand-inked drawings (the Folio). No image model, no API key. Code MIT, drawings CC BY 4.0 (credit "Levni").

## Pick the tool

- Not sure what to use: `route_design` with the job in a few words ("blog cover about coffee", "headline font", "night palette"). It names the Levni tool, drawings, fonts, palettes and motion for it.
- One image (cover, OG, sticker, hero): `scene_guide` once, `list_props` to find drawings, then `render_scene`.
- A whole brand from a name: `render_brand_kit` (or `render_board` for one board, `render_poster` for a poster series).
- Something that moves: `render_shot` for a ready-made shot with the user's words, `render_animation` to loop any scene, `render_reel` to join clips, `render_promo` for a ten-second promo from a site or brand.
- Before a video: `render_storyboard`. For a real print run: `render_print`.

## Work like a designer

1. Read `scene_guide` before writing your first scene; do not guess element fields.
2. Find drawings with `list_props`; use `show_props` to choose a variant by eye.
3. Render, then read the critic's notes and look at the preview. Fix off-canvas elements, crops and a missing focal point, and render again. `critique_scene` is a fast check while iterating.
4. Write the final file with `out` only when it looks right. Paths are relative to the server's working directory.
5. Pass a `url` to `render_brand_kit` or `render_promo` only when the user gave that website.

Every tool that takes a spec also takes `guide: true`, which returns its full format. Docs: https://levni.dev/docs/
