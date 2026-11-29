# Levni for Claude Code

Your agent's design studio. This plugin adds the [Levni](https://levni.dev) MCP server and a skill that tells Claude when and how to use it.

Ask for a blog cover, a README banner, a brand kit, a poster series, a looping GIF or a ten-second promo, and Claude draws it from a short JSON scene on your machine. No image model, no API key, $0 per image.

## Install

```bash
claude plugin marketplace add Levni-Dev/levni
claude plugin install levni@levni
```

Without the plugin, the MCP server alone: `claude mcp add levni -- npx -y @levni/levni mcp`.

## What it needs

- Node.js 20 or newer (`npx` fetches `@levni/levni` from npm on first run).
- `ffmpeg` only for `.mp4` output.

## Tools

`route_design`, `scene_guide`, `list_props`, `show_props`, `render_scene`, `critique_scene`, `render_animation`, `render_board`, `render_poster`, `render_brand_kit`, `render_storyboard`, `render_print`, `render_shot`, `render_reel`, `render_promo`. Full reference: [levni.dev/mcp](https://levni.dev/mcp/).

## Data and network

Everything is drawn locally. Levni makes a network request only when you give it a website (`render_brand_kit` or `render_promo` with `url`): it fetches that one page to read the name, tagline and colours. The optional Ghost tools (`ghost_drafts`, `ghost_preview`, `ghost_apply`) appear only if you set `GHOST_ADMIN_API_URL` and `GHOST_ADMIN_API_KEY` yourself, and then talk only to your own Ghost site. It collects no telemetry.

## Licence

Code MIT, drawings CC BY 4.0. Made by [Ortak Alan](https://ortakalan.io).
