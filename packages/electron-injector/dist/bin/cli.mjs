#!/usr/bin/env node
/*
 * arabic-rtl-inject — injects the Arabic RTL fix into Electron apps through the
 * Chrome DevTools Protocol (the app is started with --remote-debugging-port).
 * Node 22.4+ only (uses the built-in fetch and WebSocket). No dependencies.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const CSS = "/*\n * Arabic RTL Fix — core stylesheet (v1.0.0)\n * كل فقرة تأخذ اتجاهها من أول حرف قوي فيها، والواجهة نفسها لا تنقلب.\n * Each block finds its own direction from its first strong character;\n * the app's layout is never flipped.\n */\n\n/* 1) Content blocks: per-paragraph direction + alignment that follows it */\np, li, h1, h2, h3, h4, h5, h6,\nblockquote, td, th, dt, dd, summary, figcaption, caption {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 2) Prompt boxes: Arabic you type lines up on the right */\ntextarea, [contenteditable=\"true\"], [contenteditable=\"\"] {\n  unicode-bidi: plaintext;\n  text-align: start;\n}\n\n/* 3) Code blocks, editors and math always stay left-to-right */\npre, pre *,\n.monaco-editor, .monaco-editor *,\n.cm-editor, .cm-editor *,\n.katex, .katex-display, mjx-container {\n  direction: ltr;\n  unicode-bidi: isolate;\n  text-align: left;\n}\n\n/* 4) Inline code, keys and links are isolated so they don't reorder the Arabic around them */\n:is(p, li, td, th, dt, dd, blockquote, h1, h2, h3, h4, h5, h6, summary) :is(code, kbd, samp, var, a) {\n  unicode-bidi: isolate;\n}\n\n/* 5) List numbers and bullets sit on the side the text starts on */\nli {\n  list-style-position: inside;\n}\n"
const INJECT = "/*\n * Arabic RTL Fix — core injector (v1.0.0)\n * Adds the stylesheet once, puts it back if the app removes it, and also\n * reaches open shadow roots. Safe to run many times.\n * The build puts the contents of arabic-rtl.css in as the argument below.\n */\n(function arabicRtlFix(cssText) {\n  'use strict';\n  var STYLE_ID = 'arabic-rtl-fix';\n  var g = typeof globalThis !== 'undefined' ? globalThis : window;\n  if (g.__arabicRtlFix && g.__arabicRtlFix.version === '1.0.0') { g.__arabicRtlFix.ensure(); return; }\n\n  function addTo(root) {\n    var host = root === document ? (document.head || document.documentElement) : root;\n    if (!host) return;\n    if (root.querySelector && root.querySelector('style#' + STYLE_ID)) return;\n    var style = document.createElement('style');\n    style.id = STYLE_ID;\n    style.textContent = cssText;\n    host.appendChild(style);\n  }\n\n  function walkShadow(node) {\n    if (!node || !node.querySelectorAll) return;\n    var all = node.querySelectorAll('*');\n    for (var i = 0; i < all.length; i++) {\n      if (all[i].shadowRoot) { addTo(all[i].shadowRoot); walkShadow(all[i].shadowRoot); }\n    }\n  }\n\n  var scheduled = false;\n  function ensure() {\n    scheduled = false;\n    addTo(document);\n    walkShadow(document);\n  }\n  function schedule() {\n    if (scheduled) return;\n    scheduled = true;\n    (g.requestAnimationFrame || setTimeout)(ensure);\n  }\n\n  function start() {\n    ensure();\n    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });\n  }\n\n  g.__arabicRtlFix = { version: '1.0.0', ensure: ensure, css: cssText };\n  if (document.documentElement) start();\n  else document.addEventListener('DOMContentLoaded', start, { once: true });\n})(\"/*\\n * Arabic RTL Fix — core stylesheet (v1.0.0)\\n * كل فقرة تأخذ اتجاهها من أول حرف قوي فيها، والواجهة نفسها لا تنقلب.\\n * Each block finds its own direction from its first strong character;\\n * the app's layout is never flipped.\\n */\\n\\n/* 1) Content blocks: per-paragraph direction + alignment that follows it */\\np, li, h1, h2, h3, h4, h5, h6,\\nblockquote, td, th, dt, dd, summary, figcaption, caption {\\n  unicode-bidi: plaintext;\\n  text-align: start;\\n}\\n\\n/* 2) Prompt boxes: Arabic you type lines up on the right */\\ntextarea, [contenteditable=\\\"true\\\"], [contenteditable=\\\"\\\"] {\\n  unicode-bidi: plaintext;\\n  text-align: start;\\n}\\n\\n/* 3) Code blocks, editors and math always stay left-to-right */\\npre, pre *,\\n.monaco-editor, .monaco-editor *,\\n.cm-editor, .cm-editor *,\\n.katex, .katex-display, mjx-container {\\n  direction: ltr;\\n  unicode-bidi: isolate;\\n  text-align: left;\\n}\\n\\n/* 4) Inline code, keys and links are isolated so they don't reorder the Arabic around them */\\n:is(p, li, td, th, dt, dd, blockquote, h1, h2, h3, h4, h5, h6, summary) :is(code, kbd, samp, var, a) {\\n  unicode-bidi: isolate;\\n}\\n\\n/* 5) List numbers and bullets sit on the side the text starts on */\\nli {\\n  list-style-position: inside;\\n}\\n\");\n"
const VERSION = '1.0.0'

/** App presets: executable names and where installers usually put them. */
const PRESETS = {
  lmstudio:    { title: 'LM Studio', win: ['LM Studio.exe', 'LM-Studio.exe'], mac: ['LM Studio.app'], linux: ['lm-studio', 'LM-Studio*.AppImage'] },
  anythingllm: { title: 'AnythingLLM', win: ['AnythingLLM.exe'], mac: ['AnythingLLM.app'], linux: ['anythingllm-desktop', 'AnythingLLM*.AppImage'] },
  chatbox:     { title: 'Chatbox', win: ['Chatbox.exe'], mac: ['Chatbox.app'], linux: ['chatbox', 'Chatbox*.AppImage'] },
  msty:        { title: 'Msty', win: ['Msty.exe', 'MstyStudio.exe'], mac: ['Msty.app', 'Msty Studio.app'], linux: ['msty', 'Msty*.AppImage'] },
  minimax:     { title: 'MiniMax', win: ['MiniMax.exe', 'MiniMax Agent.exe', 'MiniMax Code.exe'], mac: ['MiniMax.app', 'MiniMax Agent.app', 'MiniMax Code.app'], linux: [] },
  claude:      { title: 'Claude', win: ['claude.exe', 'Claude.exe'], mac: ['Claude.app'], linux: [] },
  deepseek:    { title: 'DeepSeek Harness', win: ['DeepSeek Harness.exe', 'deepseek-harness.exe'], mac: ['DeepSeek Harness.app'], linux: [] },
  witsy:       { title: 'Witsy', win: ['Witsy.exe'], mac: ['Witsy.app'], linux: ['witsy'] },
  '5ire':      { title: '5ire', win: ['5ire.exe'], mac: ['5ire.app'], linux: ['5ire'] },
  lobehub:     { title: 'LobeHub', win: ['LobeHub.exe', 'LobeChat.exe'], mac: ['LobeHub.app', 'LobeChat.app'], linux: [] },
  kimi:        { title: 'Kimi', win: ['Kimi.exe'], mac: ['Kimi.app'], linux: [] },
  doubao:      { title: 'Doubao', win: ['Doubao.exe'], mac: ['Doubao.app'], linux: [] },
  poe:         { title: 'Poe', win: ['Poe.exe'], mac: ['Poe.app'], linux: [] },
}

function searchDirs() {
  const h = os.homedir()
  if (process.platform === 'win32') {
    const la = process.env.LOCALAPPDATA || path.join(h, 'AppData', 'Local')
    return [path.join(la, 'Programs'), la, process.env.ProgramFiles, process.env['ProgramFiles(x86)'], path.join(la, 'AnthropicClaude')].filter(Boolean)
  }
  if (process.platform === 'darwin') return ['/Applications', path.join(h, 'Applications')]
  return ['/opt', '/usr/bin', '/usr/local/bin', path.join(h, 'Applications'), path.join(h, '.local', 'bin')]
}

function globMatch(pattern, name) {
  const re = new RegExp('^' + pattern.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i')
  return re.test(name)
}

function findApp(preset) {
  const names = preset[process.platform === 'win32' ? 'win' : process.platform === 'darwin' ? 'mac' : 'linux'] || []
  for (const dir of searchDirs()) {
    const hit = scan(dir, names, 0)
    if (hit) return hit
  }
  return null
}

function scan(dir, names, depth) {
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return null }
  for (const e of entries) if (names.some(n => globMatch(n, e.name))) {
    const p = path.join(dir, e.name)
    if (p.endsWith('.app')) {
      const macos = path.join(p, 'Contents', 'MacOS')
      try { const bin = fs.readdirSync(macos)[0]; if (bin) return path.join(macos, bin) } catch {}
    }
    return p
  }
  if (depth >= 2) return null
  for (const e of entries) if (e.isDirectory() && !e.name.startsWith('.') && !e.name.endsWith('.app')) {
    const hit = scan(path.join(dir, e.name), names, depth + 1)
    if (hit) return hit
  }
  return null
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function listTargets(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`)
  return res.json()
}

/** One CDP connection per page: add the fix for future loads and run it now. */
function attach(target, log) {
  return new Promise((resolve) => {
    const ws = new WebSocket(target.webSocketDebuggerUrl)
    let id = 0
    const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }))
    ws.addEventListener('open', () => {
      send('Page.enable')
      send('Page.addScriptToEvaluateOnNewDocument', { source: INJECT })
      send('Runtime.evaluate', { expression: INJECT, awaitPromise: false })
      log(`fixed: ${target.title || target.url}`)
      resolve(ws)
    })
    ws.addEventListener('error', () => resolve(null))
  })
}

async function watch(port, { once = false, child, log }) {
  const attached = new Map()
  const deadline = Date.now() + 60_000
  let seenAny = false
  for (;;) {
    let targets = []
    try { targets = await listTargets(port); seenAny = true } catch {
      if (!seenAny && Date.now() > deadline) throw new Error(`no DevTools endpoint on port ${port} after 60 s (the app may block remote debugging)`)
    }
    for (const t of targets) {
      if (!['page', 'webview', 'iframe'].includes(t.type) || !t.webSocketDebuggerUrl) continue
      if (t.url.startsWith('devtools://')) continue
      if (attached.has(t.id)) continue
      const ws = await attach(t, log)
      if (ws) { attached.set(t.id, ws); ws.addEventListener('close', () => attached.delete(t.id)) }
    }
    if (once && attached.size) { await sleep(500); for (const ws of attached.values()) ws.close(); return }
    if (seenAny && !targets.length && child && child.exitCode !== null) return
    if (child && child.exitCode !== null) return
    await sleep(1500)
  }
}

function usage() {
  console.log(`arabic-rtl-inject ${VERSION} — Arabic RTL fix for Electron AI apps

  arabic-rtl-inject launch <preset|path-to-app> [--port 9333] [-- app args]
      Start the app with remote debugging on 127.0.0.1 and keep the fix in
      every window until the app closes. Quit the app fully before running.
  arabic-rtl-inject attach [--port 9333] [--once]
      Fix an app you already started with --remote-debugging-port.
  arabic-rtl-inject presets        List the app presets and where each was found.
  arabic-rtl-inject css            Print the CSS (for apps with a Custom CSS box).
  arabic-rtl-inject devtools       Print a one-line snippet for the DevTools console.

  Presets: ${Object.keys(PRESETS).join(', ')}

  Note: while the app runs this way, other programs on this computer can
  control it through the debugging port. Use it on your own computer only.`)
}

async function main() {
  const argv = process.argv.slice(2)
  const dd = argv.indexOf('--')
  const appArgs = dd >= 0 ? argv.slice(dd + 1) : []
  const args = dd >= 0 ? argv.slice(0, dd) : argv
  const portIdx = args.indexOf('--port')
  const port = portIdx >= 0 ? Number(args[portIdx + 1]) : 9333
  const once = args.includes('--once')
  const log = (m) => console.log(`[arabic-rtl] ${m}`)
  const [cmd, target] = args.filter((a, i) => !a.startsWith('--') && !(portIdx >= 0 && i === portIdx + 1))

  if (cmd === 'css') return console.log(CSS)
  if (cmd === 'devtools') return console.log(INJECT.replace(/\s*\n\s*/g, ' '))
  if (cmd === 'presets') {
    for (const [k, p] of Object.entries(PRESETS)) console.log(`${k.padEnd(12)} ${p.title.padEnd(18)} ${findApp(p) || '(not found)'}`)
    return
  }
  if (cmd === 'attach') return watch(port, { once, log })
  if (cmd === 'launch' && target) {
    let exe = PRESETS[target.toLowerCase()] ? findApp(PRESETS[target.toLowerCase()]) : target
    if (!exe || !fs.existsSync(exe)) {
      console.error(`Could not find ${target}. Pass the full path to the app instead, e.g.\n  arabic-rtl-inject launch "C:\\Users\\you\\AppData\\Local\\Programs\\LM Studio\\LM Studio.exe"`)
      process.exitCode = 1; return
    }
    log(`starting ${exe}`)
    const child = spawn(exe, [`--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1', ...appArgs], { stdio: 'ignore', detached: false })
    child.on('error', (e) => { console.error(e.message); process.exitCode = 1 })
    await watch(port, { once, child, log })
    log('app closed')
    return
  }
  usage()
}

main().catch((e) => { console.error(`[arabic-rtl] ${e.message}`); process.exitCode = 1 })
