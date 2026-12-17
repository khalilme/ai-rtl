// Checks that need only Node. Run: node tests/node.mjs [path-to-ws-package-root]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import vm from 'node:vm'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const P = (...a) => path.join(root, ...a)
const css = fs.readFileSync(P('dist/arabic-rtl.css'), 'utf8')
let n = 0
const ok = (name) => { n++; console.log('PASS', name) }

// 1) CSS rules are what the article describes
{
  assert.match(css, /unicode-bidi:\s*plaintext/); assert.match(css, /text-align:\s*start/)
  assert.match(css, /list-style-position:\s*inside/); assert.match(css, /pre, pre \*/)
  assert.doesNotMatch(css, /(^|[^-])direction:\s*rtl/, 'never flips the whole UI')
  const open = (css.match(/\{/g) || []).length, close = (css.match(/\}/g) || []).length
  assert.equal(open, close)
  for (const f of ['packages/cherry-studio/arabic-rtl.cherry.css', 'packages/vscode/src/arabic-rtl.css',
    'packages/browser-extension/dist/chrome/arabic-rtl.css', 'packages/browser-extension/dist/firefox/arabic-rtl.css'])
    assert.equal(fs.readFileSync(P(f), 'utf8'), css, f + ' matches core')
  ok('core CSS: article rules present, balanced, every package carries the same copy')
}

// Minimal DOM stand-in for the browser-side scripts
function fakeDom() {
  const byId = new Map(); const head = { children: [], appendChild(el) { this.children.push(el); el.parent = this; if (el.id) byId.set(el.id, el) } }
  const document = {
    head, documentElement: { },
    createElement: (tag) => ({ tag, id: '', textContent: '', remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); byId.delete(this.id) } }),
    getElementById: (id) => byId.get(id) || null,
    querySelector: (sel) => byId.get(sel.split('#')[1]) || null,
    querySelectorAll: () => [],
    addEventListener() {},
  }
  return { document, byId }
}

// 2) DeepSeek Harness client half under a stand-in module loader
{
  const { document } = fakeDom(); let loaded
  const win = { __ModuleLoader__: { load: (r) => { loaded = { id: r.id, m: r.factory(() => { throw new Error('unexpected require') }) } } } }
  const ctx = vm.createContext({ window: win, document })
  vm.runInContext(fs.readFileSync(P('packages/deepseek-harness/lib/client.js'), 'utf8'), ctx)
  assert.equal(loaded.id, 'deepseek-harness-arabic-rtl'); assert.deepEqual([...loaded.m.inject], [])
  const disposers = []
  loaded.m.apply({ effect: (fn) => disposers.push(fn()) })
  assert.ok(document.getElementById('deepseek-harness-arabic-rtl-styles'))
  assert.equal(document.getElementById('deepseek-harness-arabic-rtl-styles').textContent, css)
  disposers.forEach(d => d()); assert.equal(document.getElementById('deepseek-harness-arabic-rtl-styles'), null)
  const pkg = JSON.parse(fs.readFileSync(P('packages/deepseek-harness/package.json'), 'utf8'))
  assert.equal(pkg.exports['./client'], './lib/client.js'); assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.keywords.includes('dsh-plugin'))
  const host = await import(pathToFileURL(P('packages/deepseek-harness/index.js')).href)
  assert.equal(host.name, pkg.name); host.apply()
  ok('DeepSeek Harness plugin: manifest valid, client adds and removes the style, host is a no-op')
}

// 3) Core injector: idempotent, and puts the style back when removed
{
  const { document } = fakeDom(); let observer
  const sandbox = { document, MutationObserver: class { constructor(cb) { observer = cb } observe() {} }, requestAnimationFrame: (f) => f(), setTimeout }
  sandbox.globalThis = sandbox; sandbox.window = sandbox
  const src = fs.readFileSync(P('dist/arabic-rtl.inject.js'), 'utf8')
  vm.runInNewContext(src, sandbox); vm.runInNewContext(src, sandbox)
  assert.equal(document.head.children.length, 1)
  document.getElementById('arabic-rtl-fix').remove(); observer()
  assert.equal(document.head.children.length, 1)
  ok('core injector: adds once, restores a removed style')
}

