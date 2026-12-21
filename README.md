# Iron Key Syndicate

Iron Key Syndicate publishes free software and a browser game library.

Site: https://summy-org.github.io/Iron-Key/

## Products

| Product | Status | Description |
|---|---|---|
| IronKey Blox | Early build, macOS | Roblox alternative with a setup guide on its download page. |
| IronKey VM | v1.2.0, macOS | Virtual machine with a setup guide on its download page. |
| IronKey Zero | Available | Self-contained Minecraft launcher. |
| Media-Key | Available | Local video library and player, created by Freedom Guy. |
| Iron Key Games | Available | Searchable browser game catalog. |

Use these tools in line with the rules that apply to your device. Terms of Service are in `terms.html`.

## Game library

The catalog is adapted from [Freedom-guy's Iron Key Games collection](https://github.com/Freedom-guy/Iron-Key-Games). Individual games open on the original collection's site. Game creators retain their respective rights.

The checked-in catalog was generated from upstream tree `eafe4436713b42b41842e3a94f2f8a037b0e4d72`. To refresh it with Node.js 18 or newer, run `node scripts/update-games.mjs` and review the resulting changes. This requires access to the GitHub API.

## Site checks

Run `node --test tests/site.test.cjs` from the repository root. Serve the directory over HTTP to preview the site, for example with `python -m http.server`.

GoatCounter runs on the main site pages and the game library homepage. The individual game detail page has no GoatCounter script.

Iron Key Syndicate is not affiliated with Roblox Corporation, Mojang, Microsoft, or any other software maker. All trademarks belong to their owners.
