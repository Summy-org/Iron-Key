"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createServer, PREFIX } = require("./server");
const index = require("./assets/zip_index.json");

async function validateRange(url, size, fetcher = fetch) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error("Set a valid HTTPS bundle URL."); }
  const loopback = parsed.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname);
  if ((parsed.protocol !== "https:" && !loopback) || parsed.username || parsed.password) {
    throw new Error("The bundle URL must use HTTPS and contain no user credentials.");
  }
  let response;
  try {
    response = await fetcher(parsed.href, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(20000) });
  } catch { throw new Error("The configured bundle host could not be reached."); }
  const range = response.headers.get("content-range");
  const status = response.status;
  if (response.body) await response.body.cancel().catch(() => {});
  if (status !== 206 || range !== `bytes 0-0/${size}`) {
    throw new Error(`The bundle range check failed (HTTP ${status}, Content-Range ${range || "missing"}).`);
  }
  return parsed.href;
}

async function getOptions(env = process.env) {
  const common = {
    publicDir: path.join(__dirname, "public"),
    cacheDir: env.IRON_KEY_CACHE_DIR || path.join(os.tmpdir(), "iron-key-remake-cache"),
    cacheLimit: 256 * 1024 * 1024
  };
  if (env.IRON_KEY_MIRROR_DIR) {
    const mirrorDir = path.resolve(env.IRON_KEY_MIRROR_DIR);
    for (const name of ["index.html", "b/8b0b5899ed/loader.js", "data/manifest.json"]) {
      if (!fs.existsSync(path.join(mirrorDir, name))) throw new Error("The extracted mirror is missing required files.");
    }
    return { ...common, mirrorDir };
  }
  if (!env.IRON_KEY_BUNDLE_URL) throw new Error("Set IRON_KEY_BUNDLE_URL or IRON_KEY_MIRROR_DIR to an authorized game bundle.");
  const url = await validateRange(env.IRON_KEY_BUNDLE_URL, index.size);
  return { ...common, index: { ...index, url } };
}

async function start(env = process.env) {
  const options = await getOptions(env);
  const { server } = await createServer(options);
  const port = Number(env.PORT || 10000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Invalid PORT.");
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, env.HOST || "0.0.0.0", resolve);
  });
  return server;
}

if (require.main === module) {
  start().then(server => {
    console.log("Iron Key Remake listening on port " + server.address().port);
    const stop = () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); };
    process.on("SIGTERM", stop);
    process.on("SIGINT", stop);
  }).catch(error => { console.error("Iron Key Remake startup failed: " + error.message); process.exitCode = 1; });
}
module.exports = { start, getOptions, validateRange };

