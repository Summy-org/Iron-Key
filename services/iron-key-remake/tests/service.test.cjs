const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const vm = require("node:vm");
const { createServer, PREFIX } = require("../server");
const { validateRange, getOptions } = require("../app");

test("requires a configured authorized bundle and validates range hosting", async () => {
  await assert.rejects(getOptions({}), /Set IRON_KEY_BUNDLE_URL/);
  await assert.rejects(validateRange("http://example.com/a.zip", 10), /HTTPS/);
  await assert.rejects(validateRange("https://user:pass@example.com/a.zip", 10), /credentials/);
  await assert.rejects(validateRange("https://example.com/a.zip", 10,
    async () => new Response("x", {status:200})), /range check failed/);
  const url = await validateRange("https://example.com/a.zip", 10,
    async () => new Response("x", {status:206, headers:{"content-range":"bytes 0-0/10"}}));
  assert.equal(url, "https://example.com/a.zip");
});

test("serves the native player, isolated assets and batched byte ranges", async () => {
  const name = PREFIX + "data/example.bin";
  const filename = Buffer.from(name);
  const data = Buffer.from("example game data");
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(filename.length, 26);
  const archive = Buffer.concat([header, filename, data]);
  const source = http.createServer((req, res) => {
    if (req.method === "HEAD") { res.writeHead(200); return res.end(); }
    const match = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || "");
    if (!match) { res.writeHead(416); return res.end(); }
    const start = Number(match[1]), end = Number(match[2]);
    res.writeHead(206, {"Content-Range":`bytes ${start}-${end}/${archive.length}`});
    res.end(archive.subarray(start, end + 1));
  });
  await new Promise(resolve => source.listen(0, "127.0.0.1", resolve));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "iron-key-test-"));
  let server;
  try {
    const index = {url:"http://127.0.0.1:" + source.address().port + "/bundle.zip",
      entries:{[name]:{lho:0, csize:data.length, usize:data.length, method:0}}};
    ({server} = await createServer({index, cacheDir, publicDir:path.resolve(__dirname, "../public")}));
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const page = await fetch(base + "/play");
    assert.equal(page.status, 200);
    assert.equal(page.headers.get("cross-origin-opener-policy"), "same-origin");
    assert.equal(page.headers.get("cross-origin-embedder-policy"), "require-corp");
    const playerMarkup = await page.text();
    assert.match(playerMarkup, /Iron Key Remake/);
    assert.match(playerMarkup, /id="fs"/);
    assert.match(playerMarkup, /id="iron-key-retry"/);
    assert.match(playerMarkup, /Back to games/);
    assert.match(playerMarkup, /map5: \\['Iron Key 5'/);
    assert.match(playerMarkup, /map6: \\['Iron Key 6'/);
    assert.match(playerMarkup, /Loading Sandbox Mode: Iron Key 5/);
    assert.match(playerMarkup, /Loading Sandbox Mode: Iron Key 6/);
    assert.doesNotMatch(playerMarkup, /Iron Key (?:Remake|Alternate) Map/);
    assert.doesNotMatch(playerMarkup, /<iframe\b/);
    const status = await (await fetch(base + "/__status")).json();
    assert.equal(status.mode, "remote");
    const range = await fetch(base + "/data/example.bin", {headers:{Range:"bytes=0-6"}});
    assert.equal(range.status, 206);
    assert.equal(await range.text(), "example");
    const batch = await fetch(base + "/data/batch", {method:"POST",
      headers:{"Content-Type":"application/json"}, body:JSON.stringify([["example.bin", 8, 11]])});
    assert.equal(batch.status, 200);
    assert.equal(await batch.text(), "game");
    assert.equal((await fetch(base + "/missing")).status, 404);
  } finally {
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
    source.closeAllConnections(); await new Promise(resolve => source.close(resolve));
    if (path.dirname(cacheDir) === os.tmpdir() && path.basename(cacheDir).startsWith("iron-key-test-")) {
      fs.rmSync(cacheDir, {recursive:true, force:true});
    }
  }
});

test("browser preflight reports unsupported isolation and GPU", async () => {
  const script = fs.readFileSync(path.resolve(__dirname, "../public/iron-key-ui.js"), "utf8");
  function run(isolated, gpu) {
    const nodes = {"iron-key-error":{hidden:true}, "iron-key-error-message":{},
      "iron-key-retry":{addEventListener() {}}};
    const window = {isSecureContext:true, crossOriginIsolated:isolated};
    vm.runInNewContext(script, {window, navigator:{gpu}, SharedArrayBuffer, OffscreenCanvas:class {},
      document:{getElementById:id => nodes[id]}, location:{}});
    return {ready:window.ironKeyReady, nodes};
  }
  const unsupported = run(false, null);
  assert.equal(await unsupported.ready, false);
  assert.equal(unsupported.nodes["iron-key-error"].hidden, false);
  const noGpu = run(true, null);
  assert.equal(await noGpu.ready, false);
  assert.match(noGpu.nodes["iron-key-error-message"].textContent, /WebGPU/);
  assert.equal(await run(true, {requestAdapter:async () => ({})}).ready, true);
});

