(() => {
  "use strict";
  const status = document.getElementById("remake-status");
  const launch = document.getElementById("launch-remake");
  async function configure() {
    try {
      const response = await fetch("remake-config.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Configuration unavailable");
      const config = await response.json();
      if (!config.playUrl) {
        status.textContent = "Hosting setup required. The game is not available yet.";
        return;
      }
      const url = new URL(config.playUrl);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid URL");
      launch.href = url.href;
      launch.hidden = false;
      status.textContent = "Launch opens the game service in this tab.";
    } catch (_) {
      status.textContent = "Game hosting configuration is unavailable. Please try again later.";
    }
  }
  configure();
})();

