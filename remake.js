(() => {
  "use strict";

  const status = document.getElementById("remake-status");
  const support = document.getElementById("remake-checks");
  const profiles = {
    efficiency: "?low=1&fps=30&res=1280x720&shadows=0",
    balanced: "?low=1&fps=60&res=1280x720&shadows=0",
    quality: "?fps=60&res=1920x1080&shadows=1"
  };

  function secureURL(value) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Expected a public HTTPS URL");
    }
    return url;
  }

  async function configure() {
    try {
      const response = await fetch("remake-config.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Configuration unavailable");
      const config = await response.json();
      const game = secureURL(config.playUrl);
      const supportURL = secureURL(config.supportUrl);

      document.querySelectorAll(".profile-link[data-profile]").forEach(link => {
        const query = profiles[link.dataset.profile];
        if (query) link.href = new URL(query, game).href;
      });
      support.href = supportURL.href;
      status.textContent = "Profiles open the game directly in a new tab.";
    } catch {
      status.textContent = "Using the built-in community host links. If the game does not start, check browser support.";
    }
  }

  configure();
})();
