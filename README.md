# Iron Key Syndicate

Iron Key Syndicate builds free alternatives to popular software, made to work on devices where the original is blocked or restricted.

Site: https://summy-org.github.io/Iron-Key/

## What we do

Some devices — school laptops, work machines, locked-down tablets — block specific apps or sites. We build alternative software that does the same job, made to run where the original can't.

- **Free.** No account, no subscription, no hidden cost.
- **Direct access.** Iron Key links directly to its downloads and tools, and labels community-hosted projects clearly.
- **Built for restricted devices.** Each tool is designed around the limits of the device it runs on.

## Products

| Product | Status | What it does |
|---|---|---|
| **IronKey Blox** | Early build (macOS) | An alternative way to play Roblox on devices where Roblox itself is blocked. Needs manual setup — a step-by-step tutorial is included on the download page. |
| **IronKey VM** | v1.2.0 (macOS) | A virtual machine that lets you run other software on a restricted device. Needs manual setup — a step-by-step tutorial is included on the download page. |
| **IronKey Zero** | v2 available | A custom Minecraft launcher. Self-contained, no setup required. |
| **Media-Key** | Available | A custom media player for organizing and watching your own video files. Self-contained, no setup required. Built by Freedom Guy. |
| **Iron Key Games** | Available | A searchable browser game catalog credited to Freedom-guy. |
| **Iron Key Remake** | Iron Key player | WebGPU browser game launched in a separate top-level tab with Efficiency, Balanced and Quality profiles. The player streams requested game files from the configured archive using byte ranges. |

Visit the site for current status, and check the changelog or our Discord for updates. More tools for other blocked software are planned.

## Use responsibly

Use these tools in line with the rules that apply to your device (school, employer, or otherwise).

## Community

Join the Discord: https://discord.gg/Qe9RcwY4C — it's where most setup help and announcements happen.

## Game library

The catalog is adapted from [Freedom-guy's Iron Key Games collection](https://github.com/Freedom-guy/Iron-Key-Games). Games open in a dedicated Iron Key player tab with a fullscreen control. HTML downloads remain on the detail page. The player opens the published game HTML directly from Freedom-guy's site on demand, so the game can load its own relative assets. Some games require an internet connection for assets or features that the isolated player may not support. Game creators retain their respective rights.

The checked-in catalog was generated from upstream tree `eafe4436713b42b41842e3a94f2f8a037b0e4d72`. To refresh it with Node.js 18 or newer, run `node scripts/update-games.mjs` and review the resulting changes. This requires access to the GitHub API.

Locally hosted games are listed in `local-games.json`. Each entry uses a file name such as
`local-clover-pit.html` and loads `games-local/clover-pit/index.html`. Add the complete
game build under that folder and record its title, category, and ISO date in the manifest.
The New games section displays dated entries for 30 days. Existing games without dates
sort alphabetically after dated entries when Newest added is selected. Check that you
have permission to publish each build and its assets.

## Site checks

Run `node --test` from the repository root. Serve the directory over HTTP to preview the site, for example with `python -m http.server`.

GoatCounter runs on the main site pages and the game library homepage. The individual game detail page has no GoatCounter script.

## Legal

Full Terms of Service: see `terms.html`, also linked in the footer of every page on the site.

Iron Key Syndicate is not affiliated with Roblox Corporation, Mojang, Microsoft, or any other software maker. All trademarks belong to their owners.
