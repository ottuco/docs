// Runs in every page of the recording window (recorder.mjs injects it, with
// window.__RECORD_SWAPS set first):
// - a visible mouse cursor, since a screen recording has none;
// - text swaps, so the recording follows the docs branding rule (merchant
//   name "Example Store", example.com addresses) without touching the product.
//
// What the swaps reach: page text, form values and placeholders, the title,
// alt and aria-label attributes, and open shadow DOM. Not reached: closed
// shadow DOM and cross-origin iframes (the Checkout SDK's card fields): what
// shows there must be safe as it is (a test card typed by a person).
(() => {
  const swaps = (window.__RECORD_SWAPS || []).map(([pattern, flags, replacement]) => [
    new RegExp(pattern, flags),
    replacement,
  ]);

  // Injected again into the same page (a restarted recorder, maybe with new
  // swaps): hand the swaps to the code already running and re-apply them.
  // Only one set of watchers per page: two would undo each other forever.
  const running = window.__RECORD_STATE;
  if (running) {
    running.swaps = swaps;
    running.version += 1;
    running.sweep?.();
    return;
  }
  const state = (window.__RECORD_STATE = { swaps, version: 1, sweep: null });

  const swap = (text) => state.swaps.reduce((t, [pattern, replacement]) => t.replace(pattern, replacement), text);

  // For each text, attribute and form value: its original wording and what
  // this script made of it. Writing a swap fires a mutation; seeing our own
  // result again must not swap it again, or a replacement that still matches
  // its pattern ("Store" -> "Example Store") would loop. New swaps (a higher
  // version) are applied to the original wording, never to our own result.
  const memo = new WeakMap();
  /** The value to write for `current` in `slot` of `target`, or null for none. */
  const swapped = (target, slot, current) => {
    let slots = memo.get(target);
    if (!slots) memo.set(target, (slots = new Map()));
    const seen = slots.get(slot);
    if (seen && current === seen.result) {
      if (seen.version === state.version) return null;
      seen.result = swap(seen.original);
      seen.version = state.version;
      return seen.result === current ? null : seen.result;
    }
    const result = swap(current);
    slots.set(slot, { original: current, result, version: state.version });
    return result === current ? null : result;
  };

  const ATTRIBUTES = ["title", "alt", "aria-label", "placeholder"];
  const swapNode = (node) => {
    const next = swapped(node, "text", node.nodeValue);
    if (next !== null) node.nodeValue = next;
  };
  const swapAttributes = (el) => {
    for (const name of ATTRIBUTES) {
      const value = el.getAttribute(name);
      if (value === null) continue;
      const next = swapped(el, name, value);
      if (next !== null) el.setAttribute(name, next);
    }
  };
  // A form value is not in the DOM tree, and the page's own code (React) can
  // set it again at any time, so it is checked on every sweep. The field the
  // person is typing in is left alone.
  const swapValue = (el) => {
    if (el === document.activeElement || typeof el.value !== "string") return;
    const next = swapped(el, "value", el.value);
    if (next !== null) el.value = next;
  };

  const watched = new WeakSet();
  const swapTree = (root) => {
    if (!root || state.swaps.length === 0) return;
    if (root.nodeType === Node.TEXT_NODE) return swapNode(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let node = root; node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) swapNode(node);
      else if (node.nodeType === Node.ELEMENT_NODE) {
        swapAttributes(node);
        if (node.matches("input, textarea")) swapValue(node);
        if (node.shadowRoot) watch(node.shadowRoot);
      }
    }
  };
  // Swap a root now and whatever changes in it later.
  const watch = (root) => {
    swapTree(root);
    if (watched.has(root)) return;
    watched.add(root);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") swapNode(m.target);
        else if (m.type === "attributes") swapAttributes(m.target);
        else m.addedNodes.forEach((n) => swapTree(n));
      }
    }).observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES,
    });
  };

  const start = () => {
    watch(document.body);
    state.sweep = () => swapTree(document.body);
    // Form values and late shadow roots: a light sweep, four times a second.
    setInterval(state.sweep, 250);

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
