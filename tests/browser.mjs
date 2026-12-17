// End-to-end checks in a real Chromium (needs Playwright + its Chromium).
// Run: npx playwright install chromium && node tests/browser.mjs
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
const globalRoot = process.env.PLAYWRIGHT_ROOT || execSync('npm root -g').toString().trim()
const { chromium } = createRequire(globalRoot + '/')('playwright')
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const P = (...a) => path.join(root, ...a)
const fixture = pathToFileURL(P('tests/fixture.html')).href
const css = fs.readFileSync(P('dist/arabic-rtl.css'), 'utf8')
const out = P('tests/output'); fs.mkdirSync(out, { recursive: true })
const results = []
const ok = (name) => { results.push(['PASS', name]); console.log('PASS', name) }

async function measure(page) {
  return page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel); const r = document.createRange(); r.selectNodeContents(el)
      const t = r.getBoundingClientRect(); const c = el.getBoundingClientRect()
      return { textLeft: t.left - c.left, textRight: c.right - t.right }
    }
    return { ar: box('#ar'), en: box('#en'), li: box('#list li'),
      preDir: getComputedStyle(document.querySelector('#code')).direction,
      arBidi: getComputedStyle(document.querySelector('#ar')).unicodeBidi }
  })
}

const browser = await chromium.launch()
// 2) core CSS: before/after
{
  const page = await browser.newPage({ viewport: { width: 600, height: 420 } })
  await page.goto(fixture)
  const before = await measure(page)
  await page.screenshot({ path: P('tests/output/before.png') })
  await page.addStyleTag({ content: css })
  const after = await measure(page)
  await page.screenshot({ path: P('tests/output/after.png') })
  assert.ok(before.ar.textLeft < 5, 'Arabic starts on the left before the fix')
  assert.ok(after.ar.textRight < 5 && after.ar.textLeft > 5, 'Arabic paragraph aligned right after the fix')
  assert.ok(after.li.textRight < 5, 'Arabic list item aligned right')
  assert.ok(after.en.textLeft < 5, 'English paragraph stays left')
  assert.equal(after.preDir, 'ltr'); assert.equal(after.arBidi, 'plaintext')
  await page.close(); ok('core CSS: Arabic right, English left, code LTR')
}
// 3) core injector survives the app removing the style
{
  const page = await browser.newPage(); await page.goto(fixture)
  await page.addScriptTag({ content: fs.readFileSync(P('dist/arabic-rtl.inject.js'), 'utf8') })
  await page.evaluate(() => document.getElementById('arabic-rtl-fix').remove())
  await page.waitForFunction(() => !!document.getElementById('arabic-rtl-fix'))
  await page.addScriptTag({ content: fs.readFileSync(P('dist/arabic-rtl.inject.js'), 'utf8') })
  assert.equal(await page.evaluate(() => document.querySelectorAll('#arabic-rtl-fix').length), 1)
  await page.close(); ok('injector: idempotent and restores a removed style')
}
// 4) DeepSeek Harness client half under a stand-in module loader
{
  const page = await browser.newPage(); await page.goto(fixture)
  await page.evaluate(() => {
    window.__disposers = []
    window.__ModuleLoader__ = { load({ id, factory }) { const m = factory(() => { throw new Error('no require expected') }); window.__loaded = { id, m } } }
  })
  await page.addScriptTag({ content: fs.readFileSync(P('packages/deepseek-harness/lib/client.js'), 'utf8') })
  const r = await page.evaluate(() => {
    const { id, m } = window.__loaded
    m.apply({ effect(fn) { window.__disposers.push(fn()) } })
    const on = !!document.getElementById('deepseek-harness-arabic-rtl-styles')
    window.__disposers.forEach(d => d())
    return { id, inject: m.inject, on, off: !document.getElementById('deepseek-harness-arabic-rtl-styles') }
  })
  assert.deepEqual(r, { id: 'deepseek-harness-arabic-rtl', inject: [], on: true, off: true })
  await page.close(); ok('DeepSeek Harness client: loads, adds style, disposes cleanly')
}
await browser.close()

