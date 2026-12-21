import { writeFile } from "node:fs/promises";

// Refresh from one Git tree so file names and metadata come from the same revision.
const api = "https://api.github.com/repos/Freedom-guy/Iron-Key-Games";
async function get(path) {
  const response = await fetch(api + path, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error("GitHub returned " + response.status);
  return response.json();
}
const tree = await get("/git/trees/main?recursive=1");
if (tree.truncated) throw new Error("Git tree is incomplete");
const metadata = tree.tree.find(entry => entry.path === "games.json");
if (!metadata) throw new Error("Missing games.json");
const blob = await get("/git/blobs/" + metadata.sha);
const info = JSON.parse(Buffer.from(blob.content, "base64").toString("utf8"));
const games = tree.tree.filter(entry => entry.type === "blob" && /^games\/IKS-[^/]+\.html$/i.test(entry.path))
  .map(entry => {
    const file = entry.path.slice(6);
    const item = info[file] || {};
    return {
      file,
      title: item.title || file.replace(/^IKS-/, "").replace(/\.html$/i, "").replace(/-/g, " "),
      category: item.category || "Other"
    };
  });
if (!games.length || new Set(games.map(game => game.file)).size !== games.length) {
  throw new Error("Invalid game list");
}
const output = "[\n" + games.map(game => "  " + JSON.stringify(game)).join(",\n") + "\n]\n";
await writeFile(new URL("../games-data.json", import.meta.url), output, "utf8");
console.log("Updated " + games.length + " games from tree " + tree.sha);
