(() => {
  "use strict";

  const status = document.getElementById("remake-status");
  const checkButton = document.getElementById("run-browser-check");
  const resultsPanel = document.getElementById("browser-check-results");
  const profiles = {
    efficiency: "?low=1&fps=30&res=1280x720&shadows=0",
    balanced: "?low=1&fps=60&res=1280x720&shadows=0",
    quality: "?fps=60&res=1920x1080&shadows=1"
  };
  const memory64Module = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 5, 4, 1, 7, 0, 1]);

  function secureURL(value) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("The Iron Key player URL must use HTTPS and contain no credentials.");
    }
    return url;
  }

  function addResult(label, passed, detail) {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const value = document.createElement("span");
    name.textContent = label;
    value.textContent = `${passed ? "Ready" : "Unavailable"} — ${detail}`;
    item.append(name, value);
    resultsPanel.querySelector("ul").append(item);
  }

  async function runBrowserCheck() {
    checkButton.disabled = true;
    checkButton.textContent = "Checking…";
    resultsPanel.hidden = false;
    resultsPanel.replaceChildren();
    const heading = document.createElement("h2");
    heading.textContent = "Browser check";
    const list = document.createElement("ul");
    resultsPanel.append(heading, list);

    const secure = window.isSecureContext;
    addResult("Secure connection", secure, secure ? "HTTPS is active." : "Open Iron Key over HTTPS.");
    const memory64 = typeof WebAssembly !== "undefined" && WebAssembly.validate(memory64Module);
    addResult("WebAssembly Memory64", memory64, memory64 ? "This browser recognizes the required memory format." : "Update Chrome or Edge.");
    const offscreen = typeof OffscreenCanvas !== "undefined";
    addResult("Offscreen canvas", offscreen, offscreen ? "Available." : "Update Chrome or Edge.");

    let adapter = null;
    if (secure && navigator.gpu) {
      try { adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }); }
      catch { adapter = null; }
    }
    const gpuReady = Boolean(adapter);
    addResult("WebGPU adapter", gpuReady, gpuReady ? "Available." : "Turn on graphics acceleration and restart the browser.");
    const textureReady = Boolean(adapter?.features?.has("texture-compression-bc"));
    addResult("GPU texture support", textureReady, textureReady ? "Required texture compression is available." : "The selected GPU may not support this game.");

    const shared = document.createElement("li");
    const sharedName = document.createElement("strong");
    const sharedValue = document.createElement("span");
    sharedName.textContent = "Shared memory";
    sharedValue.textContent = "Checked by the Iron Key player when it opens; this page uses a different browser origin.";
    shared.append(sharedName, sharedValue);
    list.append(shared);

    const ready = secure && memory64 && offscreen && gpuReady && textureReady;
    status.textContent = ready
      ? "Basic browser checks passed. Launch Efficiency first."
      : "One or more browser requirements are unavailable. Review the check results above.";
    checkButton.disabled = false;
    checkButton.textContent = "Run check again";
  }

  async function configure() {
    try {
      const response = await fetch("remake-config.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Player configuration unavailable");
      const config = await response.json();
      const player = secureURL(config.playUrl);
      document.querySelectorAll(".profile-link[data-profile]").forEach(link => {
        const query = profiles[link.dataset.profile];
        if (query) link.href = new URL(query, player).href;
      });
      status.textContent = "Iron Key player is ready. Choose a profile to open it in a new tab.";
    } catch {
      status.textContent = "Iron Key player is not configured. Try again later.";
      document.querySelectorAll(".profile-link").forEach(link => {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
      });
    }
  }

  checkButton.addEventListener("click", runBrowserCheck);
  configure();
})();