// 5) Electron-style injector over CDP: "app" = Chromium started by our CLI
{
  const exe = chromium.executablePath()
  const port = 9444
  const child = spawn(process.execPath, [P('packages/electron-injector/dist/bin/cli.mjs'), 'launch', exe, '--port', String(port), '--',
    '--headless=new', '--no-sandbox', `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'rtl-app-'))}`, fixture], { stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''; child.stdout.on('data', d => { log += d }); child.stderr.on('data', d => { log += d })
  const t0 = Date.now()
  while (!log.includes('fixed:') && Date.now() - t0 < 30000) await new Promise(r => setTimeout(r, 300))
  const cdp = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
  const page = cdp.contexts()[0].pages().find(p => p.url().startsWith('file:'))
  assert.ok(await page.evaluate(() => !!document.getElementById('arabic-rtl-fix')), 'style present after launch')
  await page.reload(); await page.waitForLoadState('domcontentloaded')
  assert.ok(await page.evaluate(() => !!document.getElementById('arabic-rtl-fix')), 'style present after reload')
  const m = await measure(page)
  assert.ok(m.ar.textRight < 5)
  await page.screenshot({ path: P('tests/output/injector.png') })
  await cdp.close(); child.kill()
  // the CLI kills nothing itself; close the app
  try { process.kill(-child.pid) } catch {}
  ok('Electron injector: fix applied at start and kept after reload')
}

// 6) Browser extension on a chat site (site response served locally)
{
  const ext = P('packages/browser-extension/dist/chrome')
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'rtl-ext-')), {
    headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`], viewport: { width: 600, height: 420 } })
  await ctx.route('https://chat.deepseek.com/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(P('tests/fixture.html'), 'utf8') }))
  await ctx.route('https://example.org/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(P('tests/fixture.html'), 'utf8') }))
  const page = await ctx.newPage()
  await page.goto('https://chat.deepseek.com/a/chat')
  const m = await measure(page)
  assert.equal(m.arBidi, 'plaintext'); assert.ok(m.ar.textRight < 5)
  await page.screenshot({ path: P('tests/output/extension-deepseek.png') })
  await page.goto('https://example.org/')
  assert.equal((await measure(page)).arBidi, 'normal', 'not applied on other sites')
  await ctx.close(); ok('browser extension: fixes listed chat site, leaves other sites alone')
}

// 7) VS Code-family patcher on a fake home and a fake editor install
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
  const patched = fs.readFileSync(extCss, 'utf8')
  assert.equal(patched.split('arabic-rtl-fix:start').length - 1, 1, 'applied once even when run twice')
  assert.ok(fs.readFileSync(clineCss, 'utf8').includes('unicode-bidi: plaintext'))
  assert.ok(!fs.readFileSync(otherCss, 'utf8').includes('arabic-rtl'), 'other extensions untouched')
  assert.ok(!fs.readFileSync(nm, 'utf8').includes('arabic-rtl'), 'node_modules untouched')
  assert.ok(fs.readFileSync(wb, 'utf8').includes(':is(.interactive-session'), 'workbench rules are scoped to chat')
  const sum = JSON.parse(fs.readFileSync(path.join(app, 'product.json'), 'utf8')).checksums['vs/workbench/workbench.desktop.main.css']
  assert.notEqual(sum, 'old', 'checksum updated')
  patchExtensions({ home, remove: true }); patchWorkbench(app, { remove: true })
  assert.equal(fs.readFileSync(extCss, 'utf8'), '.a{color:red}\n'); assert.equal(fs.readFileSync(wb, 'utf8'), origWb)
  ok('VS Code patcher: finds AI extensions, patches once, scopes workbench, removes cleanly')
}
console.log(`\n${results.length} checks passed`)
