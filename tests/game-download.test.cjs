const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(root, "games.js"), "utf8");
const catalog = [{file:"IKS-2048.html",title:"2048",category:"Puzzle"}];

async function setup(failure = false, file = "IKS-2048.html") {
  const nodes = new Map(), clicks = [], requests = [], blobs = [];
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      hidden:true, disabled:false, textContent:"",
      addEventListener(type, callback) { this[type] = callback; }
    });
    return nodes.get(id);
  }
  class TestURL extends URL {
    static createObjectURL(blob) { blobs.push(blob); return "blob:test"; }
    static revokeObjectURL() {}
  }
  const document = {
    getElementById: node,
    body: { appendChild() {} },
    createElement() {
      return {click() { clicks.push({href:this.href, download:this.download}); }, remove() {}};
    }
  };
  const fetch = async url => {
    requests.push(url);
    if (url === "games-data.json") return {ok:true, json:async () => catalog};
    if (url === "local-games.json") return {ok:true, json:async () => []};
    if (failure) throw Error("offline");
    return {ok:true, blob:async () => new Blob(["<!DOCTYPE html><title>2048</title>"])};
  };
  vm.runInNewContext(script, {
    document, fetch, URL:TestURL, Blob, setTimeout() {},
    location:{href:"https://example.test/Iron-Key/game.html?game=" + encodeURIComponent(file)}
  });
  await new Promise(resolve => setImmediate(resolve));
  return {node, clicks, requests, blobs};
}

test("downloads the selected HTML from the original source", async () => {
  const s = await setup();
  assert.equal(s.node("download-game").hidden, false);
  await s.node("download-game").click();
  assert.equal(s.requests[2], "https://raw.githubusercontent.com/Freedom-guy/Iron-Key-Games/main/games/IKS-2048.html");
  assert.deepEqual(s.clicks, [{href:"blob:test", download:"IKS-2048.html"}]);
  assert.equal(s.blobs[0].type, "text/html");
  assert.match(await s.blobs[0].text(), /<!DOCTYPE html>/);
  assert.equal(s.node("download-game").disabled, false);
});

test("failed downloads offer the original file and allow retry", async () => {
  const s = await setup(true);
  await s.node("download-game").click();
  assert.equal(s.clicks.length, 0);
  assert.equal(s.node("download-fallback").hidden, false);
  assert.equal(s.node("download-fallback").href, s.requests[2]);
  assert.equal(s.node("download-game").disabled, false);
});

test("unknown games cannot be downloaded", async () => {
  const s = await setup(false, "../not-a-game");
  assert.equal(s.node("download-game").hidden, true);
  assert.equal(s.requests.length, 2);
});
