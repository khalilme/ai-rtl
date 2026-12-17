/*
 * Arabic RTL Fix — file patcher for VS Code-family editors (v1.0.0)
 *
 * Adds the RTL stylesheet to:
 *   1) the webview CSS files of AI chat extensions (Claude Code, Cline, Roo Code,
 *      Kilo Code, Continue, Codex, Augment, Gemini Code Assist, Amazon Q, Cody ...)
 *   2) the editor's own workbench CSS, scoped to chat panels (Copilot Chat in
 *      VS Code, Cursor, Windsurf, Trae, Kiro, Antigravity, Void ...)
 * Every change sits between markers, so it can be re-applied and removed cleanly.
 * Works as a library (import) and as a CLI (node patcher.mjs apply|remove|status).
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const VERSION = '1.0.0'
const START = '/* arabic-rtl-fix:start */'
const END = '/* arabic-rtl-fix:end */'
const BLOCK_RE = /\n?\/\* arabic-rtl-fix:start \*\/[\s\S]*?\/\* arabic-rtl-fix:end \*\/\n?/g

/** Extension id prefixes (publisher.name, lower case) whose webviews show AI chat. */
export const AI_EXTENSIONS = [
  'anthropic.claude-code',
  'saoudrizwan.claude-dev',          // Cline
  'rooveterinaryinc.roo-cline',      // Roo Code
  'kilocode.kilo-code',              // Kilo Code
  'continue.continue',               // Continue
  'openai.chatgpt',                  // OpenAI Codex
  'augment.vscode-augment',          // Augment Code
  'google.geminicodeassist',         // Gemini Code Assist
  'amazonwebservices.amazon-q-vscode',
  'sourcegraph.cody-ai',
  'github.copilot-chat',
  'tencent-cloud.coding-copilot',    // CodeBuddy
  'qwenlm.qwen-code-vscode-ide-companion',
  'google.gemini-cli-vscode-ide-companion',
]

/** Extension folders of the VS Code family, relative to the home folder. */
export const EXTENSION_ROOTS = [
  '.vscode/extensions', '.vscode-insiders/extensions', '.vscode-oss/extensions',
  '.cursor/extensions', '.windsurf/extensions', '.trae/extensions', '.trae-cn/extensions',
  '.kiro/extensions', '.antigravity/extensions', '.void-editor/extensions',
  '.pearai/extensions', '.aide/extensions', '.qoder/extensions', '.codebuddy/extensions',
  '.vscodium/extensions', '.positron/extensions',
]

/** Workbench chat containers used to scope the CSS inside the editor itself. */
export const WORKBENCH_SCOPE = [
  '.interactive-session', '.chat-widget', '.interactive-item-container',
  '[class*="composer"]', '[class*="aichat"]', '[class*="cascade"]',
  '[class*="chat-"]', '[class*="agent-"]',
]

const SKIP_DIRS = new Set(['node_modules', '.git', 'test', 'tests', '__tests__', 'resources'])

/** Read the core stylesheet that ships next to this file (or in ../core). */
export function loadCss(dir = path.dirname(fileURLToPath(import.meta.url))) {
  for (const p of [path.join(dir, 'arabic-rtl.css'), path.join(dir, '..', 'core', 'arabic-rtl.css')]) {
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8')
  }
  throw new Error('arabic-rtl.css not found next to patcher.mjs')
}

/** Strip comments and put every selector list under one of the given scopes. */
export function scopeCss(css, scopes) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out = []
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map(s => s.trim()).filter(Boolean)
    const scoped = selectors.map(s => `:is(${scopes.join(', ')}) ${s}`)
    out.push(`${scoped.join(',\n')} {${m[2]}}`)
  }
  return out.join('\n')
}

function block(css) {
  return `\n${START}\n/* Arabic RTL Fix v${VERSION} — remove with: Arabic RTL Fix: Remove */\n${css.trim()}\n${END}\n`
}

/** Write `content` atomically, keeping a one-time backup of the original. */
function writeKeepingBackup(file, content) {
  const backup = file + '.arabic-rtl.bak'
  if (!fs.existsSync(backup)) fs.copyFileSync(file, backup)
  const tmp = file + '.arabic-rtl.tmp'
  fs.writeFileSync(tmp, content)
  fs.renameSync(tmp, file)
}

export function patchFile(file, css) {
  const original = fs.readFileSync(file, 'utf8')
  const stripped = original.replace(BLOCK_RE, '')
  const next = stripped + block(css)
  if (next === original) return 'unchanged'
  writeKeepingBackup(file, next)
  return 'patched'
}

export function unpatchFile(file) {
  const original = fs.readFileSync(file, 'utf8')
  if (!original.includes(START)) return 'clean'
  const tmp = file + '.arabic-rtl.tmp'
  fs.writeFileSync(tmp, original.replace(BLOCK_RE, ''))
  fs.renameSync(tmp, file)
  try { fs.unlinkSync(file + '.arabic-rtl.bak') } catch {}
  return 'removed'
}