// 4) Electron injector speaks CDP correctly (fake DevTools endpoint)
{
  const wsRoot = process.argv[2] || process.env.WS_ROOT
  if (!wsRoot) console.log('SKIP electron injector (pass the folder that holds node_modules/ws)')
  else {
    const { WebSocketServer } = createRequire(path.join(wsRoot, 'x.js'))('ws')
    const server = http.createServer()
    const wss = new WebSocketServer({ server, path: '/devtools/page/1' })
    const got = []
    wss.on('connection', (s) => s.on('message', (m) => { const msg = JSON.parse(m); got.push(msg); s.send(JSON.stringify({ id: msg.id, result: {} })) }))
    server.on('request', (req, res) => {
      if (req.url !== '/json/list') { res.writeHead(404).end(); return }
      const port = server.address().port
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([
        { id: '1', type: 'page', title: 'Chat', url: 'app://chat', webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/1` },
        { id: '2', type: 'service_worker', url: 'app://sw', webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/2` }]))
    })
    await new Promise(r => server.listen(0, '127.0.0.1', r))
    const port = server.address().port
    const child = spawn(process.execPath, [P('packages/electron-injector/dist/bin/cli.mjs'), 'attach', '--port', String(port), '--once'], { stdio: ['ignore', 'pipe', 'pipe'] })
    let log = ''; child.stdout.on('data', d => { log += d }); child.stderr.on('data', d => { log += d })
    const code = await new Promise(r => child.on('exit', r))
    wss.close(); server.close()
    assert.equal(code, 0, log)
    const methods = got.map(m => m.method)
    assert.deepEqual(methods, ['Page.enable', 'Page.addScriptToEvaluateOnNewDocument', 'Runtime.evaluate'])
    assert.ok(got[1].params.source.includes('arabic-rtl-fix') && got[1].params.source.includes('unicode-bidi: plaintext'))
    assert.match(log, /fixed: Chat/)
    ok('Electron injector: attaches to app pages only and sends the fix for now and for every reload')
  }
  // CLI basics
  const run = (...a) => new Promise(r => { const c = spawn(process.execPath, [P('packages/electron-injector/dist/bin/cli.mjs'), ...a]); let o = ''; c.stdout.on('data', d => { o += d }); c.on('exit', (code) => r({ code, o })) })
  assert.equal((await run('css')).o.trim(), css.trim())
  assert.match((await run('presets')).o, /lmstudio/)
  assert.match((await run('devtools')).o, /arabic-rtl-fix/)
  assert.equal((await run('launch', 'no-such-app')).code, 1)
  ok('Electron injector CLI: css, devtools, presets, missing app')
}

// 5) VS Code-family patcher on a fake home and a fake editor install
{
  const { patchExtensions, patchWorkbench, findAiExtensions } = await import(pathToFileURL(P('core/patcher.mjs')).href)
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rtl-home-'))
  const mk = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s) }
  const extCss = path.join(home, '.vscode/extensions/anthropic.claude-code-2.1.0-win32-x64/webview/index.css')
  const clineCss = path.join(home, '.cursor/extensions/saoudrizwan.claude-dev-3.30.0/webview-ui/build/assets/index.css')
  const otherCss = path.join(home, '.vscode/extensions/esbenp.prettier-vscode-11.0.0/media/x.css')
  const nm = path.join(home, '.vscode/extensions/anthropic.claude-code-2.1.0-win32-x64/node_modules/lib/a.css')
  ;[extCss, clineCss, otherCss, nm].forEach(f => mk(f, '.a{color:red}\n'))
  const app = fs.mkdtempSync(path.join(os.tmpdir(), 'rtl-app-root-'))
  const wb = path.join(app, 'out/vs/workbench/workbench.desktop.main.css'); mk(wb, '.monaco-workbench{color:#000}\n')
  mk(path.join(app, 'product.json'), JSON.stringify({ checksums: { 'vs/workbench/workbench.desktop.main.css': 'old' } }))
  const origWb = fs.readFileSync(wb, 'utf8')
  assert.equal(findAiExtensions({ home }).length, 2)
  patchExtensions({ home, css }); patchExtensions({ home, css }); patchWorkbench(app, { css })
  assert.equal(fs.readFileSync(extCss, 'utf8').split('arabic-rtl-fix:start').length - 1, 1, 'applied once even when run twice')
  assert.ok(fs.readFileSync(clineCss, 'utf8').includes('unicode-bidi: plaintext'))
  assert.ok(!fs.readFileSync(otherCss, 'utf8').includes('arabic-rtl'), 'other extensions untouched')
  assert.ok(!fs.readFileSync(nm, 'utf8').includes('arabic-rtl'), 'node_modules untouched')
  const wbText = fs.readFileSync(wb, 'utf8')
  assert.ok(wbText.includes(':is(.interactive-session'), 'workbench rules are scoped to chat')
  assert.ok(!/\n(p|li), /.test(wbText), 'no unscoped rules in the workbench')
  const sum = JSON.parse(fs.readFileSync(path.join(app, 'product.json'), 'utf8')).checksums['vs/workbench/workbench.desktop.main.css']
  assert.notEqual(sum, 'old', 'checksum updated')
  patchExtensions({ home, remove: true }); patchWorkbench(app, { remove: true })
  assert.equal(fs.readFileSync(extCss, 'utf8'), '.a{color:red}\n'); assert.equal(fs.readFileSync(wb, 'utf8'), origWb)
  ok('VS Code patcher: finds AI extensions in VS Code and Cursor, patches once, scopes the workbench, removes cleanly')
}

