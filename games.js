(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const page = new URL(location.href);
  const detail = Boolean(byId("detail-title"));
  const normalize = value => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const detailUrl = file => {
    const url = new URL("game.html", location.href);
    const current = new URL(location.href);
    url.searchParams.set("game", file);
    for (const key of ["q", "category"]) {
      if (current.searchParams.has(key)) url.searchParams.set(key, current.searchParams.get(key));
    }
    return url;
  };
  const sourceUrl = file => "https://freedom-guy.github.io/Iron-Key-Games/games/" + encodeURIComponent(file);
  const rawUrl = file => "https://raw.githubusercontent.com/Freedom-guy/Iron-Key-Games/main/games/" + encodeURIComponent(file);
  const validGame = g => g && typeof g.file === "string" &&
    /^IKS-[^/\\]+\.html$/i.test(g.file) && typeof g.title === "string" &&
    typeof g.category === "string";
  let games = [], matches = [], limit = 48;
  const search = byId("game-search");
  const category = byId("game-category");
  const status = byId("game-status");
  const retry = byId("retry-games");

  if (!detail) {
    const credit = byId("games-credit");
    try { credit.hidden = sessionStorage.getItem("iks-games-credit-dismissed") === "yes"; } catch (_) {}
    byId("dismiss-credit").addEventListener("click", () => {
      credit.hidden = true;
      try { sessionStorage.setItem("iks-games-credit-dismissed", "yes"); } catch (_) {}
    });
  }

  function showDetail() {
    const back = new URL("games.html", location.href);
    for (const key of ["q", "category"]) {
      if (page.searchParams.has(key)) back.searchParams.set(key, page.searchParams.get(key));
    }
    byId("back-to-games").href = back.href;
    const file = page.searchParams.get("game");
    const game = games.find(g => g.file === file);
    const title = byId("detail-title");
    const description = byId("detail-description");
    const play = byId("play-game");
    if (!game) {
      title.textContent = "Game not found";
      description.textContent = "This game is not in the current library. Return to the catalog to browse available games.";
      return;
    }
    document.title = game.title + " | Iron Key Games";
    title.textContent = game.title;
    byId("detail-category").textContent = game.category;
    description.textContent = "Play here or download the original HTML file.";
    play.hidden = false;
    play.addEventListener("click", () => playGame(game.file, game.title, play));
    const download = byId("download-game");
    download.hidden = false;
    download.addEventListener("click", () => downloadGame(game.file, download));
  }

  async function playGame(file, title, button) {
    const area = byId("game-player-area");
    const frame = byId("game-player");
    const status = byId("play-status");
    const error = byId("play-error");
    const original = byId("play-original");
    button.disabled = true;
    button.textContent = "Loading game…";
    area.hidden = true;
    frame.removeAttribute("srcdoc");
    original.hidden = true;
    error.textContent = "";
    status.textContent = "Loading game…";
    try {
      const response = await fetch(rawUrl(file));
      if (!response.ok) throw new Error("Game unavailable");
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      let base = doc.querySelector("base[href]");
      if (!base) {
        base = doc.createElement("base");
        doc.head.prepend(base);
      }
      let resolved;
      try { resolved = new URL(base.getAttribute("href") || sourceUrl(file), sourceUrl(file)); }
      catch (_) { resolved = new URL(sourceUrl(file)); }
      base.href = /^https?:$/.test(resolved.protocol) ? resolved.href : sourceUrl(file);
      frame.title = title + " game player";
      area.hidden = false;
      frame.srcdoc = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
      status.textContent = "Game loaded. Click inside the player to interact.";
      button.textContent = "Restart game";
    } catch (_) {
      status.textContent = "";
      error.textContent = "Could not load the game here. Try again or open the original.";
      original.href = sourceUrl(file);
      original.hidden = false;
    } finally {
      button.disabled = false;
      if (button.textContent === "Loading game…") button.textContent = "Play game";
    }
  }

  async function downloadGame(file, button, message = byId("download-status"), fallback = byId("download-fallback")) {
    button.disabled = true;
    fallback.hidden = true;
    message.textContent = "Preparing HTML download…";
    try {
      const response = await fetch(rawUrl(file));
      if (!response.ok) throw new Error("Download unavailable");
      const blob = new Blob([await response.blob()], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      message.textContent = "HTML download started. Some games may need an internet connection for assets.";
    } catch (_) {
      message.textContent = "Could not download the HTML file. You can open the source file directly.";
      fallback.href = rawUrl(file);
      fallback.hidden = false;
    } finally {
      button.disabled = false;
    }
  }

  function render() {
    const grid = byId("game-grid");
    const fragment = document.createDocumentFragment();
    for (const game of matches.slice(0, limit)) {
      const link = document.createElement("a");
      link.className = "game-card";
      link.href = detailUrl(game.file).href;
      const image = document.createElement("img");
      image.src = "games-icon.svg";
      image.alt = "";
      image.width = 42;
      image.height = 42;
      image.loading = "lazy";
      const content = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = game.title;
      const tag = document.createElement("span");
      tag.className = "game-tag";
      tag.textContent = game.category;
      content.append(title, tag);
      link.append(image, content);
      fragment.append(link);
    }
    grid.replaceChildren(fragment);
    byId("more-games").hidden = matches.length <= limit;
    byId("random-game").disabled = matches.length === 0;
    status.textContent = matches.length
      ? "Showing " + Math.min(limit, matches.length) + " of " + matches.length + " games"
      : "No games match your filters.";
  }

  function filter() {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    matches = games.filter(g => (!category.value || g.category === category.value) &&
      words.every(word => normalize(g.title).includes(word)));
    limit = 48;
    render();
  }

  function readFilters() {
    const params = new URL(location.href).searchParams;
    search.value = params.get("q") || "";
    const selected = params.get("category") || "";
    category.value = Array.from(category.options).some(o => o.value === selected) ? selected : "";
    filter();
  }

  function saveFilters() {
    const url = new URL(location.href);
    for (const [key, value] of [["q", search.value.trim()], ["category", category.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    filter();
  }

  function setupLibrary() {
    const categories = [...new Set(games.map(g => g.category))].sort();
    for (const name of categories) category.add(new Option(name, name));
    readFilters();
    search.addEventListener("input", saveFilters);
    category.addEventListener("change", saveFilters);
    window.addEventListener("popstate", readFilters);
    byId("more-games").addEventListener("click", () => { limit += 48; render(); });
    byId("random-game").addEventListener("click", () => {
      if (matches.length) location.href = detailUrl(matches[Math.floor(Math.random() * matches.length)].file).href;
    });
  }

  async function load() {
    if (retry) retry.hidden = true;
    try {
      const response = await fetch("games-data.json");
      if (!response.ok) throw new Error("Library unavailable");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid library");
      games = data.filter(validGame).sort((a, b) => a.title.localeCompare(b.title));
      if (!games.length) throw new Error("Empty library");
      if (detail) showDetail();
      else setupLibrary();
    } catch (_) {
      if (detail) {
        byId("detail-title").textContent = "Library unavailable";
        byId("detail-description").textContent = "Return to the game library and try again.";
      } else {
        status.textContent = "Could not load the game library.";
        retry.hidden = false;
      }
    }
  }
  if (retry) retry.addEventListener("click", load);
  load();
})();