function* cssFiles(dir, depth = 0) {
  if (depth > 7) return
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const e of entries) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* cssFiles(p, depth + 1) }
    else if (e.isFile() && e.name.endsWith('.css') && !e.name.endsWith('.min.map')) {
      try { if (fs.statSync(p).size < 8 * 1024 * 1024) yield p } catch {}
    }
  }
}

/** Find installed AI chat extensions in every known VS Code-family folder. */
export function findAiExtensions({ home = os.homedir(), roots = EXTENSION_ROOTS, extra = [] } = {}) {
  const found = []
  for (const root of [...roots.map(r => path.join(home, r)), ...extra]) {
    let names
    try { names = fs.readdirSync(root) } catch { continue }
    for (const name of names) {
      const lower = name.toLowerCase()
      const id = AI_EXTENSIONS.find(x => lower === x || lower.startsWith(x + '-'))
      if (id) found.push({ id, dir: path.join(root, name), root })
    }
  }
  return found
}

/** Patch (or remove from) the webview CSS of every AI extension found. */
export function patchExtensions({ remove = false, css = loadCss(), ...opts } = {}) {
  const results = []
  for (const ext of findAiExtensions(opts)) {
    const files = []
    for (const f of cssFiles(ext.dir)) {
      try { files.push({ file: f, result: remove ? unpatchFile(f) : patchFile(f, css) }) }
      catch (err) { files.push({ file: f, result: 'error', error: err.message }) }
    }
    results.push({ ...ext, files })
  }
  return results
}

/** Recompute product.json checksums so the editor does not report a corrupt install. */
function fixChecksums(appRoot, relFiles) {
  const productFile = path.join(appRoot, 'product.json')
  if (!fs.existsSync(productFile)) return false
  const product = JSON.parse(fs.readFileSync(productFile, 'utf8'))
  if (!product.checksums) return false
  let changed = false
  for (const rel of relFiles) {
    if (!(rel in product.checksums)) continue
    const data = fs.readFileSync(path.join(appRoot, 'out', rel))
    const sum = crypto.createHash('sha256').update(data).digest('base64').replace(/=+$/, '')
    if (product.checksums[rel] !== sum) { product.checksums[rel] = sum; changed = true }
  }
  if (changed) writeKeepingBackup(productFile, JSON.stringify(product, null, '\t'))
  return changed
}

/** Patch the workbench CSS of the editor at `appRoot` (vscode.env.appRoot). */
export function patchWorkbench(appRoot, { remove = false, css = loadCss() } = {}) {
  const rels = ['vs/workbench/workbench.desktop.main.css', 'vs/workbench/workbench.web.main.css']
  const results = []
  for (const rel of rels) {
    const file = path.join(appRoot, 'out', rel)
    if (!fs.existsSync(file)) continue
    try {
      results.push({ file, result: remove ? unpatchFile(file) : patchFile(file, scopeCss(css, WORKBENCH_SCOPE)) })
    } catch (err) {
      results.push({ file, result: 'error', error: err.code === 'EACCES' || err.code === 'EPERM'
        ? 'no write permission (run the editor once as administrator, or fix folder permissions)' : err.message })
    }
  }
  try { fixChecksums(appRoot, rels) } catch {}
  return results
}

export function isPatched(file) {
  try { return fs.readFileSync(file, 'utf8').includes(START) } catch { return false }
}

// ---------- CLI ----------
function printResults(title, results) {
  console.log(`\n${title}`)
  if (!results.length) { console.log('  (nothing found)'); return }
  for (const r of results) {
    if (r.files) {
      const ok = r.files.filter(f => f.result !== 'error').length
      console.log(`  ${r.id}  ${r.dir}  (${ok}/${r.files.length} css files)`)
      for (const f of r.files.filter(f => f.result === 'error')) console.log(`    ! ${f.file}: ${f.error}`)
    } else console.log(`  ${r.result.padEnd(9)} ${r.file}${r.error ? '  ! ' + r.error : ''}`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd = 'status', ...rest] = process.argv.slice(2)
  const appRootIdx = rest.indexOf('--app-root')
  const appRoot = appRootIdx >= 0 ? rest[appRootIdx + 1] : undefined
  if (cmd === 'apply' || cmd === 'remove') {
    const remove = cmd === 'remove'
    printResults('AI chat extensions:', patchExtensions({ remove }))
    if (appRoot) printResults('Editor workbench:', patchWorkbench(appRoot, { remove }))
    console.log(`\nDone. Reload the editor window to see the ${remove ? 'original' : 'fixed'} text.`)
  } else if (cmd === 'status') {
    for (const e of findAiExtensions()) {
      const files = [...cssFiles(e.dir)]
      const patched = files.filter(isPatched).length
      console.log(`${patched ? 'fixed  ' : 'not yet'} ${e.id}  ${e.dir}  (${patched}/${files.length})`)
    }
  } else {
    console.log('usage: node patcher.mjs <apply|remove|status> [--app-root <editor resources/app folder>]')
    process.exitCode = 1
  }
}
