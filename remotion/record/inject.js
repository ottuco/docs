// Runs in every page of the recording window (recorder.mjs injects it, with
// window.__RECORD_SWAPS set first):
// - a visible mouse cursor, since a screen recording has none;
// - text swaps, so the recording follows the docs branding rule (merchant
//   name "Example Store", example.com addresses) without touching the product.
(() => {
  // Once per page, even when the recorder injects it into a page it already
  // reached (a restarted recorder).
  if (window.__RECORD_INJECTED) return;
  window.__RECORD_INJECTED = true;
  const swaps = (window.__RECORD_SWAPS || []).map(([pattern, flags, replacement]) => [
    new RegExp(pattern, flags),
    replacement,
  ]);
  // The text this script wrote, per node: writing fires a characterData
  // mutation, and swapping its own result again would loop forever when a
  // replacement still matches its pattern ("Store" -> "Example Store").
  const written = new WeakMap();
  const swapText = (root) => {
    if (!root || swaps.length === 0) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      if (written.get(node) === node.nodeValue) continue;
      const swapped = swaps.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), node.nodeValue);
      if (swapped !== node.nodeValue) {
        written.set(node, swapped);
        node.nodeValue = swapped;
      }
    }
  };
  const start = () => {
    swapText(document.body);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => swapText(n.nodeType === 1 ? n : n.parentNode));
        if (m.type === "characterData") swapText(m.target.parentNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });

    const cursor = document.createElement("div");
    cursor.style.cssText =
      "position:fixed;z-index:2147483647;pointer-events:none;left:-100px;top:-100px;" +
      "width:22px;height:22px;transform:translate(-3px,-2px);transition:transform .12s";
    cursor.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.5L10 19z" ' +
      'fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(cursor);
    addEventListener("mousemove", (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    }, true);
    addEventListener("mousedown", () => (cursor.style.transform = "translate(-3px,-2px) scale(.82)"), true);
    addEventListener("mouseup", () => (cursor.style.transform = "translate(-3px,-2px)"), true);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();
