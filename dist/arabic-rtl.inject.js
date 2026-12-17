/*
 * Arabic RTL Fix — core injector (v1.0.0)
 * Adds the stylesheet once, puts it back if the app removes it, and also
 * reaches open shadow roots. Safe to run many times.
 * The build puts the contents of arabic-rtl.css in as the argument below.
 */
(function arabicRtlFix(cssText) {
  'use strict';
  var STYLE_ID = 'arabic-rtl-fix';
  var g = typeof globalThis !== 'undefined' ? globalThis : window;
  if (g.__arabicRtlFix && g.__arabicRtlFix.version === '1.0.0') { g.__arabicRtlFix.ensure(); return; }

  function addTo(root) {
    var host = root === document ? (document.head || document.documentElement) : root;
    if (!host) return;
    if (root.querySelector && root.querySelector('style#' + STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = cssText;
    host.appendChild(style);
  }

  function walkShadow(node) {
    if (!node || !node.querySelectorAll) return;
    var all = node.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      if (all[i].shadowRoot) { addTo(all[i].shadowRoot); walkShadow(all[i].shadowRoot); }
    }
  }

  var scheduled = false;
  function ensure() {
    scheduled = false;
    addTo(document);
    walkShadow(document);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    (g.requestAnimationFrame || setTimeout)(ensure);
  }

  function start() {
    ensure();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  }

  g.__arabicRtlFix = { version: '1.0.0', ensure: ensure, css: cssText };
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})("/*\n * Arabic RTL Fix — core stylesheet (v1.0.0)\n * كل فقرة تأخذ اتجاهها من أول حرف قوي فيها، والواجهة نفسها لا تنقلب.\n * Each block finds its own direction from its first strong character;\n * the app's layout is never flipped.\n */\n\n/* 1) Content blocks: per-paragraph direction + alignment that follows it */\np, li, h1, h2, h3, h4, h5, h6,\nblockquote, td, th, dt, dd, summary, figcaption, caption {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 2) Prompt boxes: Arabic you type lines up on the right */\ntextarea, [contenteditable=\"true\"], [contenteditable=\"\"] {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 3) Code blocks, editors and math always stay left-to-right */\npre, pre *,\n.monaco-editor, .monaco-editor *,\n.cm-editor, .cm-editor *,\n.katex, .katex-display, mjx-container {\n  direction: ltr;\n  unicode-bidi: isolate;\n  text-align: left;\n}\n\n/* 4) Inline code, keys and links are isolated so they don't reorder the Arabic around them */\n:is(p, li, td, th, dt, dd, blockquote, h1, h2, h3, h4, h5, h6, summary) :is(code, kbd, samp, var, a) {\n  unicode-bidi: isolate;\n}\n\n/* 5) List numbers and bullets sit on the side the text starts on */\nli {\n  list-style-position: inside;\n}\n");
