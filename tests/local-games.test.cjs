const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");

test("local games have unique names, safe paths and complete builds", () => {
  const local = JSON.parse(read("local-games.json"));
  const upstream = JSON.parse(read("games-data.json"));
  const key = s => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const titles = new Set(upstream.map(g => key(g.title)));
  const files = new Set();
  assert.ok(local.length);
  for (const game of local) {
    assert.match(game.file, /^local-[a-z0-9]+(?:-[a-z0-9]+)*\.html$/);
    assert.match(game.added, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isFinite(Date.parse(game.added)));
    assert.ok(game.category && game.title && !titles.has(key(game.title)));
    assert.ok(!files.has(game.file));
    titles.add(key(game.title));
    files.add(game.file);
    const dir = "games-local/" + game.file.slice(6, -5) + "/";
    const html = read(dir + "index.html");
    assert.doesNotMatch(html, /https?:\/\//);
    if (game.file !== "local-clover-pit.html") continue;
    for (const name of ["CloverPit.loader.js", "CloverPit.framework.js", "CloverPit.data.part1", "CloverPit.wasm.part1"]) {
      assert.ok(fs.statSync(path.join(root, dir, "Build", name)).size > 0);
    }
    for (const [name, magic] of [["CloverPit.wasm.part1", "0061736d"], ["CloverPit.data.part1", "556e69747957656244617461"]]) {
      const fd = fs.openSync(path.join(root, dir, "Build", name), "r");
      try {
        const bytes = Buffer.alloc(magic.length / 2);
        fs.readSync(fd, bytes, 0, bytes.length, 0);
        assert.equal(bytes.toString("hex"), magic);
      } finally { fs.closeSync(fd); }
    }
  }
});

test("the player resolves local builds under the site path", () => {
  const nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      addEventListener() {}, hasAttribute() { return false; }
    });
    return nodes.get(id);
  };
  vm.runInNewContext(read("player.js"), {
    document:{getElementById:node, addEventListener() {}, fullscreenEnabled:false},
    window:{}, history:{}, URL,
    location:{href:"https://example.test/Iron-Key/play.html?game=local-clover-pit.html&sort=newest"},
    setTimeout() {}, clearTimeout() {}
  });
  assert.equal(node("game-player").src, "https://example.test/Iron-Key/games-local/clover-pit/index.html");
  assert.match(node("player-back").href, /sort=newest/);
});

test("the library provides new games and sorting without repeated card icons", () => {
  const html = read("games.html");
  assert.ok(html.indexOf('id="new-games"') < html.indexOf('id="library-title"'));
  for (const value of ["title-asc", "title-desc", "category", "newest"]) {
    assert.ok(html.includes('value="' + value + '"'));
  }
  assert.doesNotMatch(read("games.js"), /createElement\("img"\)/);
});
