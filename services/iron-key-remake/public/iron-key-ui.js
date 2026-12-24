(() => {
  "use strict";
  const panel = document.getElementById("iron-key-error");
  const message = document.getElementById("iron-key-error-message");
  window.ironKeyFail = reason => {
    message.textContent = reason;
    panel.hidden = false;
  };
  window.ironKeyNotice = reason => {
    let notice = document.getElementById("iron-key-notice");
    if (!notice) {
      notice = document.createElement("p");
      notice.id = "iron-key-notice";
      notice.setAttribute("role", "status");
      document.querySelector(".iron-key-bar").appendChild(notice);
    }
    notice.textContent = reason;
  };
  document.getElementById("iron-key-retry").addEventListener("click", () => location.reload());
  window.ironKeyReady = (async () => {
    if (!window.isSecureContext || !window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined") {
      window.ironKeyFail("This page needs HTTPS and cross-origin isolation. Ask the host operator to check the COOP and COEP response headers.");
      return false;
    }
    if (!navigator.gpu || typeof OffscreenCanvas === "undefined") {
      window.ironKeyFail("WebGPU is unavailable. Try a recent Chrome or Edge browser with hardware acceleration enabled.");
      return false;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw new Error("No adapter");
    } catch (_) {
      window.ironKeyFail("No compatible WebGPU adapter was found. Check your browser and graphics support, then try again.");
      return false;
    }
    return true;
  })();
})();

