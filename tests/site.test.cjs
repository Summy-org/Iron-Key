const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const pages = ["index.html","blox.html","vm.html","zero.html","media-key.html","discord.html","changelog.html","terms.html","games.html","remake.html"];
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const baseline = process.env.SITE_BASELINE
  ? new Set(JSON.parse(fs.readFileSync(process.env.SITE_BASELINE, "utf8"))) : new Set();
const exists = name => fs.existsSync(path.join(root, name)) || baseline.has(name);

test("tracking is present on main pages and the games index only", () => {
  for (const page of pages) {
    const html = read(page);
    assert.equal((html.match(/data-goatcounter="/g) || []).length, 1, page);
    assert.match(html, /https:\/\/ironkey\.goatcounter\.com\/count/, page);
  }
  assert.doesNotMatch(read("game.html"), /goatcounter|gc\.zgo\.at/i);
  assert.doesNotMatch(read("games.js"), /goatcounter|gc\.zgo\.at/i);
});

test("site links and fragments resolve within the repository", () => {
  for (const page of [...pages, "game.html", "play.html"]) {
    const html = read(page);
    if (page !== "play.html") assert.doesNotMatch(html, /<iframe\b/i, page);
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const href = match[1];
      if (/^(?:https?:|mailto:|\/\/)/i.test(href)) continue;
      const url = new URL(href, "https://example.test/Iron-Key/" + page);
      assert.ok(url.pathname.startsWith("/Iron-Key/"), page + ": " + href);
      const target = decodeURIComponent(url.pathname.slice("/Iron-Key/".length));
      assert.ok(exists(target), page + ": missing " + target);
      if (url.hash && target.endsWith(".html")) {
        assert.ok(read(target).includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'), page + ": missing " + href);
      }
    }
  }
});

test("catalog entries have unique safe paths and labels", () => {
  const games = JSON.parse(read("games-data.json"));
  assert.ok(games.length > 0);
  assert.equal(new Set(games.map(g => g.file)).size, games.length);
  for (const game of games) {
    assert.match(game.file, /^IKS-[^/\\]+\.html$/i);
    assert.ok(game.title && game.category);
  }
});

test("games pages use the repository game icon and preserve attribution", () => {
  assert.match(read("games.html"), /src="games-icon\.svg"/);
  assert.doesNotMatch(read("game.html"), /class="games-mark"/);
  assert.match(read("games.html"), /Freedom-guy/);
  assert.match(read("games.html"), /id="dismiss-credit"/);
});

test("Discord remains available on the main site and is absent from games", () => {
  for (const page of pages.filter(page => page !== "games.html")) {
    assert.match(read(page), /href="discord\.html"/, page);
  }
  for (const page of ["games.html", "game.html", "games.js"]) {
    assert.doesNotMatch(read(page), /discord(?:\.html|\.gg|\.com)/i, page);
  }
});

test("main pages use the HTTPS GoatCounter script", () => {
  for (const page of pages) {
    assert.match(read(page), /src="https:\/\/gc\.zgo\.at\/count\.js"/, page);
  }
});

test("shared pages advertise the site preview image", () => {
  const base = "https://summy-org.github.io/Iron-Key/";
  for (const page of [...pages, "game.html", "play.html"]) {
    const html = read(page);
    const url = base + (page === "index.html" ? "" : page);
    assert.equal((html.match(/property="og:image"/g) || []).length, 1, page);
    assert.ok(html.includes('property="og:image" content="' + base + 'og.jpg"'), page);
    assert.ok(html.includes('property="og:url" content="' + url + '"'), page);
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), page);
    assert.match(html, /property="og:title"/, page);
    assert.match(html, /property="og:description"/, page);
  }
  assert.ok(exists("og.jpg"));
});

test("game details offer an HTML download without adding tracking", () => {
  assert.match(read("game.html"), /id="download-game"/);
  assert.match(read("game.html"), /id="download-status"[^>]*role="status"/);
  assert.match(read("games.js"), /raw\.githubusercontent\.com\/Freedom-guy\/Iron-Key-Games\/main\/games\//);
  assert.match(read("games.js"), /link\.download = file/);
  assert.doesNotMatch(read("game.html"), /goatcounter|gc\.zgo\.at/i);
});

test("changelog includes the releases through v3 in order", () => {
  const html = read("changelog.html");
  const versions = ["Iron Key v3 —", "Iron Key v2.9 —", "Iron Key v2.8 —", "Iron Key v2.7 —"];
  let previous = -1;
  for (const version of versions) {
    const position = html.indexOf(version);
    assert.ok(position > previous, version);
    previous = position;
  }
});

test("games open in a dedicated fullscreen-capable player tab", () => {
  const detail = read("game.html");
  const player = read("play.html");
  assert.match(detail, /Download game \(HTML\)/);
  assert.match(detail, /id="play-game" target="_blank" rel="noopener"/);
  assert.match(read("games.js"), /new URL\("play\.html", location\.href\)/);
  assert.match(player, /<iframe id="game-player"[^>]*sandbox="allow-scripts allow-same-origin allow-pointer-lock"/);
  assert.doesNotMatch(player, /goatcounter|gc\.zgo\.at/i);
  assert.match(player, /id="fullscreen-button"/);
  assert.match(player, /src="player\.js\?v=5"/);
  assert.match(read("player.js"), /requestFullscreen\(\)/);
  assert.match(read("player.js"), /frame\.src =/);
  assert.doesNotMatch(read("player.js"), /\bfetch\(/);
  assert.match(player, /id="player-reload"/);
  assert.doesNotMatch(read("games.js"), /button\.textContent = "Download game"/);
});

test("game tabs can return without accumulating tabs", () => {
  assert.match(read("games.js"), /searchParams\.set\("closeOnBack", "1"\)/);
  assert.match(read("player.js"), /window\.close\(\)/);
  assert.match(read("player.js"), /addEventListener\("popstate"/);
  assert.match(read("player.js"), /location\.replace\(backLink\.href\)/);
});

test("IronKey Zero highlights and downloads v2 while retaining the previous version", () => {
  const home = read("index.html");
  const zero = read("zero.html");
  assert.match(home, /href="zero\.html"[\s\S]*?Updated · v2/);
  assert.match(zero, /href="downloads\/IronKey_Zero_v2\.html" download/);
  assert.match(zero, /href="downloads\/IronKey_Zero\.html" download/);
  assert.match(read("changelog.html"), /IronKey Zero v2/);
  assert.match(read("README.md"), /\*\*IronKey Zero\*\* \| v2 available/);
});

test("Iron Key Remake uses the Iron Key player and first-party browser check", () => {
  const home = read("index.html");
  const productCards = (home.match(/class="product" href=/g) || []).length;
  assert.equal(productCards, 6);
  assert.match(home, /<strong>6<\/strong><span>Products<\/span>/);
  assert.match(home, /href="remake\.html"/);
  const page = read("remake.html");
  assert.doesNotMatch(page, /<iframe\b/i);
  assert.match(page, /id="run-browser-check"/);
  assert.doesNotMatch(page, /gta5-87g\.pages\.dev|__support/);
  assert.match(page, /target="_blank" rel="noopener noreferrer"/);
  assert.match(page, /data-profile="efficiency"/);
  assert.match(page, /data-profile="balanced"/);
  assert.match(page, /data-profile="quality"/);
  const config = JSON.parse(read("remake-config.json"));
  assert.equal(new URL(config.playUrl).origin, "https://iron-key-remake.onrender.com");
  assert.match(read("remake.js"), /Shared memory/);
  assert.match(read("remake.js"), /Basic browser checks passed/);
});