// 6) Browser extension manifests
for (const t of ['chrome', 'firefox']) {
  const d = P('packages/browser-extension/dist', t)
  const m = JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8'))
  assert.equal(m.manifest_version, 3)
  for (const f of [...Object.values(m.icons), ...m.content_scripts[0].css, m.background.service_worker || m.background.scripts[0]])
    assert.ok(fs.existsSync(path.join(d, f)), `${t}: ${f} exists`)
  assert.ok(m.host_permissions.includes('https://chat.deepseek.com/*'))
}
ok('browser extension: Chrome and Firefox manifests point at files that exist')
// 8) Agent Skill: valid agentskills.io frontmatter, same copy everywhere, scripts run
{
  const dirs = ['skills/arabic-rtl', 'packages/claude-code/plugins/arabic-rtl/skills/arabic-rtl']
  const md = fs.readFileSync(P(dirs[0], 'SKILL.md'), 'utf8')
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/)[1]
  const name = fm.match(/^name: (.+)$/m)[1], desc = fm.match(/^description: (.+)$/m)[1]
  assert.equal(name, 'arabic-rtl'); assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/); assert.ok(name.length <= 64)
  assert.ok(desc.length > 0 && desc.length <= 1024, 'description within 1024 chars: ' + desc.length)
  for (const d of dirs) {
    assert.equal(path.basename(d), name, 'folder matches name')
    for (const f of ['SKILL.md', 'scripts/patcher.mjs', 'scripts/arabic-rtl.css', 'scripts/inject.mjs', 'LICENSE'])
      assert.equal(fs.readFileSync(P(d, f), 'utf8'), fs.readFileSync(P(dirs[0], f), 'utf8'), d + '/' + f)
    assert.equal(fs.readFileSync(P(d, 'scripts/arabic-rtl.css'), 'utf8'), css)
  }
  for (const m of md.matchAll(/`(scripts\/[^`\s]+)`/g)) assert.ok(fs.existsSync(P(dirs[0], m[1])), m[1] + ' exists')
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-home-'))
  const run = (args) => new Promise(r => { const c = spawn(process.execPath, args, { cwd: P(dirs[0]), env: { ...process.env, HOME: home, USERPROFILE: home } }); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => r({ code, o })) })
  const st = await run(['scripts/patcher.mjs', 'status']); assert.equal(st.code, 0, st.o)
  const pr = await run(['scripts/inject.mjs', 'presets']); assert.equal(pr.code, 0, pr.o); assert.match(pr.o, /lmstudio/)
  ok('Agent Skill: valid name and description, identical in skills/ and the Claude Code plugin, scripts run from the skill folder')
}
console.log(`\n${n} checks passed`)
