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
    for (const key of ["q", "category", "sort"]) {
      if (current.searchParams.has(key)) url.searchParams.set(key, current.searchParams.get(key));
    }
    return url;
  };
  const rawUrl = file => "https://raw.githubusercontent.com/Freedom-guy/Iron-Key-Games/main/games/" + encodeURIComponent(file);
  const validGame = g => g && typeof g.file === "string" &&
    /^IKS-[^/\\]+\.html$/i.test(g.file) && typeof g.title === "string" &&
    typeof g.category === "string";
  const localFile = file => /^local-[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(file);
  const titleKey = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu, "");
  let games = [], matches = [], limit = 48;
  const search = byId("game-search");
  const category = byId("game-category");
  const sort = byId("game-sort");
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
    for (const key of ["q", "category", "sort"]) {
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
    const local = localFile(game.file);
    description.textContent = local
      ? "Play in a dedicated tab. This WebGL game loads several files and works best on a desktop browser."
      : "Play in a dedicated tab or download the original HTML file.";
    if (local) byId("detail-credit").textContent = "Community submission";
    const playerUrl = new URL("play.html", location.href);
    playerUrl.searchParams.set("game", game.file);
    playerUrl.searchParams.set("closeOnBack", "1");
    for (const key of ["q", "category", "sort"]) {
      if (page.searchParams.has(key)) playerUrl.searchParams.set(key, page.searchParams.get(key));
    }
    play.href = playerUrl.href;
    play.hidden = false;
    const download = byId("download-game");
    if (!local) {
      download.hidden = false;
      download.addEventListener("click", () => downloadGame(game.file, download));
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

  function card(game) {
    const link = document.createElement("a");
      link.className = "game-card";
      link.href = detailUrl(game.file).href;
      const content = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = game.title;
      const tag = document.createElement("span");
      tag.className = "game-tag";
      tag.textContent = game.category;
      content.append(title, tag);
      link.append(content);
      return link;
  }

  function isNew(game) {
    const age = Date.now() - Date.parse(game.added);
    return Number.isFinite(age) && age >= 0 && age < 30 * 86400000;
  }

  function compare(a, b) {
    const alphabetical = a.title.localeCompare(b.title);
    if (sort.value === "title-desc") return -alphabetical;
    if (sort.value === "category") return a.category.localeCompare(b.category) || alphabetical;
    if (sort.value === "newest") return (Date.parse(b.added) || 0) - (Date.parse(a.added) || 0) || alphabetical;
    return alphabetical;
  }

  function render() {
    const browsing = !search.value.trim() && !category.value;
    const featured = browsing ? matches.filter(isNew).sort((a, b) => (Date.parse(b.added) - Date.parse(a.added)) || a.title.localeCompare(b.title)) : [];
    const featuredFiles = new Set(featured.map(game => game.file));
    const library = matches.filter(game => !featuredFiles.has(game.file));
    byId("new-games").hidden = !featured.length;
    byId("new-game-grid").replaceChildren(...featured.map(card));
    byId("game-grid").replaceChildren(...library.slice(0, limit).map(card));
    byId("more-games").hidden = library.length <= limit;
    byId("random-game").disabled = matches.length === 0;
    status.textContent = matches.length
      ? "Showing " + Math.min(limit, library.length) + " of " + library.length + " library games"
      : "No games match your filters.";
  }

  function filter() {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    matches = games.filter(g => (!category.value || g.category === category.value) &&
      words.every(word => normalize(g.title).includes(word))).sort(compare);
    limit = 48;
    render();
  }

  function readFilters() {
    const params = new URL(location.href).searchParams;
    search.value = params.get("q") || "";
    const selected = params.get("category") || "";
    category.value = Array.from(category.options).some(o => o.value === selected) ? selected : "";
    const selectedSort = params.get("sort") || "title-asc";
    sort.value = Array.from(sort.options).some(o => o.value === selectedSort) ? selectedSort : "title-asc";
    filter();
  }

  function saveFilters() {
    const url = new URL(location.href);
    for (const [key, value] of [["q", search.value.trim()], ["category", category.value], ["sort", sort.value === "title-asc" ? "" : sort.value]]) {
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
    sort.addEventListener("change", saveFilters);
    window.addEventListener("popstate", readFilters);
    byId("more-games").addEventListener("click", () => { limit += 48; render(); });
    byId("random-game").addEventListener("click", () => {
      if (matches.length) location.href = detailUrl(matches[Math.floor(Math.random() * matches.length)].file).href;
    });
  }

  async function load() {
    if (retry) retry.hidden = true;
    try {
      const responses = await Promise.all([fetch("games-data.json"), fetch("local-games.json")]);
      if (responses.some(response => !response.ok)) throw new Error("Library unavailable");
      const [data, local] = await Promise.all(responses.map(response => response.json()));
      if (!Array.isArray(data) || !Array.isArray(local)) throw new Error("Invalid library");
      const existing = data.filter(validGame);
      const titles = new Set(existing.map(game => titleKey(game.title)));
      const files = new Set(existing.map(game => game.file));
      for (const game of local) {
        if (!game || !localFile(game.file) || typeof game.title !== "string" ||
            typeof game.category !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(game.added) ||
            !Number.isFinite(Date.parse(game.added)) || titles.has(titleKey(game.title)) || files.has(game.file)) {
          throw new Error("Invalid or duplicate local game");
        }
        titles.add(titleKey(game.title));
        files.add(game.file);
      }
      games = [...existing, ...local];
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
