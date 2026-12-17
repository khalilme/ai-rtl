window.__ModuleLoader__.load({ id: 'deepseek-harness-arabic-rtl', factory: (require) => { var module = { exports: {} }; var exports = module.exports;
'use strict';
var CSS = "/*\n * Arabic RTL Fix — core stylesheet (v1.0.0)\n * كل فقرة تأخذ اتجاهها من أول حرف قوي فيها، والواجهة نفسها لا تنقلب.\n * Each block finds its own direction from its first strong character;\n * the app's layout is never flipped.\n */\n\n/* 1) Content blocks: per-paragraph direction + alignment that follows it */\np, li, h1, h2, h3, h4, h5, h6,\nblockquote, td, th, dt, dd, summary, figcaption, caption {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 2) Prompt boxes: Arabic you type lines up on the right */\ntextarea, [contenteditable=\"true\"], [contenteditable=\"\"] {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 3) Code blocks, editors and math always stay left-to-right */\npre, pre *,\n.monaco-editor, .monaco-editor *,\n.cm-editor, .cm-editor *,\n.katex, .katex-display, mjx-container {\n  direction: ltr;\n  unicode-bidi: isolate;\n  text-align: left;\n}\n\n/* 4) Inline code, keys and links are isolated so they don't reorder the Arabic around them */\n:is(p, li, td, th, dt, dd, blockquote, h1, h2, h3, h4, h5, h6, summary) :is(code, kbd, samp, var, a) {\n  unicode-bidi: isolate;\n}\n\n/* 5) List numbers and bullets sit on the side the text starts on */\nli {\n  list-style-position: inside;\n}\n";
var STYLE_ID = 'deepseek-harness-arabic-rtl-styles';
function add() {
  if (document.getElementById(STYLE_ID)) return;
  var s = document.createElement('style'); s.id = STYLE_ID; s.textContent = CSS; document.head.appendChild(s);
}
function remove() { var s = document.getElementById(STYLE_ID); if (s) s.remove(); }
exports.name = 'deepseek-harness-arabic-rtl';
exports.inject = [];
exports.apply = function apply(ctx) {
  if (ctx && typeof ctx.effect === 'function') ctx.effect(function () { add(); return remove; }, 'deepseek-harness-arabic-rtl: stylesheet');
  else add();
};
return module.exports; } });
