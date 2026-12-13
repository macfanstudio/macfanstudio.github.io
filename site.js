"use strict";

// Only the public Pages origin is live. A test flag always wins over campaign parameters.
function isStudioSandbox(url) {
  const query = new URLSearchParams(url.search);
  return url.origin !== "https://macfanstudio.github.io" ||
    ["sandbox", "test", "preview"].some(key => query.has(key)) ||
    query.getAll("env").some(value => /^(sandbox|test|preview|staging|development)$/i.test(value));
}

const studioSandbox = isStudioSandbox(location);
function studioLink(destination) {
  return studioSandbox ? "#sandbox" : destination;
}

(() => {
  const beaconToken = "8d8037c297ad41d0ba92bbe6168ba7cc";
  const counter = ["/dl.html", "/checkout.html"].includes(location.pathname);
  if (counter) {
    // A direct visit to a marker page is not a click.
    if (window.parent === window) return;
    try {
      if (isStudioSandbox(window.parent.location)) return;
    } catch { return; }
  } else if (window.parent !== window) {
    return;
  }

  if (studioSandbox) {
    if (counter) return;
    // Carry the mode through guides and back, with no cookies or browser storage.
    for (const link of document.querySelectorAll("a[href]")) {
      const url = new URL(link.href);
      if (url.origin !== location.origin || !/\/(?:[^/]+\.html)?$/.test(url.pathname)) continue;
      url.searchParams.set("sandbox","1");
      link.href = url.href;
    }
    const badge = document.createElement("output");
    badge.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:5;pointer-events:none;white-space:nowrap;padding:7px 14px;border-radius:20px;font:600 13px system-ui;background:#ffe6ab;color:#332100";
    document.body.append(badge);
    let downloads = 0, checkouts = 0;
    const update = () => { badge.textContent = "Sandbox · DMG × " + downloads + " · Polar × " + checkouts; };
    update();
    document.addEventListener("click", event => {
      const link = event.target.closest("a[data-download], a#checkout");
      if (!link) return;
      event.preventDefault();
      if (link.id === "checkout") {
        checkouts++;
        link.textContent = "Sandbox · Polar × " + checkouts;
      } else {
        downloads++;
      }
      update();
    });
    return;
  }

  if (!beaconToken || navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({token:beaconToken, spa:false});
  document.head.append(script);
  if (counter) return;

  // Count the first click on each destination per page. Keep the direct links intact.
  const counted = new Set();
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-download], a#checkout");
    if (!link || event.defaultPrevented) return;
    const path = link.id === "checkout" ? "checkout.html" : "dl.html";
    if (counted.has(path)) return;
    counted.add(path);
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Click counter";
    frame.src = path;
    document.body.append(frame);
  });
})();
