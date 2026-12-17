// Builds every package from core/. Run: node scripts/build.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const P = (...a) => path.join(root, ...a)
const css = fs.readFileSync(P('core/arabic-rtl.css'), 'utf8')
const injectSrc = fs.readFileSync(P('core/inject.js'), 'utf8')
const inject = injectSrc.replace('__ARABIC_RTL_CSS__', JSON.stringify(css))
const write = (f, s) => { fs.mkdirSync(path.dirname(P(f)), { recursive: true }); fs.writeFileSync(P(f), s) }
const copy = (from, to) => { fs.mkdirSync(path.dirname(P(to)), { recursive: true }); fs.copyFileSync(P(from), P(to)) }
const pkgVersion = '1.0.0'

// shared outputs
write('dist/arabic-rtl.css', css)
write('dist/arabic-rtl.inject.js', inject)
write('dist/devtools-snippet.txt', inject.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, ' ').trim() + '\n')

// Cherry Studio
write('packages/cherry-studio/arabic-rtl.cherry.css', css)

// DeepSeek Harness client half: same wrapper esbuild emits in the DeepSeek Harness plugin template
write('packages/deepseek-harness/lib/client.js',
`window.__ModuleLoader__.load({ id: 'deepseek-harness-arabic-rtl', factory: (require) => { var module = { exports: {} }; var exports = module.exports;
'use strict';
var CSS = ${JSON.stringify(css)};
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
`)

// VS Code-family extension and Claude Code skill share the patcher
for (const dir of ['packages/vscode/src']) {
  copy('core/patcher.mjs', `${dir}/patcher.mjs`)
  write(`${dir}/arabic-rtl.css`, css)
}

// Electron injector
const cli = fs.readFileSync(P('packages/electron-injector/bin/cli.mjs'), 'utf8')
fs.mkdirSync(P('packages/electron-injector/dist/bin'), { recursive: true })
write('packages/electron-injector/dist/bin/cli.mjs', cli
  .replace('__ARABIC_RTL_CSS_JSON__', JSON.stringify(css))
  .replace('__ARABIC_RTL_INJECT_JSON__', JSON.stringify(inject)))
fs.chmodSync(P('packages/electron-injector/dist/bin/cli.mjs'), 0o755)
for (const f of ['package.json', 'README.md']) copy(`packages/electron-injector/${f}`, `packages/electron-injector/dist/${f}`)

// Browser extension: Chrome/Edge (service worker) and Firefox (event page)
const sites = JSON.parse(fs.readFileSync(P('packages/browser-extension/sites.json'), 'utf8'))
const base = {
  manifest_version: 3,
  name: 'Arabic RTL for AI Chat',
  short_name: 'Arabic RTL',
  version: pkgVersion,
  description: 'Fixes Arabic, Persian and Hebrew text direction in AI chat sites. Each paragraph takes its own direction; code stays left-to-right.',
  icons: { 16: 'icons/16.png', 48: 'icons/48.png', 128: 'icons/128.png' },
  action: { default_title: 'Arabic RTL: fix or unfix this site' },
  permissions: ['scripting'],
  host_permissions: sites,
  optional_host_permissions: ['https://*/*', 'http://*/*'],
  content_scripts: [{ matches: sites, css: ['arabic-rtl.css'], run_at: 'document_start', all_frames: true }],
}
const targets = {
  chrome: { ...base, background: { service_worker: 'background.js' } },
  firefox: { ...base, background: { scripts: ['background.js'] },
    browser_specific_settings: { gecko: { id: 'arabic-rtl-ai-chat@ai-editors-rtl', strict_min_version: '142.0',
      data_collection_permissions: { required: ['none'] } } } },
}
for (const [t, manifest] of Object.entries(targets)) {
  const d = `packages/browser-extension/dist/${t}`
  write(`${d}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n')
  write(`${d}/arabic-rtl.css`, css)
  copy('packages/browser-extension/src/background.js', `${d}/background.js`)
  for (const s of [16, 48, 128]) if (fs.existsSync(P(`assets/icon-${s}.png`))) copy(`assets/icon-${s}.png`, `${d}/icons/${s}.png`)
}
if (fs.existsSync(P('assets/icon-128.png'))) copy('assets/icon-128.png', 'packages/vscode/icon.png')
copy('assets/icon-512.png', 'packages/claude-code/plugins/arabic-rtl/.claude-plugin/icon.png')

// Agent Skill (agentskills.io format): one copy at skills/arabic-rtl for every agent,
// and the same copy inside the Claude Code plugin
fs.rmSync(P('packages/claude-code/plugins/arabic-rtl/skills/arabic-rtl-fix'), { recursive: true, force: true })
for (const d of ['skills/arabic-rtl', 'packages/claude-code/plugins/arabic-rtl/skills/arabic-rtl']) {
  copy('core/skill/SKILL.md', `${d}/SKILL.md`)
  copy('core/patcher.mjs', `${d}/scripts/patcher.mjs`)
  write(`${d}/scripts/arabic-rtl.css`, css)
  copy('packages/electron-injector/dist/bin/cli.mjs', `${d}/scripts/inject.mjs`)
  copy('LICENSE', `${d}/LICENSE`)
}
// Claude Code marketplace at the repository root, so `/plugin marketplace add khalilme/ai-rtl` works
const mk = JSON.parse(fs.readFileSync(P('packages/claude-code/.claude-plugin/marketplace.json'), 'utf8'))
mk.plugins = mk.plugins.map(p => ({ ...p, source: './packages/claude-code/plugins/arabic-rtl',
  description: 'Fixes Arabic text direction in AI editors: writes Arabic that displays correctly and applies the fix in the Claude Code panel and other AI chat panels.' }))
write('.claude-plugin/marketplace.json', JSON.stringify(mk, null, 2) + '\n')
console.log('built')
