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
})(__ARABIC_RTL_CSS__);
