(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const page = new URL(location.href);
  const file = page.searchParams.get("game");
  const shell = byId("player-shell");
  const frame = byId("game-player");
  const message = byId("player-message");
  const status = byId("player-status");
  const retry = byId("player-retry");
  const fullscreen = byId("fullscreen-button");
  const notice = byId("fullscreen-notice");

  function updateFullscreen() {
    fullscreen.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  }

  fullscreen.disabled = !document.fullscreenEnabled;
  if (fullscreen.disabled) fullscreen.title = "Fullscreen is unavailable in this browser";
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.requestFullscreen();
      notice.textContent = "";
    } catch (_) {
      notice.textContent = "Fullscreen is unavailable in this browser.";
    }
  });
  document.addEventListener("fullscreenchange", updateFullscreen);
  retry.addEventListener("click", loadGame);

  function prepareHtml(html, originalUrl) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    let base = doc.querySelector("base[href]");
    if (!base) {
      base = doc.createElement("base");
      doc.head.prepend(base);
    }
    let resolved;
    try { resolved = new URL(base.getAttribute("href") || originalUrl, originalUrl); }
    catch (_) { resolved = new URL(originalUrl); }
    base.href = /^https?:$/.test(resolved.protocol) ? resolved.href : originalUrl;
    return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
  }

  async function loadGame() {
    retry.hidden = true;
    message.hidden = false;
    frame.hidden = true;
    status.textContent = "Loading game…";
    try {
      const catalogResponse = await fetch("games-data.json");
      if (!catalogResponse.ok) throw new Error("Library unavailable");
      const catalog = await catalogResponse.json();
      const game = Array.isArray(catalog) && catalog.find(item => item.file === file);
      if (!game || !/^IKS-[^/\\]+\.html$/i.test(game.file)) {
        status.textContent = "Game not found. Return to the library to choose another game.";
        return;
      }
      const back = new URL("game.html", location.href);
      back.searchParams.set("game", game.file);
      for (const key of ["q", "category"]) {
        if (page.searchParams.has(key)) back.searchParams.set(key, page.searchParams.get(key));
      }
      byId("player-back").href = back.href;
      byId("player-title").textContent = game.title;
      document.title = game.title + " | Iron Key Games";
      const encoded = encodeURIComponent(game.file);
      const rawUrl = "https://raw.githubusercontent.com/Freedom-guy/Iron-Key-Games/main/games/" + encoded;
      const originalUrl = "https://freedom-guy.github.io/Iron-Key-Games/games/" + encoded;
      const response = await fetch(rawUrl);
      if (!response.ok) throw new Error("Game unavailable");
      const html = await response.text();
      frame.title = game.title + " game player";
      frame.srcdoc = prepareHtml(html, originalUrl);
      frame.hidden = false;
      message.hidden = true;
    } catch (_) {
      status.textContent = "Could not load this game. Check your connection and try again.";
      retry.hidden = false;
    }
  }

  loadGame();
})();
