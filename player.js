(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const page = new URL(location.href);
  const file = page.searchParams.get("game");
  const backLink = byId("player-back");
  const closeOnBack = page.searchParams.get("closeOnBack") === "1";
  const shell = byId("player-shell");
  let frame = byId("game-player");
  const message = byId("player-message");
  const status = byId("player-status");
  const retry = byId("player-retry");
  const reload = byId("player-reload");
  const fullscreen = byId("fullscreen-button");
  const notice = byId("fullscreen-notice");
  let timer;
  let closing = false;

  function closePlayer() {
    if (closing) return;
    closing = true;
    try { window.close(); } catch (_) {}
    // Browsers may refuse to close tabs that were opened manually.
    setTimeout(() => {
      if (!window.closed) location.replace(backLink.href);
    }, 200);
  }

  if (closeOnBack) {
    backLink.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      closePlayer();
    });
    try {
      if (!history.state?.ironKeyPlayer) history.pushState({ ironKeyPlayer: true }, "", location.href);
      window.addEventListener("popstate", event => {
        if (!event.state?.ironKeyPlayer) closePlayer();
      });
    } catch (_) {
      // The Back link still works if history access is unavailable.
    }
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
  document.addEventListener("fullscreenchange", () => {
    fullscreen.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  });

  function loadGame() {
    clearTimeout(timer);
    retry.hidden = true;
    message.hidden = false;
    status.textContent = "Loading game…";
    const local = typeof file === "string" && /^local-[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(file);
    if (!file || file.length > 250 || (!local && !/^IKS-[^/\\%?#\x00-\x1f]+\.html$/i.test(file))) {
      status.textContent = "Game not found. Return to the library to choose another game.";
      reload.disabled = true;
      return;
    }

    const back = new URL("game.html", location.href);
    back.searchParams.set("game", file);
    for (const key of ["q", "category", "sort"]) {
      if (page.searchParams.has(key)) back.searchParams.set(key, page.searchParams.get(key));
    }
    byId("player-back").href = back.href;
    const title = (local ? file.slice(6, -5) : file.slice(4, -5)).replace(/-/g, " ");
    byId("player-title").textContent = title;
    document.title = title + " | Iron Key Games";
    if (frame.hasAttribute("src")) {
      const next = frame.cloneNode(false);
      next.removeAttribute("src");
      frame.replaceWith(next);
      frame = next;
      watchFrame(frame);
    }
    frame.title = title + " game player";
    frame.hidden = false;
    // Load the game document directly so its own scripts and relative assets work.
    frame.src = local
      ? new URL("games-local/" + file.slice(6, -5) + "/index.html", location.href).href
      : "https://freedom-guy.github.io/Iron-Key-Games/games/" + encodeURIComponent(file);
    timer = setTimeout(() => {
      status.textContent = "This game is taking longer than expected. Try reloading it.";
      retry.hidden = false;
    }, 15000);
  }

  function watchFrame(element) {
    element.addEventListener("load", () => {
      clearTimeout(timer);
      message.hidden = true;
    });
    element.addEventListener("error", () => {
      clearTimeout(timer);
      status.textContent = "Could not load this game. Try again.";
      message.hidden = false;
      retry.hidden = false;
    });
  }
  watchFrame(frame);
  retry.addEventListener("click", loadGame);
  reload.addEventListener("click", loadGame);
  loadGame();
})();
